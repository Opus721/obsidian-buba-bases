import {readJson} from '../storage/zip-store.mjs';

// Receipts provide ancestry even after the corresponding old ZIP directories are compacted.
export async function revisionChain(io,state){
  const events=new Map();
  for(const name of state.archive.entries.keys()){
    if(!name.startsWith('history/'))continue;
    const event=await readJson(io,state.archive,name);
    if(event.version!==1||typeof event.head!=='string'||typeof event.parent!=='string'||
      !Number.isSafeInteger(event.revision)||event.revision<1||events.has(event.head)||
      event.request?.documentId!==state.doc.id||event.request.expectedHead!==event.parent||
      name!=='history/'+event.request.operationId+'.json')throw Error('Unverifiable revision history');
    events.set(event.head,{revision:event.revision,parent:event.parent});
  }
  const chain=[state.doc.head],visited=new Set(chain);
  let head=state.doc.head;
  for(let revision=state.doc.revision;revision>0;revision--){
    const event=events.get(head);
    if(!event||event.revision!==revision||visited.has(event.parent)||
       (revision===state.doc.revision&&event.parent!==state.doc.parent))throw Error('Broken revision chain');
    chain.push(event.parent);visited.add(event.parent);head=event.parent;
  }
  if(events.size!==state.doc.revision||(!events.size&&state.doc.parent!==null))throw Error('Unexpected revision history');
  return chain;
}
