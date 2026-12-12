import {fileIO,mobileTarget} from './mobile-session.mjs';
import {verifiedRevision} from './verified-revision.mjs';
import {openDocument} from '../model/document.mjs';

const PAGE=65536;

// Header plus payload of adjacent small members usually occupy the same page of this immutable snapshot.
function snapshotIO(file){
  const source=fileIO(file);
  let offset=-1,buffer;
  async function read(start,length){
    if(length===0)return new Uint8Array(0);
    if(buffer&&start>=offset&&start+length<=offset+buffer.length)return buffer.subarray(start-offset,start-offset+length);
    const size=Math.min(file.size-start,Math.max(PAGE,length));
    const bytes=await source.read(start,size);
    if(bytes.length!==size||bytes.length<length)throw Error('Incomplete recovery read');
    offset=start;buffer=bytes;
    return bytes.subarray(0,length);
  }
  async function visit(start,length,consume){
    for(let pos=0;pos<length;pos+=PAGE)await consume(await read(start+pos,Math.min(PAGE,length-pos)));
  }
  return {size:source.size,read,visit};
}

export async function copyMobileCommitted({adapter,sourcePath,selectSnapshot,backup=false,validateInput,label}){
  const folder=sourcePath.slice(0,sourcePath.lastIndexOf('/')+1);
  const stage=folder+'Buba-'+crypto.randomUUID()+'.buba-stage';
  const restored=folder+'Buba-'+crypto.randomUUID()+'.buba-stage';
  const target=mobileTarget(sourcePath,label??(backup?'копия':'восстановлено'));
  for(const name of [stage,restored,target])if(await adapter.exists(name))throw Error('Destination occupied');
  let candidate=stage,createdStage=false,createdRestored=false,publishing=false;
  async function snapshot(path,phase){
    const stat=await adapter.stat(path);
    const file=await selectSnapshot(path,phase);
    if(!stat||file.name!==path.split('/').pop()||stat.size!==file.size)throw Error('Выбран другой файл или размер изменился');
    return snapshotIO(file);
  }
  try{
    createdStage=true;
    await adapter.copy(sourcePath,stage);
    const io=await snapshot(stage,'base');
    if(validateInput)await validateInput(io);
    const sourceSize=await io.size();
    const {state,length,damaged}=await verifiedRevision(io,sourceSize,backup);
    if(length!==sourceSize){
      candidate=restored;
      createdRestored=true;
      await adapter.writeBinary(restored,new ArrayBuffer(0));
      await io.visit(0,length,part=>adapter.appendBinary(restored,part.buffer.slice(part.byteOffset,part.byteOffset+part.byteLength)));
      const check=await snapshot(restored,'saved');
      if(await check.size()!==length)throw Error('Incomplete recovery output');
      const after=await openDocument(check);
      if(after.doc.head!==state.doc.head||after.doc.id!==state.doc.id||after.archive.committedSize!==length)throw Error('Recovered version mismatch');
      let position=0;
      await check.visit(0,length,async part=>{
        const original=await io.read(position,part.length);
        if(!part.every((byte,i)=>byte===original[i]))throw Error('Recovered bytes differ');
        position+=part.length;
      });
    }
    const staged=await adapter.stat(candidate);
    if(staged?.size!==length)throw Error('Размер проверенной копии изменился');
    if(await adapter.exists(target))throw Error('Destination occupied');
    publishing=true;
    try{await adapter.rename(candidate,target);}
    catch(error){throw Error('Проверьте наличие файла '+target+' и рабочей копии '+candidate+'. '+error.message);}
    if((await adapter.stat(target))?.size!==length)throw Error('Проверьте результат восстановления: '+target);
    return {path:target,documentId:state.doc.id,head:state.doc.head,bytes:length,incompleteTailBytes:sourceSize-length,discardedCorruptCommits:damaged};
  }finally{
    // An ambiguous rename leaves its candidate for explicit recovery. The original is never an output path.
    for(const [path,owned] of [[stage,createdStage],[restored,createdRestored]]){
      if(owned&&(!publishing||path!==candidate)&&await adapter.exists(path))await adapter.remove(path);
    }
  }
}
