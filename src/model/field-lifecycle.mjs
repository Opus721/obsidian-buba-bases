import {listTables,getTable,replaceTable,graphRowIds,graphRowName,readGraphRow,indexDuplicatedRelation,validateGraphCalculations} from './graph.mjs';
import {recordSettings,templateList} from './record-operations.mjs';
import {isFieldType,newerField,parseField} from './buba-fields.mjs';
import {validateFieldDefinition,writableFieldValue} from './field-values.mjs';
import {compileFormula} from './formula.mjs';
import {readJson} from '../storage/zip-store.mjs';
import {insertViewField} from './view-operations.mjs';
import {usesExtendedView} from './view-config.mjs';
import {requireFeature,VIEW_SETTINGS_FEATURE} from './features.mjs';
import {OPTIONS_LIMIT,TITLE_LIMIT} from './released-values.mjs';

export const FIELD_LIFECYCLE='portable-field-lifecycle-v1';
const ops=new Set(['field.convert','field.archive','field.restore','field.remove']);
const convertTypes=new Set(['text','number','checkbox','date','select','multi','status','priority','tags','url','email','phone','repeat']);
const nonDuplicated=new Set(['title','tags','files','formula','file','created','edited','uid']);
const optionTypes=new Set(['select','multi','status']);
const idPattern=/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const own=(o,k)=>Object.hasOwn(o,k);

function declaredEnd(table,field){
  const key=field.end;
  const end=table.fields.find(f=>f.id===key)??table.fields.find(f=>f.prop===key||f.prop==='note.'+key);
  return end&&end!==field&&end.type==='date'&&!end.portableArchive&&!end.archived?end:null;
}

export function canDuplicateField(field,table){
  if(!field||field.locked||field.portableArchive||field.archived||field.reverseOf||field.milestone||
    !isFieldType(field.type)||nonDuplicated.has(field.type)||!field.prop?.startsWith('note.')||field.prop.length<6)return false;
  const parsed=parseField(field);
  return !!parsed&&!newerField(parsed)&&!(field.type==='date'&&field.end&&table&&!declaredEnd(table,field));
}

function makeCopiedEnd(fields,field,label){
  function candidate(suffix){return field.id.slice(0,80-suffix.length)+suffix;}
  let id=candidate('-end');
  for(let count=2;fields.some(f=>f.id===id||f.prop==='note.'+id);count++)id=candidate('-end-'+count);
  const suffix=' · окончание';
  const end={id,type:'date',prop:'note.'+id,label:label??field.label.slice(0,TITLE_LIMIT-suffix.length)+suffix};
  validateFieldDefinition(end,fields);
  return end;
}

async function duplicateField(io,state,request,next,edits){
  if(request.documentId!==state.doc.id||request.expectedHead!==state.doc.head)throw Error('Document revision conflict');
  const table=getTable(state.doc,request.tableId??'main');
  const source=table.fields.find(field=>field.id===request.fieldId);
  if(state.readOnly||table.locked||!canDuplicateField(source,table))throw Error('Это свойство нельзя дублировать');
  const {newId,prop,label}=request;
  if(typeof newId!=='string'||!idPattern.test(newId)||typeof prop!=='string'||!prop.startsWith('note.')||prop.length<6||
    typeof label!=='string'||table.fields.some(field=>field.id===newId||field.prop===prop))throw Error('Неверное или занятое имя копии свойства');
  const field={...structuredClone(source),id:newId,prop,label};
  const fields=[...table.fields,field],end=source.type==='date'&&source.end?declaredEnd(table,source):null;
  const endCopy=end?makeCopiedEnd(fields,field,request.endLabel):null;
  if(endCopy){field.end=endCopy.id;fields.push(endCopy);}
  validateFieldDefinition(field,table.fields);
  const updated=insertViewField({...table,fields},request,newId);
  const document=replaceTable(next,table.id,updated);
  if(source.type==='rollup')validateGraphCalculations(document);
  const staged=new Map();
  for(const rowId of graphRowIds(state,table.id)){
    const row=await readGraphRow(io,state,table.id,rowId);
    if(own(row.values,newId)||endCopy&&own(row.values,endCopy.id))throw Error('ID копии уже используется в записи '+rowId);
    if(source.type==='rollup')continue;
    const values={};
    function copyValue(before,after){
      if(!own(row.values,before.id))return;
      const value=row.values[before.id];
      if(before.type==='relation'&&(value==null||Array.isArray(value)&&!value.length))return;
      if(endCopy&&(value==null||value===''))return;
      if(row.locked||before.type!=='relation'&&!writableFieldValue(after,value))throw Error('Нельзя скопировать значение записи '+rowId);
      values[after.id]=value;
    }
    copyValue(source,field);
    if(endCopy)copyValue(end,endCopy);
    if(Object.keys(values).length)staged.set(graphRowName(table.id,rowId),{...row,values:{...row.values,...values}});
  }
  if(source.type==='relation')indexDuplicatedRelation(state,table.id,field,staged.values(),staged);
  for(const [key,value] of staged)edits.set(key,value);
  return updated.views.some(usesExtendedView)?requireFeature(document,VIEW_SETTINGS_FEATURE):document;
}
function historyPrefix(tableId,opId){
  if(!idPattern.test(tableId)||!idPattern.test(opId))throw Error('Invalid field history identifier');
  return 'field-history/'+tableId+'/'+opId+'/';
}
export async function readFieldHistory(io,state,tableId,opId,rowId){
  const prefix=historyPrefix(tableId,opId);
  if(rowId!==undefined&&!idPattern.test(rowId))throw Error('Invalid history row ID');
  return await readJson(io,state.archive,prefix+(rowId===undefined?'field.json':'rows/'+rowId+'.json'));
}
function containsRef(value,names){
  if(Array.isArray(value))return value.some(v=>containsRef(v,names));
  if(value&&typeof value==='object')return Object.entries(value).some(([k,v])=>names.has(k)||containsRef(v,names));
  return typeof value==='string'&&names.has(value);
}
async function dependencies(io,state,table,field){
  const blocked=new Set(),names=new Set([field.id,field.prop,field.prop.slice(field.prop.indexOf('.')+1)]);
  function condition(n){
    if(n?.kind==='group')return n.items.some(condition);
    if(n?.kind!=='raw')return n?.prop===field.id;
    if(typeof n.data!=='string')return true;
    try{return compileFormula(n.data).references.some(r=>r.space+'.'+r.key===field.prop);}
    catch{return true;}
  }
  function queryReferences(view,source){
    for(const k of ['filter','sort'])if(view[k]?.some(rule=>rule.field===field.id))blocked.add(source+'/'+k);
    if(condition(view.filterTree))blocked.add(source+'/filterTree');
    if(view.colorRules?.some(rule=>rule.prop===field.id))blocked.add(source+'/colorRules');
    for(const k of ['sum','group','subgroup','parentField','image','cover','listPin'])if(view[k]===field.id)blocked.add(source+'/'+k);
    for(const k of ['summaries','groupPrefs'])if(own(view[k]??{},field.id))blocked.add(source+'/'+k);
    if(view.relationCountProps?.includes(field.id))blocked.add(source+'/relationCountProps');
  }
  if(condition(table.filterTree))blocked.add('table:'+table.id+'/filterTree');
  for(const view of table.views){
    const source='view:'+view.id;
    queryReferences(view,source);
    if(view.locked&&(view.columns.includes(field.id)||view.phoneColumns?.includes(field.id)||
      ['widths','listWidths','propertyLabels'].some(key=>own(view[key]??{},field.id))))blocked.add(source+'/locked');
  }
  for(const owner of listTables(state.doc))for(const f of owner.fields){
    if(owner.id===table.id&&f.id===field.id)continue;
    if(owner.id===table.id){
      if(f.type==='formula'){
        try{
          if(compileFormula(f.expression??f.extra?.expression).references.some(r=>r.space!=='file'&&(r.space+'.'+r.key===field.prop||r.key===field.id)))blocked.add('formula:'+owner.id+'/'+f.id);
        }catch{blocked.add('unparsed formula:'+owner.id+'/'+f.id);}
      }
      if([f.end,f.dateField,...(f.milestone?Object.values(f.milestone):[])].some(v=>containsRef(v,names)))blocked.add('field:'+owner.id+'/'+f.id);
    }
    if(f.type==='relation'&&f.target===table.id&&[f.reverseOf,f.pickerProps,f.pickerFilter,f.pickerGroup,f.pickerSort].some(v=>containsRef(v,names)))blocked.add('relation:'+owner.id+'/'+f.id);
    if(f.type==='rollup'){
      const rel=owner.fields.find(r=>r.id===f.rollup?.relation);
      if((owner.id===table.id&&f.rollup?.relation===field.id)||(rel?.target===table.id&&names.has(f.rollup?.prop)))blocked.add('rollup:'+owner.id+'/'+f.id);
    }
  }
  for(const template of await templateList(io,state,table.id))if(own(template.values??{},field.id))blocked.add('template:'+template.id);
  const {page}=await recordSettings(io,state,table.id);
  for(const owner of listTables(state.doc)){
    const settings=owner.id===table.id?page:(await recordSettings(io,state,owner.id)).page;
    for(const tab of settings?.tabs??[]){
      if(tab.base!==table.id||!tab.view)continue;
      const source='record tab:'+owner.id+'/'+tab.id;
      queryReferences(tab.view,source);
      if(tab.view.columns?.includes(field.id)||tab.view.phoneColumns?.includes(field.id)||
        ['widths','listWidths','propertyLabels'].some(key=>own(tab.view[key]??{},field.id)))blocked.add(source+'/columns');
    }
  }
  if([...(page?.heading??[]),...(page?.hidden??[]),...(page?.order??[]),...(page?.groups??[]).flatMap(g=>g.props??[])].includes(field.id))blocked.add('record page:'+field.id);
  return [...blocked];
}
function converted(value,target){
  if(writableFieldValue(target,value))return value;
  let out;
  if(target.type==='number'&&typeof value==='string'&&value!==''&&String(Number(value))===value)out=Number(value);
  else if(target.type==='checkbox'&&['true','false'].includes(value))out=value==='true';
  else if(target.type==='text'&&['number','boolean'].includes(typeof value))out=String(value);
  else if(['select','status'].includes(target.type)&&Array.isArray(value)&&value.length===1)out=value[0];
  else if(target.type==='multi'&&typeof value==='string')out=[value];
  else throw Error('Нельзя преобразовать без потери значения');
  if(!writableFieldValue(target,out))throw Error('Значение не входит в допустимый диапазон или список вариантов');
  return out;
}
function inferOptions(field,value,known){
  const candidates=Array.isArray(value)
    ? (field.type==='multi'||value.length===1?value:[])
    : [value];
  for(const name of candidates){
    if(typeof name!=='string'||!name.trim()||name.length>TITLE_LIMIT)continue;
    const folded=name.trim().toLowerCase();
    const previous=known.get(folded);
    if(previous===name)continue;
    if(previous!==undefined)throw Error('Имена вариантов отличаются только регистром или пробелами');
    if((field.options?.length??0)>=OPTIONS_LIMIT)throw Error('Достигнут предел числа вариантов');
    (field.options??=[]).push({name,...(field.type==='status'?{group:'todo'}:{})});
    known.set(folded,name);
  }
}
function targetFor(field,request,table){
  const settings=request.settings??{};
  if(!settings||typeof settings!=='object'||Array.isArray(settings)||Object.keys(settings).some(k=>!['format','decimals','default','options','optionSets','people','showLabel','display','many','dateFormat','timeFormat','highlightNearDates','end','dateField'].includes(k)))throw Error('Недопустимые параметры нового типа');
  if(!convertTypes.has(field.type)||!convertTypes.has(request.type)||request.type===field.type)throw Error('Недоступное преобразование типов');
  const target={id:field.id,prop:field.prop,label:field.label,type:request.type,...settings};
  for(const k of ['icon','description'])if(own(field,k))target[k]=field[k];
  const parsed=parseField(field);
  if(Object.keys(parsed.extra??{}).some(k=>!['description','locked','portableArchive'].includes(k))||parsed.unread||field.milestone)throw Error('Сначала обработайте расширения исходной схемы');
  validateFieldDefinition(target,table.fields);
  return target;
}
function archiveViews(table,field){
  const positions=[];
  const views=table.views.map(v=>{
    const index=v.columns.indexOf(field.id),phoneIndex=v.phoneColumns?.indexOf(field.id)??-1;
    const widths=[['widths','width'],['listWidths','listWidth'],['propertyLabels','label']];
    if(index<0&&phoneIndex<0&&!widths.some(([key])=>own(v[key]??{},field.id)))return v;
    const columns=v.columns.filter(c=>c!==field.id);
    const fallback=index>=0&&!columns.length;
    if(fallback)columns.push(table.fields.find(f=>f.type==='title').id);
    const snapshot={viewId:v.id,index,fallback};
    const changed={...v,columns};
    if(index>=0&&index<(v.frozen??0)){snapshot.wasFrozen=true;changed.frozen=Math.max(0,v.frozen-1);}
    if(phoneIndex>=0){snapshot.phoneIndex=phoneIndex;changed.phoneColumns=v.phoneColumns.filter(id=>id!==field.id);}
    for(const [key,snapshotKey] of widths)if(own(v[key]??{},field.id)){
      snapshot[snapshotKey]=v[key][field.id];changed[key]={...v[key]};delete changed[key][field.id];
    }
    positions.push(snapshot);return changed;
  });
  return {positions,views};
}
function restoreViews(table,field){
  const positions=field.portableArchive?.positions;
  if(field.portableArchive.version!==1||!Array.isArray(positions)||positions.some(p=>!p||typeof p.viewId!=='string'||!Number.isSafeInteger(p.index)||p.index< -1||
    p.width!==undefined&&(!Number.isInteger(p.width)||p.width<40||p.width>2000)||
    p.listWidth!==undefined&&(!Number.isInteger(p.listWidth)||p.listWidth<1||p.listWidth>2000)||
    p.phoneIndex!==undefined&&(!Number.isSafeInteger(p.phoneIndex)||p.phoneIndex<0)||
    p.label!==undefined&&(typeof p.label!=='string'||!p.label.trim()||p.label.length>250)))throw Error('Invalid archived field positions');
  const title=table.fields.find(f=>f.type==='title').id;
  return table.views.map(v=>{
    const old=positions.find(p=>p.viewId===v.id);
    if(!old)return v;
    const result={...v};
    for(const [key,snapshotKey] of [['widths','width'],['listWidths','listWidth'],['propertyLabels','label']])
      if(old[snapshotKey]!==undefined&&!own(v[key]??{},field.id))result[key]={...v[key],[field.id]:old[snapshotKey]};
    if(Number.isSafeInteger(old.phoneIndex)&&old.phoneIndex>=0&&!v.phoneColumns?.includes(field.id)){
      result.phoneColumns=[...(v.phoneColumns??v.columns)].filter(id=>id!==field.id);
      result.phoneColumns.splice(Math.min(result.phoneColumns.length,old.phoneIndex),0,field.id);
    }
    if(old.index>=0&&!v.columns.includes(field.id)){
      const columns=old.fallback&&v.columns.length===1&&v.columns[0]===title?[]:[...v.columns];
      const at=Math.min(columns.length,old.index);columns.splice(at,0,field.id);
      result.columns=columns;
      if(old.wasFrozen&&at<=(v.frozen??0))result.frozen=Math.min(columns.length,(v.frozen??0)+1);
    }
    return result;
  });
}
async function evaluate(io,state,request,staged){
  if(!ops.has(request.op))throw Error('Unknown field lifecycle operation');
  if(request.documentId!==state.doc.id||request.expectedHead!==state.doc.head)throw Error('Document revision conflict');
  const table=getTable(state.doc,request.tableId??'main'),field=table.fields.find(f=>f.id===request.fieldId);
  if(!field)throw Error('Unknown field');
  const report={op:request.op,fieldId:field.id,tableId:table.id,stored:0,changed:0,errors:0,examples:[],dependencies:[],blocked:[],visibleIn:table.views.filter(v=>v.columns.includes(field.id)).map(v=>v.id)};
  const block=message=>report.blocked.push(message);
  const parsed=parseField(field);
  if(state.readOnly||table.locked||field.locked)block('Документ, таблица или поле заблокированы');
  if(!parsed||!isFieldType(field.type)||newerField(parsed))block('Неизвестная схема поля');
  if(field.type==='title')block('Структурный заголовок записи');
  if(['relation','rollup','files','uid','created','edited','file'].includes(field.type)||field.reverseOf)block('Требуется специализированная обработка '+field.type);
  if(request.op==='field.restore'&&!field.portableArchive)block('Поле активно');
  if(request.op==='field.restore'&&Array.isArray(field.portableArchive?.positions)&&field.portableArchive.positions.some(position=>
    table.views.some(view=>view.id===position?.viewId&&view.locked)))block('Представление заблокировано');
  if(['field.archive','field.convert'].includes(request.op)&&field.portableArchive)block('Поле находится в архиве');
  if(request.op!=='field.restore')report.dependencies=await dependencies(io,state,table,field);
  let replacement=field,views=table.views;
  const entries=staged??new Map();
  const prefix=staged?historyPrefix(table.id,request.operationId):'';
  let knownOptions;
  if(request.op==='field.convert'){
    try{
      replacement=targetFor(field,request,table);
      if(request.inferOptions===true){
        if(!optionTypes.has(replacement.type))throw Error('Варианты можно получить только для поля выбора');
        if(replacement.options)replacement.options=[...replacement.options];
        knownOptions=new Map((replacement.options??[]).map(({name})=>[name.trim().toLowerCase(),name]));
      }
    }catch(e){block(e.message);}
  }
  if(request.op==='field.archive'||request.op==='field.remove'){
    const position=archiveViews(table,field);views=position.views;
    if(request.op==='field.archive')replacement={...field,portableArchive:{version:1,positions:position.positions}};
  }else if(request.op==='field.restore'&&!report.blocked.length){
    views=restoreViews(table,field);replacement={...field};delete replacement.portableArchive;
  }
  if(!report.blocked.length){
    for(const id of graphRowIds(state,table.id)){
      const row=await readGraphRow(io,state,table.id,id);
      if(!own(row.values,field.id))continue;
      const before=row.values[field.id];report.stored++;
      if(request.op!=='field.convert'&&request.op!=='field.remove')continue;
      let after;
      try{
        if(request.op==='field.convert'){
          if(knownOptions)inferOptions(replacement,before,knownOptions);
          after=converted(before,replacement);
        }
        if(row.locked&&(request.op==='field.remove'||JSON.stringify(before)!==JSON.stringify(after)))throw Error('Запись заблокирована');
      }catch(e){report.errors++;if(report.examples.length<20)report.examples.push({rowId:id,error:e.message});continue;}
      if(request.op==='field.convert'&&JSON.stringify(before)===JSON.stringify(after))continue;
      report.changed++;
      if(staged){
        const values={...row.values};
        if(request.op==='field.remove')delete values[field.id];else values[field.id]=after;
        entries.set(graphRowName(table.id,id),{...row,values});
        entries.set(prefix+'rows/'+id+'.json',{rowId:id,previous:before});
      }
    }
  }
  report.allowed=!report.blocked.length&&!report.errors&&!report.dependencies.length;
  if(staged&&report.allowed)entries.set(prefix+'field.json',{field,views:table.views,impact:report});
  return {report,table:{...table,views,fields:request.op==='field.remove'?table.fields.filter(f=>f!==field):table.fields.map(f=>f===field?replacement:f)}};
}
export async function previewFieldLifecycle(io,state,request){return (await evaluate(io,state,request)).report;}
export async function applyFieldLifecycle(io,state,request,next,edits){
  if(request.op==='field.duplicate')return duplicateField(io,state,request,next,edits);
  if(!ops.has(request.op))return null;
  const staged=new Map();
  const result=await evaluate(io,state,request,staged);
  if(!result.report.allowed)throw Error([...result.report.blocked,...result.report.dependencies,...result.report.examples.map(x=>x.rowId+' '+x.error)].join(' · '));
  for(const [k,v] of staged)edits.set(k,v);
  return replaceTable(next,result.table.id,result.table);
}
