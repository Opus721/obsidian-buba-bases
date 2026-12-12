import assert from 'node:assert/strict';
import test from 'node:test';
import {createDocument,openDocument,prepareChange} from '../src/model/document.mjs';
import {readPerson} from '../src/model/people.mjs';
import {readJson} from '../src/storage/zip-store.mjs';
import {chooseActor,resolveHumanActor} from '../src/ui/actor-preferences.mjs';
import {draftScope} from '../src/ui/draft-store.mjs';

const path='Bases/Example.bubabase';
const device='default-device';
const peer={id:'peer',kind:'person',name:'Colleague'};

function profile(app){
  const values=new Map();
  const storage={
    getItem:key=>values.get(key)??null,
    setItem:(key,value)=>values.set(key,String(value)),
    removeItem:key=>values.delete(key)
  };
  storage.setItem('buba-bases-human/'+(app.appId||'local'),device);
  return storage;
}

function document(id='example'){
  let bytes=Buffer.from(createDocument('Example',id));
  const reopen=async()=>{
    const snapshot=bytes;
    const io={size:()=>snapshot.length,read:(start,length)=>snapshot.subarray(start,start+length)};
    return {state:await openDocument(io),io};
  };
  const commit=async operation=>{
    const {state,io}=await reopen();
    const operationId=crypto.randomUUID();
    const edit=await prepareChange(io,state,{
      ...operation,operationId,documentId:state.doc.id,expectedHead:state.doc.head
    });
    bytes=Buffer.concat([bytes,edit.bytes]);
    return operationId;
  };
  return {reopen,commit};
}

async function resolve(storage,app,fixture,location=path){
  const {io,state}=await fixture.reopen();
  return resolveHumanActor(storage,app,location,io,state);
}

test('defaults to the device and gives a valid explicit choice priority over a fallback',async()=>{
  const app={appId:'vault'};
  const storage=profile(app),fixture=document();
  const original=await resolve(storage,app,fixture);
  assert.deepEqual(original,{id:device,kind:'person',name:'Участник default-',device});
  await fixture.commit({op:'person.add',person:peer,actor:original});
  await fixture.commit({op:'person.archive',personId:device,actor:peer});

  const temporary=await resolve(storage,app,fixture);
  const {state}=await fixture.reopen();
  chooseActor(storage,draftScope(app),path,state,peer.id);
  assert.deepEqual(await resolve(storage,app,fixture),{...peer,device});
  await fixture.commit({op:'person.archive',personId:peer.id,actor:temporary});
  assert.deepEqual(await resolve(storage,app,fixture),temporary);
});

test('rotates an archived identity, reserves once and avoids names and aliases',async t=>{
  const app={appId:'vault'};
  const storage=profile(app),fixture=document();
  const original=await resolve(storage,app,fixture);
  await fixture.commit({op:'person.add',person:peer,actor:original});
  await fixture.commit({op:'person.archive',personId:device,actor:peer});
  await fixture.commit({op:'person.add',person:{id:'alias',name:'участник FEEDFACE',kind:'agent'},actor:peer});
  await fixture.commit({op:'person.configure',personId:'alias',settings:{name:'Renamed'},actor:peer});
  await fixture.commit({op:'person.archive',personId:'alias',actor:peer});
  await fixture.commit({op:'person.add',person:{id:'name',name:'Участник feedface (2)',kind:'person'},actor:peer});
  await assert.rejects(fixture.commit({op:'person.restore',personId:device,actor:original}),/Actor archived or kind mismatch/);

  const id='feedface-0000-4000-8000-000000000001';
  const candidates=[peer.id,id];
  const random=t.mock.method(crypto,'randomUUID',()=>{
    assert.ok(candidates.length,'concurrent redraws use one local reservation');
    return candidates.shift();
  });
  let concurrent;
  try{
    const {state,io}=await fixture.reopen();
    concurrent=await Promise.all(Array.from({length:3},()=>resolveHumanActor(storage,app,path,io,state)));
  }finally{
    random.mock.restore();
  }
  const replacement={id,kind:'person',name:'Участник feedface (3)',device};
  assert.deepEqual(concurrent,[replacement,replacement,replacement]);
  assert.deepEqual(await resolve(storage,app,fixture),replacement);
  const operationId=await fixture.commit({op:'person.add',person:{id:'new',name:'New participant',kind:'person'},actor:replacement});
  assert.deepEqual(await resolve(storage,app,fixture),replacement);
  {
    const {state,io}=await fixture.reopen();
    assert.deepEqual((await readJson(io,state.archive,'history/'+operationId+'.json')).actor,replacement);
    assert.equal((await readPerson(io,state,device)).archived,true);
  }

  await fixture.commit({op:'person.archive',personId:replacement.id,actor:peer});
  const next=await resolve(storage,app,fixture);
  assert.notEqual(next.id,replacement.id);
  assert.notEqual(next.id,device);
  assert.equal(next.device,device);
  await fixture.commit({op:'person.restore',personId:device,actor:next});
  assert.deepEqual(await resolve(storage,app,fixture),next);
  const {state,io}=await fixture.reopen();
  assert.equal((await readPerson(io,state,replacement.id)).archived,true);
  assert.equal((await readPerson(io,state,device)).archived,undefined);
});

test('an agent with the device ID stays an agent and fallback IDs are scoped to vault, path and document',async()=>{
  const vaultApp=basePath=>({vault:{adapter:{getBasePath:()=>basePath},getName:()=>'Same vault name'}});
  const app=vaultApp('/one'),otherVault=vaultApp('/two'),storage=profile(app);
  const fixture=document(),replacementDocument=document('another');
  for(const target of [fixture,replacementDocument]){
    const original=await resolve(storage,app,target);
    await target.commit({op:'person.add',person:peer,actor:original});
    await target.commit({op:'person.setKind',personId:device,kind:'agent',actor:peer});
  }

  const actor=await resolve(storage,app,fixture);
  assert.equal(actor.kind,'person');
  assert.equal(actor.device,device);
  assert.notEqual(actor.id,device);
  assert.deepEqual(await resolve(storage,app,fixture),actor);
  const otherFile=await resolve(storage,app,fixture,'Bases/Example (1).bubabase');
  const otherDocument=await resolve(storage,app,replacementDocument);
  const otherVaultActor=await resolve(storage,otherVault,fixture);
  assert.equal(new Set([actor.id,otherFile.id,otherDocument.id,otherVaultActor.id]).size,4);

  await fixture.commit({op:'person.add',person:{id:'added',name:'Added',kind:'person'},actor});
  const {state,io}=await fixture.reopen();
  assert.equal((await readPerson(io,state,device)).kind,'agent');
  assert.equal((await readPerson(io,state,actor.id)).kind,'person');
  chooseActor(storage,draftScope(app),path,state,peer.id);
  assert.deepEqual(await resolve(storage,app,fixture),{...peer,device});
  assert.deepEqual(await resolve(storage,otherVault,fixture),otherVaultActor);
});
