import {createHash,randomUUID} from 'node:crypto';
import net from 'node:net';
import path from 'node:path';
import {open,stat,unlink} from 'node:fs/promises';
import {DesktopFile,sameFile,sameSnapshot} from './desktop-file.cjs';
import {openDocument} from '../model/document.mjs';
import {copyFromHandle} from './recover-file.mjs';

const busy='This document already has an active or interrupted writer. Если сохранение завершилось аварийно, выберите «Восстановить в отдельный файл» и продолжите работу с проверенной копией.';
async function physicalLock(info){
  if(!info.isFile()||info.ino===0n)throw Error('The filesystem does not supply a stable file identity');
  const key=createHash('sha256').update(info.dev+':'+info.ino).digest('hex').slice(0,40);
  const name='buba-bases-writer-'+key;
  // Windows named pipes and Linux abstract sockets disappear if the process exits.
  // macOS uses a local Unix socket. Recovery to a fresh file also gets a new inode.
  const endpoint=process.platform==='win32'?path.win32.join('\\\\.\\pipe',name):
    process.platform==='linux'?String.fromCharCode(0)+name:path.posix.join('/tmp',name+'.sock');
  const server=net.createServer(socket=>socket.destroy());
  await new Promise((resolve,reject)=>{
    const error=err=>reject(err.code==='EADDRINUSE'?Error(busy):err);
    server.once('error',error);
    server.listen({path:endpoint,exclusive:true},()=>{
      server.off('error',error);
      resolve();
    });
  });
  server.unref();
  return ()=>new Promise((resolve,reject)=>server.close(err=>err?reject(err):resolve()));
}
async function releasePathLock(lock,ticket){
  try{
    const owned=await ticket.stat({bigint:true});
    const named=await stat(lock,{bigint:true}).catch(error=>{
      if(error.code!=='ENOENT')throw error;
      return null;
    });
    if(named&&sameFile(owned,named))await unlink(lock);
  }finally{await ticket.close();}
}

export async function withDesktopWriter(file,{dryRun=false,expectedSnapshot},action){
  const lock=file+'.buba-lock';
  let ticket,releasePhysical,io;
  try{
    if(!dryRun){
      try{ticket=await open(lock,'wx',0o600);}catch(e){if(e.code==='EEXIST')throw Error(busy);throw e;}
    }
    io=await DesktopFile.open(file,!dryRun);
    const initial=await io.stat();
    if(expectedSnapshot&&!sameSnapshot(expectedSnapshot,initial))throw Error('Document or its path changed before writing');
    if(!dryRun)releasePhysical=await physicalLock(initial);
    const assertCurrent=async()=>{
      const named=await stat(file,{bigint:true});
      if(!sameSnapshot(initial,named)||!sameSnapshot(initial,await io.stat()))throw Error('Document or its path changed before writing');
    };
    await assertCurrent();
    const confirmHead=async expectedHead=>{
      const committed=await openDocument(io);
      if(committed.doc.head!==expectedHead||committed.archive.size!==committed.archive.committedSize)throw Error('Commit confirmation failed; inspect before retry');
      let fresh;
      let changed;
      try{
        fresh=await DesktopFile.open(file);
        const observed=await fresh.stat();
        if(!sameFile(initial,observed))throw Error('The destination now refers to another file');
        const actual=await openDocument(fresh);
        if(actual.doc.id!==committed.doc.id||actual.doc.head!==expectedHead||
           actual.archive.committedSize!==committed.archive.committedSize||actual.archive.size!==actual.archive.committedSize||
           !sameSnapshot(observed,await stat(file,{bigint:true})))throw Error('The visible revision changed');
      }catch(error){changed=error;}
      finally{if(fresh)await fresh.close();}
      if(changed){
        const target=path.join(path.dirname(file),'Buba-recovered-edit-'+randomUUID()+'.bubabase');
        await copyFromHandle(io,target,{backup:true,expectedHead});
        throw Error('The selected path changed. Your verified edit was saved separately: '+target,{cause:changed});
      }
      return committed;
    };
    return await action({io,assertCurrent,confirmHead});
  }finally{
    try{if(io)await io.close();}
    finally{
      try{if(releasePhysical)await releasePhysical();}
      finally{if(ticket)await releasePathLock(lock,ticket);}
    }
  }
}
