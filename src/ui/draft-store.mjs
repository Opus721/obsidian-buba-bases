const prefix='buba-bases-unsaved/v1/';
const memory=new Map();

export const profileStorage={
  get length(){return globalThis.localStorage.length;},
  key:index=>globalThis.localStorage.key(index),
  getItem:id=>globalThis.localStorage.getItem(id),
  setItem:(id,value)=>globalThis.localStorage.setItem(id,value),
  removeItem:id=>globalThis.localStorage.removeItem(id)
};

export function draftScope(app){
  return app.appId||app.vault.adapter.getBasePath?.()||app.vault.getName();
}

export function draftKey(scope,path){
  return prefix+JSON.stringify([scope,path])+'/';
}

function stored(storage,prefix){
  const entries=[];
  let malformed=false;
  for(let index=0;index<storage.length;index++){
    const id=storage.key(index);
    if(!id?.startsWith(prefix))continue;
    const current=storage.getItem(id);
    if(current===null)continue;
    try{
      const draft=JSON.parse(current);
      if(draft?.id===id.slice(prefix.length)&&typeof draft.savedAt==='string'&&typeof draft.operation?.op==='string')entries.push(draft);
      else malformed=true;
    }catch{malformed=true;}
  }
  return {entries,malformed};
}

export function readDrafts(storage,scope,path){
  const id=draftKey(scope,path);
  let current={entries:[],malformed:true};
  try{current=stored(storage,id);}catch{}
  const entries=[...current.entries,...(memory.get(id)??[])].sort((a,b)=>a.savedAt.localeCompare(b.savedAt));
  return {entries,storeUnavailable:current.malformed||storage.unreadable===true};
}

export function draftScopePrefix(scope){
  return prefix+JSON.stringify([scope]).slice(0,-1)+',';
}
export function listDraftPaths(storage,scope){
  const scopePrefix=draftScopePrefix(scope);
  const paths=new Set();
  let storeUnavailable=storage.unreadable===true;
  const collect=id=>{
    if(!id?.startsWith(scopePrefix))return;
    try{
      const [owner,path]=JSON.parse(id.slice(prefix.length,id.lastIndexOf('/')));
      if(owner===scope&&typeof path==='string')paths.add(path);
    }catch{storeUnavailable=true;}
  };
  try{
    for(let index=0;index<storage.length;index++)collect(storage.key(index));
  }catch{storeUnavailable=true;}
  for(const id of memory.keys())collect(id);
  const entries=[];
  for(const path of [...paths].sort((a,b)=>a.localeCompare(b))){
    const {entries:drafts,storeUnavailable:unreadable}=readDrafts(storage,scope,path);
    storeUnavailable||=unreadable;
    if(drafts.length)entries.push({path,count:drafts.length});
  }
  return {entries,storeUnavailable};
}

export function retainDraft(storage,scope,path,{head,operation,text,reason}){
  const id=draftKey(scope,path),inMemory=memory.get(id)??[];
  const signature=JSON.stringify([head,operation,text]);
  const matches=draft=>JSON.stringify([draft.head,draft.operation,draft.text])===signature;
  const entry={id:crypto.randomUUID(),savedAt:new Date().toISOString(),head,operation,text,reason};
  try{
    if(stored(storage,id).entries.some(matches))return {persisted:true,added:false};
    storage.setItem(id+entry.id,JSON.stringify(entry));
    if(inMemory.some(matches)){
      const remaining=inMemory.filter(draft=>!matches(draft));
      if(remaining.length)memory.set(id,remaining);
      else memory.delete(id);
    }
    return {persisted:true,added:true};
  }catch{
    if(inMemory.some(matches))return {persisted:false,added:false};
    memory.set(id,[...inMemory,{...entry,temporary:true}]);
    return {persisted:false,added:true};
  }
}

export function discardDraft(storage,scope,path,id){
  const storageId=draftKey(scope,path),inMemory=memory.get(storageId)??[];
  if(inMemory.some(entry=>entry.id===id)){
    const remaining=inMemory.filter(entry=>entry.id!==id);
    if(remaining.length)memory.set(storageId,remaining);
    else memory.delete(storageId);
  }else storage.removeItem(storageId+id);
}
