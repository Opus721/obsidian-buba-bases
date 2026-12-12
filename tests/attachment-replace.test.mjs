import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {appendFile,mkdir,mkdtemp,open,readFile,readdir,rm,stat,utimes,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {openDocument,readRow} from '../src/model/document.mjs';
import {readDiscussion} from '../src/model/record-operations.mjs';
import {prefix} from '../src/storage/archive-prefix.mjs';
import {assetMember,listAssets,verifyAsset} from '../src/storage/attachment-import.mjs';
import {importDesktopAttachment,replaceDesktopAttachment,runAttachmentCommand} from '../src/storage/desktop-attachments.mjs';
import {DesktopFile} from '../src/storage/desktop-file.cjs';
import {applyRequest,createFile} from '../src/storage/desktop-session.mjs';
import {encodeJsonCommit,memberBounds,readJson} from '../src/storage/zip-store.mjs';

const assetId='stable-file';
const member=assetMember(assetId);
const zip=Buffer.from('504b030473796e746865746963207a6970','hex');
const psd=Buffer.from('384250530001000000000000','hex');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const source=bytes=>({
  size:async()=>bytes.length,
  read:async(offset,length)=>bytes.subarray(offset,offset+length),
});

async function read(path,action){
  const io=await DesktopFile.open(path);
  try{return await action(io,await openDocument(io));}
  finally{await io.close();}
}
async function snapshot(path){
  return read(path,async(io,state)=>({
    stat:await io.stat(),
    identity:{documentId:state.doc.id,expectedHead:state.doc.head},
    revision:state.doc.revision,
  }));
}
async function change(path,request){
  const {identity}=await snapshot(path);
  return applyRequest(path,{...identity,...request});
}
function replaceRequest(current,operationId='replace-asset'){
  return {...current.identity,op:'attachment.replace',operationId,assetId,expectedSha256:hash(zip),
    name:'concept.psd',bytes:psd.length,sha256:hash(psd)};
}
async function fixture(t,{link=true,extraUses=false}={}){
  const directory=await mkdtemp(join(tmpdir(),'buba-replace-'));
  t.after(()=>rm(directory,{recursive:true,force:true}));
  const path=join(directory,'fixture.bubabase');
  await createFile(path,'Synthetic attachment replacement');
  await change(path,{op:'field.add',operationId:'files-field',field:{id:'files',prop:'note.files',type:'files',label:'Files'}});
  await change(path,{op:'row.add',operationId:'owner-row',rowId:'owner',title:'Owner'});
  const {identity}=await snapshot(path);
  await importDesktopAttachment(path,{...identity,op:'attachment.import',operationId:'initial-asset',
    rowId:'owner',...(link?{fieldId:'files'}:{}),assetId,name:'concept.zip',bytes:zip.length,sha256:hash(zip)},source(zip));
  if(extraUses){
    await change(path,{op:'table.add',operationId:'add-detail',tableId:'detail',title:'Detail'});
    await change(path,{op:'row.add',operationId:'add-body-row',tableId:'detail',rowId:'body',title:'Body'});
    await change(path,{op:'row.add',operationId:'add-comment-row',tableId:'detail',rowId:'comment',title:'Discussion'});
    await change(path,{op:'body.set',operationId:'body-reference',tableId:'detail',rowId:'body',
      value:'[Expanded archive](attachments/stable-file)'});
    await change(path,{op:'comment.add',operationId:'comment-reference',tableId:'detail',rowId:'comment',
      commentId:'message',author:{id:'tester',device:'test',kind:'person'},at:'2026-12-12T10:00:00.000Z',text:'See file.',files:[member]});
  }
  return {path,directory};
}
async function assertAsset(io,state,name,expected){
  const bytes=[];
  const meta=await verifyAsset(io,state,assetId,part=>bytes.push(Buffer.from(part)));
  assert.deepEqual(Buffer.concat(bytes),expected);
  assert.deepEqual(meta,{assetId,name,bytes:expected.length,sha256:hash(expected)});
}
async function references(io,state){
  return [
    (await readRow(io,state,'owner')).values.files,
    (await readRow(io,state,'body','detail')).body,
    (await readDiscussion(io,state,'comment','detail'))[0].files,
  ];
}

test('replacement renames ZIP to PSD, keeps references and reopens through undo and redo',async t=>{
  const {path}=await fixture(t,{extraUses:true});
  const before=await snapshot(path);
  const original=await readFile(path);
  const request=replaceRequest(before);
  const beforeRefs=await read(path,references);
  const referenceMembers=['rows/owner.json','tables/detail/rows/body.json','records/detail/discussions/comment/message.json'];
  const beforeEntries=await read(path,(_io,state)=>state.archive.entries);
  const plan=await replaceDesktopAttachment(path,request,source(psd),{expectedSnapshot:before.stat,dryRun:true});
  assert.equal(plan.dryRun,true);
  assert.equal(plan.currentHead,before.identity.expectedHead);
  assert.deepEqual(await readFile(path),original);

  const result=await replaceDesktopAttachment(path,request,source(psd),{expectedSnapshot:before.stat});
  assert.equal(result.applied,true);
  assert.equal(result.revision,before.revision+1);
  assert.equal(result.asset.assetId,assetId);
  assert.equal(result.appendBytes,plan.appendBytes);
  const committed=await readFile(path);
  assert.deepEqual(committed.subarray(0,original.length),original);
  await read(path,async(io,state)=>{
    assert.equal(state.doc.head,result.head);
    assert.equal(state.archive.entries.size,beforeEntries.size+1);
    for(const key of referenceMembers)assert.deepEqual(state.archive.entries.get(key),beforeEntries.get(key));
    assert.deepEqual(await references(io,state),beforeRefs);
    assert.deepEqual(await listAssets(io,state),[result.asset]);
    await assertAsset(io,state,'concept.psd',psd);
    const receipt=await readJson(io,state.archive,'history/replace-asset.json');
    assert.equal(receipt.previousSize,original.length);
    assert.equal(receipt.parent,before.identity.expectedHead);
    assert.deepEqual(receipt.request,request);
    const old=prefix(io,receipt.previousSize);
    await assertAsset(old,await openDocument(old),'concept.zip',zip);
  });
  const retry=await replaceDesktopAttachment(path,request,source(psd));
  assert.deepEqual(retry,{applied:false,replayed:true,head:result.head,revision:result.revision});
  assert.deepEqual(await readFile(path),committed);

  await change(path,{op:'history.undo',operationId:'undo-replace'});
  await read(path,async(io,state)=>{
    await assertAsset(io,state,'concept.zip',zip);
    assert.deepEqual(await references(io,state),beforeRefs);
  });
  await change(path,{op:'history.redo',operationId:'redo-replace'});
  await read(path,async(io,state)=>{
    await assertAsset(io,state,'concept.psd',psd);
    assert.deepEqual(await references(io,state),beforeRefs);
  });
});

test('revision, hash and file snapshot independently guard replacement',async t=>{
  const {path}=await fixture(t);
  const old=await snapshot(path);
  await change(path,{op:'body.set',operationId:'other-change',rowId:'owner',value:'Saved by a second writer'});
  const current=await snapshot(path);
  const bytes=await readFile(path);
  await assert.rejects(replaceDesktopAttachment(path,replaceRequest(old),source(psd)),/revision conflict/i);
  await assert.rejects(replaceDesktopAttachment(path,{...replaceRequest(current),expectedSha256:hash(psd)},source(psd)),/SHA-256 conflict/);
  await assert.rejects(replaceDesktopAttachment(path,replaceRequest(current),source(psd),{expectedSnapshot:old.stat}),/changed before writing/);
  assert.deepEqual(await readFile(path),bytes);

  const oldRange=await read(path,(io,state)=>memberBounds(io,state.archive.entries.get(member),member));
  const handle=await open(path,'r+');
  try{await handle.write(Uint8Array.of(255),0,1,oldRange.start);}
  finally{await handle.close();}
  const damaged=await readFile(path);
  await assert.rejects(replaceDesktopAttachment(path,replaceRequest(current),source(psd)),/Damaged attachment/);
  assert.deepEqual(await readFile(path),damaged);
});

test('competing append during staging is preserved and no replacement bytes escape',async t=>{
  const {path,directory}=await fixture(t);
  const current=await snapshot(path);
  const before=await readFile(path);
  const peer=join(directory,'peer.bubabase');
  await writeFile(peer,before);
  await change(peer,{op:'body.set',operationId:'peer-change',rowId:'owner',value:'Peer won'});
  const peerBytes=await readFile(peer);
  let scans=0;
  const input={...source(psd),async read(offset,length){
    if(++scans===2){
      await assert.rejects(change(path,{op:'body.set',operationId:'busy-change',rowId:'owner',value:'Busy'}),/active or interrupted writer/);
      await appendFile(path,peerBytes.subarray(before.length));
    }
    return psd.subarray(offset,offset+length);
  }};
  await assert.rejects(replaceDesktopAttachment(path,replaceRequest(current),input,{expectedSnapshot:current.stat}),/Source changed/);
  assert.deepEqual(await readFile(path),peerBytes);
  assert.deepEqual((await readdir(directory)).sort(),['fixture.bubabase','peer.bubabase']);
  await read(path,async(io,state)=>{
    assert.equal((await readRow(io,state,'owner')).body,'Peer won');
    await assertAsset(io,state,'concept.zip',zip);
  });
});

test('same head and size with changed filesystem snapshot is rejected at publication',async t=>{
  const {path}=await fixture(t);
  const current=await snapshot(path);
  const before=await readFile(path);
  let reads=0;
  const input={...source(psd),async read(offset,length){
    if(++reads===2)await utimes(path,new Date(0),new Date(0));
    return psd.subarray(offset,offset+length);
  }};
  await assert.rejects(replaceDesktopAttachment(path,replaceRequest(current),input,{expectedSnapshot:current.stat}),/changed before writing/);
  assert.deepEqual(await readFile(path),before);
});

test('short, modified, oversized and cancelled input leaves the document and staging clean',async t=>{
  const {path,directory}=await fixture(t);
  const current=await snapshot(path);
  const before=await readFile(path);
  const request=replaceRequest(current);
  for(const [bad,reason] of [[psd.subarray(1),/Incomplete attachment read/],[Buffer.alloc(psd.length),/Input changed during copy/]]){
    let reads=0;
    const input={...source(psd),read:async()=>++reads===1?psd:bad};
    await assert.rejects(replaceDesktopAttachment(path,request,input),reason);
  }
  await assert.rejects(replaceDesktopAttachment(path,{...request,bytes:200*1024*1024+1},source(psd)),/size limit/);
  const controller=new AbortController();
  let reads=0;
  const input={...source(psd),async read(){
    if(++reads===2)controller.abort(new Error('Stopped'));
    return psd;
  }};
  await assert.rejects(replaceDesktopAttachment(path,request,input,{signal:controller.signal}),/Stopped/);
  assert.deepEqual(await readFile(path),before);
  assert.deepEqual(await readdir(directory),['fixture.bubabase']);
});

test('replacement uses private non-vault staging and cleans it on failure and commit',async t=>{
  const {path,directory}=await fixture(t);
  const profile=await mkdtemp(join(tmpdir(),'buba-stage-profile-'));
  t.after(()=>rm(profile,{recursive:true,force:true}));
  const windows=process.platform==='win32';
  const tempVariable=windows?'LOCALAPPDATA':'TMPDIR';
  const stagingRoot=windows?join(profile,'Temp'):profile;
  if(windows)await mkdir(stagingRoot);
  const previous=process.env[tempVariable];
  process.env[tempVariable]=profile;
  try{
    const current=await snapshot(path);
    const request=replaceRequest(current);
    for(const corrupt of [true,false]){
      let reads=0;
      const input={...source(psd),async read(offset,length){
        if(++reads===2){
          assert.deepEqual((await readdir(directory)).sort(),['fixture.bubabase','fixture.bubabase.buba-lock']);
          const stages=await readdir(stagingRoot);
          assert.equal(stages.length,1);
          assert.match(stages[0],/^buba-attachment-stage-/);
          const stage=join(stagingRoot,stages[0]);
          assert.deepEqual(await readdir(stage),['payload']);
          if(!windows)assert.equal((await stat(stage)).mode&0o077,0);
          if(corrupt)return Buffer.alloc(length);
        }
        return psd.subarray(offset,offset+length);
      }};
      const task=replaceDesktopAttachment(path,request,input,{vaultRoot:directory});
      if(corrupt)await assert.rejects(task,/Input changed during copy/);
      else assert.equal((await task).applied,true);
      assert.deepEqual(await readdir(stagingRoot),[]);
    }
    const unsafeRoot=windows?join(directory,'Temp'):directory;
    if(windows)await mkdir(unsafeRoot);
    process.env[tempVariable]=directory;
    const now=await snapshot(path);
    const retry={...replaceRequest(now,'contained-temp'),expectedSha256:hash(psd)};
    const before=await readFile(path);
    await assert.rejects(replaceDesktopAttachment(path,retry,source(psd),{vaultRoot:directory}),/staging must be outside/);
    assert.deepEqual(await readFile(path),before);
  }finally{
    if(previous===undefined)delete process.env[tempVariable];
    else process.env[tempVariable]=previous;
  }
});

test('replacement honors every referenced field, row, table and base lock',async t=>{
  const {path,directory}=await fixture(t,{extraUses:true});
  const unlocked=await readFile(path);
  const cases=[
    ['field',(state)=>['manifest.json',{...state.doc,fields:state.doc.fields.map(field=>field.id==='files'?{...field,locked:true}:field)}]],
    ['body-row',async(state,io)=>['tables/detail/rows/body.json',{...await readRow(io,state,'body','detail'),locked:true}]],
    ['discussion-row',async(state,io)=>['tables/detail/rows/comment.json',{...await readRow(io,state,'comment','detail'),locked:true}]],
    ['secondary-table',(state)=>['manifest.json',{...state.doc,tables:state.doc.tables.map(table=>({...table,locked:true}))}]],
    ['base',(state)=>['manifest.json',{...state.doc,locked:true}]],
    ['structure',(state)=>['manifest.json',{...state.doc,structureLocked:true,required:[...state.doc.required,'portable-structure-lock-v1']}]],
  ];
  for(const [name,lock] of cases){
    const copy=join(directory,name+'.bubabase');
    await writeFile(copy,unlocked);
    const addition=await read(copy,async(io,state)=>encodeJsonCommit(state.archive,new Map([await lock(state,io)])));
    await appendFile(copy,addition);
    const bytes=await readFile(copy);
    const current=await snapshot(copy);
    await assert.rejects(replaceDesktopAttachment(copy,replaceRequest(current),source(psd)),/locked|revision conflict|\u0437\u0430\u0431\u043b\u043e\u043a\u0438\u0440\u043e\u0432\u0430\u043d/i,name);
    assert.deepEqual(await readFile(copy),bytes,name);
  }
});

test('a discussion attachment is a valid use without a field or body reference',async t=>{
  const {path}=await fixture(t,{link:false,extraUses:true});
  await change(path,{op:'body.set',operationId:'remove-body-address',tableId:'detail',rowId:'body',value:''});
  const current=await snapshot(path);
  const result=await replaceDesktopAttachment(path,replaceRequest(current),source(psd));
  assert.equal(result.applied,true);
  await read(path,(io,state)=>assertAsset(io,state,'concept.psd',psd));
});

test('a deleted discussion cannot authorize or block replacement',async t=>{
  const {path}=await fixture(t,{link:false,extraUses:true});
  await change(path,{op:'body.set',operationId:'remove-only-body',tableId:'detail',rowId:'body',value:''});
  await change(path,{op:'comment.remove',operationId:'delete-reference',tableId:'detail',rowId:'comment',
    commentId:'message',author:{id:'tester',device:'test',kind:'person'},at:'2026-12-12T10:01:00.000Z'});
  const orphan=await readFile(path);
  const noUses=await snapshot(path);
  await assert.rejects(replaceDesktopAttachment(path,replaceRequest(noUses),source(psd)),/no live references/);
  assert.deepEqual(await readFile(path),orphan);

  await change(path,{op:'attachment.link',operationId:'restore-live-link',rowId:'owner',fieldId:'files',assetId});
  const lock=await read(path,async(io,state)=>encodeJsonCommit(state.archive,new Map([
    ['tables/detail/rows/comment.json',{...await readRow(io,state,'comment','detail'),locked:true}],
  ])));
  await appendFile(path,lock);
  const linked=await snapshot(path);
  const result=await replaceDesktopAttachment(path,replaceRequest(linked),source(psd));
  assert.equal(result.applied,true);
  await read(path,async(io,state)=>{
    const [message]=await readDiscussion(io,state,'comment','detail',{includeDeleted:true});
    assert.equal(message.deleted,true);
    assert.deepEqual(message.files,[member]);
    assert.deepEqual((await readRow(io,state,'owner')).values.files,[assetId]);
    await assertAsset(io,state,'concept.psd',psd);
  });
});

test('plain text and a sibling ID do not turn an orphan into a replaceable asset',async t=>{
  const {path,directory}=await fixture(t,{link:false});
  await change(path,{op:'body.set',operationId:'no-asset-link',rowId:'owner',
    value:'stable-file [Sibling](attachments/stable-file-other) '+String.fromCharCode(96)+'[Literal](attachments/stable-file)'+String.fromCharCode(96)});
  let current=await snapshot(path);
  const before=await readFile(path);
  await assert.rejects(replaceDesktopAttachment(path,replaceRequest(current),source(psd)),/no live references/);
  assert.deepEqual(await readFile(path),before);

  await change(path,{op:'body.set',operationId:'asset-link',rowId:'owner',value:'[File](attachments/stable-file)'});
  current=await snapshot(path);
  const request=replaceRequest(current);
  const requestPath=join(directory,'request.json'),inputPath=join(directory,'concept.psd');
  await writeFile(requestPath,JSON.stringify(request));
  await writeFile(inputPath,psd);
  await assert.rejects(runAttachmentCommand('import-attachment',path,[requestPath,inputPath]),/Expected attachment.import/);
  const result=await replaceDesktopAttachment(path,request,source(psd));
  assert.equal(result.applied,true);
});
