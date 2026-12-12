import assert from 'node:assert/strict';
import {createHash,randomUUID} from 'node:crypto';
import {link,mkdir,mkdtemp,readFile,readdir,rename,rm,stat,truncate,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename,dirname,join} from 'node:path';
import {setTimeout as delay} from 'node:timers/promises';
import test from 'node:test';
import {openDocument,readRow} from '../src/model/document.mjs';
import {assetMember,readAsset,verifyAsset} from '../src/storage/attachment-import.mjs';
import {importDesktopAttachment} from '../src/storage/desktop-attachments.mjs';
import {DesktopFile} from '../src/storage/desktop-file.cjs';
import {applyRequest,createFile} from '../src/storage/desktop-session.mjs';
import {canEditExternalAttachment,createExternalAttachments} from '../src/storage/external-attachment.mjs';

const assetId='graphic';
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const source=bytes=>({size:async()=>bytes.length,read:async(offset,length)=>bytes.subarray(offset,offset+length)});

function psd(red,width=1){
  const bytes=Buffer.alloc(40+3*width);
  bytes.write('8BPS');
  bytes.writeUInt16BE(1,4);
  bytes.writeUInt16BE(3,12);
  bytes.writeUInt32BE(1,14);
  bytes.writeUInt32BE(width,18);
  bytes.writeUInt16BE(8,22);
  bytes.writeUInt16BE(3,24);
  bytes.fill(red,40);
  return bytes;
}

function pdf(label){
  const body='%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n% '+label+'\n';
  return Buffer.from(body+'xref\n0 2\n0000000000 65535 f \n0000000009 00000 n \ntrailer\n<< /Size 2 >>\nstartxref\n'+body.length+'\n%%EOF\n');
}

async function read(path,action){
  const io=await DesktopFile.open(path);
  try{return await action(io,await openDocument(io));}
  finally{await io.close();}
}

async function writeChange(path,change){
  const options=await read(path,async(io,state)=>({
    snapshot:await io.stat(),expectedHead:state.doc.head,documentId:state.doc.id
  }));
  return applyRequest(path,{
    ...change,operationId:randomUUID(),expectedHead:options.expectedHead,documentId:options.documentId
  },{expectedSnapshot:options.snapshot});
}

async function fixture(t,{bytes=psd(5),name='Эскиз.слой:02.PSD',launcher,insideVault=false}={}){
  const root=await mkdtemp(join(tmpdir(),'buba-external-test-'));
  const vaultRoot=join(root,'vault'),tempRoot=insideVault?vaultRoot:join(root,'external');
  const path=join(vaultRoot,'example.bubabase'),calls=[],commits=[],notices=[];
  const manager=createExternalAttachments({vaultRoot,tempRoot,pollMs:20,settleMs:45,
    async openPath(local){calls.push(local);return launcher?launcher(local):'';},
    notify:event=>notices.push(event),onCommitted:event=>commits.push(event)
  });
  t.after(async()=>{
    manager.dispose();
    await rm(root,{recursive:true,force:true,maxRetries:8,retryDelay:50});
  });
  await mkdir(vaultRoot);
  if(!insideVault)await mkdir(tempRoot);
  await createFile(path,'Synthetic external editing');
  await writeChange(path,{op:'field.add',field:{id:'files',prop:'note.files',type:'files',label:'Files'}});
  await writeChange(path,{op:'row.add',rowId:'row',title:'Synthetic'});
  await read(path,(io,state)=>importDesktopAttachment(path,{
    op:'attachment.import',operationId:'attach',documentId:state.doc.id,expectedHead:state.doc.head,
    rowId:'row',fieldId:'files',assetId,name,bytes:bytes.length,sha256:hash(bytes)
  },source(bytes)));
  await writeChange(path,{op:'body.set',rowId:'row',value:'![Artwork]('+assetMember(assetId)+')'});
  function launch(options){
    return read(path,async(io,state)=>manager.open({
      path,io,state,id:assetId,meta:await readAsset(io,state,assetId),
      expectedSnapshot:await io.stat(),editable:true,...options
    }));
  }
  return {path,root,tempRoot,vaultRoot,manager,calls,commits,notices,launch,bytes};
}

async function until(read,description){
  const end=performance.now()+5000;
  while(performance.now()<end){
    const value=read();
    if(value)return value;
    await delay(15);
  }
  assert.fail('Timed out: '+description);
}

async function assertCommitted(fixture,bytes){
  return read(fixture.path,async(io,state)=>{
    const parts=[];
    const meta=await verifyAsset(io,state,assetId,part=>parts.push(Buffer.from(part)));
    assert.equal(meta.assetId,assetId);
    assert.equal(meta.sha256,hash(bytes));
    assert.deepEqual(Buffer.concat(parts),bytes);
    const row=await readRow(io,state,'row');
    assert.deepEqual(row.values.files,[assetId]);
    assert.equal(row.body,'![Artwork]('+assetMember(assetId)+')');
    return state.doc;
  });
}

test('verified desktop open reuses a private path and commits direct and rename saves after the view closes',async t=>{
  const f=await fixture(t),origin=new AbortController(),before=await assertCommitted(f,f.bytes);
  const {localPath}=await f.launch({signal:origin.signal});
  assert.match(basename(localPath),/^Эскиз слой 02-[a-f0-9]{8}\.psd$/u);
  assert.equal(dirname(dirname(localPath)),f.tempRoot);
  assert.deepEqual(await readFile(localPath),f.bytes);
  assert.equal((await f.launch()).localPath,localPath);
  assert.deepEqual(f.calls,[localPath,localPath]);
  origin.abort();

  const first=psd(20);
  await writeFile(localPath,first);
  const committed=await until(()=>f.commits[0],'first save');
  assert.deepEqual(committed,{
    path:f.path,documentId:before.id,previousHead:before.head,head:committed.head,assetId
  });
  assert.equal((await assertCommitted(f,first)).head,committed.head);
  assert.equal((await f.launch()).localPath,localPath);

  const second=psd(30,2),pending=join(dirname(localPath),'save.tmp');
  await writeFile(pending,second);
  await rename(pending,localPath);
  await until(()=>f.commits[1],'rename replacement');
  assert.equal(f.commits[1].previousHead,committed.head);
  assert.equal((await assertCommitted(f,second)).revision,before.revision+2);
  await writeFile(localPath,second);
  await delay(180);
  assert.equal(f.commits.length,2);
  assert.equal(f.notices.length,0);
});

test('an invalid save remains recoverable and a later complete PSD is committed',async t=>{
  const f=await fixture(t),{localPath}=await f.launch();
  const incomplete=psd(21,3).subarray(0,41);
  await writeFile(localPath,incomplete);
  const notice=await until(()=>f.notices[0],'incomplete PSD');
  assert.equal(notice.localPath,localPath);
  assert.match(notice.message,/не полностью/u);
  assert.deepEqual(await readFile(localPath),incomplete);
  await assertCommitted(f,f.bytes);
  const complete=psd(21,3);
  await writeFile(localPath,complete);
  await until(()=>f.commits[0],'complete retry');
  await assertCommitted(f,complete);
});

test('a concurrent truncate during hashing is retried when the editor finishes writing',async t=>{
  const f=await fixture(t),{localPath}=await f.launch();
  const expected=await stat(localPath,{bigint:true}),interrupted=Promise.withResolvers();
  const visit=DesktopFile.prototype.visit;
  let changed=false;
  t.mock.method(DesktopFile.prototype,'visit',async function(offset,length,consume){
    if(!changed&&(await this.stat()).ino===expected.ino){
      changed=true;
      await truncate(localPath,1);
      try{return await visit.call(this,offset,length,consume);}
      finally{interrupted.resolve();}
    }
    return visit.call(this,offset,length,consume);
  });
  await writeFile(localPath,psd(29,9));
  await Promise.race([interrupted.promise,delay(3000,null,{ref:false}).then(()=>assert.fail('No interrupted read'))]);
  const final=psd(31,11);
  await writeFile(localPath,final);
  await until(()=>f.commits[0],'stable direct write after interrupted read');
  await assertCommitted(f,final);
  assert.equal(f.notices.length,0);
});

test('a new revision stops the old editor and retains the edited file',async t=>{
  const f=await fixture(t),{localPath}=await f.launch();
  const winner=await writeChange(f.path,{op:'row.add',rowId:'concurrent',title:'Concurrent'});
  const edited=psd(11);
  await writeFile(localPath,edited);
  const notice=await until(()=>f.notices[0],'revision conflict');
  assert.equal(notice.localPath,localPath);
  assert.match(notice.message,/восстановления/u);
  assert.equal(f.commits.length,0);
  assert.equal((await assertCommitted(f,f.bytes)).head,winner.head);
  assert.deepEqual(await readFile(localPath),edited);
  assert.notEqual((await f.launch()).localPath,localPath);
  f.manager.dispose();
  assert.deepEqual(await readFile(localPath),edited);
});

test('a renamed base gives recovery without a retry loop or reopening the moved base',async t=>{
  const f=await fixture(t),{localPath}=await f.launch(),moved=join(f.vaultRoot,'moved.bubabase');
  const original=await readFile(f.path),edited=psd(12);
  await rename(f.path,moved);
  await writeFile(localPath,edited);
  const notice=await until(()=>f.notices[0],'missing base recovery');
  assert.match(notice.message,/восстановления/u);
  assert.deepEqual(await readFile(moved),original);
  assert.deepEqual(await readFile(localPath),edited);
  assert.equal(f.commits.length,0);
});

test('a hard-linked work path cannot be read or published',async t=>{
  const f=await fixture(t),{localPath}=await f.launch();
  const outside=join(f.root,'outside.psd'),outsideBytes=psd(78);
  await writeFile(outside,outsideBytes);
  await rename(localPath,join(dirname(localPath),'original.psd'));
  await link(outside,localPath);
  const notice=await until(()=>f.notices[0],'hardlink refusal');
  assert.match(notice.message,/ссылкой/u);
  await assertCommitted(f,f.bytes);
  assert.deepEqual(await readFile(outside),outsideBytes);
  assert.equal(f.commits.length,0);
});

test('PDF viewer changes remain on disk and plugin shutdown prevents later commits',async t=>{
  const f=await fixture(t,{bytes:pdf('before'),name:'Review.pdf'}),{localPath}=await f.launch();
  assert.equal(canEditExternalAttachment({name:'Review.pdf'}),false);
  await writeFile(localPath,pdf('after'));
  const notice=await until(()=>f.notices[0],'view-only recovery');
  assert.match(notice.message,/для просмотра/u);
  await assertCommitted(f,f.bytes);
  assert.deepEqual(await readFile(localPath),pdf('after'));
  assert.equal(f.commits.length,0);

  const p=await fixture(t);
  const other=await p.launch();
  p.manager.dispose();
  await writeFile(other.localPath,psd(40));
  await delay(180);
  await assertCommitted(p,p.bytes);
  assert.deepEqual(await readFile(other.localPath),psd(40));
  assert.equal(p.commits.length,0);
});

test('a failed launch cleans only an unchanged never-launched file',async t=>{
  const untouched=await fixture(t,{launcher(){throw Error('No associated application');}});
  await assert.rejects(untouched.launch(),/No associated application/);
  assert.deepEqual(await readdir(untouched.tempRoot),[]);

  const edits=psd(77);
  const changed=await fixture(t,{async launcher(local){await writeFile(local,edits);throw Error('Launch failed');}});
  await assert.rejects(changed.launch(),/Launch failed/);
  assert.deepEqual(await readFile(changed.calls[0]),edits);
  await assertCommitted(changed,changed.bytes);
});

test('unsafe extension, mismatched contents and a temporary directory in the vault never launch',async t=>{
  const wrongExtension=await fixture(t,{name:'danger.psd.exe'});
  await assert.rejects(wrongExtension.launch(),/Формат вложения/u);
  const wrongBytes=await fixture(t,{bytes:Buffer.from('MZ payload'),name:'danger.exe.psd'});
  await assert.rejects(wrongBytes.launch(),/не соответствует формату/u);
  assert.deepEqual(await readdir(wrongBytes.tempRoot),[]);
  const inside=await fixture(t,{insideVault:true});
  await assert.rejects(inside.launch(),/за пределами хранилища/u);
  for(const f of [wrongExtension,wrongBytes,inside])assert.deepEqual(f.calls,[]);
});
