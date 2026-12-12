import {openDocument,prepareChange} from '../model/document.mjs';
import {fileIO,matchRevision,confirmAppendedRevision} from './mobile-session.mjs';
import {resourceReader} from './bounded-reader.mjs';
import {prepareAttachmentCommit,verifyPublishedImport} from './attachment-import.mjs';

function requirePath(vault,file,path){
  if(!path||file.path!==path||vault.getFileByPath(path)!==file)throw Error('Файл перемещён или заменён. Перечитайте базу.');
}
function matchesFileStat(current,expected){
  return current?.type==='file'&&current.size===expected.size&&
    current.mtime===expected.mtime&&current.ctime===expected.ctime;
}
export async function androidVaultSnapshot(vault,file,path){
  requirePath(vault,file,path);
  const initial=await vault.adapter.stat(path);
  if(initial?.type!=='file')throw Error('Файл недоступен');
  async function check(){
    const current=await vault.adapter.stat(path);
    requirePath(vault,file,path);
    if(!matchesFileStat(current,initial))throw Error('Файл изменился. Перечитайте базу.');
  }
  if(initial.size<=65536){
    const bytes=await vault.readBinary(file);
    await check();
    if(bytes.byteLength!==initial.size)throw Error('Неполное чтение базы');
    return {io:fileIO(new Blob([bytes])),check};
  }
  const size=async()=>initial.size;
  const url=new URL(vault.getResourcePath(file),location.href);
  if(url.origin!==location.origin)throw Error('Для чтения базы нужен локальный ресурс Obsidian.');
  const range=resourceReader(()=>url.href,size,fetch,{stopAtEnd:true});
  return {io:{size,async read(start,length){
    await check();
    const data=await range(start,length);
    await check();
    return data;
  }},check};
}

// Web Locks serialize cooperating Buba editors in this origin. The last stat
// and append are separate host operations for an external sync provider.
export async function saveAndroidVaultEdit({vault,file,path,state,request,attachment,active,scope,locks}){
  const lock='buba-bases/write/'+JSON.stringify([scope,path]);
  return locks.request(lock,async()=>{
    const checkView=()=>{
      if(!active())throw Error('Редактор уже показывает другой файл или ревизию.');
      requirePath(vault,file,path);
    };
    checkView();
    const source=await androidVaultSnapshot(vault,file,path);
    const before=await openDocument(source.io);
    await matchRevision(state,before,{allowBaseLockChange:!attachment&&request.op==='base.setLocked'&&request.locked===false});
    const edit=attachment?await prepareAttachmentCommit(source.io,before,request,attachment)
                       :await prepareChange(source.io,before,request);
    if(!edit)return {io:source.io,head:before.doc.head,revision:before.doc.revision};
    let position=before.archive.size,previousAppend,writeError;
    const parts=attachment?edit.parts():[edit.bytes];
    const end=position+(attachment?edit.byteLength:edit.bytes.length);
    try{
      for await(const part of parts){
        if(previousAppend){
          const current=await vault.adapter.stat(path);
          if(!matchesFileStat(current,previousAppend))throw Error('Файл изменился. Перечитайте базу.');
        }else await source.check();
        checkView();
        await vault.appendBinary(file,part.buffer.slice(part.byteOffset,part.byteOffset+part.byteLength));
        position+=part.byteLength;
        if(position<end){
          // Capture our new file metadata before reading the next attachment part.
          previousAppend=await vault.adapter.stat(path);
          if(previousAppend?.type!=='file'||previousAppend.size!==position)
            throw Error('Файл изменился. Перечитайте базу.');
        }
      }
    }catch(error){writeError=error;}
    // A rejected system call may already have committed. Acknowledge only the
    // exact receipt and bytes, never retry the append implicitly.
    try{
      const saved=await androidVaultSnapshot(vault,file,path);
      const after=await openDocument(saved.io);
      if(attachment){
        if(after.archive.size!==before.archive.size+edit.byteLength)throw Error('Неполная загрузка вложения');
        await verifyPublishedImport(saved.io,request,edit);
      }else await confirmAppendedRevision(saved.io,after,before,edit,request.operationId);
      await saved.check();
      return {io:saved.io,head:after.doc.head,revision:after.doc.revision,asset:edit.meta};
    }catch(error){throw writeError??error;}
  });
}
