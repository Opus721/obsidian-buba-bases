import {defaultsForView,effectiveView,validateFilterTree,validateView} from './table-view.mjs';
import {usesExtendedView} from './view-config.mjs';
import {requiresRowBacklinks} from './row-file.mjs';
import {emptyZip,openZip,readJson,encodeJsonCommit} from '../storage/zip-store.mjs';
import {validateFieldDefinition,applyFieldChange,defaultsForFields,writableFieldValue} from './field-values.mjs';

import {getTable,listTables,replaceTable,graphRowName,graphRowIds,readGraphRow,applyGraphRequest,validateGraphDocument,duplicateGraphRow,validateGraphCalculations,applyRelationPatch,attachRowRelationDefaults} from './graph.mjs';
import {applyRecordOperation,templateDefaults,templateList,applyTemplateBindings} from './record-operations.mjs';
import {editAttachmentLinks} from '../storage/attachment-import.mjs';
import {validateAttachmentLimit} from './attachment-limits.mjs';
import {changeViews,insertViewField,VIEW_FEATURE} from './view-operations.mjs';
import {unsupported,requireFeature,VIEW_SETTINGS_FEATURE,ROW_BACKLINKS_FEATURE,TABLE_SUBITEMS_FEATURE} from './features.mjs';
import {applyBulkOperation} from './bulk.mjs';
import {applyFieldLifecycle,FIELD_LIFECYCLE} from './field-lifecycle.mjs';
import {changeOption} from './option-settings.mjs';
import {allocateUid,ensureTableUids} from './row-identity.mjs';
import {validateParentField,positionNewRow,reorderRows,BOARD_SUBITEMS_FEATURE} from './hierarchy.mjs';
import {applyCsvImport,CSV_FEATURE} from '../storage/portable-exchange-csv.mjs';
import {attributeChangedRows,stageActor,applyPeopleOperation,PEOPLE_FEATURE} from './people.mjs';
import {buildUndo} from './undo.mjs';
import {inspectSchema} from './schema.mjs';
import {configureBase,recordIconValue} from './base-settings.mjs';
import {changeBaseLock,requireBaseWrite,STRUCTURE_LOCK_FEATURE} from './base-lock.mjs';
import {changeTableSubitems,managesSubitems,subitemsMetadataValid} from './subitems-settings.mjs';
import {hasRawFilter,RAW_FILTER_FEATURE} from './raw-filter.mjs';
const META='manifest.json';
const ID=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
function validId(id){if(typeof id!=='string'||!ID.test(id))throw Error('Invalid identifier');return id;}
export function createDocument(title,id=crypto.randomUUID(),language='ru'){
  if(typeof title!=='string'||!title.trim())throw Error('A title is required');
  const labels=language==='ru'
    ?{title:'Название',number:'Число',text:'Текст',table:'Таблица'}
    :{title:'Title',number:'Number',text:'Text',table:'Table'};
  const doc={format:'buba-bases',version:1,required:[],id:validId(id),title,revision:0,head:crypto.randomUUID(),parent:null,
    fields:[{id:'title',prop:'note.title',type:'title',label:labels.title},{id:'amount',prop:'note.amount',type:'number',label:labels.number},{id:'text',prop:'note.text',type:'text',label:labels.text}],
    views:[{id:'table',type:'table',name:labels.table,columns:['title','amount','text']}],locked:false};
  return encodeJsonCommit(emptyZip(),new Map([[META,doc]]));
}
export function formatCompatibility(doc){
  if(doc?.format!=='buba-bases'||!Number.isSafeInteger(doc.version)||doc.version<1)throw Error('Некорректный формат манифеста');
  if(doc.version!==1)return 'unknown-version';
  if(!Array.isArray(doc.required)||doc.required.some(key=>typeof key!=='string'))throw Error('Некорректный список обязательных возможностей');
  return unsupported(doc.required)?'unknown-feature':'supported-v1';
}
export function requireInterpretableDocument(state){
  if(state.opaque)throw Error('Обновите Buba Bases, чтобы открыть этот формат или обязательные возможности ('+state.opaque+').');
  return state;
}
export function unmarkedSettings(doc){
  return Object.hasOwn(doc,'structureLocked')&&(!doc.required.includes(STRUCTURE_LOCK_FEATURE)||typeof doc.structureLocked!=='boolean')||
    listTables(doc).some(table=>(!doc.required.includes(VIEW_SETTINGS_FEATURE)&&(table.filterTree||table.views.some(usesExtendedView)))||
    (managesSubitems(table)&&(!doc.required.includes(TABLE_SUBITEMS_FEATURE)||!subitemsMetadataValid(table)))||
    (!doc.required.includes(ROW_BACKLINKS_FEATURE)&&requiresRowBacklinks(table.fields)));
}
export async function openDocument(io,options){
  const archive=await openZip(io,options);
  const doc=await readJson(io,archive,META);
  if(doc?.format!=='buba-bases'||typeof doc.id!=='string'||!ID.test(doc.id)||!Number.isSafeInteger(doc.revision)||doc.revision<0||typeof doc.head!=='string'||!ID.test(doc.head))
    throw Error('Invalid Buba Bases manifest');
  const status=formatCompatibility(doc);
  if(status!=='supported-v1'){
    const {format,version,id,head,revision}=doc;
    const required=Array.isArray(doc.required)?doc.required.filter(key=>typeof key==='string'):[];
    return {archive,doc:{format,version,id,head,revision,required},opaque:status,readOnly:true};
  }
  const schema=inspectSchema(doc.fields);
  const graphReadOnly=validateGraphDocument(doc).readOnly;
  const hardReadOnly=graphReadOnly||unmarkedSettings(doc)||schema.unreadable.length>0||archive.size!==archive.committedSize;
  return {archive,doc,schema,hardReadOnly,readOnly:hardReadOnly||doc.locked===true};
}
export function rowIds(state,tableId){return graphRowIds(requireInterpretableDocument(state),tableId);}
export async function readRow(io,state,id,tableId='main'){return readGraphRow(io,requireInterpretableDocument(state),tableId,id);}
const fieldSettings=new Set(['label','icon','description','format','decimals','options','optionSets','default','expression','fileProperty','many','showAs','max','color','prefix','suffix','locked','showLabel','display','people','dateFormat','timeFormat','highlightNearDates','end','dateField','relationDisplay','pickerProps','pickerFilter','pickerSort','pickerDescending','pickerGroup','percentStyle','openOnly']);
function fieldPatch(table,request){
  const old=table.fields.find(f=>f.id===request.fieldId);
  const settings=request.op==='field.rename'?{label:request.label}:(request.settings??{}),clear=request.clear??[];
  if(!old||old.portableArchive||!settings||typeof settings!=='object'||Array.isArray(settings)||Object.keys(settings).some(k=>!fieldSettings.has(k))||
    !Array.isArray(clear)||new Set(clear).size!==clear.length||clear.some(k=>!fieldSettings.has(k)||Object.hasOwn(settings,k))||
    (!Object.keys(settings).length&&!clear.length))throw Error('Unsupported field setting');
  if(old.locked&&!(Object.keys(settings).length===1&&settings.locked===false&&!clear.length))throw Error('Field locked');
  const field={...old,...settings};
  for(const key of clear)delete field[key];
  return {field,touched:new Set([...Object.keys(settings),...clear])};
}
async function validateFieldPatch(io,state,table,field,touched){
  validateFieldDefinition(field,table.fields);
  const dataChanged=['options','optionSets','many'].some(key=>touched.has(key));
  if(dataChanged||touched.has('default')){
    const check=value=>{
      if(value!=null&&!writableFieldValue({...field,locked:false},value))throw Error('Existing value is incompatible with new field settings');
    };
    if(['select','status','multi'].includes(field.type)&&field.default!=null)check(field.type==='multi'&&!Array.isArray(field.default)?[field.default]:field.default);
    if(dataChanged){
      for(const id of rowIds(state,table.id))check((await readGraphRow(io,state,table.id,id)).values[field.id]);
      for(const template of await templateList(io,state,table.id))check(template.values?.[field.id]);
    }
  }
}
async function configureField(io,state,table,request){
  const {field,touched}=fieldPatch(table,request);
  await validateFieldPatch(io,state,table,field,touched);
  return table.fields.map(f=>f.id===field.id?field:f);
}
function addLocalField(table,field,{validate=true}={}){
  if(!field||['title','relation','rollup'].includes(field.type)||table.fields.some(f=>f.id===field.id||f.prop===field.prop))throw Error('Invalid or duplicate field');
  if(validate)validateFieldDefinition(field,table.fields);
  const added=field.type==='status'&&field.showLabel===undefined?{...field,showLabel:true}:field;
  return [...table.fields,added];
}
async function stageViewFields(io,state,table,changes){
  if(!Array.isArray(changes)||!changes.length||changes.length>25)throw Error('Invalid view field changes');
  const staged=new Map();
  for(const change of changes){
    let patch;
    if(change?.op==='field.add'&&['file','formula','text','number','checkbox','date','tags','url','email','phone'].includes(change.field?.type)){
      table={...table,fields:addLocalField(table,change.field,{validate:false})};
      patch={field:change.field,touched:new Set()};
    }else if(change?.op==='field.configure'){
      patch=fieldPatch(table,change);
      table={...table,fields:table.fields.map(field=>field.id===patch.field.id?patch.field:field)};
    }else throw Error('Unsupported view field change');
    if(staged.has(patch.field.id))throw Error('Duplicate staged field change');
    staged.set(patch.field.id,patch);
  }
  for(const {field,touched} of staged.values())await validateFieldPatch(io,state,table,field,touched);
  return table;
}
export async function prepareChange(io,state,request){
  requireInterpretableDocument(state);
  requireBaseWrite(state,request);
  const {doc}=state;
  if(request.documentId!==doc.id||request.expectedHead!==doc.head)throw Error('Document revision conflict');
  validId(request.operationId);
  const receipt='history/'+request.operationId+'.json';
  if(state.archive.entries.has(receipt))throw Error('Operation ID already exists');
  const edits=new Map();
  const actor=await stageActor(io,state,request,edits);
  let next={...doc,revision:doc.revision+1};
  if(!Number.isSafeInteger(next.revision))throw Error('Invalid revision');
  if(request.op==='history.undo'||request.op==='history.redo'){
    const undo=await buildUndo(io,state,request);
    return encodeRevision(state,request,receipt,undo.next,edits,undo.entries,actor);
  }
  if(request.op==='base.setLocked'){
    const configured=changeBaseLock(next,request.locked);
    if(!configured)return null;
    delete configured.undoCursor;
    return encodeRevision(state,request,receipt,
      configured.structureLocked===true?requireFeature(configured,STRUCTURE_LOCK_FEATURE):configured,edits,state.archive.entries,actor);
  }
  if(request.op==='base.configure'){
    const configured=configureBase(next,request.settings);
    if(!configured)return null;
    delete configured.undoCursor;
    return encodeRevision(state,request,receipt,configured,edits,state.archive.entries,actor);
  }
  const graph=await applyGraphRequest(io,state,request,next,edits);
  if(graph){
    next=graph;
    if(request.columnScope==='phone'&&listTables(next).some(table=>table.views.some(usesExtendedView)))next=requireFeature(next,VIEW_SETTINGS_FEATURE);
  }
  else{
    const tableId=request.tableId??'main',table=getTable(doc,tableId),now=new Date().toISOString();
    if(table.locked)throw Error('Table locked');
    const rowName=id=>graphRowName(tableId,id),fetchRow=id=>readRow(io,state,id,tableId);
    const feature=name=>{next=requireFeature(next,name);};
    const updateTable=patch=>{next=replaceTable(next,tableId,{...table,...patch});};
    const assignUid=async()=>{const result=await allocateUid(io,state,tableId,next);next=result.next;return result.uid;};
    const ctx={io,state,request,edits,next,table,tableId,readRow:fetchRow,rowName,writableValue:writableFieldValue,now,allocateUid:assignUid};
    const bulk=await applyBulkOperation(ctx);
    const lifecycle=await applyFieldLifecycle(io,state,request,next,edits);
    if(await reorderRows(ctx)){
      if(request.rows!==undefined){
        const moved=new Set(request.rowIds),patches=request.rows;
        if(!Array.isArray(patches)||!patches.length||patches.some(row=>!moved.has(row?.rowId))||
            new Set(patches.map(row=>row.rowId)).size!==patches.length)throw Error('Patch rows must be distinct moved rows');
        if(request.rankChanges!==undefined&&request.newOptions!==undefined)throw Error('A row drop cannot create field options');
        next=await applyBulkOperation({...ctx,request:{...request,op:'rows.patch'}});
      }
      feature(VIEW_FEATURE);
    }
    else if(await applyPeopleOperation(io,state,request,edits))feature(PEOPLE_FEATURE);
    else if(bulk)next=bulk;
    else if(lifecycle)next=requireFeature(lifecycle,FIELD_LIFECYCLE);
    else if(await applyRecordOperation(ctx)){
      feature('portable-records-v1');
      if(request.op==='page.configure'&&request.settings.tabs?.some(tab=>hasRawFilter(tab.view?.filterTree)))feature(RAW_FILTER_FEATURE);
      if(request.op==='page.configure'&&request.settings.tabs?.some(tab=>['card','flat'].includes(tab.view?.boardSubItems)))feature(BOARD_SUBITEMS_FEATURE);
      if(request.op==='page.configure'&&request.settings.tabs?.some(tab=>usesExtendedView(tab.view)))feature(VIEW_SETTINGS_FEATURE);
    }
    else if(request.op.startsWith('view.')){
      const parentField=request.view?.parentField??request.settings?.parentField;
      if(parentField)await validateParentField(io,state,table,parentField);
      let owner=table;
      if(request.fieldChanges!==undefined){
        if(request.op!=='view.configure'||table.views.find(view=>view.id===request.viewId)?.locked)throw Error('View fields cannot change');
        owner=await stageViewFields(io,state,table,request.fieldChanges);
        feature('portable-fields-v1');
      }
      const changesBaseFilter=Object.hasOwn(request,'baseFilterTree');
      if(changesBaseFilter){
        if(request.op!=='view.configure'||table.views.find(view=>view.id===request.viewId)?.locked)
          throw Error('Base filter cannot change through a locked or unavailable view');
        if(request.baseFilterTree!==null)validateFilterTree(owner.fields,request.baseFilterTree);
        feature(VIEW_SETTINGS_FEATURE);
      }
      const views=changeViews(owner,request);
      updateTable({views,fields:owner.fields,...changesBaseFilter&&{filterTree:request.baseFilterTree}});
      feature(VIEW_FEATURE);
      if(owner!==table)validateGraphCalculations(next);
      if(views.some(view=>hasRawFilter(view.filterTree))||(changesBaseFilter&&hasRawFilter(request.baseFilterTree)))
        feature(RAW_FILTER_FEATURE);
      if(views.some(view=>['card','flat'].includes(view.boardSubItems)))feature(BOARD_SUBITEMS_FEATURE);
      if(views.some(usesExtendedView))feature(VIEW_SETTINGS_FEATURE);
    }else switch(request.op){
      case 'table.subitems.set':case 'table.subitems.mode':{
        next=await changeTableSubitems(ctx);
        if(!next)return null;
        feature(TABLE_SUBITEMS_FEATURE);
        if(getTable(next,tableId).views.some(usesExtendedView))feature(VIEW_SETTINGS_FEATURE);
        break;
      }
      case 'table.configure':{
        const settings=request.settings;
        if(!settings||typeof settings!=='object'||Array.isArray(settings)||!Object.keys(settings).length||
          Object.keys(settings).some(key=>!['filterTree','rowIcons'].includes(key)))throw Error('Invalid table settings');
        if(Object.hasOwn(settings,'filterTree')&&settings.filterTree!==null)validateFilterTree(table.fields,settings.filterTree);
        if(Object.hasOwn(settings,'rowIcons')&&typeof settings.rowIcons!=='boolean')throw Error('Invalid row icon setting');
        updateTable(settings);feature(VIEW_SETTINGS_FEATURE);
        if(hasRawFilter(settings.filterTree))feature(RAW_FILTER_FEATURE);
        break;
      }
      case 'csv.import':next=(await applyCsvImport({...ctx,next})).next;feature(CSV_FEATURE);break;
      case 'field.add':{
        const {field}=request,fields=addLocalField(table,field);
        const updated=insertViewField({...table,fields},request,field.id);
        updateTable(updated);if(field.type==='uid')next=await ensureTableUids(io,state,tableId,next,edits);
        if(updated.views.some(usesExtendedView))feature(VIEW_SETTINGS_FEATURE);
        feature('portable-fields-v1');break;
      }
      case 'field.optionRename':case 'field.optionRemove':{
        next=await changeOption(ctx);
        feature('portable-fields-v1');
        break;
      }
      case 'field.rename':case 'field.configure':{
        const fields=await configureField(io,state,table,request);
        if(request.op==='field.rename'&&table.fields.find(f=>f.id===request.fieldId).label===request.label)return null;
        if(request.op==='field.configure')feature('portable-fields-v1');
        updateTable({fields});validateGraphCalculations(next);break;
      }
      case 'row.add':{
        const name=rowName(request.rowId);
        if(state.archive.entries.has(name))throw Error('Row exists');
        const field=table.fields.find(f=>f.type==='title');
        if(!field||field.locked)throw Error('Title unavailable');
        const view=request.viewId?table.views.find(v=>v.id===request.viewId):null;
        if(request.viewId&&!view)throw Error('Unknown view');
        if(view)validateView(table,view);
        const activeView=effectiveView(table,view);
        const template=await templateDefaults(io,state,request,tableId);
        const supplied=request.values??{};
        if(typeof supplied!=='object'||Array.isArray(supplied))throw Error('Expected initial field values');
        const values={...defaultsForFields(table.fields,now.slice(0,10)),...template.values,...defaultsForView(activeView,table.fields),...supplied,[field.id]:request.title??supplied[field.id]??''};
        for(const [key,value] of Object.entries(values))if(!writableFieldValue(table.fields.find(f=>f.id===key),value))throw Error('Invalid initial field value');
        const row={id:request.rowId,uid:await assignUid(),createdAt:now,editedAt:now,values,body:template.body};
        await attachRowRelationDefaults(io,state,tableId,activeView,request,row,edits);
        await applyTemplateBindings(io,state,tableId,row.id,template.bindings,edits);
        if(request.relations!==undefined)await applyRelationPatch(io,state,tableId,row.id,request.relations,edits);
        if(request.beforeId!==undefined){
          await positionNewRow(io,state,tableId,row.id,request.beforeId,edits);
          feature(VIEW_FEATURE);
        }
        break;
      }
      case 'row.duplicate':{
        const row=await fetchRow(request.rowId),name=rowName(request.newId);
        if(state.archive.entries.has(name))throw Error('Row exists');
        const source={...row};delete source.locked;
        await duplicateGraphRow(io,state,tableId,row,{...source,id:request.newId,uid:await assignUid(),createdAt:now,editedAt:now},edits);break;
      }
      case 'row.archive':case 'row.restore':{
        const row=await fetchRow(request.rowId);if(row.locked)throw Error('Row locked');
        const name=tableId+'/'+row.id,archived=new Set(doc.archivedRows??[]);
        if(request.op==='row.archive')archived.add(name);else archived.delete(name);
        next.archivedRows=[...archived];feature('portable-records-v1');break;
      }
      case 'row.configure':{
        const row=await fetchRow(request.rowId),settings=request.settings;
        if(row.locked)throw Error('Row locked');
        if(!settings||typeof settings!=='object'||Object.keys(settings).length!==1||!Object.hasOwn(settings,'icon')||
          (settings.icon!==null&&!recordIconValue(settings.icon)))throw Error('Invalid record icon');
        const changed={...row};
        if(settings.icon===null)delete changed.icon;else changed.icon=settings.icon;
        edits.set(rowName(row.id),changed);feature('portable-records-v1');break;
      }
      case 'attachment.configureLimit':{
        next.attachmentLimitBytes=validateAttachmentLimit(request.bytes);feature('embedded-files-v1');break;
      }
      case 'attachment.link':case 'attachment.unlink':{
        const row=await fetchRow(request.rowId),field=table.fields.find(f=>f.id===request.fieldId);
        await editAttachmentLinks(io,state,request,row,field,edits,rowName(row.id));feature('embedded-files-v1');break;
      }
      case 'row.bindDateEnd':{
        const row=await fetchRow(request.rowId),source=table.fields.find(field=>field.id===request.fieldId);
        if(row.locked||source?.type!=='date'||source.end||source.locked||source.portableArchive)
          throw Error('Date range binding is unavailable');
        const endId=validId(request.endFieldId);
        const end={id:endId,prop:'note.'+endId,type:'date',label:request.endLabel};
        const bound={...source,end:endId};
        const fields=addLocalField(table,end).map(field=>field===source?bound:field);
        const start=applyFieldChange(fields,row,bound,request.start);
        const changed=applyFieldChange(fields,{...row,values:start.values},end,request.end);
        if(request.end===null)throw Error('A new range requires an end date');
        updateTable({fields});
        edits.set(rowName(row.id),{...row,values:changed.values,editedAt:now});
        feature('portable-fields-v1');
        break;
      }
      case 'cell.set':case 'row.patch':case 'body.set':{
        const row=await fetchRow(request.rowId);
        if(row.locked)throw Error('Row locked');
        let changed={...row};
        if(request.op==='body.set'){
          if(typeof request.value!=='string')throw Error('Expected Markdown string');
          changed.body=request.value;
        }else{
          const patch=request.op==='cell.set'?{[request.fieldId]:request.value}:request.values??{};
          if(!patch||Array.isArray(patch)||typeof patch!=='object'||(!Object.keys(patch).length&&!Object.keys(request.relations??{}).length))throw Error('Expected field values');
          for(const [key,value] of Object.entries(patch)){
            const field=table.fields.find(f=>f.id===key);
            changed.values=applyFieldChange(table.fields,changed,field,value).values;
          }
        }
        if(row.editedAt||table.fields.some(f=>f.type==='edited'))changed.editedAt=now;
        edits.set(rowName(row.id),changed);
        if(request.op==='row.patch'&&request.relations!==undefined){
          if(!request.relations||Array.isArray(request.relations)||typeof request.relations!=='object')throw Error('Expected relation targets');
          if(Object.keys(request.relations).some(id=>Object.hasOwn(request.values??{},id)))throw Error('Duplicate field in patch');
          await applyRelationPatch(io,state,tableId,row.id,request.relations,edits);
        }
        break;
      }
      default:throw Error('Unknown operation');
    }
  }
  attributeChangedRows(state,edits,actor);
  delete next.undoCursor;
  return encodeRevision(state,request,receipt,next,edits,state.archive.entries,actor);
}
function encodeRevision(state,request,receipt,next,edits,entries,actor){
  if(actor)next=requireFeature(next,PEOPLE_FEATURE);
  if(!next.required.includes(ROW_BACKLINKS_FEATURE)&&listTables(next).some(table=>requiresRowBacklinks(table.fields)))
    next=requireFeature(next,ROW_BACKLINKS_FEATURE);
  const parent=state.doc.head,head=crypto.randomUUID();
  edits.set(META,{...next,parent,head});
  edits.set(receipt,{version:1,previousSize:state.archive.size,revision:next.revision,parent,head,request,...(actor?{actor}:{})});
  return {bytes:encodeJsonCommit({...state.archive,entries},edits),head};
}
