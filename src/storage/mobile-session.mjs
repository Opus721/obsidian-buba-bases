import {readJson} from './zip-store.mjs';
import {blobReader} from './bounded-reader.mjs';
import {openDocument,prepareChange} from '../model/document.mjs';
import {canChangeBaseLock} from '../model/base-lock.mjs';

export const fileIO=file=>({blob:file,size:async()=>file.size,read:blobReader(file)});

export function mobileTarget(sourcePath,label){
  const folder=sourcePath.slice(0,sourcePath.lastIndexOf('/')+1);
  const sourceName=sourcePath.slice(folder.length).replace(/\.(bubabase|buba-stage)$/i,'');
  const title=sourceName.replace(/ \((?:версия \d+|копия|восстановлено) [0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\)$/i,'');
  const suffix=' ('+label+' '+crypto.randomUUID()+').bubabase';
  const encoder=new TextEncoder();
  let prefix='',nameBytes=encoder.encode(suffix).length;
  for(const character of title){
    nameBytes+=encoder.encode(character).length;
    if(nameBytes>255)break;
    prefix+=character;
  }
  return folder+prefix+suffix;
}

async function catalogueSignature(state){
  const entries=[...state.archive.entries];
  const signature=JSON.stringify(entries.map(([name,e])=>[name,e.start,e.length,e.crc]));
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(signature));
  return new Uint8Array(hash).join('.');
}
export async function matchRevision(expected,actual,{allowBaseLockChange=false}={}){
  if((allowBaseLockChange?!canChangeBaseLock(actual):actual.readOnly)||actual.doc.id!==expected.doc.id||actual.doc.head!==expected.doc.head||
      actual.archive.size!==expected.archive.size||await catalogueSignature(actual)!==await catalogueSignature(expected))
    throw Error('Исходная версия изменилась. Исходная база сохранена.');
}

async function confirmDelta(file,before,edit,operationId){
  const io=fileIO(file),state=await openDocument(io);
  return confirmAppendedRevision(io,state,before,edit,operationId);
}

export async function confirmAppendedRevision(io,state,before,edit,operationId){
  const position=before.archive.size;
  if(state.readOnly||state.doc.id!==before.doc.id||state.doc.parent!==before.doc.head||
      state.doc.head!==edit.head||state.doc.revision!==before.doc.revision+1||
      state.archive.size!==position+edit.bytes.length)throw Error('Записанная версия не прошла повторное открытие');
  for(let offset=0;offset<edit.bytes.length;offset+=65536){
    const expected=edit.bytes.subarray(offset,offset+65536);
    const actual=await io.read(position+offset,expected.length);
    if(actual.length!==expected.length||!actual.every((value,i)=>value===expected[i]))throw Error('Повреждены записанные данные');
  }
  const receipt=await readJson(io,state.archive,'history/'+operationId+'.json');
  if(receipt.head!==edit.head||receipt.parent!==before.doc.head)throw Error('Не найдена сохранённая операция');
  return state;
}

// Stage only on an application-owned fresh pathname. The source pathname is never a write target.
export async function saveMobileVersion({adapter,sourcePath,state,request,selectSnapshot}){
  const allowBaseLockChange=request.op==='base.setLocked'&&request.locked===false;
  if((allowBaseLockChange?!canChangeBaseLock(state):state.readOnly)||request.documentId!==state.doc.id||request.expectedHead!==state.doc.head)throw Error('Устаревшая версия базы');
  const id=crypto.randomUUID();
  const folder=sourcePath.slice(0,sourcePath.lastIndexOf('/')+1);
  const stage=folder+'Buba-'+id+'.buba-stage',target=mobileTarget(sourcePath,'версия '+(state.doc.revision+1));
  if(await adapter.exists(stage)||await adapter.exists(target))throw Error('Путь версии уже занят');
  let published=false,uncertain=false;
  try{
    // Include copying in cleanup because an adapter can leave a partial stage before rejecting.
    await adapter.copy(sourcePath,stage);
    const snapshot=await selectSnapshot(stage,'base');
    if(snapshot.name!==stage.split('/').pop())throw Error('Выберите указанную рабочую копию');
    const io=fileIO(snapshot),fresh=await openDocument(io);
    await matchRevision(state,fresh,{allowBaseLockChange});
    const edit=await prepareChange(io,fresh,request);
    if(!edit)throw Error('Изменения отсутствуют');
    const stat=await adapter.stat(stage);
    if(stat?.size!==snapshot.size)throw Error('Рабочая копия изменилась');
    await adapter.appendBinary(stage,edit.bytes.buffer.slice(edit.bytes.byteOffset,edit.bytes.byteOffset+edit.bytes.byteLength));
    const actual=await adapter.stat(stage);
    if(actual?.size!==stat.size+edit.bytes.byteLength)throw Error('Неполная запись рабочей копии');
    const saved=await selectSnapshot(stage,'saved');
    if(saved.name!==stage.split('/').pop()||saved.size!==actual.size)throw Error('Выберите записанную рабочую копию');
    await confirmDelta(saved,fresh,edit,request.operationId);
    if(await adapter.exists(target))throw Error('Путь новой версии уже занят');
    uncertain=true;
    await adapter.rename(stage,target);
    published=true;
    if((await adapter.stat(target))?.size!==actual.size)throw Error('Проверьте сохранённую версию '+target);
    return {path:target,head:edit.head,documentId:state.doc.id,revision:state.doc.revision+1,appendBytes:edit.bytes.length};
  }finally{
    if(!published&&!uncertain&&await adapter.exists(stage))await adapter.remove(stage);
  }
}

export async function assertVaultDirectory(directory,adapter,sourcePath){
  const folder=sourcePath.slice(0,sourcePath.lastIndexOf('/')+1);
  const name='Buba-check-'+crypto.randomUUID()+'.tmp';
  const path=folder+name,token=crypto.randomUUID();
  if(await adapter.exists(path))throw Error('Путь проверочного файла уже занят');
  let marker,proven=false;
  try{
    await adapter.write(path,token);
    marker=await directory.getFileHandle(name);
    const proof=await marker.getFile();
    if(proof.size!==token.length||await proof.text()!==token||await adapter.read(path)!==token)
      throw Error('Папка хранилища не подтверждена');
    proven=true;
  }finally{
    if(await adapter.exists(path)&&await adapter.read(path)===token)await adapter.remove(path);
    else{
      // A folder move can leave the marker accessible only through the old directory handle.
      if(marker&&typeof directory.removeEntry==='function'){
        const current=await directory.getFileHandle(name).catch(()=>null);
        if(current&&await marker.isSameEntry(current)===true&&await (await current.getFile()).text()===token)
          await directory.removeEntry(name);
      }
      if(proven)throw Error('Папка хранилища изменилась во время проверки');
    }
  }
}

export function bindMobileHandle(directory,name,handle,assertDirectory){
  return {
    name,
    getFile:()=>handle.getFile(),
    requestPermission:options=>handle.requestPermission(options),
    createWritable:options=>handle.createWritable(options),
    async assertCurrent(){
      let cause;
      try{
        if(assertDirectory)await assertDirectory();
        const current=await directory.getFileHandle(name);
        if(await handle.isSameEntry(current)===true)return;
      }catch(error){cause=error;}
      throw Error('Не удалось подтвердить файл по исходному пути. Откройте базу заново.',{cause});
    }
  };
}

export async function saveMobileHandle(handle,state,request){
  const allowBaseLockChange=request.op==='base.setLocked'&&request.locked===false;
  await handle.assertCurrent();
  const snapshot=await handle.getFile();
  await matchRevision(state,await openDocument(fileIO(snapshot)),{allowBaseLockChange});
  await handle.assertCurrent();
  const writer=await handle.createWritable({keepExistingData:true,mode:'exclusive'});
  let closed=false;
  try{
    let unsupported;
    try{unsupported=await handle.createWritable({mode:'exclusive'});}
    catch(error){if(error.name!=='NoModificationAllowedError')throw error;}
    if(unsupported){await unsupported.abort();throw Error('Система не подтвердила эксклюзивную запись. Сохраните отдельную версию.');}
    const current=await handle.getFile(), io=fileIO(current);
    const checkCurrent=async file=>{
      if(file.lastModified!==snapshot.lastModified)throw Error('Исходная версия изменилась. Исходная база сохранена.');
      const fresh=await openDocument(fileIO(file));
      await matchRevision(state,fresh,{allowBaseLockChange});
      return fresh;
    };
    const fresh=await checkCurrent(current);
    const edit=await prepareChange(io,fresh,request);
    if(!edit)throw Error('Изменения отсутствуют');
    await handle.assertCurrent();
    await writer.write({type:'write',position:current.size,data:edit.bytes});
    // The writable stream stages changes until close. Recheck the visible source
    // before that publication, even while the provider grants local exclusion.
    await checkCurrent(await handle.getFile());
    await handle.assertCurrent();
    let closeError;
    try{
      await writer.close();
      closed=true;
    }catch(error){closeError=error;}
    // Even an ambiguous close is accepted if the exact commit is visible at this path.
    await handle.assertCurrent();
    const saved=await handle.getFile();
    let confirmed;
    try{confirmed=await confirmDelta(saved,fresh,edit,request.operationId);}
    catch(error){
      if(closeError)throw Error('Система не подтвердила запись ('+closeError.name+'). Можно сохранить правку отдельной версией.',{cause:error});
      throw error;
    }
    await handle.assertCurrent();
    closed=true;
    return {file:saved,head:edit.head,revision:confirmed.doc.revision};
  }finally{if(!closed)await writer.abort().catch(()=>{});}
}
