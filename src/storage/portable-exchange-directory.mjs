import {createHash,randomUUID} from 'node:crypto';
import {open,link,unlink,lstat,mkdir,rmdir} from 'node:fs/promises';
import {dirname,join} from 'node:path';
import {DesktopFile} from './desktop-file.cjs';
import {withDesktopWriter} from './desktop-transaction.mjs';
import {openDocument,requireInterpretableDocument} from '../model/document.mjs';
import {listTables,graphRowIds} from '../model/graph.mjs';
import {memberBounds,readJson} from './zip-store.mjs';
import {validateMembers} from './check-members.mjs';

const MAX_INDEX=48*1024*1024,MAX_MD=2*1024*1024,encoder=new TextEncoder();
const digest=()=>createHash('sha256');
const sha=bytes=>digest().update(bytes).digest('hex');
const rowName=/^(?:tables\/[A-Za-z0-9_-]+\/)?rows\/[A-Za-z0-9_-]+\.json$/;
const safePart=/^\d{6}-(?:json\.json|blob\.bin|zip\.bin)$/;
const safeBody=/^\d{6}-body\.md$/;
const hex=/^[a-f0-9]{64}$/;
function summary(state){
  return {documentId:state.doc.id,head:state.doc.head,revision:state.doc.revision,tables:listTables(state.doc).map(t=>({id:t.id,fields:t.fields.length,views:t.views.length,rows:graphRowIds(state,t.id).length})),members:state.archive.entries.size};
}
async function writeBytes(handle,bytes,position){
  let n=0;while(n<bytes.length){
    const result=await handle.write(bytes,n,bytes.length-n,position+n);
    if(!result.bytesWritten)throw Error('Incomplete exchange write');
    n+=result.bytesWritten;
  }
}
async function readRegular(path,max,fn){
  const disk=await lstat(path,{bigint:true});
  if(!disk.isFile()||disk.size>BigInt(max))throw Error('Expected a bounded regular exchange file');
  const reader=await DesktopFile.open(path);
  try{
    const s=await reader.stat();
    if(s.dev!==disk.dev||s.ino!==disk.ino||s.size!==disk.size)throw Error('Exchange file replaced during open');
    const result=await fn(reader,Number(s.size));
    const after=await lstat(path,{bigint:true});
    if(!after.isFile()||s.dev!==after.dev||s.ino!==after.ino||s.size!==after.size||s.mtimeNs!==after.mtimeNs)throw Error('Exchange file changed during read');
    return result;
  }finally{await reader.close();}
}
export async function exportExchange(source,target){
  return withDesktopWriter(source,{dryRun:true},async tx=>{
    const {io}=tx,state=requireInterpretableDocument(await openDocument(io));
    if(state.archive.size!==state.archive.committedSize)throw Error('Recover the incomplete document before exchange');
    await validateMembers(io,state);
    const live=[];
    for(const [name,entry] of state.archive.entries)live.push({name,...await memberBounds(io,entry,name)});
    live.sort((a,b)=>a.start-b.start);
    const created=[],parts=[],markdown=[],whole=digest();
    await mkdir(target,{mode:0o700});
    async function output(name,write){
      const path=join(target,name),h=await open(path,'wx',0o600);created.push(path);
      try{await write(h);await h.sync();}finally{await h.close();}
    }
    async function span(start,size,member){
      const serial=String(parts.length).padStart(6,'0'),suffix=member?(member.endsWith('.json')&&!member.startsWith('attachments/')?'json.json':'blob.bin'):'zip.bin';
      const path=serial+'-'+suffix,hash=digest();
      await output(path,async h=>{
        let n=0;await io.visit(start,size,async bytes=>{hash.update(bytes);whole.update(bytes);await writeBytes(h,bytes,n);n+=bytes.length;});
      });
      parts.push({path,offset:start,bytes:size,sha256:hash.digest('hex'),...(member?{member}:{})});
      if(member&&rowName.test(member)){
        const row=await readJson(io,state.archive,member);
        if(typeof row.body!=='string')throw Error('Invalid row Markdown');
        const bytes=encoder.encode(row.body),path=serial+'-body.md';
        await output(path,h=>writeBytes(h,bytes,0));
        markdown.push({member,path,bytes:bytes.length,sha256:sha(bytes)});
      }
    }
    try{
      let end=0;
      for(const part of live){
        if(part.start<end)throw Error('Overlapping ZIP data');
        if(part.start>end)await span(end,part.start-end);
        await span(part.start,part.length,part.name);end=part.start+part.length;
      }
      if(end<state.archive.size)await span(end,state.archive.size-end);
      const index={format:'buba-bases-exchange',version:1,...summary(state),bytes:state.archive.size,sha256:whole.digest('hex'),parts,markdown};
      const bytes=encoder.encode(JSON.stringify(index,null,2));
      if(bytes.length>MAX_INDEX)throw Error('Exchange index is too large');
      await tx.assertCurrent();
      // Readers only accept directories containing this final commit marker.
      await output('exchange.json',h=>writeBytes(h,bytes,0));
      return {...summary(state),sha256:index.sha256,bytes:index.bytes,markdown:markdown.length};
    }catch(error){
      for(const path of created.reverse())await unlink(path).catch(()=>{});
      await rmdir(target).catch(()=>{});throw error;
    }
  });
}
export async function importExchange(directory,target,{dryRun=false}={}){
  if(!(await lstat(directory)).isDirectory())throw Error('Select the exchange directory');
  const input=await readRegular(join(directory,'exchange.json'),MAX_INDEX,(r,n)=>r.read(0,n));
  const index=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(input));
  if(index.format!=='buba-bases-exchange'||index.version!==1||!Array.isArray(index.parts)||index.parts.length>131070||!Array.isArray(index.markdown)||index.markdown.length>65534||!hex.test(index.sha256))throw Error('Unsupported exchange index');
  const temp=join(dirname(target),'.buba-exchange-'+randomUUID()+'.tmp'),handle=await open(temp,'wx+',0o600);
  const whole=digest(),paths=new Set(),members=new Map();
  try{
    let pos=0;
    for(const part of index.parts){
      if(!safePart.test(part?.path)||paths.has(part.path)||part.offset!==pos||!Number.isSafeInteger(part.bytes)||part.bytes<0||pos+part.bytes>=0xffffffff||!hex.test(part.sha256))throw Error('Invalid exchange range');
      paths.add(part.path);
      if(part.member!==undefined){
        if(typeof part.member!=='string'||members.has(part.member))throw Error('Invalid exchange member index');members.set(part.member,part);
      }
      const hash=digest();
      await readRegular(join(directory,part.path),part.bytes,async(r,n)=>{
        if(n!==part.bytes)throw Error('Exchange part length changed');
        await r.visit(0,n,async data=>{hash.update(data);whole.update(data);await writeBytes(handle,data,pos);pos+=data.length;});
      });
      if(hash.digest('hex')!==part.sha256)throw Error('Exchange part checksum mismatch');
    }
    if(pos!==index.bytes||whole.digest('hex')!==index.sha256)throw Error('Exchange document checksum mismatch');
    await handle.sync();
    const io=new DesktopFile(handle),state=requireInterpretableDocument(await openDocument(io));
    if(state.readOnly||state.doc.id!==index.documentId||state.doc.head!==index.head||state.doc.revision!==index.revision||state.archive.entries.size!==members.size)throw Error('Unsupported, read-only or inconsistent reconstructed document');
    for(const [name,entry] of state.archive.entries){
      const part=members.get(name),span=await memberBounds(io,entry,name);
      if(!part||part.offset!==span.start||part.bytes!==span.length)throw Error('Exchange member map disagrees with ZIP');
    }
    await validateMembers(io,state);
    const seen=new Set();
    for(const md of index.markdown){
      if(!safeBody.test(md?.path)||paths.has(md.path)||seen.has(md.member)||!rowName.test(md.member)||!members.has(md.member))throw Error('Invalid Markdown manifest');
      paths.add(md.path);seen.add(md.member);
      const bytes=await readRegular(join(directory,md.path),MAX_MD,(r,n)=>r.read(0,n));
      if(bytes.length!==md.bytes||sha(bytes)!==md.sha256||!Buffer.from(encoder.encode((await readJson(io,state.archive,md.member)).body)).equals(Buffer.from(bytes)))throw Error('Markdown differs from row');
    }
    if(seen.size!==[...members.keys()].filter(s=>rowName.test(s)).length)throw Error('Missing Markdown sidecar');
    if(!dryRun)await link(temp,target);
    return {...summary(state),bytes:pos,sha256:index.sha256,dryRun,applied:!dryRun};
  }finally{try{await handle.close();}finally{await unlink(temp);}}
}
