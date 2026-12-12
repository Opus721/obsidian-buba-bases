import {discardDraft,draftScopePrefix,draftKey,profileStorage,retainDraft} from './draft-store.mjs';

// Use Android's private application directory. A completed native file write
// survives a force-stop even before a WebView localStorage flush.
export let profileDraftStorage=profileStorage;
let android=false,backend;
const records=new Map();
const saving=new Map();
const volatileOnly={length:0,key:()=>null,getItem:()=>null,setItem(){throw Error('Draft storage unavailable');}};

export async function androidDraftBackend(fs,scope){
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(scope));
  const folder='buba-bases/drafts/'+Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
  const at=name=>({directory:'DATA',path:name?folder+'/'+name:folder});
  try{await fs.mkdir({...at(),recursive:true});}
  catch(error){if((await fs.stat(at())).type!=='directory')throw error;}
  function filename(key){
    const id=key.slice(key.lastIndexOf('/')+1);
    if(!/^[0-9a-f-]{36}$/i.test(id))throw Error('Invalid draft ID');
    return id+'.json';
  }
  return {
    async load(onUnreadable=()=>{}){
      const entries=new Map();
      const {files}=await fs.readdir(at());
      for(const file of files){
        if(!/^[0-9a-f-]{36}\.json$/i.test(file.name))continue;
        try{
          const {data}=await fs.readFile({...at(file.name),encoding:'utf8'});
          const {key,value}=JSON.parse(data);
          if(typeof key!=='string'||!key.startsWith(draftScopePrefix(scope))||
            filename(key)!==file.name||typeof value!=='string')throw Error('Invalid profile draft');
          entries.set(key,value);
        }catch{
          // Leave this entry available for recovery; unrelated drafts can still be saved.
          onUnreadable();
        }
      }
      return entries;
    },
    async put(key,value){
      const finalName=filename(key),temp=crypto.randomUUID()+'.tmp',payload=JSON.stringify({key,value});
      await fs.writeFile({...at(temp),encoding:'utf8',data:payload});
      try{
        await fs.rename({directory:'DATA',from:folder+'/'+temp,to:folder+'/'+finalName});
        if((await fs.readFile({...at(finalName),encoding:'utf8'})).data!==payload)throw Error('Draft not confirmed');
      }catch(error){
        await fs.deleteFile(at(temp)).catch(()=>{});
        throw error;
      }
    },
    remove:key=>fs.deleteFile(at(filename(key)))
  };
}

export async function initAndroidDrafts(scope){
  android=true;
  try{
    backend=await androidDraftBackend(globalThis.Capacitor.Plugins.Filesystem,scope);
    let unreadable=false;
    const saved=await backend.load(()=>{unreadable=true;});
    records.clear();
    for(const [key,value] of saved)records.set(key,value);
    const legacyKeys=[];
    for(let i=0;i<profileStorage.length;i++){
      const key=profileStorage.key(i);
      if(key?.startsWith(draftScopePrefix(scope)))legacyKeys.push(key);
    }
    for(const key of legacyKeys){
      const value=profileStorage.getItem(key);
      if(value!==null&&!records.has(key)){await backend.put(key,value);records.set(key,value);}
      profileStorage.removeItem(key);
    }
    profileDraftStorage={
      unreadable,
      get length(){return records.size;},key:i=>Array.from(records.keys())[i]??null,
      getItem:key=>records.get(key)??null,removeItem:key=>records.delete(key)
    };
  }catch{backend=null;profileDraftStorage=profileStorage;}
}

export async function retainProfileDraft(scope,path,payload){
  if(!android)return retainDraft(profileStorage,scope,path,payload);
  // The editor and its close handler can report the same rejected edit.
  const key=draftKey(scope,path);
  const write=()=>savePrivateDraft(scope,path,payload);
  const result=(saving.get(key)??Promise.resolve()).then(write,write);
  saving.set(key,result);
  try{return await result;}finally{if(saving.get(key)===result)saving.delete(key);}
}

async function savePrivateDraft(scope,path,payload){
  if(backend){
    try{
      let pending;
      const buffer=Object.create(profileDraftStorage);
      buffer.setItem=(key,value)=>{pending={key,value};};
      const result=retainDraft(buffer,scope,path,payload);
      if(pending){
        await backend.put(pending.key,pending.value);
        records.set(pending.key,pending.value);
      }
      return result;
    }catch{/* Keep a selectable copy when profile storage is full or unavailable. */}
  }
  return retainDraft(volatileOnly,scope,path,payload);
}

export async function discardProfileDraft(scope,path,id){
  const key=draftKey(scope,path)+id;
  if(android&&backend&&records.has(key))await backend.remove(key);
  discardDraft(profileDraftStorage,scope,path,id);
}
