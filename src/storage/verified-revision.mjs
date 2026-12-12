import {openDocument} from '../model/document.mjs';
import {validateMembers} from './check-members.mjs';
import {openZip} from './zip-store.mjs';

import {prefix} from './archive-prefix.mjs';
export async function verifiedRevision(io,size,backup){
  let limit=size,damaged=0,documentId;
  while(limit>=22){
    // First isolate a directory, even when its manifest no longer passes CRC. Never truncate the input.
    const archive=await openZip(prefix(io,limit),{recovery:!backup});
    if(backup&&archive.committedSize!==size)throw Error('Interrupted append; use recovery');
    const bounded=prefix(io,archive.committedSize);
    let state;
    try{
      state=await openDocument(bounded);
      if(documentId&&state.doc.id!==documentId)throw Error('Inconsistent document identity during recovery');
      documentId=state.doc.id;
      await validateMembers(bounded,state);
      return {state,length:archive.committedSize,damaged};
    }catch(error){
      // An explicit restore may roll back actual member damage. Access failures, future encoding
      // or unsupported schemas do not authorize selecting an earlier document silently.
      const corrupt=/checksum mismatch|Damaged member:|Member (header|name) mismatch|Member past end|Missing or oversized JSON member/i.test(error.message);
      if(backup||!corrupt)throw error;
      damaged++;
      // The current end-of-directory marker cannot fit in the next prefix.
      limit=archive.committedSize-22;
    }
  }
  throw Error('No intact document revision could be verified');
}
