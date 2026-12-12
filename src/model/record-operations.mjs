import {validateView} from './table-view.mjs';
import {normalizeLegacyCardsView,sameViewSettings} from './view-config.mjs';
import {changeReminder} from './reminders.mjs';
import {defaultsForFields} from './field-values.mjs';
import {readAsset} from '../storage/attachment-import.mjs';
import {getTable,incomingRowIds,applyRelationPatch,graphRowName,validateRelationTargets} from './graph.mjs';
import {readJson} from '../storage/zip-store.mjs';
import {readCommentSource,parseLayout,placeProps,parseCivil,civilText,dueOccurrences,occurrenceRowId,readSchedule} from './released-records.mjs';

export const RECORD_FEATURE='portable-records-v1';
const identifier=/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const own=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function id(value){if(typeof value!=='string'||!identifier.test(value))throw Error('Invalid record identifier');return value;}
function label(value,max=256){if(typeof value!=='string'||!value.trim()||value.length>max)throw Error('Invalid text');return value.trim();}
function object(value){if(!value||typeof value!=='object'||Array.isArray(value))throw Error('Expected an object');return value;}
function only(value,keys){
  object(value);
  if(Object.keys(value).some(k=>!keys.includes(k)))throw Error('Unknown record option');
}
const records=tableId=>'records/'+id(tableId??'main')+'/';
const settingsKey=tableId=>records(tableId)+'settings.json';
const templateKey=(tableId,templateId)=>records(tableId)+'templates/'+id(templateId)+'.json';
const commentPrefix=(tableId,rowId)=>records(tableId)+'discussions/'+id(rowId)+'/';
async function get(io,state,key){return state.archive.entries.has(key)?readJson(io,state.archive,key):null;}
export async function recordSettings(io,state,tableId='main'){
  return (await get(io,state,settingsKey(tableId)))??{templateOrder:[],defaultTemplate:null,page:{}};
}
export async function getTemplate(io,state,templateId,tableId='main'){
  const template=await get(io,state,templateKey(tableId,templateId));
  if(!template||template.deleted)throw Error('Unknown template');
  return template;
}
export async function templateList(io,state,tableId='main'){
  const config=await recordSettings(io,state,tableId);
  return Promise.all(config.templateOrder.map(key=>getTemplate(io,state,key,tableId)));
}
export async function templateDefaults(io,state,request,tableId=request.tableId??'main'){
  const selected=own(request,'templateId')?request.templateId:(await recordSettings(io,state,tableId)).defaultTemplate;
  if(selected==null)return {values:{},body:''};
  const template=await getTemplate(io,state,selected,tableId);
  return {values:structuredClone(template.values),body:template.body,...(template.bindings?{bindings:structuredClone(template.bindings)}:{})};
}
async function checkBindings(io,state,table,bindings){
  object(bindings);
  for(const [key,values] of Object.entries(bindings)){
    const f=table.fields.find(f=>f.id===key);
    if(!f||f.locked||f.reverseOf||!Array.isArray(values))throw Error('Unavailable template binding: '+key);
    if(f.type==='files'){
      if(new Set(values).size!==values.length)throw Error('Duplicate template asset');
      for(const assetId of values)await readAsset(io,state,id(assetId));
    }else if(f.type==='relation'){
      for(const ref of validateRelationTargets(values,f))if(ref.kind==='internal'&&!state.archive.entries.has(graphRowName(ref.tableId,ref.rowId)))throw Error('Missing template relation target');
    }else throw Error('Unsupported template binding: '+key);
  }
}
export async function applyTemplateBindings(io,state,tableId,rowId,bindings,edits){
  if(!bindings||!Object.keys(bindings).length)return;
  const table=getTable(state.doc,tableId),key=graphRowName(tableId,rowId);
  await checkBindings(io,state,table,bindings);
  const row=edits.get(key);if(!row)throw Error('Template requires its newly created row');
  const values={...row.values},relations={};
  for(const [field,refs] of Object.entries(bindings)){
    if(own(values,field))continue;
    if(table.fields.find(f=>f.id===field).type==='files')values[field]=refs;
    else relations[field]=refs;
  }
  edits.set(key,{...row,values});await applyRelationPatch(io,state,tableId,rowId,relations,edits);
}
function checkTemplateValues(table,values,writableValue){
  object(values);
  for(const [key,value] of Object.entries(values)){
    const field=table.fields.find(f=>f.id===key);
    if(!field||field.type==='title'||!writableValue(field,value))throw Error('Invalid template value: '+key);
  }
}
function validateSchedule(value){
  if(value===null)return null;
  only(value,['rule','from','until','at']);
  const date=s=>{if(typeof s!=='string'||!/^\d{4}-\d\d-\d\d$/.test(s)||!parseCivil(s)||civilText(parseCivil(s))!==s)throw Error('Invalid local schedule date');};
  date(value.from);
  if(value.until!=null){date(value.until);if(value.until<value.from)throw Error('Invalid schedule range');}
  if(value.at!=null&&!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value.at))throw Error('Invalid local schedule time');
  const s=readSchedule({'buba-repeat':value.rule,'buba-repeat-from':value.from,'buba-repeat-at':value.at,'buba-repeat-until':value.until});
  if(!s)throw Error('Invalid calendar repeat');
  return s;
}
function civilMinute(value){
  if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(value))throw Error('Expected local YYYY-MM-DDTHH:mm');
  const parsed=parseCivil(value);
  if(!parsed||civilText(parsed)!==value)throw Error('Invalid local occurrence time');
  return parsed;
}
function occurrences(template,now){
  const schedule=template.schedule&&validateSchedule(template.schedule);
  if(!schedule)return [];
  return dueOccurrences(schedule,template.lastMade?civilMinute(template.lastMade):null,civilMinute(now),16);
}
export async function dueTemplateWork(io,state,now,tableId='main'){
  const templates=await templateList(io,state,tableId);
  return templates.filter(t=>occurrences(t,now).length).map(t=>({op:'template.materialize',tableId,templateId:t.id,now}));
}
async function templateOperation(ctx){
  const {io,state,request:r,edits,table=state.doc,tableId=r.tableId??'main',writableValue,rowName}=ctx;
  const options=await recordSettings(io,state,tableId);
  if(r.op==='template.order'){
    if(!Array.isArray(r.order)||r.order.length!==options.templateOrder.length||
      new Set(r.order).size!==r.order.length||r.order.some(k=>!options.templateOrder.includes(k)))throw Error('Invalid template order');
    edits.set(settingsKey(tableId),{...options,templateOrder:r.order});return;
  }
  if(r.op==='template.default'){
    if(r.templateId!==null)await getTemplate(io,state,r.templateId,tableId);
    edits.set(settingsKey(tableId),{...options,defaultTemplate:r.templateId});return;
  }
  const key=templateKey(tableId,r.templateId);
  const prior=await get(io,state,key);
  if(r.op==='template.add'){
    if(prior)throw Error('Template ID exists');
    if(typeof r.body!=='string')throw Error('Expected Markdown');
    checkTemplateValues(table,r.values??{},writableValue);
    if(r.bindings!=null)await checkBindings(io,state,table,r.bindings);
    if(r.schedule!=null)validateSchedule(r.schedule);
    edits.set(key,{id:r.templateId,name:label(r.name),values:r.values??{},...(r.bindings?{bindings:r.bindings}:{}),body:r.body,schedule:r.schedule??null});
    edits.set(settingsKey(tableId),{...options,templateOrder:[...options.templateOrder,r.templateId]});return;
  }
  if(!prior||prior.deleted)throw Error('Unknown template');
  if(r.op==='template.configure'){
    const patch=r.settings;only(patch,['name','body','values','bindings','schedule']);
    if(own(patch,'bindings'))await checkBindings(io,state,table,patch.bindings);
    if(own(patch,'name'))label(patch.name);
    if(own(patch,'body')&&typeof patch.body!=='string')throw Error('Expected Markdown');
    if(own(patch,'values'))checkTemplateValues(table,patch.values,writableValue);
    if(own(patch,'schedule'))validateSchedule(patch.schedule);
    edits.set(key,{...prior,...patch});return;
  }
  if(r.op==='template.remove'){
    edits.set(key,{...prior,deleted:true});
    edits.set(settingsKey(tableId),{...options,templateOrder:options.templateOrder.filter(k=>k!==r.templateId),defaultTemplate:r.templateId===options.defaultTemplate?null:options.defaultTemplate});return;
  }
  if(r.op==='template.materialize'){
    const due=occurrences(prior,r.now);
    if(!due.length)throw Error('No template occurrences due');
    checkTemplateValues(table,prior.values,writableValue);
    const title=table.fields.find(f=>f.type==='title');
    if(!title||title.locked)throw Error('Title unavailable');
    const initialStatuses=defaultsForFields(table.fields.filter(field=>field.type==='status'));
    for(const at of due){
      const occurrence=civilText(at),rowId=occurrenceRowId(prior.id,at),target=rowName(rowId);
      const existing=await get(io,state,target);
      if(existing){
        if(existing.occurrence?.templateId!==prior.id||existing.occurrence?.at!==occurrence)throw Error('Occurrence ID occupied');
      }else{
        const now=ctx.now??new Date().toISOString();
        const values={...initialStatuses,...prior.values,[title.id]:prior.name};
        edits.set(target,{id:rowId,uid:await ctx.allocateUid(),createdAt:now,editedAt:now,values,body:prior.body,occurrence:{templateId:prior.id,at:occurrence}});
        await applyTemplateBindings(io,state,tableId,rowId,prior.bindings,edits);
      }
    }
    edits.set(key,{...prior,lastMade:civilText(due.at(-1))});return;
  }
  throw Error('Unknown template operation');
}

export async function readDiscussion(io,state,rowId,tableId='main',{includeDeleted=false}={}){
  const prefix=commentPrefix(tableId,rowId);
  const list=[];
  for(const name of state.archive.entries.keys()){
    if(name.startsWith(prefix)&&name.endsWith('.json')){
      const message=await readJson(io,state.archive,name);
      if(name!==prefix+id(message.id)+'.json')throw Error('Invalid message identity');
      if(includeDeleted||!message.deleted)list.push(message);
    }
  }
  return list.sort((a,b)=>Date.parse(a.at)-Date.parse(b.at)||(a.id<b.id?-1:a.id>b.id?1:0));
}
function authorFor(r){
  const a=object(r.author);id(a.id);id(a.device);
  if(!['agent','person'].includes(a.kind))throw Error('Unknown author kind');
  if(a.name!=null)label(a.name);
  if(a.role!=null)label(a.role);
  return {id:a.id,device:a.device,kind:a.kind,...(a.name?{name:a.name}:{}),...(a.role?{role:a.role}:{})};
}
function time(value){if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT.*Z$/.test(value)||!Number.isFinite(Date.parse(value)))throw Error('Invalid UTC timestamp');return value;}
function filesFor(files,state){
  if(!Array.isArray(files)||files.length>32||new Set(files).size!==files.length)throw Error('Invalid attachment list');
  for(const name of files)if(typeof name!=='string'||!name.startsWith('attachments/')||!state.archive.entries.has(name))throw Error('Unknown attachment');
  return files;
}
async function commentOperation({io,state,request:r,edits,readRow,tableId=r.tableId??'main'}){
  const row=await readRow(r.rowId);
  if(row.locked)throw Error('Row locked');
  const prefix=commentPrefix(tableId,r.rowId),key=prefix+id(r.commentId)+'.json';
  const existing=await get(io,state,key),author=authorFor(r),at=time(r.at);
  if(r.op==='comment.add'||r.op==='comment.import'){
    if(existing)throw Error('Comment ID exists');
    const files=filesFor(r.files??[],state);
    const text=typeof r.text==='string'?r.text.trim():null;
    if(text===null||text.length>50000||(!text&&!files.length))throw Error('Expected comment text or attachments');
    const comment={id:r.commentId,at,text,device:author.device,...(author.kind==='agent'?{by:'agent'}:{}),person:author.id,author,files};
    if(r.op==='comment.import'){
      const source=readCommentSource(r.source);
      if(!source)throw Error('Invalid historical source');
      delete comment.person;delete comment.author;delete comment.by;
      comment.source=source;comment.at=source.originalAt;
      if(source.resolvedAt&&!r.threadId)comment.done=true;
    }else if(author.role)comment.role=author.role;
    if(r.threadId){
      const parent=await get(io,state,prefix+id(r.threadId)+'.json');
      if(!parent||parent.deleted||parent.thread||(parent.done&&r.op!=='comment.import'))throw Error('Thread is unavailable for replies');
      comment.thread=parent.id;
    }
    if(r.quote!=null){
      if(r.threadId)throw Error('Only a discussion root can quote a passage');
      comment.quote=label(r.quote,12000);
    }
    edits.set(key,comment);return;
  }
  if(!existing||existing.deleted&&r.op!=='comment.restore')throw Error('Unknown comment');
  const next={...existing};
  if(r.op==='comment.resolve'){
    if(existing.thread||typeof r.done!=='boolean')throw Error('Expected discussion root and boolean state');
    if(r.done){next.done=true;next.doneBy=author.id;}else{delete next.done;delete next.doneBy;}
  }else if(r.op==='comment.react'){
    const emoji=label(r.emoji,32);if(typeof r.on!=='boolean')throw Error('Expected reaction state');
    const reactions=(existing.reactions??[]).filter(x=>x.emoji!==emoji||x.person!==author.id);
    if(r.on)reactions.push({emoji,person:author.id});
    next.reactions=reactions;
  }else{
    if(existing.source||existing.provenanceUnknown||author.id!==existing.author?.id||author.kind!==existing.author?.kind)throw Error('Comment author mismatch or historical comment');
    if(r.op==='comment.edit'){
      const text=label(r.text,50000);next.text=text;next.edited=at;next.replaces=existing.versionId??('original:'+existing.id);next.versionId=r.operationId;
    }else if(r.op==='comment.files'){next.files=filesFor(r.files,state);}
    else if(r.op==='comment.remove'){next.deleted=true;}
    else if(r.op==='comment.restore'){
      if(!existing.deleted)throw Error('Comment already visible');
      delete next.deleted;
    }else throw Error('Unknown comment operation');
  }
  edits.set(key,next);
}

export async function applyRecordOperation(ctx){
  const {io,state,request:r,edits,table=state.doc,tableId=r.tableId??'main'}=ctx;
  if((r.op.startsWith('template.')||r.op.startsWith('comment.')||r.op==='page.configure')&&(state.readOnly||table.locked))throw Error('Table is read-only');
  if(r.op.startsWith('reminder.'))await changeReminder(ctx);
  else if(r.op.startsWith('template.'))await templateOperation(ctx);
  else if(r.op.startsWith('comment.'))await commentOperation(ctx);
  else if(r.op==='page.configure'){
    const settings=await recordSettings(io,state,tableId);
    const patch=r.settings;
    only(patch,['heading','hidden','order','groups','pinnedLayout','pinnedLabels','pinnedTagDisplay','propsCollapsed','history','discussion','propIcons','fullWidth','structure','tabs','openIn']);
    const keys=new Set(table.fields.map(f=>f.id));
    function props(values){if(!Array.isArray(values)||new Set(values).size!==values.length||values.some(v=>!keys.has(v)))throw Error('Unknown or duplicate page property');}
    for(const k of ['heading','hidden','order'])if(own(patch,k))props(patch[k]);
    for(const k of ['propsCollapsed','history','discussion','propIcons','fullWidth'])if(own(patch,k)&&typeof patch[k]!=='boolean')throw Error('Invalid page switch');
    for(const [k,allowed] of [['pinnedLayout',['row','wrap']],['pinnedLabels',['shown','hidden']],['pinnedTagDisplay',['grouped','individual']]])
      if(own(patch,k)&&!allowed.includes(patch[k]))throw Error('Invalid pinned field setting');
    if(own(patch,'openIn')&&!['center','page'].includes(patch.openIn))throw Error('Invalid record open mode');
    if(own(patch,'structure')&&!['simple','tabbed'].includes(patch.structure))throw Error('Invalid page structure');
    let tabs;
    if(own(patch,'tabs')){
      if(!Array.isArray(patch.tabs)||patch.tabs.length>20||new Set(patch.tabs.map(t=>t.id)).size!==patch.tabs.length||patch.tabs.filter(t=>t.kind==='content'&&t.id==='content').length!==1)throw Error('Invalid page tabs');
      const previousTabs=settings.page?.tabs??[];
      tabs=patch.tabs.map(t=>{
        if(t.kind==='content'){only(t,['id','kind']);if(t.id!=='content')throw Error('Invalid content tab');return t;}
        only(t,['id','kind','base','key','name','view']);id(t.id);
        if(t.kind!=='base'||t.id==='content')throw Error('Invalid related records tab');
        const source=getTable(state.doc,t.base),field=source.fields.find(f=>f.id===t.key);
        if(field?.type!=='relation'||field.reverseOf||field.target!==tableId)throw Error('Invalid related table binding');
        if(t.name!=null)label(t.name,100);
        const previous=previousTabs.find(tab=>tab.id===t.id&&tab.base===t.base&&tab.key===t.key)?.view;
        if(t.view)validateView(source,t.view,{acceptBoardSize:true});
        const unchanged=sameViewSettings(source,previous,t.view);
        if(previous?.locked===true&&!unchanged&&!sameViewSettings(source,{...previous,locked:false},t.view))throw Error('View locked');
        if(!t.view)return t;
        return {...t,view:unchanged?previous:normalizeLegacyCardsView(source,t.view)};
      });
    }
    if(own(patch,'groups')){
      if(!Array.isArray(patch.groups)||patch.groups.length>30||new Set(patch.groups.map(g=>g.id)).size!==patch.groups.length)throw Error('Invalid page groups');
      props(patch.groups.flatMap(g=>{id(g.id);label(g.name);if(g.collapsed!==undefined&&typeof g.collapsed!=='boolean')throw Error('Invalid group state');props(g.props);return g.props;}));
    }
    edits.set(settingsKey(tableId),{...settings,page:{...settings.page,...patch,...(tabs&&{tabs})}});
  }else return false;
  return true;
}
export async function relatedTabRows(io,state,tableId,rowId,tab){
  return incomingRowIds(io,state,tableId,rowId,tab.base,tab.key);
}
export function placeRecordFields(page,fields){
  const layout=parseLayout(page);
  layout.tabs=layout.tabs.map(t=>{const raw=page?.tabs?.find(raw=>raw.id===t.id);return raw?.view?{...t,view:raw.view}:t;});
  return {layout,...placeProps(layout,fields.filter(f=>f.type!=='title').map(f=>f.id))};
}
