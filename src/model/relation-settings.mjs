import {readJson} from '../storage/zip-store.mjs';
import {RELATION_ARCHIVE_FEATURE,VIEW_SETTINGS_FEATURE,requireFeature} from './features.mjs';
import {compileFormula} from './formula.mjs';
import {getTable,graphRowIds,listTables,readGraphRow,replaceTable,validateRelationTargets} from './graph.mjs';
import {recordSettings,templateList} from './record-operations.mjs';
import {validateView} from './table-view.mjs';
import {insertViewField} from './view-operations.mjs';
import {validateFieldDefinition} from './field-values.mjs';

const placementLists=['columns','phoneColumns','relationCountProps'];
const placementMaps=['widths','listWidths','propertyLabels'];
const placementFlags=['fallback','frozen','listPin'];
const pickerSettings=['pickerProps','pickerFilter','pickerGroup','pickerSort','pickerDescending'];
const own=(object,key)=>Object.hasOwn(object??{},key);

function refuse(code,message,details={}){
  throw Object.assign(Error(message),{code,details});
}

function unlocked(table,field){
  if(table.locked||field?.locked)refuse('relation-locked','Таблица или поле связи заблокированы.',{tableId:table.id,fieldId:field?.id});
}

function setField(doc,table,field,views=table.views){
  return replaceTable(doc,table.id,{...table,views,fields:table.fields.map(f=>f.id===field.id?field:f)});
}

export function validRelationArchive(archive){
  if(archive?.version!==1||!Array.isArray(archive.positions)||Object.keys(archive).some(key=>!['version','positions'].includes(key)))return false;
  const positions=archive.positions;
  return positions.every(p=>typeof p?.viewId==='string'&&
    Object.keys(p).every(key=>key==='viewId'||placementLists.includes(key)||placementMaps.includes(key)||placementFlags.includes(key))&&
    placementLists.every(key=>p[key]===undefined||Number.isSafeInteger(p[key])&&p[key]>=0)&&
    placementFlags.every(key=>p[key]===undefined||p[key]===true))&&
    new Set(positions.map(p=>p.viewId)).size===positions.length;
}

// The reverse index belongs to the forward field. Only the other side's presentation changes here.
function archiveReverse(doc,table,field){
  unlocked(table,field);
  const positions=[];
  const views=table.views.map(view=>{
    const saved={viewId:view.id},next={...view};
    for(const key of placementLists){
      const index=view[key]?.indexOf(field.id)??-1;
      if(index<0)continue;
      saved[key]=index;
      next[key]=view[key].filter(id=>id!==field.id);
    }
    if(saved.columns!==undefined&&saved.columns<(view.frozen??0)){
      saved.frozen=true;
      next.frozen=view.frozen-1;
    }
    if(saved.columns!==undefined&&!next.columns.length){
      saved.fallback=true;
      next.columns=[table.fields.find(f=>f.type==='title').id];
    }
    for(const key of placementMaps){
      if(!own(view[key],field.id))continue;
      saved[key]=view[key][field.id];
      next[key]={...view[key]};
      delete next[key][field.id];
    }
    if(view.listPin===field.id){saved.listPin=true;delete next.listPin;}
    if(Object.keys(saved).length===1)return view;
    if(view.locked)refuse('relation-locked','Вид обратной связи заблокирован.',{tableId:table.id,viewId:view.id});
    validateView(table,next);
    positions.push(saved);
    return next;
  });
  return requireFeature(setField(doc,table,{...field,portableArchive:{version:1,positions}},views),RELATION_ARCHIVE_FEATURE);
}

function restoreReverse(doc,table,field){
  unlocked(table,field);
  const title=table.fields.find(f=>f.type==='title').id;
  const views=table.views.map(view=>{
    const saved=field.portableArchive.positions.find(p=>p.viewId===view.id);
    if(!saved)return view;
    if(view.locked)refuse('relation-locked','Вид обратной связи заблокирован.',{tableId:table.id,viewId:view.id});
    const next={...view};
    for(const key of placementLists){
      if(saved[key]===undefined||view[key]?.includes(field.id))continue;
      const fallback=key==='columns'&&saved.fallback&&view.columns.length===1&&view.columns[0]===title;
      const columns=fallback?[]:[...(view[key]??[])];
      const at=Math.min(saved[key],columns.length);
      columns.splice(at,0,field.id);
      next[key]=columns;
      if(key==='columns'&&saved.frozen&&at<=(view.frozen??0))next.frozen=Math.min(columns.length,(view.frozen??0)+1);
    }
    for(const key of placementMaps)if(own(saved,key)&&!own(view[key],field.id))next[key]={...view[key],[field.id]:saved[key]};
    if(saved.listPin&&!own(view,'listPin'))next.listPin=field.id;
    validateView(table,next);
    return next;
  });
  const restored={...field};
  delete restored.portableArchive;
  return setField(doc,table,restored,views);
}

function reverseFor(table,owner,field){
  const matches=table.fields.filter(f=>f.type==='relation'&&f.target===owner.id&&f.reverseOf===field.id);
  if(matches.length>1)refuse('relation-reverse-ambiguous','Найдено несколько обратных полей одной связи.',{tableId:table.id,fieldId:field.id});
  return matches[0];
}

function addReverse(doc,table,owner,field,request){
  unlocked(table);
  const supplied=request.reverseField;
  const name=owner.id===table.id?'Ссылаются через «'+(field.label??field.prop.slice(5))+'»':owner.title;
  let label=name.slice(0,250);
  for(let n=2;table.fields.some(f=>f.prop==='note.'+label);n++)label=name.slice(0,240)+' '+n;
  if(supplied&&table.fields.some(f=>f.id===supplied.id))refuse('relation-invalid-settings','Поле с таким идентификатором уже есть в таблице.');
  const created={id:supplied?.id??crypto.randomUUID(),prop:supplied?.prop??'note.'+label,label:supplied?.label??label,
    type:'relation',target:owner.id,reverseOf:field.id};
  validateFieldDefinition(created,table.fields);
  const viewId=request.reverseViewId??table.views[0]?.id;
  if(table.views.find(view=>view.id===viewId)?.locked)refuse('relation-locked','Вид обратной связи заблокирован.',{tableId:table.id,viewId});
  const updated=insertViewField({...table,fields:[...table.fields,created]},
    {viewId,columnScope:request.reverseColumnScope},created.id);
  if(request.reverseColumnScope==='phone')doc=requireFeature(doc,VIEW_SETTINGS_FEATURE);
  return replaceTable(doc,table.id,updated);
}

async function checkStoredRefs(io,state,table,field,maximum){
  const code=maximum===0?'relation-target-in-use':'relation-limit-in-use';
  const reason=maximum===0?'Сначала уберите существующие связи со старой таблицей.':'В поле есть записи или шаблоны с несколькими связями.';
  function check(value,details){
    if(value==null)return;
    let refs;
    try{refs=validateRelationTargets(value,field);}catch{
      refuse('relation-invalid-data','Не удалось проверить сохранённое значение связи.',{tableId:table.id,fieldId:field.id,...details});
    }
    if(refs.length>maximum)refuse(code,reason,{tableId:table.id,fieldId:field.id,...details});
  }
  for(const rowId of graphRowIds(state,table.id)){
    const {values}=await readGraphRow(io,state,table.id,rowId);
    if(own(values,field.id))check(values[field.id],{rowId});
  }
  for(const template of await templateList(io,state,table.id)){
    for(const values of [template.bindings,template.values])if(own(values,field.id))check(values[field.id],{templateId:template.id});
  }
  if(field.default!=null&&(Array.isArray(field.default)?field.default.length:1)>maximum)refuse(code,reason,{tableId:table.id,fieldId:field.id,default:true});
}

async function checkRetarget(io,state,table,field){
  const names=new Set([field.id,field.prop,field.prop.slice(5)]);
  function reject(details){
    refuse('relation-dependency','Сначала измените настройку, которая использует текущую связь.',{tableId:table.id,fieldId:field.id,...details});
  }
  function usesRule(node){
    if(node?.kind==='group')return node.items.some(usesRule);
    if(node?.kind==='rule')return names.has(node.prop)&&!['isEmpty','isNotEmpty'].includes(node.op);
    if(node?.kind!=='raw')return false;
    try{return compileFormula(node.data).references.some(r=>r.space!=='file'&&(names.has(r.key)||names.has(r.space+'.'+r.key)));}
    catch{return true;}
  }
  function usesView(view){
    const prefs=view?.groupPrefs?.[field.id];
    return view?.parentField===field.id||usesRule(view?.filterTree)||view?.filter?.some(rule=>rule.field===field.id&&rule.value!=null)||
      view?.colorRules?.some(rule=>names.has(rule.prop)&&rule.value!=null)||[prefs?.order,prefs?.hidden,prefs?.collapsed].some(keys=>keys?.length);
  }
  if(usesRule(table.filterTree))reject({kind:'table-filter'});
  if(table.subitems===field.id)reject({kind:'hierarchy'});
  for(const view of table.views)if(usesView(view))reject({kind:'view',viewId:view.id});
  for(const f of table.fields)if(f.type==='rollup'&&f.rollup?.relation===field.id)reject({kind:'rollup',dependentId:f.id});
  for(const other of listTables(state.doc)){
    const {page}=await recordSettings(io,state,other.id);
    for(const tab of page?.tabs??[])if(tab.base===table.id&&(tab.key===field.id||usesView(tab.view)))reject({kind:'record-tab',dependentTableId:other.id,tabId:tab.id});
    for(const f of other.fields)if(f.type==='relation'&&f.target===table.id&&f.pickerFilter?.some(rule=>names.has(rule.prop)&&rule.value!=null))
      reject({kind:'picker-filter',dependentTableId:other.id,dependentId:f.id});
  }
  for(const key of state.archive.entries.keys()){
    if(!key.startsWith('graph/back/'))continue;
    const parts=key.split('/');
    if(parts.length!==7||parts[4]!==table.id||parts[5]!==field.id)continue;
    const links=await readJson(io,state.archive,key);
    if(!Array.isArray(links)||links.length)refuse('relation-index-in-use','Обратный индекс содержит связи со старой таблицей.',{tableId:table.id,fieldId:field.id});
  }
}

export async function configureRelation(io,state,request,doc,table,field){
  const settings=request.settings,keys=Object.keys(settings??{}),setting=keys[0];
  if(!settings||typeof settings!=='object'||Array.isArray(settings)||keys.length!==1||!['target','limit','twoWay'].includes(setting)||
    field.type!=='relation'||field.portableArchive||field.milestone)refuse('relation-invalid-settings','Недоступная настройка поля связи.');
  unlocked(table,field);
  if(field.reverseOf){
    if(setting==='target')refuse('relation-invalid-settings','Цель меняется в исходном поле связи.');
    const owner=getTable(doc,field.target);
    const forward=owner.fields.find(f=>f.id===field.reverseOf&&f.type==='relation'&&f.target===table.id&&!f.reverseOf);
    if(!forward)refuse('relation-invalid-settings','Исходное поле связи недоступно.');
    field=forward;
    table=owner;
    unlocked(table,field);
  }
  if(setting==='limit'){
    const {limit}=settings;
    if(!['one','many'].includes(limit))refuse('relation-invalid-settings','Недопустимый предел числа связей.');
    if(limit===(field.limit??'many'))return doc;
    if(limit==='one')await checkStoredRefs(io,state,table,field,1);
    else if(table.subitems===field.id||table.views.some(v=>v.parentField===field.id))refuse('relation-dependency','Поле подзаписей требует одиночную связь.',{tableId:table.id,fieldId:field.id,kind:'hierarchy'});
    const updated={...field};
    if(limit==='one')updated.limit='one';else delete updated.limit;
    return setField(doc,table,updated);
  }
  const target=getTable(doc,field.target),reverse=reverseFor(target,table,field);
  if(setting==='twoWay'){
    if(typeof settings.twoWay!=='boolean')refuse('relation-invalid-settings','Недопустимый режим двусторонней связи.');
    if(!reverse)return settings.twoWay?addReverse(doc,target,table,field,request):doc;
    if(settings.twoWay===!reverse.portableArchive)return doc;
    return settings.twoWay?restoreReverse(doc,target,reverse):archiveReverse(doc,target,reverse);
  }
  const replacement=listTables(doc).find(t=>t.id===settings.target);
  if(!replacement)refuse('relation-invalid-settings','Таблица назначения отсутствует в этой базе.');
  if(replacement.id===target.id)return doc;
  await checkStoredRefs(io,state,table,field,0);
  await checkRetarget(io,state,table,field);
  if(reverse&&!reverse.portableArchive)doc=archiveReverse(doc,target,reverse);
  const changed={...field,target:replacement.id};
  for(const key of pickerSettings)delete changed[key];
  return setField(doc,getTable(doc,table.id),changed);
}
