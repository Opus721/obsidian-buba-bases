import {listPeople,personForValue,readPerson} from '../model/people.mjs';
import {draftScope} from './draft-store.mjs';

function key(vaultId,path){
  return vaultId&&path?'buba-bases-user-v2/'+JSON.stringify([vaultId,path]):null;
}

function activeHuman(person){
  return person?.kind==='person'&&!person.archived;
}

function defaultDevice(storage,appId){
  const address='buba-bases-human/'+(appId||'local');
  let device=storage.getItem(address);
  if(!device){device=crypto.randomUUID();storage.setItem(address,device);}
  return device;
}

function automaticName(id){
  return 'Участник '+id.slice(0,8);
}

function human(person,device){
  return {id:person.id,kind:'person',name:person.name,device};
}

export function chooseActor(storage,vaultId,path,state,personId){
  const address=key(vaultId,path);
  if(!address)throw Error('Не удалось определить файл и хранилище для подписи.');
  storage.setItem(address,JSON.stringify({documentId:state.doc.id,personId}));
}

export function clearActorChoice(storage,vaultId,path){
  const address=key(vaultId,path);
  if(address)storage.removeItem(address);
}

export async function actorChoice(storage,vaultId,path,io,state){
  const address=key(vaultId,path);
  if(!address||!io||!state)return null;
  try{
    const selected=JSON.parse(storage.getItem(address));
    if(!selected)return null;
    if(selected.documentId!==state.doc.id){storage.removeItem(address);return null;}
    const person=await readPerson(io,state,selected.personId);
    return activeHuman(person)?person:null;
  }catch{
    return null;
  }
}

export async function resolveHumanActor(storage,app,path,io,state){
  const device=defaultDevice(storage,app.appId),defaultActor={id:device,name:automaticName(device)};
  const vaultId=draftScope(app);
  const selected=await actorChoice(storage,vaultId,path,io,state);
  if(selected)return human(selected,device);
  if(!path||!io||!state)return human(defaultActor,device);

  const address='buba-bases-human-fallback/v1/'+JSON.stringify([vaultId,path,state.doc.id]);
  const reserved=storage.getItem(address);
  const person=await readPerson(io,state,reserved||device);
  if(activeHuman(person))return human(person,device);
  if(!reserved&&!person)return human(defaultActor,device);

  const people=await listPeople(io,state,{archived:true});
  // Re-read and reserve synchronously after the archive reads so concurrent redraws share one ID.
  let id=storage.getItem(address);
  const current=people.find(person=>person.id===id);
  if(activeHuman(current))return human(current,device);
  if(!id||current){
    const usedIds=new Set(people.map(person=>person.id));
    do{id=crypto.randomUUID();}while(id===device||usedIds.has(id));
    storage.setItem(address,id);
  }
  const base=automaticName(id);
  let name=base;
  for(let suffix=2;personForValue(people,name);suffix++)name=base+' ('+suffix+')';
  return human({id,name},device);
}
