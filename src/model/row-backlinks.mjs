import {graphRowName,incomingRowIds,listTables,readGraphRow,validateRelationTargets} from './graph.mjs';
import {logicalRowPath} from './row-file.mjs';

const snapshots=new WeakMap();
function indexFor(state){
  if(snapshots.has(state))return snapshots.get(state);
  const byTarget=new Map(),rows=new Map(),archived=new Set(state.doc.archivedRows??[]);
  for(const table of listTables(state.doc))for(const field of table.fields){
    if(field.type!=='relation'||field.reverseOf||field.portableArchive)continue;
    const entries=byTarget.get(field.target)??[];
    entries.push({tableId:table.id,field});
    byTarget.set(field.target,entries);
  }
  const index={byTarget,rows,archived};
  snapshots.set(state,index);
  return index;
}

export async function readRowBacklinks(io,state,tableId,rowId){
  const key=logicalRowPath(tableId,rowId);
  const {byTarget,rows,archived}=indexFor(state);
  if(!byTarget.has(tableId))return [];
  if(!rows.has(key)){
    const entries=byTarget.get(tableId);
    const pending=collect(io,state,entries,archived,tableId,rowId);
    if(rows.size>=512)rows.delete(rows.keys().next().value);
    rows.set(key,pending);
    pending.catch(()=>{if(rows.get(key)===pending)rows.delete(key);});
  }
  return rows.get(key);
}

async function collect(io,state,entries,archived,tableId,rowId){
  const result=new Set(),sources=new Map();
  for(const {tableId:owner,field} of entries){
    for(const id of await incomingRowIds(io,state,tableId,rowId,owner,field.id)){
      const path=logicalRowPath(owner,id);
      if(result.has(path)||archived.has(owner+'/'+id)||!state.archive.entries.has(graphRowName(owner,id)))continue;
      if(!sources.has(path))sources.set(path,await readGraphRow(io,state,owner,id));
      const values=sources.get(path).values;
      const targets=validateRelationTargets(Object.hasOwn(values,field.id)?values[field.id]??[]:[],field);
      if(targets.some(ref=>ref.kind==='internal'&&ref.tableId===tableId&&ref.rowId===rowId))result.add(path);
    }
  }
  return Object.freeze([...result].sort());
}
