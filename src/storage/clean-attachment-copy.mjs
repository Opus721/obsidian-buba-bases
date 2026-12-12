import {open,link,unlink} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {randomUUID,createHash} from 'node:crypto';
import {DesktopFile} from './desktop-file.cjs';
import {openDocument,requireInterpretableDocument} from '../model/document.mjs';
import {readJson,memberBounds,extendCrc,storedMember,encodeJsonCommit} from './zip-store.mjs';
import {readAsset,assetMember,verifyAsset,containsAssetReference} from './attachment-import.mjs';
import {validateMembers} from './check-members.mjs';

// Destructive-to-history only in the explicitly requested *new* snapshot. Input is always opened read only.
export async function cleanCopyWithoutAsset(source,id,target){
  const io=await DesktopFile.open(source),temp=join(dirname(target),'.buba-clean-'+randomUUID()+'.tmp');
  let own=false,writer;
  try{
    const state=requireInterpretableDocument(await openDocument(io));
    if(state.readOnly)throw Error('Cleaning requires a complete, supported document');
    const omitted=await readAsset(io,state,id);
    await verifyAsset(io,state,id);
    const skip=new Set([assetMember(id),'assets/'+id+'.json','manifest.json']);
    // Histories describe prior personal data and enter no clean export. Internal row references keep their IDs.
    const doc={...state.doc,id:randomUUID(),revision:0,parent:null,head:randomUUID()};
    delete doc.undoCursor;
    if(containsAssetReference(doc,id))throw Error('The document configuration still references this asset');
    const entries=new Map();
    writer=await open(temp,'wx',0o600);own=true;let pos=0,retained=0;
    async function append(bytes){
      let written=0;
      while(written<bytes.length){
        const result=await writer.write(bytes,written,bytes.length-written,pos);
        if(!result.bytesWritten)throw Error('Incomplete cleaned document write');
        written+=result.bytesWritten;pos+=result.bytesWritten;
      }
    }
    for(const [name,entry] of state.archive.entries){
      if(skip.has(name)||name.startsWith('history/'))continue;
      const binary=name.startsWith('attachments/');
      if(!binary){
        if(!name.endsWith('.json'))throw Error('Unknown member prevents a checked privacy export: '+name);
        if(containsAssetReference(await readJson(io,state.archive,name),id))throw Error('Asset still referenced by '+name);
      }
      const range=await memberBounds(io,entry,name);
      const {header,record}=storedMember(name,entry.length,entry.crc,pos);
      await append(header);
      let crc=0xffffffff;
      const hash=binary&&entry.length===omitted.bytes?createHash('sha256'):null;
      await io.visit(range.start,range.length,async part=>{
        crc=extendCrc(crc,part);hash?.update(part);await append(part);
      });
      if(((crc^0xffffffff)>>>0)!==entry.crc)throw Error('Corrupt source member: '+name);
      if(hash?.digest('hex')===omitted.sha256)throw Error('Same bytes remain in a different attachment');
      entries.set(name,{record});retained++;
    }
    await append(encodeJsonCommit({entries,size:pos,committedSize:pos},new Map([['manifest.json',doc]])));
    await writer.sync();await writer.close();writer=null;
    const confirmed=await DesktopFile.open(temp);
    try{
      const fresh=await openDocument(confirmed);
      if(fresh.readOnly||fresh.doc.id!==doc.id||fresh.doc.head!==doc.head||fresh.doc.revision!==0||
        fresh.archive.entries.size!==retained+1||fresh.archive.entries.has(assetMember(id)))throw Error('Privacy export validation failed');
      await validateMembers(confirmed,fresh);
    }finally{await confirmed.close();}
    const current=await openDocument(io);
    if(current.doc.head!==state.doc.head||current.archive.size!==state.archive.size)throw Error('Source changed during export');
    await link(temp,target);
    return {documentId:doc.id,head:doc.head,revision:0,sourcePreserved:true,historyIncluded:false,omittedAsset:id,bytes:pos};
  }finally{
    try{if(writer)await writer.close();if(own)await unlink(temp);}
    finally{await io.close();}
  }
}
