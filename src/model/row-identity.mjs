import {getTable,graphRowIds,graphRowName,readGraphRow} from './graph.mjs';

const number=value=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=1;
function lastIssued(doc,tableId){
  if(doc.uidCounters===undefined)return undefined;
  const counters=doc.uidCounters;
  if(!counters||typeof counters!=='object'||Array.isArray(counters))throw Error('Invalid row numbering registry');
  if(!Object.hasOwn(counters,tableId))return undefined;
  const last=counters[tableId];
  if(!Number.isSafeInteger(last)||last<0)throw Error('Invalid row numbering counter');
  return last;
}
function withCounter(doc,tableId,last){
  return {...doc,uidCounters:{...doc.uidCounters,[tableId]:last}};
}
function successor(last){
  if(last>=Number.MAX_SAFE_INTEGER)throw Error('Row number limit reached');
  return last+1;
}
function oldNumber(row,fields){
  const candidates=[row.uid,...fields.map(f=>Object.hasOwn(row.values,f.id)?row.values[f.id]:undefined)].filter(v=>typeof v==='number');
  if(candidates.some(v=>!number(v))||new Set(candidates).size>1)throw Error('Conflicting or invalid previous number on row '+row.id);
  return candidates[0];
}
// Binary assets and history are never read. Existing document numbers include archived rows.
async function scan(io,state,tableId,next,edits){
  const fields=getTable(next,tableId).fields.filter(f=>f.type==='uid');
  const ids=new Set(graphRowIds(state,tableId));
  if(edits){
    const prefix=graphRowName(tableId,'x').slice(0,-'x.json'.length);
    for(const name of edits.keys())if(name.startsWith(prefix)&&name.endsWith('.json'))ids.add(name.slice(prefix.length,-5));
  }
  const owners=new Map(),pending=[];
  let last=lastIssued(next,tableId)??0;
  for(const id of [...ids].sort()){
    const key=graphRowName(tableId,id);
    const row=edits?.get(key)??await readGraphRow(io,state,tableId,id);
    const value=oldNumber(row,fields);
    if(value!==undefined){
      if(owners.has(value))throw Error('Duplicate row number '+value+' on '+owners.get(value)+' and '+id);
      owners.set(value,id);last=Math.max(last,value);
    }
    if(edits&&(value===undefined||value!==row.uid))pending.push({key,id,value});
  }
  return {last,pending};
}
export async function allocateUid(io,state,tableId,next){
  getTable(next,tableId);
  let last=lastIssued(next,tableId);
  if(last===undefined)({last}=await scan(io,state,tableId,next));
  const uid=successor(last);
  return {uid,next:withCounter(next,tableId,uid)};
}
export async function ensureTableUids(io,state,tableId,next,edits){
  let {last,pending}=await scan(io,state,tableId,next,edits);
  // Reserve every old number first. Report a conflict/overflow before changing any staged row.
  const fresh=pending.filter(item=>item.value===undefined).length;
  if(last>Number.MAX_SAFE_INTEGER-fresh)throw Error('Row number limit reached');
  const updates=new Map();
  for(const item of pending){
    const row=edits.get(item.key)??await readGraphRow(io,state,tableId,item.id);
    const uid=item.value??++last;
    const previous=typeof row.uid==='string'&&row.uid!==row.id?{legacyUid:row.uid}:{};
    if(Object.hasOwn(previous,'legacyUid')&&row.legacyUid!==undefined&&row.legacyUid!==previous.legacyUid)throw Error('Conflicting historical row identity on '+row.id);
    updates.set(item.key,{...row,...previous,uid});
  }
  for(const [key,value] of updates)edits.set(key,value);
  return withCounter(next,tableId,last);
}
