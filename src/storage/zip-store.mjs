// STORE-only ZIP32 for portable documents. A commit appends members and a central directory.
// The caller supplies range I/O and serializes writers. Archives with a future encoding stay read-only.
const text=new TextEncoder(), decoder=new TextDecoder('utf-8',{fatal:true});
const LOCAL=0x04034b50, CENTRAL=0x02014b50, END=0x06054b50;
const PAGE=64*1024, MAX_CATALOG=8*1024*1024, MAX_RECORD=2*1024*1024;
const rawView=b=>new DataView(b.buffer,b.byteOffset,b.byteLength);
const u16=(b,p)=>rawView(b).getUint16(p,true);
const u32=(b,p)=>rawView(b).getUint32(p,true);
const set16=(b,p,v)=>rawView(b).setUint16(p,v,true);
const set32=(b,p,v)=>rawView(b).setUint32(p,v,true);
const crcTable=Uint32Array.from({length:256},(_,i)=>{
  let v=i;for(let bit=0;bit<8;bit++)v=(v>>>1)^((v&1)?0xedb88320:0);return v>>>0;
});
export function extendCrc(hash,data){
  for(const byte of data)hash=crcTable[(hash^byte)&255]^(hash>>>8);
  return hash;
}
function checksum(data){
  return (extendCrc(0xffffffff,data)^0xffffffff)>>>0;
}
function concat(parts){
  const out=new Uint8Array(parts.reduce((n,b)=>n+b.length,0));
  let pos=0;for(const part of parts){out.set(part,pos);pos+=part.length;}return out;
}
async function span(io,start,length){
  const result=new Uint8Array(length);
  for(let offset=0;offset<length;offset+=PAGE){
    const part=await io.read(start+offset,Math.min(PAGE,length-offset));
    if(part.length!==Math.min(PAGE,length-offset))throw Error('Short range');
    result.set(part,offset);
  }
  return result;
}
function validName(name){
  if(!/^[a-zA-Z0-9._/-]+$/.test(name)||name.split('/').some(s=>!s||s==='..'||s==='.'))throw Error('Invalid member name');
}
function parseCatalog(data,count,offset){
  const entries=new Map();let p=0;
  for(let i=0;i<count;i++){
    if(p+46>data.length||u32(data,p)!==CENTRAL)throw Error('Invalid ZIP directory');
    const nameSize=u16(data,p+28), next=p+46+nameSize+u16(data,p+30)+u16(data,p+32);
    if(next>data.length||u16(data,p+34)!==0||u16(data,p+10)!==0||(u16(data,p+8)&~2048)!==0)throw Error('Unsupported ZIP member');
    const name=decoder.decode(data.subarray(p+46,p+46+nameSize));validName(name);
    const start=u32(data,p+42), length=u32(data,p+24);
    if(entries.has(name)||u32(data,p+20)!==length||start+30+length>offset)throw Error('Invalid member bounds');
    entries.set(name,{record:data.slice(p,next),start,length,crc:u32(data,p+16)});
    p=next;
  }
  if(p!==data.length)throw Error('Invalid directory size');
  return entries;
}
const NORMAL_TAIL_LIMIT=256*1024;
async function directoryAt(io,end,position,size,recovery){
  if(u32(end,0)!==END||u16(end,20)!==0||u32(end,4)!==0)return null;
  const count=u16(end,10),length=u32(end,12),offset=u32(end,16);
  if(!count||count===65535||u16(end,8)!==count||length>MAX_CATALOG||offset+length!==position)return null;
  const bytes=await span(io,offset,length);
  try{
    const entries=parseCatalog(bytes,count,offset);
    return {size,committedSize:position+22,entries};
  }catch(error){
    if(recovery)return null;
    throw error;
  }
}
export async function openZip(io,{recovery=false}={}){
  const size=await io.size();
  if(!Number.isSafeInteger(size)||size<22||size>=0xffffffff)throw Error('Unsupported ZIP size');
  const end=await span(io,size-22,22);
  const latest=await directoryAt(io,end,size-22,size,recovery);
  if(latest)return latest;
  // A normal open must never walk an entire attachment looking for an old commit.
  const floor=recovery?0:Math.max(0,size-NORMAL_TAIL_LIMIT);
  let right=size-22;
  while(right>floor){
    const left=Math.max(floor,right-8192);
    const buf=await span(io,left,right-left+21);
    for(let i=right-left-1;i>=0;i--){
      if(u32(buf,i)!==END)continue;
      const prior=await directoryAt(io,buf.subarray(i,i+22),left+i,size,recovery);
      if(prior)return prior;
    }
    right=left;
  }
  throw Error(floor?'Последний каталог ZIP не найден в конце файла. Используйте команду восстановления.':'Complete ZIP directory not found');
}
export async function memberBounds(io,entry,name){
  const header=await span(io,entry.start,30);
  if(u32(header,0)!==LOCAL||u16(header,8)!==0||u32(header,14)!==entry.crc||
     u32(header,18)!==entry.length||u32(header,22)!==entry.length)throw Error('Member header mismatch');
  const nameLength=u16(header,26);
  if(nameLength!==text.encode(name).length||decoder.decode(await span(io,entry.start+30,nameLength))!==name)
    throw Error('Member name mismatch');
  const start=entry.start+30+nameLength+u16(header,28);
  if(start+entry.length>await io.size())throw Error('Member past end of file');
  return {start,length:entry.length};
}
export async function readJson(io,state,name){
  const entry=state.entries.get(name);
  if(!entry||entry.length>MAX_RECORD)throw Error('Missing or oversized JSON member');
  const range=await memberBounds(io,entry,name);
  const bytes=await span(io,range.start,range.length);
  if(checksum(bytes)!==entry.crc)throw Error('JSON member checksum mismatch');
  return JSON.parse(decoder.decode(bytes));
}
export function storedMember(name,length,crc,start){
  validName(name);
  const label=text.encode(name);
  if(label.length>65535||!Number.isSafeInteger(length)||length<0||length>=0xffffffff||!Number.isSafeInteger(start)||start<0||start+30+label.length+length>=0xffffffff)throw Error('Unsupported ZIP32 member size');
  const header=new Uint8Array(30+label.length);
  set32(header,0,LOCAL);set16(header,4,20);set16(header,6,2048);set16(header,12,33);
  set32(header,14,crc);set32(header,18,length);set32(header,22,length);set16(header,26,label.length);header.set(label,30);
  const record=new Uint8Array(46+label.length);
  set32(record,0,CENTRAL);set16(record,4,20);set16(record,6,20);set16(record,8,2048);set16(record,14,33);
  set32(record,16,crc);set32(record,20,length);set32(record,24,length);set16(record,28,label.length);set32(record,42,start);record.set(label,46);
  return {header,record};
}
export function encodeJsonCommit(state,edits){
  if(state.size!==state.committedSize)throw Error('Recover the interrupted document before writing');
  const catalog=new Map([...state.entries].map(([name,e])=>[name,e.record]));
  let pos=state.size;
  const parts=[];
  for(const [name,value] of edits){
    const data=text.encode(JSON.stringify(value));
    if(data.length>MAX_RECORD)throw Error('JSON member is too large');
    const {header,record}=storedMember(name,data.length,checksum(data),pos);
    parts.push(header,data);pos+=header.length+data.length;catalog.set(name,record);
  }
  const length=[...catalog.values()].reduce((sum,b)=>sum+b.length,0);
  if(!catalog.size||catalog.size>=65535||length>MAX_CATALOG||pos+length+22>=0xffffffff)throw Error('Document exceeds ZIP32 limits');
  const end=new Uint8Array(22);set32(end,0,END);set16(end,8,catalog.size);set16(end,10,catalog.size);
  set32(end,12,length);set32(end,16,pos);
  return concat([...parts,...catalog.values(),end]);
}
export const emptyZip=()=>({size:0,committedSize:0,entries:new Map()});
