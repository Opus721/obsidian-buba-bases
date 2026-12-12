import {readJson} from '../storage/zip-store.mjs';
import {inspectSchema} from './schema.mjs';
import {fieldValue,validateFieldDefinition} from './field-values.mjs';
import {compileFormula} from './formula.mjs';
import {computeRollup,rollupFnsFor,doneField,rowIsDone} from './released-rollup.mjs';
import {insertViewField} from './view-operations.mjs';
import {RELATION_ARCHIVE_FEATURE} from './features.mjs';
import {configureRelation,validRelationArchive} from './relation-settings.mjs';
import {portableRowFile,requiresRowBacklinks} from './row-file.mjs';
import {readRowBacklinks} from './row-backlinks.mjs';

export const PRIMARY_TABLE='main';
export const GRAPH_FEATURE='portable-graph-v1';
const tableOptions=['filterTree','rowIcons','subitems','subitemsShow','subitemsInclude','subitemsParentHint'];
const idPattern=/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
function id(value){
  if(typeof value!=='string'||!idPattern.test(value))throw Error('Invalid graph identifier');
  return value;
}
function label(value){
  if(typeof value!=='string'||!value.trim())throw Error('A nonempty label is required');
  return value;
}
function valueOf(row,key){return Object.hasOwn(row.values,key)?row.values[key]:null;}
function fieldOf(table,fieldId){
  const field=table.fields.find(f=>f.id===fieldId);
  if(!field)throw Error('Unknown field '+fieldId+' in '+table.id);
  return field;
}
function editable(table,field){
  if(table.locked||field?.locked)throw Error('Table or field locked');
}
export function listTables(doc){
  const {title,fields,views,locked}=doc;
  const settings=Object.fromEntries(tableOptions.filter(key=>Object.hasOwn(doc,key)).map(key=>[key,doc[key]]));
  return [{id:PRIMARY_TABLE,title,fields,views,locked,...settings},...(doc.tables??[])];
}
export function getTable(doc,tableId=PRIMARY_TABLE){
  id(tableId);
  const table=listTables(doc).find(t=>t.id===tableId);
  if(!table)throw Error('Unknown table '+tableId);
  return table;
}
// Only table-owned metadata crosses this boundary. Document identity, head and revision belong to the transaction.
export function replaceTable(doc,tableId,updated){
  getTable(doc,tableId);
  if(tableId===PRIMARY_TABLE){
    const result={...doc,title:updated.title,fields:updated.fields,views:updated.views,locked:updated.locked??doc.locked};
    for(const key of tableOptions)if(updated[key]!==undefined)result[key]=updated[key];
    return result;
  }
  return {...doc,tables:doc.tables.map(t=>t.id===tableId?{...t,...updated,id:tableId}:t)};
}
export function graphRowName(tableId,rowId){
  const base=id(tableId)===PRIMARY_TABLE?'':'tables/'+tableId+'/';
  return base+'rows/'+id(rowId)+'.json';
}
export function graphRowIds(state,tableId=PRIMARY_TABLE){
  getTable(state.doc,tableId);
  const prefix=tableId===PRIMARY_TABLE?'rows/':'tables/'+tableId+'/rows/';
  const ids=[];
  for(const name of state.archive.entries.keys()){
    if(!name.startsWith(prefix)||!name.endsWith('.json'))continue;
    const rowId=name.slice(prefix.length,-5);
    if(idPattern.test(rowId))ids.push(rowId);
  }
  return ids;
}
export async function readGraphRow(io,state,tableId,rowId){
  getTable(state.doc,tableId);
  const row=await readJson(io,state.archive,graphRowName(tableId,rowId));
  if(row?.id!==rowId||typeof row.body!=='string'||!row.values||typeof row.values!=='object'||Array.isArray(row.values))throw Error('Invalid graph row');
  return row;
}
function rollupSource(doc,table,field){
  const config=field.rollup;
  if(!config||typeof config!=='object')throw Error('Missing rollup definition');
  const relation=fieldOf(table,id(config.relation));
  if(relation.type!=='relation')throw Error('Rollup requires a relation');
  const target=getTable(doc,relation.target),source=fieldOf(target,id(config.prop));
  if(!rollupFnsFor(source.type,source.prop).includes(config.fn))throw Error('Unsupported rollup function for source');
  if(config.only!==undefined&&(!Array.isArray(config.only)||!config.only.every(v=>typeof v==='string')))throw Error('Invalid rollup inclusion list');
  if(config.group!==undefined&&!['todo','progress','done'].includes(config.group))throw Error('Invalid rollup status group');
  return {config,relation,target,source};
}
function formulaSources(table,field){
  const formula=compileFormula(field.expression??field.extra?.expression);
  const fields=[];
  for(const {space,key} of formula.references){
    if(space==='file')continue;
    const source=table.fields.find(f=>f.prop===space+'.'+key)??table.fields.find(f=>f.id===key&&(space==='formula')===(f.type==='formula'));
    if(!source)throw Error('Unknown formula property '+space+'.'+key);
    fields.push(source);
  }
  return fields;
}
export function validateGraphCalculations(doc){
  const active=new Set(),visited=new Set();
  function visit(table,field){
    const key=table.id+'/'+field.id;
    if(visited.has(key))return;
    if(active.has(key)||active.size>=128)throw Error('Cyclic or too deeply nested computed graph: '+key);
    active.add(key);
    if(field.type==='formula')for(const source of formulaSources(table,field))visit(table,source);
    if(field.type==='rollup'){
      const {config,target,source}=rollupSource(doc,table,field);
      if(config.fn!=='count')visit(target,source);
    }
    active.delete(key);visited.add(key);
  }
  for(const table of listTables(doc))for(const field of table.fields)if(field.type==='rollup')visit(table,field);
}
export function validateGraphDocument(doc){
  if(doc.tables!==undefined&&!Array.isArray(doc.tables))throw Error('Invalid table registry');
  const tables=listTables(doc),tableIds=new Set();
  let readOnly=false;
  const graph=doc.required?.includes(GRAPH_FEATURE);
  for(const table of tables){
    if(!table||tableIds.has(id(table.id)))throw Error('Duplicate table identity');
    tableIds.add(table.id);
    if(typeof table.title!=='string'||!Array.isArray(table.views)||!Array.isArray(table.fields))throw Error('Invalid table definition');
    if(table.id!==PRIMARY_TABLE&&(!graph||inspectSchema(table.fields).unreadable.length))readOnly=true;
    if(!table.fields.some(f=>f.type==='title'))readOnly=true;
    for(const field of table.fields){
      if(!['relation','rollup'].includes(field.type))continue;
      if(!graph){readOnly=true;continue;}
      // Preserve unrecognized or damaged descriptors; a write must never normalize them.
      try{
        if(field.type==='rollup'){rollupSource(doc,table,field);continue;}
        const target=getTable(doc,id(field.target));
        if(field.reverseOf){
          const forward=fieldOf(target,id(field.reverseOf));
          const inactive=field.portableArchive!==undefined;
          if(forward.type!=='relation'||forward.reverseOf||(!inactive&&forward.target!==table.id)||
            (inactive&&(!doc.required.includes(RELATION_ARCHIVE_FEATURE)||!validRelationArchive(field.portableArchive))))readOnly=true;
        }
      }catch{readOnly=true;}
    }
  }
  if(graph)try{validateGraphCalculations(doc);}catch{readOnly=true;}
  return {readOnly};
}
function addField(table,field,placement){
  id(field.id);label(field.label??field.id);validateFieldDefinition(field,table.fields);
  const fields=[...table.fields,field];
  if(inspectSchema(fields).unreadable.length)throw Error('Unsupported graph field descriptor');
  return insertViewField({...table,fields},placement,field.id);
}
function withGraph(doc){
  return doc.required.includes(GRAPH_FEATURE)?doc:{...doc,required:[...doc.required,GRAPH_FEATURE]};
}
function refKey(ref){
  return JSON.stringify(ref.kind==='internal'?[ref.kind,ref.tableId,ref.rowId]:[ref.kind,ref.documentId,ref.tableId,ref.rowId]);
}
function checkedRefs(refs,field){
  if(!Array.isArray(refs)||(field.limit==='one'&&refs.length>1))throw Error('Invalid relation cardinality');
  const seen=new Set();
  for(const ref of refs){
    if(!ref||ref.tableId!==field.target)throw Error('Wrong relation target table');
    id(ref.rowId);
    if(ref.kind==='external'){id(ref.documentId);label(ref.locator);label(ref.label);}
    else if(ref.kind!=='internal')throw Error('Unknown relation target kind');
    const key=refKey(ref);
    if(seen.has(key))throw Error('Duplicate relation target');
    seen.add(key);
  }
  return refs;
}
export {checkedRefs as validateRelationTargets};
function rowLabel(table,row){
  const title=table.fields.find(f=>f.type==='title');
  return String(title&&valueOf(row,title.id)||row.id);
}
function backPrefix(field,targetId,ownerTableId){
  return 'graph/back/'+id(field.target)+'/'+id(targetId)+'/'+id(ownerTableId)+'/'+id(field.id)+'/';
}
function bucket(rowId){
  let value=0;
  for(const char of rowId)value=((value*31)+char.charCodeAt(0))>>>0;
  return (value%64).toString(16).padStart(2,'0');
}
async function indexRows(io,state,name,edits){
  const rows=edits?.has(name)?edits.get(name):state.archive.entries.has(name)?await readJson(io,state.archive,name):[];
  if(!Array.isArray(rows)||rows.some(r=>!idPattern.test(r)||typeof r!=='string')||new Set(rows).size!==rows.length)throw Error('Invalid reverse relation index');
  return rows;
}
async function checkParent(io,state,edits,table,field,rowId,targets){
  if(table.subitems!==field.id&&!table.views.some(v=>v.parentField===field.id))return;
  if(field.reverseOf||field.target!==table.id||field.limit!=='one')throw Error('Invalid hierarchy relation');
  const seen=new Set([rowId]);
  let parents=targets;
  while(parents.length){
    if(parents.length!==1||parents[0].kind!=='internal'||parents[0].tableId!==table.id)throw Error('A parent must be a single internal row of the same table');
    const parentId=parents[0].rowId,key=graphRowName(table.id,parentId);
    if(seen.has(parentId))throw Error('Cyclic parent hierarchy');
    seen.add(parentId);
    const parent=edits.get(key)??await readGraphRow(io,state,table.id,parentId);
    parents=checkedRefs(valueOf(parent,field.id)??[],field);
  }
}
async function writeForward(io,state,edits,table,field,rowId,targets){
  editable(table,field);
  const sourceName=graphRowName(table.id,rowId);
  const row=edits.get(sourceName)??await readGraphRow(io,state,table.id,rowId);
  if(row.locked)throw Error('Row locked');
  const previous=checkedRefs(valueOf(row,field.id)??[],field);
  const normalized=[];
  for(const ref of checkedRefs(targets,field)){
    if(ref.kind==='external'){
      normalized.push({kind:'external',documentId:ref.documentId,tableId:ref.tableId,rowId:ref.rowId,locator:ref.locator,label:ref.label});
      continue;
    }
    const targetName=graphRowName(ref.tableId,ref.rowId);
    if(!edits.has(targetName)&&!state.archive.entries.has(targetName)){
      const existing=previous.find(p=>refKey(p)===refKey(ref));
      if(!existing)throw Error('Missing internal relation target');
      normalized.push(existing);
      continue;
    }
    const target=edits.get(targetName)??await readGraphRow(io,state,ref.tableId,ref.rowId);
    normalized.push({kind:'internal',tableId:ref.tableId,rowId:ref.rowId,label:rowLabel(getTable(state.doc,ref.tableId),target)});
  }
  await checkParent(io,state,edits,table,field,rowId,normalized);
  const oldIds=new Set(previous.filter(r=>r.kind==='internal').map(r=>r.rowId));
  const newIds=new Set(normalized.filter(r=>r.kind==='internal').map(r=>r.rowId));
  for(const targetId of new Set([...oldIds,...newIds])){
    if(oldIds.has(targetId)===newIds.has(targetId))continue;
    const name=backPrefix(field,targetId,table.id)+bucket(rowId)+'.json';
    const before=await indexRows(io,state,name,edits);
    if(oldIds.has(targetId)!==before.includes(rowId))throw Error('Inconsistent reverse relation index');
    const after=newIds.has(targetId)?[...before,rowId].sort():before.filter(r=>r!==rowId);
    edits.set(name,after);
  }
  const changed={...row,values:{...row.values,[field.id]:normalized}};
  if(row.editedAt||table.fields.some(f=>f.type==='edited'))changed.editedAt=new Date().toISOString();
  edits.set(sourceName,changed);
}
async function reverseIds(io,state,table,rowId,reverse,edits){
  const owner=getTable(state.doc,reverse.target),forward=fieldOf(owner,reverse.reverseOf);
  if(forward.type!=='relation'||forward.target!==table.id||forward.reverseOf)throw Error('Invalid reverse binding');
  const prefix=backPrefix(forward,rowId,owner.id);
  const ids=[];
  for(let n=0;n<64;n++){
    const name=prefix+n.toString(16).padStart(2,'0')+'.json';
    if(!edits?.has(name)&&!state.archive.entries.has(name))continue;
    const rows=await indexRows(io,state,name,edits);
    if(rows.some(r=>bucket(r)!==n.toString(16).padStart(2,'0')))throw Error('Invalid reverse index bucket');
    ids.push(...rows);
  }
  return ids.sort();
}
export async function incomingRowIds(io,state,targetTableId,targetRowId,sourceTableId,forwardFieldId){
  const target=getTable(state.doc,targetTableId),owner=getTable(state.doc,sourceTableId);
  id(targetRowId);
  const forward=fieldOf(owner,id(forwardFieldId));
  if(forward.type!=='relation'||forward.target!==target.id||forward.reverseOf)throw Error('Invalid incoming relation');
  return reverseIds(io,state,target,targetRowId,{target:owner.id,reverseOf:forward.id});
}
async function resolveLinks(io,state,table,row,field){
  if(field.portableArchive)return [];
  let refs;
  if(field.reverseOf){
    const ids=await reverseIds(io,state,table,row.id,field);
    refs=ids.map(rowId=>({kind:'internal',tableId:field.target,rowId}));
  }else refs=checkedRefs(valueOf(row,field.id)??[],field);
  const targetTable=getTable(state.doc,field.target);
  const result=[];
  for(const ref of refs){
    if(ref.kind==='external'||!state.archive.entries.has(graphRowName(ref.tableId,ref.rowId))){
      result.push({ref:{...ref,label:ref.label||ref.rowId,resolved:false},row:null});
      continue;
    }
    const target=await readGraphRow(io,state,ref.tableId,ref.rowId);
    if(field.reverseOf&&!checkedRefs(valueOf(target,field.reverseOf)??[],fieldOf(targetTable,field.reverseOf)).some(r=>r.kind==='internal'&&r.tableId===table.id&&r.rowId===row.id))throw Error('Stale reverse index');
    result.push({ref:{...ref,label:rowLabel(targetTable,target),resolved:true},row:target});
  }
  return result;
}

function forwardIndexKeys(ownerTableId,field,rowId,refs){
  return checkedRefs(refs,field).filter(ref=>ref.kind==='internal')
    .map(ref=>backPrefix(field,ref.rowId,ownerTableId)+bucket(rowId)+'.json');
}

// Copying a forward property creates its own indexes. An existing namespace is never adopted by a new field.
export function indexDuplicatedRelation(state,tableId,field,rows,edits){
  for(const name of state.archive.entries.keys()){
    if(!name.startsWith('graph/back/'))continue;
    const parts=name.split('/');
    if(parts[4]===tableId&&parts[5]===field.id)throw Error('В файле уже есть индекс для ID копии связи');
  }
  const indexes=new Map();
  for(const row of rows){
    for(const name of forwardIndexKeys(tableId,field,row.id,valueOf(row,field.id)??[])){
      if(!indexes.has(name))indexes.set(name,[]);
      indexes.get(name).push(row.id);
    }
  }
  for(const [name,ids] of indexes)edits.set(name,ids.sort());
}

// A duplicate acquires its own incoming-index entries for the outgoing links it copies. Incoming links continue
// to point to the original row. Missing historical targets and explicit external references remain distinguishable.
export async function duplicateGraphRow(io,state,tableId,sourceRow,newRow,edits){
  const table=getTable(state.doc,tableId),name=graphRowName(tableId,newRow.id);
  if(state.archive.entries.has(name)||edits.has(name))throw Error('Row exists');
  for(const field of table.fields.filter(f=>f.type==='relation'&&!f.reverseOf)){
    for(const key of forwardIndexKeys(tableId,field,newRow.id,valueOf(sourceRow,field.id)??[])){
      const ids=await indexRows(io,state,key,edits);
      if(ids.includes(newRow.id))throw Error('Inconsistent reverse relation index');
      edits.set(key,[...ids,newRow.id].sort());
    }
  }
  const copy={...newRow};delete copy.createdBy;delete copy.editedBy;
  edits.set(name,copy);
}
// Results are bound to one opened revision. No global cache is keyed by file, vault, device, or row ID.
export async function graphValue(io,state,tableId,rowId,fieldId){
  const table=getTable(state.doc,tableId),field=fieldOf(table,fieldId);
  const row=await readGraphRow(io,state,table.id,rowId);
  return calculate(io,state,table,row,field,new Set());
}
async function calculate(io,state,table,row,field,ancestors){
  const key=table.id+'/'+row.id+'/'+field.id;
  if(ancestors.has(key)||ancestors.size>=128)throw Error('Cyclic or too deeply nested computed graph: '+key);
  const active=new Set(ancestors);active.add(key);
  if(field.type==='relation')return {kind:'links',targets:(await resolveLinks(io,state,table,row,field)).map(t=>t.ref)};
  if(field.type!=='rollup')throw Error('Expected relation or rollup field');
  const {config,relation,target,source}=rollupSource(state.doc,table,field);
  if(relation.portableArchive)return {kind:'none'};
  const links=await resolveLinks(io,state,table,row,relation);
  const missing=links.filter(t=>!t.ref.resolved).map(t=>t.ref);
  if(missing.length)return {kind:'unavailable',targets:missing};
  const status=field.openOnly?doneField(target.fields):null;
  const included=links.filter(t=>!status||!rowIsDone(status,{[status.prop.slice(5)]:valueOf(t.row,status.id)}));
  if(config.fn==='count')return {kind:'number',value:included.length};
  const values=[],unavailable=[];
  for(const {row:targetRow} of included){
    const resolved=new Map(),loaded=new Set();
    async function load(f){
      if(loaded.has(f.id))return;
      loaded.add(f.id);
      if(f.type==='formula'){for(const dep of formulaSources(target,f))await load(dep);return;}
      if(f.type!=='rollup'&&f.type!=='relation')return;
      const result=await calculate(io,state,target,targetRow,f,active);
      if(result.kind==='unavailable'){unavailable.push(...result.targets);return;}
      if(result.kind==='links'){
        for(const ref of result.targets)if(!ref.resolved)unavailable.push(ref);
        resolved.set(f.id,result.targets.map(ref=>({tableId:ref.tableId,rowId:ref.rowId,label:ref.label})));
      }else resolved.set(f.id,result.value??result.values??null);
    }
    await load(source);
    if(unavailable.length)continue;
    const backlinks=requiresRowBacklinks(target.fields.filter(f=>loaded.has(f.id)))?await readRowBacklinks(io,state,target.id,targetRow.id):undefined;
    const raw=resolved.has(source.id)?resolved.get(source.id):fieldValue(target.fields,targetRow,source,{
      resolve:f=>resolved.get(f.id),file:portableRowFile(target,targetRow,{backlinks})
    });
    values.push(raw);
  }
  if(unavailable.length)return {kind:'unavailable',targets:unavailable};
  return computeRollup(config.fn,values,{options:source.options,only:config.only,group:config.group});
}

const operations=new Set(['table.add','table.rename','relation.add','relation.set','relation.configure','rollup.add','rollup.configure']);
export async function applyGraphRequest(io,state,request,next,edits){
  if(!operations.has(request.op))return null;
  if(state.readOnly||state.doc.locked)throw Error('Document is read-only');
  if(request.documentId!==state.doc.id||request.expectedHead!==state.doc.head)throw Error('Document revision conflict');
  const tableId=request.tableId===undefined?PRIMARY_TABLE:id(request.tableId);
  next=withGraph(next);
  if(request.op==='table.add'){
    if(tableId===PRIMARY_TABLE||listTables(next).some(t=>t.id===tableId))throw Error('Table already exists');
    const title=label(request.title);
    const fields=[{id:'title',type:'title',prop:'note.title',label:'Название'}];
    return {...next,tables:[...(next.tables??[]),{id:tableId,title,fields,views:[{id:'table',type:'table',name:'Таблица',columns:['title']}]}]};
  }
  const table=getTable(next,tableId);
  if(request.op==='relation.configure')return configureRelation(io,state,request,next,table,fieldOf(table,id(request.fieldId)));
  editable(table);
  if(request.op==='table.rename')return replaceTable(next,tableId,{...table,title:label(request.title)});
  if(request.op==='relation.add'){
    const field=request.field;
    if(field?.type!=='relation'||field.reverseOf!==undefined||(field.limit!==undefined&&field.limit!=='one'))throw Error('Invalid forward relation schema');
    const target=getTable(next,id(field.target));
    let updated=replaceTable(next,tableId,addField(table,field,request));
    if(request.reverseField){
      editable(target);
      const supplied=request.reverseField;
      if((supplied.type&&supplied.type!=='relation')||(supplied.target&&supplied.target!==tableId)||
        (supplied.reverseOf&&supplied.reverseOf!==field.id)||supplied.limit!==undefined)throw Error('Invalid reverse relation schema');
      const reverse={...supplied,type:'relation',target:tableId,reverseOf:field.id};
      updated=replaceTable(updated,target.id,addField(getTable(updated,target.id),reverse,{viewId:request.reverseViewId,columnScope:request.reverseColumnScope}));
    }
    return updated;
  }
  if(request.op==='rollup.add'){
    const field=request.field;
    if(field?.type!=='rollup')throw Error('Expected rollup descriptor');
    rollupSource(next,table,field);
    const updated=replaceTable(next,tableId,addField(table,field,request));
    validateGraphCalculations(updated);
    return updated;
  }
  const field=fieldOf(table,id(request.fieldId));
  if(request.op==='rollup.configure'){
    if(field.type!=='rollup')throw Error('Expected rollup field');
    editable(table,field);
    const changed={...field,rollup:request.rollup};
    if(request.openOnly!==undefined){
      if(typeof request.openOnly!=='boolean')throw Error('Invalid openOnly');
      changed.openOnly=request.openOnly;
    }
    rollupSource(next,table,changed);
    const updated=replaceTable(next,tableId,{...table,fields:table.fields.map(f=>f.id===field.id?changed:f)});
    validateGraphCalculations(updated);
    return updated;
  }
  if(field.type!=='relation')throw Error('Expected relation field');
  if(field.portableArchive)throw Error('Обратная связь архивирована.');
  editable(table,field);
  const rowId=id(request.rowId);
  if(!field.reverseOf){
    await writeForward(io,state,edits,table,field,rowId,request.targets);
    return next;
  }
  // A reverse-side edit changes the owning forward cells and their indexes in one commit.
  const row=edits.get(graphRowName(tableId,rowId))??await readGraphRow(io,state,tableId,rowId);
  if(row.locked)throw Error('Row locked');
  const wanted=checkedRefs(request.targets,field);
  if(wanted.some(ref=>ref.kind!=='internal'))throw Error('An unavailable external document cannot be written');
  const before=new Set(await reverseIds(io,state,table,rowId,field,edits));
  const after=new Set(wanted.map(r=>r.rowId));
  const owner=getTable(next,field.target),forward=fieldOf(owner,field.reverseOf);
  for(const sourceId of new Set([...before,...after])){
    if(before.has(sourceId)===after.has(sourceId))continue;
    const source=edits.get(graphRowName(owner.id,sourceId))??await readGraphRow(io,state,owner.id,sourceId);
    const refs=checkedRefs(valueOf(source,forward.id)??[],forward);
    const matches=r=>r.kind==='internal'&&r.tableId===tableId&&r.rowId===rowId;
    if(before.has(sourceId)!==refs.some(matches))throw Error('Inconsistent reverse relation index');
    const newRefs=after.has(sourceId)?[...refs,{kind:'internal',tableId,rowId}]:refs.filter(r=>!matches(r));
    await writeForward(io,state,edits,owner,forward,sourceId,newRefs);
  }
  return next;
}

// Stage all relationship fields of a mixed board move or filtered row insertion in the enclosing transaction.
export async function applyRelationPatch(io,state,tableId,rowId,relations,edits){
  if(!relations||typeof relations!=='object'||Array.isArray(relations))throw Error('Expected relation targets by field');
  for(const [fieldId,targets] of Object.entries(relations)){
    await applyGraphRequest(io,state,{op:'relation.set',tableId,rowId,fieldId,targets,documentId:state.doc.id,expectedHead:state.doc.head},state.doc,edits);
  }
}

export async function attachRowRelationDefaults(io,state,tableId,view,request,row,edits){
  const table=getTable(state.doc,tableId),name=graphRowName(tableId,row.id);
  if(request.rowId!==row.id||state.archive.entries.has(name)||edits.has(name))throw Error('New row identity conflict');
  const choices=new Map();
  function offer(fieldId,key){
    const field=table.fields.find(f=>f.id===fieldId);
    if(field?.type!=='relation'||field.locked||field.portableArchive)return;
    if(!choices.has(fieldId))choices.set(fieldId,new Set());
    choices.get(fieldId).add(key);
  }
  function walk(node){
    if(node?.kind==='group'){if(node.conj==='and')for(const child of node.items)walk(child);}
    else if(node?.kind==='rule'&&['contains','is'].includes(node.op))offer(node.prop,node.value);
  }
  for(const rule of view?.filter??[])if(rule.op==='eq')offer(rule.field,rule.value);
  walk(view?.filterTree);
  const relations=Object.create(null);
  for(const [fieldId,keys] of choices){
    if(keys.size!==1)continue;
    const key=[...keys][0],field=fieldOf(table,fieldId);
    if(typeof key!=='string')continue;
    const [kind,target,rowId,...extra]=key.split('/');
    if(kind!=='i'||target!==field.target||!idPattern.test(rowId??'')||extra.length)continue;
    if(!state.archive.entries.has(graphRowName(target,rowId))||(state.doc.archivedRows??[]).includes(target+'/'+rowId))continue;
    if(field.reverseOf){
      const owner=getTable(state.doc,target),forward=fieldOf(owner,field.reverseOf);
      if(owner.locked||forward.locked)continue;
      const source=await readGraphRow(io,state,target,rowId);
      if(source.locked||(forward.limit==='one'&&valueOf(source,forward.id)?.length))continue;
    }
    relations[fieldId]=[{kind:'internal',tableId:target,rowId}];
  }
  edits.set(name,row);
  await applyRelationPatch(io,state,tableId,row.id,relations,edits);
}

// Explicit audit for import/export or diagnostics. Normal cell reads never scan unrelated rows or attachments.
export async function graphDependencies(io,state){
  const dependencies=[];
  for(const table of listTables(state.doc)){
    const forward=table.fields.filter(f=>f.type==='relation'&&!f.reverseOf);
    if(!forward.length)continue;
    for(const rowId of graphRowIds(state,table.id)){
      const row=await readGraphRow(io,state,table.id,rowId);
      for(const field of forward){
        for(const target of checkedRefs(valueOf(row,field.id)??[],field)){
          if(target.kind==='external'||!state.archive.entries.has(graphRowName(target.tableId,target.rowId))){
            dependencies.push({tableId:table.id,rowId,fieldId:field.id,target:{...target,resolved:false}});
          }
        }
      }
    }
  }
  return dependencies;
}

// Check the whole snapshot on demand. Forward links are authoritative; the stored reverse index is compared
// with an independently rebuilt index. An explicit external dependency is reported separately from damage.
export async function auditGraph(io,state){
  const expected=new Map(),missing=[],external=[];
  let rowCount=0,edgeCount=0;
  for(const table of listTables(state.doc)){
    const owners=table.fields.filter(field=>field.type==='relation'&&!field.reverseOf);
    for(const rowId of graphRowIds(state,table.id)){
      rowCount++;
      if(!owners.length)continue;
      const row=await readGraphRow(io,state,table.id,rowId);
      for(const field of owners){
        for(const target of checkedRefs(valueOf(row,field.id)??[],field)){
          edgeCount++;
          const edge={tableId:table.id,rowId,fieldId:field.id,target};
          if(target.kind==='external'){external.push(edge);continue;}
          if(!state.archive.entries.has(graphRowName(target.tableId,target.rowId)))missing.push(edge);
          const key=backPrefix(field,target.rowId,table.id)+bucket(rowId)+'.json';
          if(!expected.has(key))expected.set(key,new Set());
          expected.get(key).add(rowId);
        }
      }
    }
  }
  const damaged=[];
  let verifiedBuckets=0;
  for(const key of state.archive.entries.keys()){
    if(!key.startsWith('graph/back/'))continue;
    const wanted=expected.get(key)??new Set();
    try{
      const stored=await indexRows(io,state,key);
      if(stored.length===wanted.size&&stored.every(rowId=>wanted.has(rowId)))verifiedBuckets++;
      else damaged.push(key);
    }catch{damaged.push(key);}
    expected.delete(key);
  }
  damaged.push(...expected.keys());
  return {documentId:state.doc.id,head:state.doc.head,tableCount:listTables(state.doc).length,rowCount,edgeCount,verifiedBuckets,missing,external,damaged,valid:missing.length===0&&damaged.length===0};
}
