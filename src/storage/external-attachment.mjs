import {constants} from 'node:fs';
import {lstat,mkdtemp,open,realpath,rmdir,stat,unlink} from 'node:fs/promises';
import {createHash,randomUUID} from 'node:crypto';
import {homedir,tmpdir} from 'node:os';
import {isAbsolute,join,relative,resolve,sep} from 'node:path';
import {openDocument} from '../model/document.mjs';
import {attachmentImportLimit} from '../model/attachment-limits.mjs';
import {assetMember,attachmentByMember,readAsset} from './attachment-import.mjs';
import {exportDesktopAttachment,replaceDesktopAttachment} from './desktop-attachments.mjs';
import {DesktopFile,sameFile,sameSnapshot} from './desktop-file.cjs';
import {externalAttachmentExtension,InvalidExternalAttachment,validateExternalAttachment} from './external-attachment-formats.mjs';

const readFlags=constants.O_RDONLY|(constants.O_NOFOLLOW??0)|(constants.O_NONBLOCK??0);
const changingFileErrors=new Set(['ENOENT','EBUSY','EACCES','EPERM','ELOOP']);
const editableExtensions=new Set(['psd','psb','docx','pptx']);
const systemTemp=()=>process.platform==='win32'
  ?join(process.env.LOCALAPPDATA||join(homedir(),'AppData','Local'),'Temp')
  :tmpdir();

export function canOpenExternalAttachment(meta){return Boolean(externalAttachmentExtension(meta));}
export function canEditExternalAttachment(meta){return editableExtensions.has(externalAttachmentExtension(meta));}

class WorkingFileChanged extends Error {
  constructor(){super('Рабочая копия изменяется.');}
}

class NeedsNewSave extends Error {}

function sameAsset(a,b){
  return a.assetId===b.assetId&&a.name===b.name&&a.bytes===b.bytes&&a.sha256===b.sha256&&a.crc32===b.crc32;
}

async function optionalStat(path){
  try{return await lstat(path,{bigint:true});}
  catch(error){if(error.code==='ENOENT')return null;throw error;}
}

async function assertWorkingDirectory(session){
  const named=await optionalStat(session.directory);
  if(!named?.isDirectory()||!sameFile(session.directoryStamp,named)){
    throw Error('Папка рабочей копии перемещена или заменена.');
  }
}

async function workingStamp(session){
  await assertWorkingDirectory(session);
  const named=await optionalStat(session.localPath);
  if(!named)return null;
  if(!named.isFile()||named.nlink!==1n||named.ino===0n){
    throw Error('Рабочая копия заменена ссылкой или другим типом файла.');
  }
  return named;
}

async function localIO(read){
  try{return await read();}
  catch(error){
    if(changingFileErrors.has(error.code))throw new WorkingFileChanged();
    throw error;
  }
}

async function useWorkingFile(session,expected,signal,read){
  const named=await localIO(()=>workingStamp(session));
  if(!named||!sameSnapshot(expected,named))throw new WorkingFileChanged();
  const file=new DesktopFile(await localIO(()=>open(session.localPath,readFlags)));
  const assertCurrent=async()=>{
    signal.throwIfAborted();
    const actual=await localIO(()=>file.stat());
    const current=await localIO(()=>workingStamp(session));
    if(actual.nlink!==1n||!current||!sameSnapshot(expected,actual)||!sameSnapshot(expected,current)){
      throw new WorkingFileChanged();
    }
  };
  // A concurrent truncate may cause a short read before the snapshot check.
  // Classify failures at the local descriptor so database errors always reach recovery.
  const guardedRead=async read=>{
    signal.throwIfAborted();
    try{return await localIO(read);}
    catch(error){await assertCurrent();throw error;}
  };
  const source={
    async size(){await assertCurrent();return Number(expected.size);},
    read:(offset,length)=>guardedRead(()=>file.read(offset,length)),
    visit:(offset,length,consume)=>guardedRead(()=>file.visit(offset,length,consume))
  };
  try{
    await assertCurrent();
    return await read(source,assertCurrent);
  }finally{await file.close();}
}

async function workingHash(file,size,signal){
  const hash=createHash('sha256');
  await file.visit(0,size,part=>{signal.throwIfAborted();hash.update(part);});
  return hash.digest('hex');
}

async function discardUnlaunched(session){
  try{
    const current=await workingStamp(session);
    if(current){
      if(!session.savedStamp||!sameSnapshot(session.savedStamp,current))return;
      await unlink(session.localPath);
    }
    await assertWorkingDirectory(session);
    await rmdir(session.directory);
  }catch{/* A changed path or extra file must stay in place. */}
}

async function assertDatabaseSnapshot(path,snapshot,io){
  if(!snapshot?.isFile()||!sameSnapshot(snapshot,await stat(path,{bigint:true}))||
    !sameSnapshot(snapshot,await io.stat())){
    throw Error('База изменилась. Откройте её заново.');
  }
}

async function committedSnapshot(session,result){
  const io=await DesktopFile.open(session.file);
  try{
    const snapshot=await io.stat();
    if(!sameFile(session.snapshot,snapshot))throw Error('Файл базы по этому пути заменён.');
    const state=await openDocument(io);
    const asset=await readAsset(io,state,session.id);
    if(state.doc.id!==session.documentId||state.doc.head!==result.head||!sameAsset(asset,result.asset)){
      throw Error('База изменилась после записи вложения.');
    }
    await assertDatabaseSnapshot(session.file,snapshot,io);
    return snapshot;
  }finally{await io.close();}
}

export function createExternalAttachments({
  openPath,notify,onCommitted,vaultRoot,tempRoot=systemTemp(),pollMs=400,settleMs=1200
}){
  if(typeof openPath!=='function')throw TypeError('An OS file opener is required');
  const active=new Map(),opening=new Map(),shutdown=new AbortController();

  function dispatch(callback,event){
    try{Promise.resolve(callback?.(event)).catch(console.error);}
    catch(error){console.error(error);}
  }

  function recovery(session,error){
    if(shutdown.signal.aborted)return;
    dispatch(notify,{kind:'recovery',path:session.path,localPath:session.localPath,error,
      message:error.message+' Рабочая копия для восстановления: '+session.localPath});
  }

  function stop(session){
    session.controller.abort();
    clearTimeout(session.timer);
  }

  function schedule(session){
    if(session.controller.signal.aborted||shutdown.signal.aborted)return;
    const interval=performance.now()-session.activity>15000?1500:pollMs;
    session.timer=setTimeout(()=>void poll(session),interval);
    session.timer.unref?.();
  }

  async function poll(session){
    const {signal}=session.controller;
    try{
      if(signal.aborted)return;
      const current=await localIO(()=>workingStamp(session));
      if(!current||sameSnapshot(current,session.savedStamp)){
        session.observation=null;
        return;
      }
      const observation=session.observation;
      if(!observation||!sameSnapshot(current,observation.stamp)){
        session.activity=performance.now();
        session.observation={stamp:current,since:session.activity,checked:false};
        return;
      }
      if(observation.checked||performance.now()-observation.since<settleMs)return;
      observation.checked=true;
      const size=Number(current.size);
      if(size>session.maxBytes)throw new NeedsNewSave('Рабочая копия превышает настроенный лимит вложения.');
      const result=await useWorkingFile(session,current,signal,async(source,assertCurrent)=>{
        const sha256=await workingHash(source,size,signal);
        await assertCurrent();
        if(sha256===session.sha256)return null;
        if(!session.editable){
          const correction=canEditExternalAttachment(session.meta)?'Вложение открыто только для чтения.':'Этот формат открывается для просмотра.';
          throw Error(correction+' Правки не записаны в базу.');
        }
        try{await validateExternalAttachment(session.extension,source,size,signal);}
        catch(error){await assertCurrent();throw error;}
        await assertCurrent();
        const request={
          op:'attachment.replace',operationId:randomUUID(),documentId:session.documentId,
          expectedHead:session.head,assetId:session.id,expectedSha256:session.sha256,
          name:session.meta.name,bytes:size,sha256
        };
        if(session.actor!==undefined)request.actor=session.actor;
        return replaceDesktopAttachment(session.file,request,source,{expectedSnapshot:session.snapshot,signal,vaultRoot});
      });
      session.savedStamp=current;
      if(!result)return;
      const previousHead=session.head;
      session.head=result.head;
      session.meta=result.asset;
      session.sha256=result.asset.sha256;
      if(signal.aborted||shutdown.signal.aborted)return;
      // Report the committed revision even if another writer has since moved the current head.
      try{session.snapshot=await committedSnapshot(session,result);}
      finally{
        if(!shutdown.signal.aborted)dispatch(onCommitted,{
          path:session.path,documentId:session.documentId,previousHead,head:result.head,assetId:session.id
        });
      }
    }catch(error){
      if(signal.aborted||shutdown.signal.aborted)return;
      if(error instanceof WorkingFileChanged){
        // An editor can briefly remove, lock or replace the path while saving.
        // The next pass rechecks pathname identity before it reads any bytes.
        session.observation=null;
        return;
      }
      recovery(session,error);
      if(!(error instanceof InvalidExternalAttachment||error instanceof NeedsNewSave))stop(session);
    }finally{schedule(session);}
  }

  async function createWorkingDirectory(name,extension){
    const root=await realpath(tempRoot);
    if(vaultRoot){
      const relation=relative(await realpath(vaultRoot),root);
      if(!relation||(!isAbsolute(relation)&&relation!=='..'&&!relation.startsWith('..'+sep))){
        throw Error('Временная папка должна находиться за пределами хранилища.');
      }
    }
    const directory=await mkdtemp(join(root,'buba-bases-'));
    const directoryStamp=await lstat(directory,{bigint:true});
    if(!directoryStamp.isDirectory()||directoryStamp.ino===0n||
      (process.platform!=='win32'&&(directoryStamp.mode&0o077n)!==0n)){
      throw Error('Не удалось создать закрытую временную папку.');
    }
    let stem=Array.from(name.slice(0,-extension.length-1).normalize('NFKC')
      .replace(/[^\p{L}\p{N} _-]+/gu,' ').replace(/ +/gu,' ').trim()).slice(0,60).join('').trim();
    if(!stem||/^(?:con|prn|aux|nul|com[0-9]|lpt[0-9])$/iu.test(stem))stem='Вложение';
    const localPath=join(directory,stem+'-'+randomUUID().slice(0,8)+'.'+extension);
    return {directory,directoryStamp,localPath};
  }

  async function launch(options,key,file,extension){
    const {path,io,state,id,meta,expectedSnapshot,editable,actor}=options;
    const signals=[shutdown.signal];
    if(options.signal)signals.push(options.signal);
    const signal=AbortSignal.any(signals);
    signal.throwIfAborted();

    async function readOriginal(){
      signal.throwIfAborted();
      await assertDatabaseSnapshot(file,expectedSnapshot,io);
      const current=await openDocument(io);
      if(current.doc.id!==state.doc.id||current.doc.head!==state.doc.head||current.archive.size!==state.archive.size){
        throw Error('База изменилась. Откройте её заново.');
      }
      const member=id===undefined?meta.member:assetMember(id);
      const asset=await attachmentByMember(io,current,member);
      if(!sameAsset(asset,meta)||asset.assetId!==id)throw Error('Вложение изменилось. Откройте его заново.');
      const writable=editable===true&&!current.readOnly&&!current.doc.locked&&id!==undefined&&canEditExternalAttachment(asset);
      const existing=active.get(key);
      if(existing&&!existing.controller.signal.aborted&&sameSnapshot(existing.snapshot,expectedSnapshot)&&existing.documentId===current.doc.id&&
        existing.head===current.doc.head&&sameAsset(existing.meta,asset)&&existing.editable===writable){
        const working=await workingStamp(existing);
        if(!working)throw Error('Рабочая копия недоступна по адресу '+existing.localPath);
        await useWorkingFile(existing,working,signal,async(reader,assertCurrent)=>{
          await validateExternalAttachment(extension,reader,Number(working.size),signal);
          await assertCurrent();
        });
        await assertDatabaseSnapshot(file,expectedSnapshot,io);
        return {session:existing,existing,approvedStamp:working};
      }
      const session={
        ...await createWorkingDirectory(asset.name,extension),path,file,extension,id,meta:asset,
        documentId:current.doc.id,head:current.doc.head,snapshot:expectedSnapshot,editable:writable,
        actor:actor===undefined?undefined:structuredClone(actor),maxBytes:attachmentImportLimit(current.doc),
        controller:new AbortController()
      };
      try{
        const exported=await exportDesktopAttachment(io,current,member,session.localPath,{signal});
        session.savedStamp=await workingStamp(session);
        if(!session.savedStamp||session.savedStamp.size!==BigInt(asset.bytes)||!sameAsset(exported,asset)){
          throw Error('Не удалось подтвердить экспорт вложения.');
        }
        await useWorkingFile(session,session.savedStamp,signal,async(reader,assertCurrent)=>{
          await validateExternalAttachment(extension,reader,asset.bytes,signal);
          session.sha256=await workingHash(reader,asset.bytes,signal);
          await assertCurrent();
          if(asset.sha256&&session.sha256!==asset.sha256)throw Error('Контрольная сумма рабочей копии изменилась.');
        });
        await assertDatabaseSnapshot(file,expectedSnapshot,io);
        return {session,existing,approvedStamp:session.savedStamp};
      }catch(error){
        await discardUnlaunched(session);
        throw error;
      }
    }

    const {session,existing,approvedStamp}=await (io.duringRead?io.duringRead(readOriginal):readOriginal());
    try{
      const current=await workingStamp(session);
      if(!current||!sameSnapshot(approvedStamp,current))throw new WorkingFileChanged();
      signal.throwIfAborted();
      const failure=await openPath(session.localPath);
      if(failure!=='')throw Error('Не удалось открыть внешнее приложение. '+String(failure||''));
    }catch(error){
      if(session!==existing)await discardUnlaunched(session);
      throw error;
    }
    session.activity=performance.now();
    if(session!==existing&&!shutdown.signal.aborted){
      if(existing&&!existing.controller.signal.aborted){
        stop(existing);
        recovery(existing,Error('Открыта другая ревизия базы. Предыдущая рабочая копия больше не записывается в базу.'));
      }
      active.set(key,session);
      schedule(session);
    }
    // Once handed to the OS the editor may keep this path open after Obsidian quits.
    return {localPath:session.localPath};
  }

  return {
    async open(options){
      if(!isAbsolute(options.path))throw Error('Ожидался абсолютный путь к базе.');
      const extension=externalAttachmentExtension(options.meta);
      if(!extension)throw Error('Формат вложения недоступен для открытия во внешнем приложении.');
      const file=resolve(options.path),key=file+'\0'+(options.id??options.meta.member);
      const task=Promise.resolve(opening.get(key)).catch(()=>{}).then(()=>launch(options,key,file,extension));
      opening.set(key,task);
      try{return await task;}
      finally{if(opening.get(key)===task)opening.delete(key);}
    },
    dispose(){
      shutdown.abort();
      for(const session of active.values())stop(session);
      active.clear();
    }
  };
}
