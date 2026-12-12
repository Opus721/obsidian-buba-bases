import {isDeepStrictEqual} from 'node:util';
import {open,unlink,link,readFile,mkdtemp,rmdir,realpath} from 'node:fs/promises';
import {homedir,tmpdir} from 'node:os';
import {dirname,isAbsolute,join,relative,resolve,sep} from 'node:path';
import {randomUUID} from 'node:crypto';
import {DesktopFile} from './desktop-file.cjs';
import {withDesktopWriter} from './desktop-transaction.mjs';
import {openDocument,requireInterpretableDocument} from '../model/document.mjs';
import {
  checkImportRequest,prepareAttachmentCommit,verifyPublishedImport,
  checkReplaceRequest,prepareAttachmentReplacement,verifyPublishedReplacement,
  verifiedMemberBytes,readAsset,assetMember,listAssets,assetUses
} from './attachment-import.mjs';
import {readJson} from './zip-store.mjs';

async function writeAt(handle,bytes,position){
  let written=0;
  while(written<bytes.length){
    const part=await handle.write(bytes,written,bytes.length-written,position+written);
    if(!part.bytesWritten)throw Error('Incomplete asset write');
    written+=part.bytesWritten;
  }
}
export async function importDesktopAttachment(path,request,source,{dryRun=false,expectedSnapshot}={}){
  checkImportRequest(request);
  return writeDesktopAttachment(path,request,source,{dryRun,expectedSnapshot},prepareAttachmentCommit,verifyPublishedImport);
}
export async function replaceDesktopAttachment(path,request,source,{dryRun=false,expectedSnapshot,signal,vaultRoot}={}){
  const operation=structuredClone(request);
  checkReplaceRequest(operation);
  return writeDesktopAttachment(path,operation,source,{dryRun,expectedSnapshot,signal,vaultRoot,privateStage:true},
    prepareAttachmentReplacement,verifyPublishedReplacement);
}
function replacementTempRoot(){
  // A redirected Windows TEMP can be shared. Use the per-user local directory.
  if(process.platform==='win32'){
    return join(process.env.LOCALAPPDATA||join(homedir(),'AppData','Local'),'Temp');
  }
  return tmpdir();
}
async function privateStageDirectory(path,vaultRoot){
  const root=await realpath(replacementTempRoot());
  const vault=await realpath(vaultRoot??dirname(path));
  const position=relative(vault,root);
  if(!isAbsolute(position)&&position!=='..'&&!position.startsWith('..'+sep)){
    throw Error('Attachment staging must be outside the vault');
  }
  return mkdtemp(join(root,'buba-attachment-stage-'));
}
async function writeDesktopAttachment(path,request,source,{dryRun,expectedSnapshot,signal,vaultRoot,privateStage},prepare,verify){
  signal?.throwIfAborted();
  return withDesktopWriter(path,{dryRun,expectedSnapshot},async tx=>{
    const io=tx.io;
    const state=requireInterpretableDocument(await openDocument(io));
    if(request.documentId!==state.doc.id)throw Error('Wrong document');
    const event='history/'+request.operationId+'.json';
    if(state.archive.entries.has(event)){
      const receipt=await readJson(io,state.archive,event);
      const old=receipt.request;
      if(!isDeepStrictEqual(old,request))throw Error('Operation ID already used');
      await tx.assertCurrent();
      return {applied:false,replayed:true,head:receipt.head,revision:receipt.revision};
    }
    const edit=await prepare(io,state,request,source);
    signal?.throwIfAborted();
    if(dryRun){
      await tx.assertCurrent();
      return {applied:false,dryRun:true,appendBytes:edit.byteLength,currentHead:state.doc.head};
    }
    const stageDir=privateStage?await privateStageDirectory(path,vaultRoot):null;
    const temp=stageDir?join(stageDir,'payload'):join(dirname(path),'.buba-import-'+randomUUID()+'.tmp');
    let stage;
    try{
      stage=await open(temp,'wx+',0o600);
      let staged=0;
      for await(const bytes of edit.parts()){
        signal?.throwIfAborted();
        await writeAt(stage,bytes,staged);staged+=bytes.length;
      }
      if(staged!==edit.byteLength)throw Error('Incomplete staging file');
      const fresh=await openDocument(io);
      if(fresh.doc.id!==state.doc.id||fresh.doc.head!==state.doc.head||fresh.archive.size!==state.archive.size)throw Error('Source changed');
      await tx.assertCurrent();
      signal?.throwIfAborted();
      let destination=state.archive.size;
      await new DesktopFile(stage).visit(0,staged,async part=>{
        await io.appendAt(destination,part,{sync:false});destination+=part.length;
      });
      await io.handle.sync();
      await verify(io,request,edit);
      await tx.confirmHead(edit.head);
      return {applied:true,head:edit.head,revision:edit.revision,asset:edit.meta,appendBytes:edit.byteLength};
    }finally{
      try{
        if(stage)try{await stage.close();}finally{await unlink(temp);}
      }finally{if(stageDir)await rmdir(stageDir);}
    }
  });
}
export async function exportDesktopAttachment(io,state,member,target,{signal}={}){
  async function save(){
    signal?.throwIfAborted();
    const temp=join(dirname(target),'.buba-export-'+randomUUID()+'.tmp');
    const writer=await open(temp,'wx',0o600),stream=verifiedMemberBytes(io,state,member);
    let part,position=0;
    try{
      try{
        while(!(part=await stream.next()).done){
          signal?.throwIfAborted();
          await writeAt(writer,part.value,position);
          position+=part.value.length;
        }
        await writer.sync();
      }finally{
        try{await stream.return();}finally{await writer.close();}
      }
      signal?.throwIfAborted();
      await link(temp,target);
      return part.value;
    }finally{await unlink(temp);}
  }
  return io.duringRead?io.duringRead(save):save();
}

export async function exportDesktopAsset(path,id,target){
  const io=await DesktopFile.open(path);
  try{
    const state=requireInterpretableDocument(await openDocument(io));
    await readAsset(io,state,id);
    return await exportDesktopAttachment(io,state,assetMember(id),target);
  }finally{await io.close();}
}
export async function runAttachmentCommand(command,path,args){
  if(command==='list-assets'&&!args.length||command==='asset-uses'&&args.length===1){
    const io=await DesktopFile.open(path);
    try{
      const state=requireInterpretableDocument(await openDocument(io));
      return command==='list-assets'?await listAssets(io,state):await assetUses(io,state,args[0]);
    }finally{await io.close();}
  }
  if(command==='clean-without-asset'&&args.length===2){
    const {cleanCopyWithoutAsset}=await import('./clean-attachment-copy.mjs');
    return cleanCopyWithoutAsset(path,args[0],resolve(args[1]));
  }
  if(command==='export-asset'&&args.length===2)return exportDesktopAsset(path,args[0],resolve(args[1]));
  if(!['plan-attachment','import-attachment'].includes(command)||args.length!==2)throw Error('Expected request.json and a local input path');
  const request=JSON.parse(await readFile(args[0],'utf8'));
  const input=await DesktopFile.open(resolve(args[1]));
  try{return await importDesktopAttachment(path,request,input,{dryRun:command==='plan-attachment'});}
  finally{await input.close();}
}
