import {readPerson} from '../model/people.mjs';

function key(vaultId,path){
  return vaultId&&path?'buba-bases-user-v2/'+JSON.stringify([vaultId,path]):null;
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
    return person?.kind==='person'&&!person.archived?person:null;
  }catch{
    return null;
  }
}
