import {createHash,randomUUID} from 'node:crypto';
import {open,link,unlink} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {memberBounds,extendCrc} from './zip-store.mjs';

export function listAttachments(state){
  return [...state.archive.entries].filter(([name])=>name.startsWith('attachments/'))
    .map(([name,entry])=>({member:name,bytes:entry.length,crc32:entry.crc.toString(16).padStart(8,'0')}));
}

// The caller supplies a destination explicitly. A member name is never interpreted as a disk path.
export async function exportAttachment(io,state,member,target){
  if(!member.startsWith('attachments/'))throw Error('Expected an attachment member');
  const entry=state.archive.entries.get(member);
  if(!entry)throw Error('Unknown attachment');
  const {start,length}=await memberBounds(io,entry,member);
  const temp=join(dirname(target),'.buba-export-'+randomUUID()+'.tmp');
  const writer=await open(temp,'wx');
  try{
    const hash=createHash('sha256');
    let crc=0xffffffff;
    try{
      await io.visit(start,length,async bytes=>{
        crc=extendCrc(crc,bytes);
        hash.update(bytes);
        for(let offset=0;offset<bytes.length;){
          const {bytesWritten}=await writer.write(bytes,offset,bytes.length-offset);
          if(!bytesWritten)throw Error('Short attachment write');
          offset+=bytesWritten;
        }
      });
      if(((crc^0xffffffff)>>>0)!==entry.crc)throw Error('Attachment checksum mismatch');
      await writer.sync();
    }finally{await writer.close();}
    await link(temp,target);
    return {member,bytes:length,sha256:hash.digest('hex')};
  }finally{await unlink(temp);}
}
