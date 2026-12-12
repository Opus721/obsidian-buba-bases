import {open,link,unlink,stat} from 'node:fs/promises';
import {randomUUID,createHash} from 'node:crypto';
import {dirname,join} from 'node:path';
import {DesktopFile,sameSnapshot} from './desktop-file.cjs';
import {openDocument} from '../model/document.mjs';
import {validateMembers} from './check-members.mjs';
import {verifiedRevision} from './verified-revision.mjs';

async function fingerprint(io,length){
  const hash=createHash('sha256');
  await io.visit(0,length,part=>hash.update(part));
  return hash.digest('hex');
}
export async function copyFromHandle(input,target,{backup=false,expectedHead,checkPath,validateInput}={}){
  const initial=await input.stat();
  const beforeSize=Number(initial.size);
  if(validateInput)await validateInput(input);
  const {state:before,length,damaged}=await verifiedRevision(input,beforeSize,backup);
  if(expectedHead!==undefined&&before.doc.head!==expectedHead)throw Error('Unexpected recovery head');
  const temp=join(dirname(target),'.buba-copy-'+randomUUID()+'.tmp');
  const handle=await open(temp,'wx',0o600);
  try{
    const sourceHash=createHash('sha256');
    try{
      await input.visit(0,length,async part=>{
        sourceHash.update(part);
        let done=0;
        while(done<part.length){
          const {bytesWritten}=await handle.write(part,done,part.length-done);
          if(!bytesWritten)throw Error('Incomplete backup write');
          done+=bytesWritten;
        }
      });
      await handle.sync();
    }finally{await handle.close();}
    const candidate=await DesktopFile.open(temp);
    try{
      const restored=await openDocument(candidate);
      if(restored.doc.id!==before.doc.id||restored.doc.head!==before.doc.head||restored.archive.size!==length||restored.archive.committedSize!==length)throw Error('Recovery candidate does not match');
      await validateMembers(candidate,restored);
      const digest=sourceHash.digest('hex');
      if(await fingerprint(candidate,length)!==digest)throw Error('Backup checksum mismatch');
      if(!sameSnapshot(initial,await input.stat()))throw Error('Source changed');
      if(checkPath)await checkPath(initial);
      await link(temp,target);
      return {head:restored.doc.head,bytes:length,incompleteTailBytes:beforeSize-length,discardedCorruptCommits:damaged,sha256:digest};
    }finally{await candidate.close();}
  }finally{await unlink(temp);}
}
export async function copyCommitted(source,target,options={}){
  const input=await DesktopFile.open(source);
  try{
    return await copyFromHandle(input,target,{...options,checkPath:async initial=>{
      const named=await stat(source,{bigint:true});
      if(!sameSnapshot(initial,named))throw Error('Source path changed');
    }});
  }finally{await input.close();}
}
