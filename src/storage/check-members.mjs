import {memberBounds,extendCrc} from './zip-store.mjs';

export async function validateMembers(io,state){
  for(const [name,entry] of state.archive.entries){
    const range=await memberBounds(io,entry,name);
    let crc=0xffffffff;
    await io.visit(range.start,range.length,part=>{crc=extendCrc(crc,part);});
    if(((crc^0xffffffff)>>>0)!==entry.crc)throw Error('Damaged member: '+name);
  }
}
