import {stageActor,PEOPLE_FEATURE} from '../model/people.mjs';
import {sha256} from '@noble/hashes/sha2.js';
import {bytesToHex} from '@noble/hashes/utils.js';
import {openDocument} from '../model/document.mjs';
import {attachmentImportLimit} from '../model/attachment-limits.mjs';
import {getTable,readGraphRow,graphRowName,graphRowIds,listTables} from '../model/graph.mjs';
import {storedMember,encodeJsonCommit,extendCrc,memberBounds,readJson} from './zip-store.mjs';

const BLOCK=256*1024;
const ID=/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const hex=/^[a-f0-9]{64}$/;
export const ATTACHMENT_FEATURE='embedded-files-v1';
export const assetMember=id=>'attachments/'+validId(id);
const metaMember=id=>'assets/'+validId(id)+'.json';
function validId(id){
  if(typeof id!=='string'||!ID.test(id))throw Error('Invalid asset or operation ID');
  return id;
}

export function attachmentSource(file){
  if(typeof file?.slice==='function'&&Number.isSafeInteger(file.size)){
    return {size:async()=>file.size,read:async(offset,length)=>new Uint8Array(await file.slice(offset,offset+length).arrayBuffer())};
  }
  if(typeof file?.size!=='function'||typeof file?.read!=='function')throw Error('Attachment source must support bounded reads');
  return file;
}
async function* chunks(source,length){
  for(let offset=0;offset<length;offset+=BLOCK){
    const count=Math.min(BLOCK,length-offset),part=await source.read(offset,count);
    if(!(part instanceof Uint8Array)||part.length!==count)throw Error('Incomplete attachment read');
    yield part;
  }
}
export async function inspectAttachmentSource(file,{expectedBytes}={}){
  const source=attachmentSource(file),bytes=await source.size();
  if(!Number.isSafeInteger(bytes)||bytes<0||bytes>=0xffffffff)throw Error('Unsupported attachment size');
  if(expectedBytes!==undefined&&bytes!==expectedBytes)throw Error('Input size or SHA-256 changed');
  const hash=sha256.create();
  let crc=0xffffffff;
  for await(const part of chunks(source,bytes)){
    hash.update(part);crc=extendCrc(crc,part);
  }
  return {bytes,crc32:(crc^0xffffffff)>>>0,sha256:bytesToHex(hash.digest())};
}
function validName(name){
  return typeof name==='string'&&name.length>0&&name.length<=255&&
    !Array.from(name).some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127)&&
    !name.includes('/')&&!name.includes('\\')&&name!=='.'&&name!=='..';
}
export function assertMetadata(meta,id){
  if(meta?.assetId!==id||!validName(meta.name)||typeof meta.sha256!=='string'||!hex.test(meta.sha256)||!Number.isSafeInteger(meta.bytes)||meta.bytes<0||meta.bytes>=0xffffffff)throw Error('Invalid attachment metadata');
  return meta;
}
export async function readAsset(io,state,id){
  const meta=assertMetadata(await readJson(io,state.archive,metaMember(id)),id);
  const entry=state.archive.entries.get(assetMember(id));
  if(!entry||entry.length!==meta.bytes)throw Error('Attachment content is missing or truncated');
  return meta;
}
function linkedIds(row,field){
  if(field?.type!=='files'||field.locked===true||row.locked===true)throw Error('File property unavailable or locked');
  const ids=row.values[field.id]??[];
  if(!Array.isArray(ids)||new Set(ids).size!==ids.length||ids.some(id=>typeof id!=='string'||!ID.test(id)))throw Error('Unsupported attachment references');
  return ids;
}
function rowWithIds(row,field,ids){
  return {...row,values:{...row.values,[field.id]:ids}};
}
// Used inside prepareChange so link/unlink receive the standard lock, revision and operation receipt.
export async function editAttachmentLinks(io,state,request,row,field,edits,rowMember){
  const id=validId(request.assetId),ids=linkedIds(row,field);
  if(request.op==='attachment.link'){
    await readAsset(io,state,id);
    if(ids.includes(id))throw Error('Attachment already linked');
    edits.set(rowMember,rowWithIds(row,field,[...ids,id]));
  }else if(request.op==='attachment.unlink'){
    if(!ids.includes(id))throw Error('Attachment is not linked here');
    edits.set(rowMember,rowWithIds(row,field,ids.filter(item=>item!==id)));
  }else throw Error('Invalid attachment operation');
}
export function checkImportRequest(request){
  if(request?.op!=='attachment.import')throw Error('Expected attachment.import');
  const allowed=new Set(['op','operationId','documentId','expectedHead','tableId','rowId','fieldId','assetId','name','bytes','sha256','actor']);
  if(Object.keys(request).some(k=>!allowed.has(k)))throw Error('Unexpected attachment request property');
  for(const key of ['operationId','documentId','expectedHead','rowId','assetId'])validId(request[key]);
  if(request.fieldId!==undefined)validId(request.fieldId);
  if(request.tableId!==undefined)validId(request.tableId);
  assertMetadata(request,request.assetId);
}
export async function prepareAttachmentCommit(io,state,request,file){
  checkImportRequest(request);
  const {doc,archive}=state;
  if(state.readOnly||request.documentId!==doc.id||request.expectedHead!==doc.head)throw Error('Attachment revision conflict');
  const tableId=request.tableId??'main',table=getTable(doc,tableId);
  if(table.locked===true)throw Error('Table locked');
  const field=table.fields.find(f=>f.id===request.fieldId);
  const row=await readGraphRow(io,state,tableId,request.rowId);
  if(row.locked===true||doc.locked===true)throw Error('Document or record locked');
  const ids=request.fieldId===undefined?[]:linkedIds(row,field);
  const member=assetMember(request.assetId),metadata=metaMember(request.assetId),event='history/'+request.operationId+'.json';
  if(ids.includes(request.assetId)||[member,metadata,event].some(k=>archive.entries.has(k)))throw Error('Duplicate asset or operation ID');
  if(request.bytes>attachmentImportLimit(doc))throw Error('Attachment exceeds the configured file size limit');
  const actorEdits=new Map(),actor=await stageActor(io,state,request,actorEdits);
  const source=attachmentSource(file),info=await inspectAttachmentSource(source,{expectedBytes:request.bytes});
  if(info.sha256!==request.sha256)throw Error('Input size or SHA-256 changed');
  const {header,record}=storedMember(member,info.bytes,info.crc32,archive.size);
  const pos=archive.size+header.length+info.bytes;
  const entries=new Map(archive.entries);entries.set(member,{record});
  const head=crypto.randomUUID(),revision=doc.revision+1;
  if(!Number.isSafeInteger(revision))throw Error('Invalid revision');
  const next={...doc,required:[...new Set([...doc.required,ATTACHMENT_FEATURE,...(actor?[PEOPLE_FEATURE]:[])])],head,parent:doc.head,revision};
  delete next.undoCursor;
  const meta={assetId:request.assetId,name:request.name,bytes:info.bytes,sha256:info.sha256};
  const tail=encodeJsonCommit({size:pos,committedSize:pos,entries},new Map([
    ...actorEdits,[metadata,meta],...(field?[[graphRowName(tableId,row.id),rowWithIds(row,field,[...ids,meta.assetId])]]:[]),
    ['manifest.json',next],[event,{version:1,revision,parent:doc.head,head,previousSize:archive.size,...(actor?{actor}:{}),request}]
  ]));
  return {head,revision,meta,byteLength:header.length+info.bytes+tail.length,async *parts(){
    yield header;
    const hash=sha256.create();
    for await(const part of chunks(source,info.bytes)){hash.update(part);yield part;}
    if(await source.size()!==info.bytes||bytesToHex(hash.digest())!==info.sha256)throw Error('Input changed during copy');
    // The directory and its receipt are never written for a short or changed input.
    for(let offset=0;offset<tail.length;offset+=BLOCK)yield tail.subarray(offset,offset+BLOCK);
  }};
}

export async function attachmentByMember(io,state,member){
  if(typeof member!=='string'||!member.startsWith('attachments/'))throw Error('Expected an embedded attachment');
  const entry=state.archive.entries.get(member);if(!entry)throw Error('Unknown attachment');
  const id=member.slice('attachments/'.length);
  if(ID.test(id)&&state.archive.entries.has(metaMember(id)))return readAsset(io,state,id);
  return {member,name:member.split('/').pop(),bytes:entry.length,crc32:entry.crc};
}
export async function* verifiedMemberBytes(io,state,member){
  const meta=await attachmentByMember(io,state,member),entry=state.archive.entries.get(member);
  const {start,length}=await memberBounds(io,entry,member);
  const hash=sha256.create();let crc=0xffffffff;
  for await(const part of chunks({read:(offset,count)=>io.read(start+offset,count)},length)){
    hash.update(part);crc=extendCrc(crc,part);
    yield part;
  }
  if(((crc^0xffffffff)>>>0)!==entry.crc||(meta.sha256&&bytesToHex(hash.digest())!==meta.sha256))throw Error('Damaged attachment');
  return meta;
}
export async function verifyAsset(io,state,id,consume){
  await readAsset(io,state,id);
  const stream=verifiedMemberBytes(io,state,assetMember(id));
  try{
    let result;
    while(!(result=await stream.next()).done){if(consume)await consume(result.value);}
    return result.value;
  }finally{await stream.return();}
}
export async function verifyPublishedImport(io,request,edit){
  const state=await openDocument(io);
  if(state.readOnly||state.doc.head!==edit.head||state.doc.parent!==request.expectedHead||state.doc.id!==request.documentId||
    state.doc.revision!==edit.revision||state.archive.committedSize!==state.archive.size)throw Error('Imported revision failed to reopen');
  const row=await readGraphRow(io,state,request.tableId??'main',request.rowId);
  const receipt=await readJson(io,state.archive,'history/'+request.operationId+'.json');
  if((request.fieldId!==undefined&&!row.values[request.fieldId]?.includes(request.assetId))||receipt.head!==edit.head||receipt.request.sha256!==request.sha256)throw Error('Imported reference or operation receipt is missing');
  const meta=await verifyAsset(io,state,request.assetId);
  if(meta.bytes!==request.bytes||meta.sha256!==request.sha256||meta.name!==request.name)throw Error('Imported metadata changed');
}

export async function listAssets(io,state){
  const assets=[];
  for(const name of state.archive.entries.keys()){
    if(name.startsWith('assets/')&&name.endsWith('.json'))assets.push(await readAsset(io,state,name.slice('assets/'.length,-5)));
  }
  return assets;
}
export function containsAssetReference(value,id){
  const stack=[value];
  while(stack.length){
    const current=stack.pop();
    if(typeof current==='string'){
      if(current===id||current.includes('attachments/'+id)||current.includes('asset:'+id)||
        current.includes('assets/'+id+'.json')||current.includes('/asset/'+id))return true;
    }else if(current&&typeof current==='object'){
      for(const [key,item] of Object.entries(current))stack.push(key,item);
    }
  }
  return false;
}
// Report only addresses; no row body, message text or personal file bytes are exported.
export async function assetUses(io,state,id){
  await readAsset(io,state,id);
  const uses=[];
  for(const table of listTables(state.doc)){
    for(const rowId of graphRowIds(state,table.id)){
      const row=await readGraphRow(io,state,table.id,rowId);
      for(const [fieldId,value] of Object.entries(row.values)){
        if(containsAssetReference(value,id))uses.push({kind:'field',tableId:table.id,rowId,fieldId});
      }
      if(containsAssetReference(row.body,id))uses.push({kind:'body',tableId:table.id,rowId});
    }
  }
  for(const name of state.archive.entries.keys()){
    if(name.startsWith('records/')&&name.endsWith('.json')&&containsAssetReference(await readJson(io,state.archive,name),id))
      uses.push({kind:'record',member:name});
  }
  if(containsAssetReference(state.doc,id))uses.push({kind:'configuration'});
  return uses;
}
