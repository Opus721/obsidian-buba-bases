import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {createDocument,openDocument,prepareChange,readRow,requireInterpretableDocument,rowIds} from '../src/model/document.mjs';
import {getTable,listTables} from '../src/model/graph.mjs';
import {rankedRows} from '../src/model/hierarchy.mjs';
import {getPeopleOrder,listPeople} from '../src/model/people.mjs';
import {requiresRowBacklinks} from '../src/model/row-file.mjs';
import {subitemsForView} from '../src/model/subitems-settings.mjs';
import {effectiveView,validateView} from '../src/model/table-view.mjs';
import {projectViewForDisplay} from '../src/model/view-config.mjs';

const stubs={
  obsidian:`export class Modal{}; export class TFile{}; export const Platform={};
    export const notices=[]; export class Notice{constructor(message){notices.push(message);}}`,
  './attachments.mjs':'export const createCommentAttachmentHooks=()=>({});',
  './people.mjs':'export const humanActor=async()=>null;',
  './record-extras.mjs':'export const openReminderDialog=()=>{},registerRecordExtras=()=>{};',
  './template-dialog.mjs':'export const templateDialog=()=>{},templateSnapshot=()=>{};',
  './record-page-body.mjs':'export class RecordPageBody{};',
  './record-tabs.mjs':'export const renderRelatedRecords=()=>{};',
  './record-frame.mjs':`export const flushRecordBodyBeforeClose=()=>{},placeRecordModal=()=>{},registerRecordFrame=()=>{};
    export const recordFrame=(app,...args)=>app.testFrame(...args);`,
  './portable-menus.mjs':'export const createPortableMenus=()=>{};',
  './portable-buba-data.mjs':'export const createPortableProjectionCache=()=>({}),createPortableProperties=()=>{};',
  './record-page-values.mjs':`export const createRecordValues=(session,snapshot)=>session.options.readValues(session,snapshot);
    export const bindRecordValue=()=>{},pageValueContext=()=>{},paintRecordValue=()=>{};`,
  './released-record-ui.mjs':`export class RowPage{
    constructor(app,db,_file,_element,controls){this.mount=()=>app.testMount(db,controls);}
    load(){this.mount();}
    unload(){}
  }`,
  './attachment-open-desktop.mjs':`export const attachmentCommitMatches=()=>false,attachmentRefreshBlocked=()=>false,
    attachmentRefreshMessage=()=>{},watchAttachmentCommits=()=>()=>{};`,
  './ui-language.mjs':'export const uiText=english=>english;',
};
const scriptUrl=script=>'data:text/javascript,'+encodeURIComponent(script);
const hooks=registerHooks({resolve(specifier,context,next){
  if(!/\/record-page(?:-session)?\.mjs$/.test(context.parentURL??'')||!Object.hasOwn(stubs,specifier))return next(specifier,context);
  return {url:scriptUrl(stubs[specifier]),shortCircuit:true};
}});
const {RecordPageSession}=await import('../src/ui/record-page-session.mjs');
const {openRecordPage}=await import('../src/ui/record-page.mjs');
hooks.deregister();
const {notices}=await import(scriptUrl(stubs.obsidian));

const source=await readFile(new URL('../src/ui/main.mjs',import.meta.url),'utf8');
function methods(from,to){
  const start=source.indexOf('\n  '+from),end=source.indexOf('\n  '+to,start+1);
  assert.ok(start>=0&&end>start);
  return source.slice(start,end);
}
const viewMethods=methods('draw(canReplace)','destroyEditor()')+methods('async openRecord(','async importFile(');

const rowId='first-row',otherId='second-row',path='record-options.bubabase';
const field={id:'choices',prop:'note.choices',label:'Дополнительно',type:'multi',options:[
  {name:'Дополнительно',color:'green'},{name:'нет',color:'red'},{name:'Позже',color:'blue'},
]};
const rename={op:'field.optionRename',fieldId:field.id,from:'нет',to:'Нет'};
const remove={op:'field.optionRemove',fieldId:field.id,name:'Нет'};
const recordValues=({state,row},dispose=()=>{})=>({head:state.doc.head,badges:row.values[field.id],dispose});

async function fixture(){
  let bytes=Buffer.from(createDocument('Record option parity','option-parity','en'));
  function fileIO(){
    const snapshot=bytes;
    return {size:()=>snapshot.length,read:(start,length)=>snapshot.subarray(start,start+length)};
  }
  async function commit(request){
    const io=fileIO(),before=await openDocument(io);
    const change=await prepareChange(io,before,{
      ...request,operationId:crypto.randomUUID(),documentId:before.doc.id,expectedHead:before.doc.head,
    });
    bytes=Buffer.concat([bytes,change.bytes]);
    return {head:change.head,revision:before.doc.revision+1};
  }
  await commit({op:'field.add',field});
  await commit({op:'row.add',rowId,title:'First',values:{[field.id]:['Дополнительно','нет']}});
  await commit({op:'row.add',rowId:otherId,title:'Second',values:{[field.id]:['Дополнительно']}});

  const app={vault:{getName:()=>'/fixture',adapter:{}},plugins:{getPlugin:()=>null}};
  const draws=[];
  const bindings={getTable,listTables,requireInterpretableDocument,rowIds,readRow,rankedRows,getPeopleOrder,listPeople,
    requiresRowBacklinks,subitemsForView,effectiveView,validateView,projectViewForDisplay,
    openDocument:async io=>{await draws.shift()?.(io);return openDocument(io);},
    usesDesktopFiles:()=>false,
    openRecordPage:async options=>{
      const page=new RecordPageSession({...options,document:{},readValues:(_page,snapshot)=>recordValues(snapshot)});
      page.file={path:'buba-record/fixture.md'};
      assert.equal(await page.initialize(),true);
      return page;
    },
  };
  // Run the production draw and reload methods with the application rendering stubbed out.
  const Host=new Function(...Object.keys(bindings),'return class Host {'+viewMethods+'}')(...Object.values(bindings));
  const host=new Host(),presented=[];
  async function save(operation){
    const result=await commit(operation);
    host.io=fileIO();
    host.snapshot=null;
    return result;
  }
  Object.assign(host,{app,file:{path},openedPath:path,io:fileIO(),origins:new Map(),mobileMode:'handle',
    mountContents:()=>true,change:save,retain:()=>assert.fail('Unexpected draft retention')});
  await host.draw();
  const page=await host.openRecord('main',rowId);
  page.db.onPageChange(()=>presented.push(page.values.badges));
  const reopen=async()=>{
    const io=fileIO(),state=await openDocument(io);
    const options=getTable(state.doc,'main').fields.find(item=>item.id===field.id).options;
    const [first,second]=await Promise.all([readRow(io,state,rowId),readRow(io,state,otherId)]);
    return {head:state.doc.head,options,first,second};
  };
  return {draws,host,page,presented,reopen,save};
}

function delayedRead(){
  const started=Promise.withResolvers(),release=Promise.withResolvers();
  return {beforeRead:async()=>{started.resolve();await release.promise;},started:started.promise,release:release.resolve};
}

function openingHarness(options,{beforeProjection,beforeFrame}={}){
  const document={body:{classList:{contains:()=>false}}},origin={view:{containerEl:{ownerDocument:document}}};
  const frames=[],pageLoads=[],discarded=[];
  let reads=0,reloads=0,session,onMount;
  const app={...options.app,
    async testFrame(){
      const element={addClass(){},toggleClass(){},hasClass:()=>false,ownerDocument:document};
      const frame={containerEl:element,contentEl:element,modalEl:element,
        open(){},close(){this.closed=true;this.onClose?.();}};
      frames.push(frame);
      if(frames.length===1)await beforeFrame?.();
      return frame;
    },
    testMount(db,controls){
      const mounted={head:db.revision().doc.head,record:session,controls};
      pageLoads.push(mounted);
      onMount?.(mounted);
    },
  };
  const open=()=>openRecordPage({...options,app,origin,plugin:{},mode:'center',
    async reload(){reloads++;return options.reload();},
    async readValues(record,snapshot){
      session=record;
      if(++reads===1)await beforeProjection?.();
      return recordValues(snapshot,()=>discarded.push(snapshot.state.doc.head));
    },
  });
  const nextMount=()=>{
    const mounted=Promise.withResolvers();onMount=mounted.resolve;return mounted.promise;
  };
  return {open,pageLoads,discarded,nextMount,reloads:()=>reloads};
}

test('a superseded record reload never shows the pre-rename badges',async()=>{
  const {draws,host,page,presented,reopen}=await fixture();
  assert.deepEqual(page.values.badges,['Дополнительно','нет']);
  const own=delayedRead(),other=delayedRead();
  draws.push(own.beforeRead,other.beforeRead);
  const renamed=page.write(rename,{structure:true});
  await own.started;
  const concurrentDraw=host.draw();
  await other.started;
  own.release();
  try{
    const result=await renamed;
    assert.equal(page.values.head,result.head);
    assert.deepEqual(presented,[['Дополнительно','Нет']]);
    const actual=await reopen();
    assert.deepEqual(actual.options,field.options.map(option=>option.name==='нет'?{...option,name:'Нет'}:option));
    assert.deepEqual(actual.first.values[field.id],['Дополнительно','Нет']);
    assert.deepEqual(actual.second.values[field.id],['Дополнительно']);
  }finally{
    other.release();
    await concurrentDraw;
  }
  await page.write(remove,{structure:true});
  const actual=await reopen();
  assert.deepEqual(actual.options,field.options.filter(option=>option.name!=='нет'));
  assert.deepEqual(page.values.badges,['Дополнительно']);
  assert.deepEqual(actual.first.values[field.id],['Дополнительно']);
  assert.deepEqual(actual.second.values[field.id],['Дополнительно']);
});

test('the page adopts a newer verified descendant when another editor commits during projection',async()=>{
  const {host,page,presented,reopen,save}=await fixture();
  const before=page.state,projection=page.values,read=delayedRead(),discarded=[];
  let reads=0;
  page.options.readValues=async(_page,snapshot)=>{
    if(++reads===1)await read.beforeRead();
    return recordValues(snapshot,()=>discarded.push(snapshot.state.doc.head));
  };
  const renamed=page.write(rename,{structure:true});
  await read.started;
  let other;
  try{
    assert.equal(page.state,before);
    assert.equal(page.values,projection);
    await save({op:'body.set',rowId:otherId,value:'Another editor also edited this record.'});
    other=await save({op:'body.set',rowId,value:'Another editor updated this body.'});
    await host.draw();
  }finally{
    read.release();
  }
  const renameReceipt=await renamed;
  assert.notEqual(other.head,renameReceipt.head);
  assert.deepEqual(discarded,[renameReceipt.head]);
  assert.equal(page.state.doc.head,other.head);
  assert.equal(page.values.head,other.head);
  assert.equal(page.row.body,'Another editor updated this body.');
  assert.deepEqual(presented,[['Дополнительно','Нет']]);
  assert.equal((await reopen()).head,other.head);
});

test('closing or aborting the record during reload leaves the earlier frame alone and saves the rename',async t=>{
  for(const [label,close] of [
    ['close',(_host,page)=>{page.closed=true;}],
    ['abort',host=>host.recordSession.abort()],
  ])await t.test(label,async()=>{
    const {host,page,presented,reopen}=await fixture();
    const before=page.state,original=page.values,read=delayedRead(),discarded=[];
    page.options.readValues=async(_page,snapshot)=>{
      await read.beforeRead();
      return recordValues(snapshot,()=>discarded.push(snapshot.state.doc.head));
    };
    const renamed=page.write(rename,{structure:true});
    await read.started;
    close(host,page);
    read.release();
    const receipt=await renamed;
    assert.equal(page.state,before);
    assert.equal(page.values,original);
    assert.deepEqual(presented,[]);
    assert.deepEqual(discarded,[receipt.head]);
    assert.equal((await reopen()).head,receipt.head);
    await host.draw();
    if(label==='abort')host.recordSession=null;
    const reopened=await host.openRecord('main',rowId);
    assert.deepEqual(reopened.values.badges,['Дополнительно','Нет']);
  });
});

test('an unavailable record refresh reports the confirmed save accurately',async()=>{
  const {host,page,presented,reopen}=await fixture();
  const before=page.state;
  const calls=notices.length;
  const denied=new Error('The archive could not be loaded');
  page.options.reload=async()=>{throw denied;};
  const receipt=await page.write(rename,{structure:true});
  assert.equal((await reopen()).head,receipt.head);
  assert.equal(page.state,before);
  assert.deepEqual(presented,[]);
  assert.deepEqual(notices.slice(calls),['Правка сохранена. Откройте запись заново, чтобы увидеть текущую версию.']);
  const failure=new Error('Commit rejected');
  host.change=async()=>{throw failure;};
  await assert.rejects(page.write(remove,{structure:true}),error=>error===failure);
  assert.equal(notices.length,calls+1);
});

test('opening mounts the current record if the database changes during preparation',async t=>{
  for(const stage of ['values','frame'])await t.test(stage,async()=>{
    const {host,page,save}=await fixture();
    const read=delayedRead(),head=page.state.doc.head;
    const harness=openingHarness(page.options,stage==='values'?{beforeProjection:read.beforeRead}:{beforeFrame:read.beforeRead});
    const opening=harness.open();
    await read.started;
    let newer;
    try{
      newer=await save(rename);
      await host.draw();
    }finally{
      read.release();
    }
    const frame=await opening;
    assert.ok(frame);
    assert.deepEqual(harness.pageLoads.map(page=>page.head),[newer.head]);
    assert.deepEqual(harness.pageLoads[0].record.values.badges,['Дополнительно','Нет']);
    assert.deepEqual(harness.discarded,[head]);
  });
});

test('changing the page mode after saving carries the current snapshot and its revision check',async()=>{
  const {page}=await fixture();
  const harness=openingHarness(page.options);
  await harness.open();
  const {record,controls}=harness.pageLoads[0];
  const saved=await record.write(rename,{structure:true});
  const afterSave=harness.reloads(),next=harness.nextMount();
  controls.reopen('page',false);
  const mounted=await next;
  assert.equal(mounted.head,saved.head);
  assert.equal(mounted.record.current().isCurrent(),true);
  assert.equal(harness.reloads(),afterSave);
});
