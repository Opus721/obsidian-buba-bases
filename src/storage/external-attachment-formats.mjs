import {Readable} from 'node:stream';
import {createInflate,createInflateRaw,inflateRawSync} from 'node:zlib';
import {extendCrc} from './zip-store.mjs';

const extensions=new Set(['psd','psb','pdf','mp4','mov','m4a','webm','docx','pptx','png','jpg','jpeg']);
const block=256*1024;
const decodedLimit=1024*1024*1024;
const ascii=(bytes,start,end)=>bytes.toString('ascii',start,end);

export function externalAttachmentExtension(meta){
  if(typeof meta?.name!=='string'||/[\\/\u0000-\u001f\u007f]/u.test(meta.name))return null;
  const extension=/\.([a-z0-9]+)$/i.exec(meta.name)?.[1].toLowerCase();
  return extensions.has(extension)?extension:null;
}

export class InvalidExternalAttachment extends Error {
  constructor(extension){super('Файл не соответствует формату .'+extension+' или сохранён не полностью.');}
}

async function* blocks(read,start,end){
  for(let offset=start;offset<end;offset+=block)yield await read(offset,Math.min(block,end-offset));
}

async function inspectCompressed(read,start,end,decodedBytes,inflate,signal,consume){
  const input=Readable.from(blocks(read,start,end));
  input.on('error',error=>inflate.destroy(error));
  let decoded=0;
  try{
    for await(const part of input.pipe(inflate)){
      signal?.throwIfAborted();
      decoded+=part.length;
      if(decoded>decodedBytes)return false;
      consume?.(part);
    }
    return decoded===decodedBytes&&inflate.bytesWritten===end-start;
  }catch(error){
    if(['Z_DATA_ERROR','Z_BUF_ERROR','Z_NEED_DICT'].includes(error.code))return false;
    throw error;
  }finally{input.destroy();inflate.destroy();}
}

function validPackBits(row,plainBytes){
  let decoded=0;
  for(let offset=0;offset<row.length;){
    const code=row[offset++];
    if(code===128)continue;
    const length=code<128?code+1:257-code;
    offset+=code<128?length:1;
    decoded+=length;
    if(offset>row.length||decoded>plainBytes)return false;
  }
  return decoded===plainBytes;
}

async function photoshopRows(read,image,size,rowBytes,rows,countWidth,signal){
  const tableEnd=image+countWidth*rows;
  if(tableEnd>=size)return false;
  let position=tableEnd,bufferStart=tableEnd,buffer=Buffer.alloc(0);
  for await(const part of blocks(read,image,tableEnd)){
    for(let offset=0;offset<part.length;offset+=countWidth){
      signal?.throwIfAborted();
      const count=countWidth===4?part.readUInt32BE(offset):part.readUInt16BE(offset);
      if(!count||count>2*rowBytes+64||position+count>size)return false;
      if(position+count>bufferStart+buffer.length){
        buffer=await read(position,Math.min(size-position,Math.max(block,count)));
        bufferStart=position;
      }
      const start=position-bufferStart;
      if(!validPackBits(buffer.subarray(start,start+count),rowBytes))return false;
      position+=count;
    }
  }
  return position===size;
}

async function photoshop(read,size,header,large,signal){
  const version=large?2:1,maxSide=large?300000:30000;
  if(header.length<26||ascii(header,0,4)!=='8BPS'||header.readUInt16BE(4)!==version||
    header.subarray(6,12).some(byte=>byte!==0))return false;
  const channels=header.readUInt16BE(12),height=header.readUInt32BE(14),width=header.readUInt32BE(18);
  const depth=header.readUInt16BE(22),mode=header.readUInt16BE(24);
  if(channels<1||channels>56||height<1||height>maxSide||width<1||width>maxSide||
    ![1,8,16,32].includes(depth)||![0,1,2,3,4,7,8,9].includes(mode))return false;

  let image=26;
  for(const lengthWidth of [4,4,large?8:4]){
    if(image+lengthWidth>size)return false;
    const length=await read(image,lengthWidth);
    const section=lengthWidth===4?length.readUInt32BE():Number(length.readBigUInt64BE());
    image+=lengthWidth+section;
    if(image>size)return false;
  }
  if(image+2>=size)return false;
  const compression=(await read(image,2)).readUInt16BE();
  image+=2;
  const rowBytes=Math.ceil(width*depth/8),rows=height*channels,decodedBytes=rowBytes*rows;
  if(compression===0)return size-image===decodedBytes;
  if(compression===1)return photoshopRows(read,image,size,rowBytes,rows,large?4:2,signal);
  if((compression!==2&&compression!==3)||decodedBytes>decodedLimit)return false;
  // Stream the composite zlib data. A complete header alone can occur midway through a save.
  return inspectCompressed(read,image,size,decodedBytes,createInflate(),signal);
}

async function isoMedia(read,size,extension){
  let position=0,count=0,typed=false,metadata=false,media=false;
  while(position+8<=size&&count++<8192){
    const header=await read(position,8),type=ascii(header,4,8);
    let length=header.readUInt32BE(),headerBytes=8;
    if(length===1){
      if(position+16>size)return false;
      length=Number((await read(position+8,8)).readBigUInt64BE());
      headerBytes=16;
    }else if(length===0)length=size-position;
    if(length<headerBytes||length>size-position)return false;
    if(type==='ftyp')typed=length>=headerBytes+8;
    if(type==='moov')metadata=length>headerBytes;
    if(type==='mdat')media=length>headerBytes;
    position+=length;
  }
  return position===size&&metadata&&media&&(typed||extension==='mov');
}

function ebmlWidth(byte){
  for(let width=1,bit=0x80;bit;bit>>=1,width++)if(byte&bit)return width;
  return 0;
}

async function ebmlElement(read,position,end){
  const header=await read(position,Math.min(end-position,12));
  const idWidth=ebmlWidth(header[0]);
  if(!idWidth||idWidth>4||idWidth>=header.length)return null;
  const lengthWidth=ebmlWidth(header[idWidth]);
  if(!lengthWidth||idWidth+lengthWidth>header.length)return null;
  const id=header.readUIntBE(0,idWidth),data=position+idWidth+lengthWidth;
  let length=BigInt(header[idWidth]&(0xff>>lengthWidth));
  for(let i=idWidth+1;i<idWidth+lengthWidth;i++)length=length*256n+BigInt(header[i]);
  const unknown=length===(1n<<BigInt(7*lengthWidth))-1n;
  if(!unknown&&length>BigInt(end-data))return null;
  return {id,data,end:unknown?end:data+Number(length)};
}

async function webm(read,size){
  const header=await ebmlElement(read,0,size);
  if(!header||header.id!==0x1a45dfa3||header.end-header.data<7||header.end-header.data>4096)return false;
  const bytes=await read(header.data,header.end-header.data);
  if(!bytes.includes(Buffer.from([0x42,0x82,0x84,0x77,0x65,0x62,0x6d])))return false;
  const segment=await ebmlElement(read,header.end,size);
  if(!segment||segment.id!==0x18538067||segment.end!==size)return false;
  let position=segment.data,tracks=false;
  for(let count=0;position<segment.end&&count<8192;count++){
    const element=await ebmlElement(read,position,segment.end);
    if(!element)return false;
    if(element.id===0x1654ae6b&&element.end>element.data)tracks=true;
    if(element.id===0x1f43b675&&element.end-element.data>=4)return tracks;
    position=element.end;
  }
  return false;
}

async function pdf(read,size,header){
  if(!/^%PDF-[12]\.\d(?:\r|\n)/u.test(ascii(header,0,10)))return false;
  const tail=await read(Math.max(0,size-1024),Math.min(1024,size));
  const pointer=/\bstartxref[\t\r\n ]+(\d+)[\t\r\n ]+%%EOF[\x00\t\f\r\n ]*$/u.exec(tail.toString('latin1'));
  if(!pointer)return false;
  const address=Number(pointer[1]);
  if(address<9||address>size-20)return false;
  const xref=(await read(address,Math.min(size-address,4096))).toString('latin1');
  return /^xref[\t\r\n ]+\d+[\t ]+\d+/u.test(xref)||
    /^\d+[\t ]+\d+[\t ]+obj\b/u.test(xref)&&/\/Type\s*\/XRef\b/u.test(xref);
}

async function jpeg(read,size,header){
  if(size<18||header.readUInt16BE()!==0xffd8||(await read(size-2,2)).readUInt16BE()!==0xffd9)return false;
  let position=2,frame=false;
  for(let count=0;position+4<size&&count<8192;count++){
    const marker=await read(position,4),kind=marker[1];
    if(marker[0]!==0xff||kind===0||kind===0xd9)return false;
    if(kind===0xff){position++;continue;}
    const length=marker.readUInt16BE(2),end=position+2+length;
    if(length<2||end>size-2)return false;
    if(kind===0xda)return frame&&length>=8&&end<size-2;
    if(kind>=0xc0&&kind<=0xcf&&![0xc4,0xc8,0xcc].includes(kind)){
      if(length<11)return false;
      const dimensions=await read(position+5,4);
      frame=dimensions.readUInt16BE()>0&&dimensions.readUInt16BE(2)>0;
    }
    position=end;
  }
  return false;
}

const officeTypes={
  docx:['word/document.xml','application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml'],
  pptx:['ppt/presentation.xml','application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml']
};
const maxContentTypes=256*1024;
const activeOfficeType=/macroEnabled|vbaProject|activeX|oleObject/iu;

function officePartTypes(xml,parts,mainName,mainType){
  if(!/<(?:[\w.-]+:)?Types(?:\s|>)/u.test(xml)||/<!DOCTYPE/iu.test(xml))return false;
  const overrides=new Map(),defaults=new Map();
  for(const [tag,kind] of xml.matchAll(/<(?:[\w.-]+:)?(Override|Default)\b[^>]+>/gu)){
    const attrs=new Map(Array.from(tag.matchAll(/\b(PartName|Extension|ContentType)\s*=\s*(['"])([^'"]+)\2/gu),
      ([,key,,value])=>[key,value]));
    const map=kind==='Override'?overrides:defaults;
    const declared=attrs.get(kind==='Override'?'PartName':'Extension');
    const type=attrs.get('ContentType');
    if(!declared||declared.includes('&')||!type||!/^[a-z0-9.+_-]+\/[a-z0-9.+_-]+$/iu.test(type))return false;
    let key;
    try{key=decodeURIComponent(declared).toLowerCase();}
    catch{return false;}
    if(map.has(key)||(kind==='Override'&&activeOfficeType.test(type)))return false;
    map.set(key,type);
  }
  if(overrides.get('/'+mainName)!==mainType)return false;
  // Word can declare a default OLE content type without actually containing an OLE part.
  // Check the effective MIME type of each real part; an explicit override takes precedence.
  for(const name of parts.keys()){
    let type=overrides.get('/'+name);
    if(!type){
      const suffix=/\.([a-z0-9]+)$/i.exec(name)?.[1];
      type=defaults.get(suffix);
    }
    if(type&&activeOfficeType.test(type))return false;
  }
  return true;
}

async function officePart(read,entry,catalog){
  if(entry.start+30>catalog)return null;
  const local=await read(entry.start,30);
  if(local.readUInt32LE()!==0x04034b50||local.readUInt16LE(8)!==entry.method||
    local.readUInt16LE(6)!==entry.flags||local.readUInt16LE(26)!==entry.nameBytes.length)return null;
  const start=entry.start+30+entry.nameBytes.length+local.readUInt16LE(28);
  let end=start+entry.packed;
  if(end>catalog||!(await read(entry.start+30,entry.nameBytes.length)).equals(entry.nameBytes))return null;
  if(entry.flags&8){
    if(end+12>catalog)return null;
    const descriptor=await read(end,Math.min(16,catalog-end));
    const signature=descriptor.readUInt32LE()===0x08074b50?4:0;
    if(descriptor.length<signature+12||descriptor.readUInt32LE(signature)!==entry.crc||
      descriptor.readUInt32LE(signature+4)!==entry.packed||descriptor.readUInt32LE(signature+8)!==entry.unpacked)return null;
    end+=signature+12;
  }else if(local.readUInt32LE(14)!==entry.crc||local.readUInt32LE(18)!==entry.packed||
    local.readUInt32LE(22)!==entry.unpacked)return null;
  return {start,end};
}

async function office(read,size,header,extension,signal){
  if(header.length<4||header.readUInt32LE()!==0x04034b50||size<22)return false;
  const tail=await read(Math.max(0,size-65557),Math.min(size,65557));
  let end=tail.length-22;
  while(end>=0&&(tail.readUInt32LE(end)!==0x06054b50||end+22+tail.readUInt16LE(end+20)!==tail.length))end--;
  if(end<0||tail.readUInt32LE(end+4)!==0)return false;
  const count=tail.readUInt16LE(end+10),length=tail.readUInt32LE(end+12),start=tail.readUInt32LE(end+16);
  if(!count||count>16384||tail.readUInt16LE(end+8)!==count||length>8*1024*1024||
    start+length!==size-tail.length+end)return false;

  const catalog=await read(start,length),parts=new Map();
  let offset=0,totalUnpacked=0;
  for(let i=0;i<count;i++){
    if(offset+46>length||catalog.readUInt32LE(offset)!==0x02014b50)return false;
    const flags=catalog.readUInt16LE(offset+8),method=catalog.readUInt16LE(offset+10);
    const nameEnd=offset+46+catalog.readUInt16LE(offset+28);
    const next=nameEnd+catalog.readUInt16LE(offset+30)+catalog.readUInt16LE(offset+32);
    if(next>length||nameEnd===offset+46||catalog.readUInt16LE(offset+34)!==0||
      (flags&~0x080e)!==0||![0,8].includes(method))return false;
    const nameBytes=catalog.subarray(offset+46,nameEnd),name=nameBytes.toString('utf8');
    let safeName;
    try{safeName=decodeURIComponent(name.replace(/\/$/,'')).toLowerCase();}
    catch{return false;}
    // The document is never extracted. Reject disguised Office types, macros and embedded code.
    if(safeName.split('/').some(part=>!part||part==='.'||part==='..')||/[\\:\u0000-\u001f\u007f]/u.test(safeName)||
      /(?:^|\/)(?:activex|embeddings|vbaproject[^/]*)($|\/)/i.test(safeName)||parts.has(safeName))return false;
    const packed=catalog.readUInt32LE(offset+20),unpacked=catalog.readUInt32LE(offset+24);
    totalUnpacked+=unpacked;
    if(totalUnpacked>decodedLimit||(method===0&&packed!==unpacked))return false;
    parts.set(safeName,{nameBytes,flags,method,start:catalog.readUInt32LE(offset+42),
      packed,unpacked,crc:catalog.readUInt32LE(offset+16)});
    offset=next;
  }
  const [mainName,mainType]=officeTypes[extension];
  const index=parts.get('[content_types].xml'),main=parts.get(mainName);
  if(offset!==length||!index||!main||!main.packed||!main.unpacked||
    !index.packed||index.packed>maxContentTypes||!index.unpacked||index.unpacked>maxContentTypes)return false;
  const file=await officePart(read,index,start);
  if(file===null)return false;
  const packed=await read(file.start,index.packed);
  let xml;
  try{xml=index.method===0?packed:inflateRawSync(packed,{maxOutputLength:maxContentTypes});}
  catch{return false;}
  if(xml.length!==index.unpacked||((extendCrc(0xffffffff,xml)^0xffffffff)>>>0)!==index.crc)return false;
  if(!officePartTypes(xml.toString('utf8'),parts,mainName,mainType))return false;

  let previousEnd=0;
  for(const entry of [...parts.values()].sort((a,b)=>a.start-b.start)){
    if(entry.start<previousEnd)return false;
    if(entry===index){previousEnd=file.end;continue;}
    const bounds=await officePart(read,entry,start);
    if(!bounds)return false;
    previousEnd=bounds.end;
    let crc=0xffffffff;
    if(entry.method===0){
      for await(const bytes of blocks(read,bounds.start,bounds.start+entry.packed))crc=extendCrc(crc,bytes);
    }else if(!await inspectCompressed(read,bounds.start,bounds.start+entry.packed,entry.unpacked,
      createInflateRaw(),signal,part=>{crc=extendCrc(crc,part);})){
      return false;
    }
    if(((crc^0xffffffff)>>>0)!==entry.crc)return false;
  }
  return true;
}

export async function validateExternalAttachment(extension,source,size,signal){
  const read=async(offset,length)=>{
    signal?.throwIfAborted();
    const value=await source.read(offset,length);
    return Buffer.from(value.buffer,value.byteOffset,value.byteLength);
  };
  const header=await read(0,Math.min(32,size));
  let valid;
  switch(extension){
    case 'psd':case 'psb':
      valid=await photoshop(read,size,header,extension==='psb',signal);break;
    case 'pdf':
      valid=await pdf(read,size,header);break;
    case 'mp4':case 'mov':case 'm4a':
      valid=await isoMedia(read,size,extension);break;
    case 'webm':
      valid=await webm(read,size);break;
    case 'docx':case 'pptx':
      valid=await office(read,size,header,extension,signal);break;
    case 'png':
      valid=header.length>=32&&header.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex'))&&
        header.readUInt32BE(8)===13&&ascii(header,12,16)==='IHDR'&&header.readUInt32BE(16)>0&&header.readUInt32BE(20)>0&&
        (await read(size-12,12)).equals(Buffer.from('0000000049454e44ae426082','hex'));break;
    case 'jpg':case 'jpeg':
      valid=await jpeg(read,size,header);break;
  }
  if(!valid)throw new InvalidExternalAttachment(extension);
}
