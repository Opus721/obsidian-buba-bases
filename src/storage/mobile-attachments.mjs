import {fileIO,matchRevision,mobileTarget} from './mobile-session.mjs';
import {prepareAttachmentCommit,verifyPublishedImport} from './attachment-import.mjs';
import {openDocument} from '../model/document.mjs';

// Mobile import always publishes a verified standalone revision and keeps the source path untouched.
export async function importMobileAttachment({adapter,sourcePath,state,request,source,selectSnapshot}){
  const folder=sourcePath.slice(0,sourcePath.lastIndexOf('/')+1),stage=folder+'Buba-'+crypto.randomUUID()+'.buba-stage';
  const target=mobileTarget(sourcePath,'версия '+(state.doc.revision+1));
  if(await adapter.exists(stage)||await adapter.exists(target))throw Error('Destination occupied');
  let publishing=false;
  try{
    await adapter.copy(sourcePath,stage);
    const snapshot=await selectSnapshot(stage,'base'),name=stage.split('/').pop();
    if(snapshot.name!==name||(await adapter.stat(stage))?.size!==snapshot.size)throw Error('Wrong staging snapshot');
    const io=fileIO(snapshot),current=await openDocument(io);
    await matchRevision(state,current);
    const edit=await prepareAttachmentCommit(io,current,request,source);
    let position=snapshot.size;
    for await(const bytes of edit.parts()){
      const buffer=bytes.byteOffset===0&&bytes.byteLength===bytes.buffer.byteLength?bytes.buffer:
        bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
      await adapter.appendBinary(stage,buffer);position+=bytes.length;
    }
    if(position!==snapshot.size+edit.byteLength||(await adapter.stat(stage))?.size!==position)throw Error('Incomplete import');
    const saved=await selectSnapshot(stage,'saved');
    if(saved.name!==name||saved.size!==position)throw Error('Wrong saved staging snapshot');
    await verifyPublishedImport(fileIO(saved),request,edit);
    if(await adapter.exists(target))throw Error('Destination occupied');
    publishing=true;await adapter.rename(stage,target);
    if((await adapter.stat(target))?.size!==position)throw Error('Confirm imported document: '+target);
    return {path:target,head:edit.head,revision:edit.revision,asset:edit.meta,documentId:current.doc.id,appendBytes:edit.byteLength};
  }finally{if(!publishing&&await adapter.exists(stage))await adapter.remove(stage);}
}
