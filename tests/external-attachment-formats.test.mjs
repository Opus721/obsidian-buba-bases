import assert from 'node:assert/strict';
import test from 'node:test';
import {deflateRawSync,deflateSync} from 'node:zlib';
import {externalAttachmentExtension,validateExternalAttachment} from '../src/storage/external-attachment-formats.mjs';
import {extendCrc} from '../src/storage/zip-store.mjs';

function validate(extension,bytes){
  return validateExternalAttachment(extension,{read:async(offset,count)=>bytes.subarray(offset,offset+count)},bytes.length);
}

function zip(parts){
  const locals=[],directory=[],positions=new Map();
  let position=0,catalogSize=0;
  for(const [name,value] of parts){
    const key=Buffer.from(name),content=Buffer.from(value),packed=deflateRawSync(content);
    const crc=(extendCrc(0xffffffff,content)^0xffffffff)>>>0;
    const local=Buffer.alloc(30),central=Buffer.alloc(46);
    local.writeUInt32LE(0x04034b50);
    local.writeUInt16LE(20,4);
    local.writeUInt16LE(8,8);
    local.writeUInt32LE(crc,14);
    local.writeUInt32LE(packed.length,18);
    local.writeUInt32LE(content.length,22);
    local.writeUInt16LE(key.length,26);
    central.writeUInt32LE(0x02014b50);
    central.writeUInt16LE(20,4);
    central.writeUInt16LE(20,6);
    central.writeUInt16LE(8,10);
    central.writeUInt32LE(crc,16);
    central.writeUInt32LE(packed.length,20);
    central.writeUInt32LE(content.length,24);
    central.writeUInt16LE(key.length,28);
    central.writeUInt32LE(position,42);
    positions.set(name,position+30+key.length);
    locals.push(local,key,packed);
    directory.push(central,key);
    position+=30+key.length+packed.length;
    catalogSize+=46+key.length;
  }
  const end=Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50);
  end.writeUInt16LE(parts.length,8);
  end.writeUInt16LE(parts.length,10);
  end.writeUInt32LE(catalogSize,12);
  end.writeUInt32LE(position,16);
  return {bytes:Buffer.concat([...locals,...directory,end]),positions};
}

const word='word/document.xml';
const spreadsheet='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
const wordType='application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml';
const oleType='application/vnd.openxmlformats-officedocument.oleObject';
const printerType='application/vnd.openxmlformats-officedocument.wordprocessingml.printerSettings';
const printer='word/printerSettings/printerSettings1.bin';

function office({main=word,type=wordType,extra='',parts=[]}={}){
  return zip([
    ['[Content_Types].xml','<Types><Default Extension="bin" ContentType="'+oleType+'"/>'+
      '<Override PartName="/'+main+'" ContentType="'+type+'"/>'+extra+'</Types>'],
    [main,'<document>Example</document>'],...parts
  ]);
}

function photoshop(compression,payload){
  const header=Buffer.alloc(40);
  header.write('8BPS');
  header.writeUInt16BE(1,4);
  header.writeUInt16BE(3,12);
  header.writeUInt32BE(1,14);
  header.writeUInt32BE(2,18);
  header.writeUInt16BE(8,22);
  header.writeUInt16BE(3,24);
  header.writeUInt16BE(compression,38);
  return Buffer.concat([header,payload]);
}

test('allowlist and viewers reject disguised or truncated files before OS launch',async()=>{
  assert.equal(externalAttachmentExtension({name:'payload.psd.cmd'}),null);
  assert.equal(externalAttachmentExtension({name:'some/path.psd'}),null);
  assert.equal(externalAttachmentExtension({name:'image.PSD'}),'psd');
  for(const [extension,bytes] of [
    ['psd',Buffer.from('384250530001000000000000','hex')],
    ['pdf',Buffer.from('%PDF-1.4\n%%EOF')],
    ['jpg',Buffer.from('ffd8ffd9','hex')],
    ['webm',Buffer.from('1a45dfa3874282847765626d18538067','hex')],
    ['docx',Buffer.from('504b0304','hex')]
  ])await assert.rejects(validate(extension,bytes),/не соответствует формату/u);
});

test('Photoshop RLE and ZIP composite checks reject complete-looking headers with invalid rows or streams',async()=>{
  const counts=Buffer.from([0,3,0,3,0,3]);
  const rle=Buffer.concat([counts,Buffer.from([1,1,2,1,3,4,1,5,6])]);
  await validate('psd',photoshop(1,rle));
  rle[6]=2;
  await assert.rejects(validate('psd',photoshop(1,rle)),/не соответствует формату/u);

  const compressed=deflateSync(Buffer.from([1,2,3,4,5,6]));
  await validate('psd',photoshop(2,compressed));
  await assert.rejects(validate('psd',photoshop(2,compressed.subarray(0,compressed.length-2))),/не соответствует формату/u);
});

test('Word and PowerPoint must contain their own declared complete Office data',async()=>{
  const unsupported=office({type:spreadsheet});
  await assert.rejects(validate('docx',unsupported.bytes),/не соответствует формату/u);

  const ordinary=office({extra:'<Override PartName="/'+printer+'" ContentType="'+printerType+'"/>',
    parts:[[printer,'ordinary printer data']]});
  await validate('docx',ordinary.bytes);
  ordinary.bytes[ordinary.positions.get(word)]^=0x10;
  await assert.rejects(validate('docx',ordinary.bytes),/не соответствует формату/u);

  const presentation=office({main:'ppt/presentation.xml',
    type:'application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml',
    parts:[['ppt/charts/chart1.xml','<chart/>']]});
  await validate('pptx',presentation.bytes);
  await assert.rejects(validate('docx',presentation.bytes),/не соответствует формату/u);
});

test('declared or disguised active Office parts are refused',async()=>{
  for(const packageFile of [
    office({parts:[[printer,'OLE payload matching a default type']]}),
    office({parts:[['word/embeddings/object.bin','Embedded object']]}),
    office({parts:[['word/%61ctiveX/object.xml','ActiveX part']]}),
    office({parts:[['word/vbaProject.bin','Macro bytes']]}),
    office({extra:'<Override PartName="/'+printer+'" ContentType="application/vnd.ole&#x4f;bject"/>'})
  ])await assert.rejects(validate('docx',packageFile.bytes),/не соответствует формату/u);
});
