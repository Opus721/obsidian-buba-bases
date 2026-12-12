import {openDocument} from './document.mjs';
import {revisionChain} from './lineage.mjs';
import {requireFeature} from './features.mjs';
import {prefix} from '../storage/archive-prefix.mjs';
import {validateMembers} from '../storage/check-members.mjs';
import {readJson} from '../storage/zip-store.mjs';

const undoFeature='portable-undo-v1';
function address(state){return {size:state.archive.committedSize,head:state.doc.head};}
function validAddress(ref,max){
  return ref&&Number.isSafeInteger(ref.size)&&ref.size>=22&&ref.size<max&&typeof ref.head==='string';
}
function cursor(state){
  const c=state.doc.undoCursor;
  if(c===undefined)return {at:address(state),redo:[]};
  if(!state.doc.required.includes(undoFeature)||c?.version!==1||!validAddress(c.at,state.archive.size)||
     !Array.isArray(c.redo)||c.redo.some(ref=>!validAddress(ref,state.archive.size)))throw Error('Повреждена позиция отмены');
  return c;
}
async function receiptFor(io,state){
  for(const name of [...state.archive.entries.keys()].reverse()){
    if(!name.startsWith('history/'))continue;
    const event=await readJson(io,state.archive,name);
    if(event.head!==state.doc.head)continue;
    if(event.parent!==state.doc.parent||event.revision!==state.doc.revision||event.request?.expectedHead!==event.parent||
       event.request?.documentId!==state.doc.id||name!=='history/'+event.request.operationId+'.json')throw Error('Неверная квитанция отмены');
    return event;
  }
  throw Error('Нет изменений для отмены');
}
function highWater(first,second){
  if(!first&&!second)return undefined;
  const result=Object.create(null);
  for(const registry of [first,second]){
    if(registry===undefined)continue;
    if(!registry||typeof registry!=='object'||Array.isArray(registry))throw Error('Некорректный счётчик номеров');
    for(const [table,n] of Object.entries(registry)){
      if(!Number.isSafeInteger(n)||n<0)throw Error('Некорректный счётчик номеров');
      result[table]=Math.max(result[table]??0,n);
    }
  }
  return result;
}
export async function buildUndo(io,state,request){
  if(!['history.undo','history.redo'].includes(request.op)||state.readOnly||request.documentId!==state.doc.id||request.expectedHead!==state.doc.head)throw Error('Document revision conflict');
  const current=cursor(state),redo=[...current.redo];
  if(request.op==='history.redo'&&!redo.length)throw Error('Нет изменений для повтора');
  const ancestors=new Set(await revisionChain(io,state));
  async function previous(ref){
    if(!validAddress(ref,state.archive.size)||!ancestors.has(ref.head))throw Error('Некорректный адрес исторической ревизии');
    const reader=prefix(io,ref.size),prior=await openDocument(reader);
    if(prior.readOnly||prior.doc.id!==state.doc.id||prior.doc.head!==ref.head||prior.archive.committedSize!==ref.size)
      throw Error('Историческая ревизия не прошла сверку');
    return {io:reader,state:prior};
  }
  let restored;
  if(request.op==='history.undo'){
    const effective=state.doc.undoCursor?await previous(current.at):{io,state};
    const event=await receiptFor(effective.io,effective.state);
    if(!Number.isSafeInteger(event.previousSize))throw Error('В этой старой квитанции отсутствует адрес предыдущей версии. Отмена недоступна.');
    if(event.previousSize>=effective.state.archive.size)throw Error('Некорректная длина исторической ревизии');
    restored=await previous({size:event.previousSize,head:event.parent});
    if(restored.state.doc.revision+1!==effective.state.doc.revision)throw Error('Неверная последовательность исторических ревизий');
    redo.push(address(effective.state));
  }else restored=await previous(redo.pop());
  const source=restored.state,entries=new Map(source.archive.entries),revived=new Map();
  for(const [name,entry] of entries){
    const now=state.archive.entries.get(name);
    if(!now||now.start!==entry.start||now.length!==entry.length||now.crc!==entry.crc)revived.set(name,entry);
  }
  // Verify the payload of every historical member that will become visible again. Unchanged large assets keep their existing offsets.
  await validateMembers(restored.io,{archive:{entries:revived}});
  for(const [name,entry] of state.archive.entries)if(name.startsWith('history/'))entries.set(name,entry);
  const previousCursor=cursor(source);
  const next=requireFeature({...source.doc,id:state.doc.id,revision:state.doc.revision+1,
    undoCursor:{version:1,at:previousCursor.at,redo}},undoFeature);
  const counters=highWater(state.doc.uidCounters,source.doc.uidCounters);
  if(counters)next.uidCounters=counters;
  return {next,entries};
}
