import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {currentLanguage,setLanguage} from '../vendor/buba-obsidian/src/core/i18n/index.ts';
import {attachmentMediaKind,decodeAttachmentText} from '../src/ui/attachment-open-policy.mjs';

const moduleURL=source=>'data:text/javascript,'+encodeURIComponent(source);
const fixtures={
  pdf:async()=>{},
  external(value){
    this.manager=value;
    return {open:async options=>this.launches.push(options),dispose:()=>{this.manager=null;}};
  },
  launches:[]
};
globalThis.__bubaAttachmentOpening=fixtures;

class Element extends EventTarget{
  constructor(document,tag,{text='',cls='',type}={}){
    super();
    Object.assign(this,{ownerDocument:document,tag,text,cls,type,children:[],disabled:false});
  }
  createEl(tag,options){
    const child=new Element(this.ownerDocument,tag,options);
    child.parent=this;
    this.children.push(child);
    return child;
  }
  createDiv(options){return this.createEl('div',options);}
  createSpan(options){return this.createEl('span',options);}
  addClass(...names){this.cls=[this.cls,...names].filter(Boolean).join(' ');}
  toggleClass(){}
  setText(text){this.text=text;}
  empty(){this.children=[];}
  prepend(child){this.children=[child,...this.children.filter(existing=>existing!==child)];}
  remove(){this.parent.children=this.parent.children.filter(child=>child!==this);}
  querySelector(selector){return this.children.find(child=>child.matches(selector))??null;}
  matches(selector){return selector.split(', ').includes(this.tag)||selector.split(', ').includes('.'+this.cls);}
  contains(element){return this===element||this.children.some(child=>child.contains(element));}
  closest(){return null;}
}
class Modal{
  constructor(app){
    this.app=app;
    this.modalEl=new Element(app.document,'div');
    this.contentEl=this.modalEl.createDiv();
    this.titleEl=this.modalEl.createEl('h1');
  }
  open(){this.app.modals.push(this);}
  close(){this.closed=true;this.onClose?.();}
}
class RecordPageSession{
  constructor(options){
    Object.assign(this,options,{
      layout:{openIn:'page'},db:{titleLocked:()=>false},templateFrames:new Set()
    });
  }
  initialize(){return this.initializer?.(this)??true;}
  title(){return 'Record';}
  isOpen(){return !this.closed&&!this.signal?.aborted;}
  refreshAttachment(canReplace){return this.refresh(this,canReplace);}
}
Object.assign(fixtures,{
  Modal,RecordPageSession,
  Notice:class{},Menu:class{},Platform:{},TFile:class{},
  frame:async app=>{
    const containerEl=new Element(app.document,'div');
    return {containerEl,contentEl:containerEl,open(){},close(){this.onClose?.();}};
  }
});

const shared='const fixture=globalThis.__bubaAttachmentOpening; ';
const modules={
  obsidian:'export const {Modal, Notice, Menu, Platform, TFile}=fixture;',
  './record-frame.mjs':'export const placeRecordModal=modal=>modal, registerRecordFrame=()=>{}, recordFrame=fixture.frame;',
  './record-extras.mjs':'export const registerRecordExtras=()=>{};',
  './record-page-session.mjs':'export const {RecordPageSession}=fixture;',
  './released-record-ui.mjs':'export class RowPage{load(){} unload(){}}',
  './attachment-pdf.mjs':'export const PDF_PREVIEW_LIMIT_BYTES=64*1024*1024, renderAttachmentPdf=(...args)=>fixture.pdf(...args);',
  '../storage/external-attachment.mjs':
    'export const createExternalAttachments=options=>fixture.external(options), canOpenExternalAttachment=meta=>/\.(?:psd|pdf|mp4|docx|pptx)$/i.test(meta.name), canEditExternalAttachment=meta=>/\.(?:psd|docx|pptx)$/i.test(meta.name);'
};
const hooks=registerHooks({resolve(specifier,context,next){
  if(specifier==='../storage/attachment-import.mjs'&&context.parentURL?.endsWith('/attachment-open.mjs')){
    return {url:moduleURL(
      'export const assetMember=id=>"attachments/"+id, attachmentByMember=async()=>null; '+
      'export async function* verifiedMemberBytes(io,state,member){io.reads.push(member);yield io.bytes;}'
    ),shortCircuit:true};
  }
  if(Object.hasOwn(modules,specifier))return {url:moduleURL(shared+modules[specifier]),shortCircuit:true};
  return next(specifier,context);
}});
const {mediaBlob,openAttachment}=await import('../src/ui/attachment-open.mjs');
const {openRecordPage}=await import('../src/ui/record-page.mjs');
const {
  registerAttachmentOpening,rememberAttachmentOrigin,attachmentCommitMatches
}=await import('../src/ui/attachment-open-desktop.mjs');

function setup(t,{desktop=true}={}){
  const document={defaultView:{URL},body:{classList:{contains:()=>false}},activeElement:null,querySelector:()=>null};
  const app={document,modals:[],vault:{adapter:{getBasePath:()=>'/vault'}},workspace:{containerEl:{ownerDocument:document}}};
  const disposers=[],plugin={app,register:dispose=>disposers.push(dispose)};
  const io={reads:[],bytes:new TextEncoder().encode('%PDF-1.4')};
  const state={doc:{id:'base',head:'rev-1'}};
  const path='/vault/base.bubabase',stamp=Object.freeze({size:430n});
  const actor={id:'author'};
  const context={app,io,state,editable:true};
  registerAttachmentOpening(plugin,{openPath:desktop?()=>Promise.resolve(''):undefined,notify:assert.fail});
  rememberAttachmentOrigin(app,state,{io,path,stamp,actor:async()=>actor});
  fixtures.launches=[];
  fixtures.pdf=async()=>{};
  t.after(()=>{
    for(const modal of app.modals)if(!modal.closed)modal.close();
    for(const dispose of disposers)dispose();
  });
  return {document,app,plugin,context,actor,path,io,state,stamp};
}

const turn=()=>new Promise(resolve=>setImmediate(resolve));
const find=(root,tag)=>root.children.find(child=>child.tag===tag)??root.children.map(child=>find(child,tag)).find(Boolean);

test('text preview decodes UTF-8, UTF-8 BOM, little and big endian UTF-16, and Windows-1251',()=>{
  assert.equal(decodeAttachmentText(new TextEncoder().encode('Привет')),'Привет');
  assert.equal(decodeAttachmentText(Uint8Array.of(239,187,191,65)),'A');
  assert.equal(decodeAttachmentText(Uint8Array.of(255,254,31,4)),'П');
  assert.equal(decodeAttachmentText(Uint8Array.of(254,255,4,31)),'П');
  assert.equal(decodeAttachmentText(Uint8Array.of(0xcf,0xf0,0xe8,0xe2,0xe5,0xf2)),'Привет');
  assert.equal(attachmentMediaKind('PLAN.webp'),'img');
  assert.equal(attachmentMediaKind('name.svg'),null);
});

test('oversized preview reports the active language before any attachment payload is read',async t=>{
  const {context,io}=setup(t);
  const previous=currentLanguage();
  t.after(()=>setLanguage(previous));
  const meta={name:'large.mp4',bytes:201*1024*1024};
  const signal=new AbortController().signal;
  for(const [language,message] of [
    ['en','This file exceeds the preview limit.'],
    ['ru','Файл превышает лимит предпросмотра.']
  ]){
    setLanguage(language);
    await assert.rejects(mediaBlob(io,context.state,'video',meta,signal),{message});
  }
  assert.deepEqual(io.reads,[]);
});

test('large PSD and media go directly to the desktop bridge from the exact recorded path',async t=>{
  const {app,context,actor,path,io,state,stamp}=setup(t);
  const psd={name:'edit.psd',bytes:262*1024*1024};
  await openAttachment(context,'asset',psd);
  assert.equal(app.modals.length,0);
  assert.deepEqual(io.reads,[]);
  assert.deepEqual(fixtures.launches[0],{
    path,io,state,id:'asset',meta:psd,signal:undefined,actor,expectedSnapshot:stamp,editable:true
  });
  await openAttachment(context,'video',{name:'large.mp4',bytes:201*1024*1024});
  assert.equal(fixtures.launches[1].editable,false);
  assert.equal(fixtures.launches[1].actor,undefined);
  assert.equal(app.modals.length,0);
  assert.equal(attachmentCommitMatches(app,io,state,{path:'/vault/copy.bubabase',documentId:'base',head:'rev-2'}),false);
  assert.equal(attachmentCommitMatches(app,io,state,{path,documentId:'base',head:'rev-2'}),true);
});

test('unsupported files and explicit save use export without calling the desktop bridge',async t=>{
  const {app,context}=setup(t);
  await openAttachment(context,'unsafe',{name:'link.url',bytes:128});
  await openAttachment(context,'psd',{name:'edit.psd',bytes:128},{save:true});
  assert.equal(app.modals.length,2);
  assert.deepEqual(fixtures.launches,[]);
});

test('mobile with no desktop bridge offers export for an external-only attachment',async t=>{
  const {app,context}=setup(t,{desktop:false});
  await openAttachment(context,'office',{name:'plan.docx',bytes:4096});
  assert.equal(app.modals.length,1);
  assert.deepEqual(fixtures.launches,[]);
});

test('late PDF failure offers an explicit action, and closing the modal cancels the renderer',async t=>{
  const {app,context,io}=setup(t);
  let fail,signal;
  fixtures.pdf=async(_panel,blob,controller,onError)=>{
    assert.equal(await blob.text(),'%PDF-1.4');
    fail=onError;signal=controller;
  };
  await openAttachment(context,'pdf',{name:'doc.pdf',bytes:io.bytes.length});
  fail(Error('render timed out'));
  assert.deepEqual(fixtures.launches,[]);
  const modal=app.modals[0];
  await find(modal.contentEl,'button').onclick();
  assert.equal(fixtures.launches.length,1);
  assert.equal(modal.closed,true);
  assert.equal(signal.aborted,true);
});

test('initial PDF failure tries the verified desktop handoff immediately',async t=>{
  const {context,io}=setup(t);
  fixtures.pdf=async()=>{throw Error('initial rendering failed');};
  await openAttachment(context,'pdf',{name:'doc.pdf',bytes:io.bytes.length});
  await turn();
  assert.equal(fixtures.launches.length,1);
});

test('closing a record during initialization does not dispose missing record values',async t=>{
  const {app,document,plugin}=setup(t);
  const abort=new AbortController(),signal=abort.signal;
  const opening=openRecordPage({app,signal,plugin,origin:{view:{containerEl:{ownerDocument:document}}},
    initializer:async()=>{abort.abort();return false;}
  });
  assert.equal(await opening,undefined);
});


test('mobile range-backed attachments can be prepared for download without desktop IO',async t=>{
  const {app,context,io}=setup(t,{desktop:false});
  await openAttachment(context,'office',{name:'plan.docx',bytes:io.bytes.length});
  const modal=app.modals[0];
  await find(modal.contentEl,'button').onclick();
  assert.deepEqual(io.reads,['attachments/office']);
  assert.equal(find(modal.contentEl,'a').download,'plan.docx');
});

test('record refresh defers focused editing and applies the newest queued attachment revision',async t=>{
  const {app,document,plugin,context,path,io,stamp,state}=setup(t);
  await openAttachment(context,'edit',{name:'edit.psd',bytes:120});
  const pending=Promise.withResolvers(),attempts=[];
  let session;
  const event=head=>({documentId:state.doc.id,path,head});
  let latest=event('rev-2');
  const frame=await openRecordPage({
    app,plugin,editable:true,io,state,origin:{view:{containerEl:{ownerDocument:document}}},
    initializer(record){
      session=record;
      record.values={dispose(){}};
      return true;
    },
    async refresh(record,canReplace){
      const revision=latest;
      attempts.push(revision.head);
      if(attempts.length===1)await pending.promise;
      if(!canReplace())return false;
      const updated={doc:{id:state.doc.id,head:revision.head}};
      rememberAttachmentOrigin(app,updated,{io,path,stamp});
      record.state=updated;
      return true;
    }
  });
  t.after(()=>frame.close());
  const input=frame.contentEl.createEl('textarea');
  input.value='typing in the record';
  document.activeElement=input;
  fixtures.manager.onCommitted(latest);
  await turn();
  assert.deepEqual(attempts,[]);
  assert.equal(input.value,'typing in the record');
  const notification=frame.contentEl.querySelector('.buba-attachment-refresh');
  assert.ok(notification);
  document.activeElement=null;
  notification.children[1].onclick();
  await turn();
  assert.deepEqual(attempts,['rev-2']);
  latest=event('rev-3');
  fixtures.manager.onCommitted(latest);
  await turn();
  pending.resolve();
  await turn();
  assert.deepEqual(attempts,['rev-2','rev-3']);
  assert.equal(session.state.doc.head,'rev-3');
  assert.equal(frame.contentEl.querySelector('.buba-attachment-refresh'),null);
});
