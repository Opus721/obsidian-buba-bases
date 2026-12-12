import {open,link,unlink} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {randomUUID} from 'node:crypto';
import {DesktopFile} from './desktop-file.cjs';
import {withDesktopWriter} from './desktop-transaction.mjs';
import {createDocument,openDocument,prepareChange,requireInterpretableDocument} from '../model/document.mjs';
import {readJson} from './zip-store.mjs';

export async function createFile(path,title){
  const temp=join(dirname(path),'.buba-new-'+randomUUID()+'.tmp');
  const handle=await open(temp,'wx',0o600);
  try{
    try{await handle.writeFile(createDocument(title));await handle.sync();}finally{await handle.close();}
    const reader=await DesktopFile.open(temp);
    try{await openDocument(reader);}finally{await reader.close();}
    await link(temp,path);
  }finally{await unlink(temp);}
}
function canonical(value){
  if(Array.isArray(value))return value.map(canonical);
  if(value!==null&&typeof value==='object')return Object.fromEntries(Object.keys(value).sort().map(k=>[k,canonical(value[k])]));
  return value;
}
export async function applyRequest(path,request,{dryRun=false,expectedSnapshot}={}){
  if(!request||typeof request.operationId!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/.test(request.operationId))throw Error('Invalid operation ID');
  return withDesktopWriter(path,{dryRun,expectedSnapshot},async tx=>{
    const {io}=tx;
    const state=requireInterpretableDocument(await openDocument(io));
    const receipt='history/'+request.operationId+'.json';
    if(state.archive.entries.has(receipt)){
      const prior=await readJson(io,state.archive,receipt);
      if(JSON.stringify(canonical(prior.request))!==JSON.stringify(canonical(request)))throw Error('Operation ID reused for different content');
      await tx.assertCurrent();
      return {applied:false,replayed:true,head:prior.head,revision:prior.revision};
    }
    const edit=await prepareChange(io,state,request);
    await tx.assertCurrent();
    if(!edit||dryRun)return {applied:false,dryRun,currentHead:state.doc.head,appendBytes:edit?.bytes.length||0};
    await io.appendAt(state.archive.size,edit.bytes);
    let index=0;
    await io.visit(state.archive.size,edit.bytes.length,part=>{
      if(!part.every((byte,i)=>edit.bytes[index+i]===byte))throw Error('Incomplete commit; inspect before retry');
      index+=part.length;
    });
    const after=await tx.confirmHead(edit.head);
    return {applied:true,head:after.doc.head,revision:after.doc.revision};
  });
}
