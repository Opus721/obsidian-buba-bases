import assert from 'node:assert/strict';
import test from 'node:test';
import {readFile} from 'node:fs/promises';
import {createDocument,openDocument,prepareChange,readRow,requireInterpretableDocument,rowIds} from '../src/model/document.mjs';
import {getTable,listTables,graphValue} from '../src/model/graph.mjs';
import {effectiveView,validateView,projectTable} from '../src/model/table-view.mjs';
import {projectViewForDisplay} from '../src/model/view-config.mjs';
import {subitemsForView} from '../src/model/subitems-settings.mjs';
import {rankedRows} from '../src/model/hierarchy.mjs';
import {fieldValue} from '../src/model/field-values.mjs';
import {portableRowFile,requiresRowBacklinks} from '../src/model/row-file.mjs';
import {readRowBacklinks} from '../src/model/row-backlinks.mjs';
import {capturePortableTableOptionPicker,createPortableProjection,createPortableProjectionCache} from '../src/ui/portable-buba-data.mjs';
import {build} from 'esbuild';

const menuStubs={
  obsidian:'export class Notice{}; export const Platform={};',
  'menus.ts':'export const openNewProperty=()=>{},openFieldMenu=()=>{},openViewSettings=()=>{},fieldPage=()=>{};',
  'field-panel.ts':'export const openPropertyPanel=()=>{};',
  'filter-panel.ts':'export const openFilterEditor=()=>{};',
  'base-picker.ts':'export const baseItems=()=>[],renderBaseList=()=>{};',
  'yaml.ts':'export const freeViewName=()=>"";',
  'cells.ts':'export const optionLabel=()=>{};',
  'confirm.ts':'export const confirm=()=>{};',
  'popover.ts':'export const menuRow=()=>{},popHeader=()=>{}; export class Popover{}',
  'portable-buba-templates.mjs':'export const openPortableTemplates=()=>{};',
  'native-host-values.mjs':'export const fileIcons=[];',
  'portable-filter.css':'export {};',
  'formula-edit.css':'export {};',
};

const menuBundle=await build({
  entryPoints:['src/ui/portable-menus.mjs'],bundle:true,write:false,format:'esm',platform:'node',
  plugins:[{
    name:'no-obsidian-option-menu',setup(build){
      build.onResolve({filter:/.*/},({path,importer})=>{
        const leaf=path.split('/').at(-1);
        if(Object.hasOwn(menuStubs,leaf)&&(leaf==='obsidian'||importer.endsWith('portable-menus.mjs')))
          return {path:leaf,namespace:'option-menu'};
      });
      build.onLoad({filter:/.*/,namespace:'option-menu'},({path})=>({contents:menuStubs[path]}));
    },
  }],
});
const {createPortableMenus}=await import('data:text/javascript;base64,'+Buffer.from(menuBundle.outputFiles[0].text).toString('base64'));


const path='/synthetic/options.bubabase';
const fieldId='stable-field',prop='note.choice',rowId='first-row',neighbor='second-row';
const choices=[{name:'нет',color:'blue'},{name:'Дополнительно',color:'green'},{name:'Новое',color:'orange'}];
const optionsOf=db=>db.schema(prop).options.map(o=>[o.name,o.color]);
const pairs=options=>options.map(({name,color})=>[name,color]);
function deferred(){
  let resolve;
  const promise=new Promise(done=>{resolve=done;});
  return {promise,resolve};
}

class Element {
  constructor(ownerDocument,cls,dataset={},parent=null){
    Object.assign(this,{ownerDocument,cls,dataset,parent,children:[],attached:true});
    this.classList={contains:name=>this.cls===name};
    parent?.children.push(this);
  }
  get isConnected(){return this.attached&&(!this.parent||this.parent.isConnected);}
  matches(selector){
    return selector.split(', ').some(item=>{
      if(item==='[data-prop]')return this.dataset.prop!==undefined;
      if(item==='[data-buba-open]')return this.dataset.bubaOpen!==undefined;
      return item==='.'+this.cls;
    });
  }
  closest(selector){return this.matches(selector)?this:this.parent?.closest(selector)??null;}
  querySelectorAll(selector){
    return this.children.flatMap(child=>[...(child.matches(selector)?[child]:[]),...child.querySelectorAll(selector)]);
  }
}

function cellFor(root,path,property=prop,vkey='original'){
  const row=new Element(root.ownerDocument,'buba-base-row',{bubaOpen:path,vkey},root);
  return new Element(root.ownerDocument,'buba-base-cell',{prop:property},row);
}

async function base({type='multi',beforeRows=true,options=choices}={}){
  let bytes=Buffer.from(createDocument('Options snapshot','options-snapshot','ru'));
  const requests=[],drafts=[];
  const reopen=async (wait=Promise.resolve())=>{
    const captured=bytes;
    const io={size:()=>captured.length,read:async(start,length)=>{
      await wait;
      return captured.subarray(start,start+length);
    }};
    const state=await openDocument(io);
    return {io,state,table:getTable(state.doc,'main')};
  };
  const commit=async (request,expected)=>{
    const {io,state}=await reopen();
    const operation={...request,operationId:crypto.randomUUID(),documentId:state.doc.id,expectedHead:expected?.doc.head??state.doc.head};
    const change=await prepareChange(io,state,operation);
    if(!change)return;
    bytes=Buffer.concat([bytes,change.bytes]);
    requests.push(operation);
    return {head:change.head};
  };
  const field={id:fieldId,prop,type,label:'Варианты',options};
  const selected=type==='multi'?['нет','Дополнительно']:'нет';
  if(beforeRows)await commit({op:'field.add',field});
  await commit({op:'row.add',rowId,title:'Первая',...(beforeRows&&{values:{[fieldId]:selected}})});
  await commit({op:'row.add',rowId:neighbor,title:'Вторая',...(beforeRows&&{values:{
    [fieldId]:type==='multi'?['Дополнительно']:'Дополнительно'
  }})});
  if(!beforeRows){
    await commit({op:'field.add',field});
    await commit({op:'cell.set',rowId,fieldId,value:selected});
    await commit({op:'cell.set',rowId:neighbor,fieldId,value:type==='multi'?['Дополнительно']:'Дополнительно'});
  }

  const load=async (wait=Promise.resolve())=>{
    const snapshot=await reopen(wait);
    const rows=await Promise.all([rowId,neighbor].map(id=>readRow(snapshot.io,snapshot.state,id)));
    return {...snapshot,rows};
  };
  const cache=createPortableProjectionCache(),document={};
  const root=new Element(document,'buba-base');
  let live,cells;
  const project=(snapshot,location=path)=>{
    const {io,state,table,rows}=snapshot;
    return createPortableProjection({
      app:{},io,state,table,view:table.views[0],rows,path:location,cache,editable:true,
      active:()=>live?.snapshot.state===state,
      mutate:async operation=>{
        const result=await commit(operation,state);
        mount(await load());
        return result;
      },
      retain:async(operation,error)=>drafts.push({operation,error}),
    });
  };
  function mount(snapshot,group){
    for(const row of root.children)row.attached=false;
    root.children=[];
    const projection=project(snapshot),file=projection.fileFor(rowId);
    cells=[cellFor(root,file.path,prop,group),cellFor(root,projection.fileFor(neighbor).path)];
    live={snapshot,projection,file};
    return live;
  }
  mount(await load());
  return {load,commit,mount,project,root,cache,requests,drafts,
    get live(){return live;},get cells(){return cells;}};
}

function capture(fixture){
  const {projection,file}=fixture.live;
  return capturePortableTableOptionPicker({anchor:fixture.cells[0],file,prop,root:fixture.root,projection,
    currentProjection:()=>fixture.live.projection});
}

for(const type of ['select','multi']){
  for(const beforeRows of [true,false]){
    test(`${type}, ${beforeRows?'existing':'added to populated table'}: a delayed old read cannot bring back a renamed or deleted option`,async()=>{
      const setup=await base({type,beforeRows});
      const old=setup.live,access=capture(setup);
      assert.equal(access.current().db,old.projection.db);
      const blocker=deferred();
      const late=setup.load(blocker.promise);

      assert.equal(await access.current().db.portable.renameOption(prop,'нет','Нет'),true);
      const renamed=access.current(),renameHead=setup.live.snapshot.state.doc.head;
      assert.notEqual(renamed.db,old.projection.db);
      assert.deepEqual(optionsOf(renamed.db),pairs([{...choices[0],name:'Нет'},...choices.slice(1)]));
      assert.deepEqual(renamed.db.raw(renamed.file,renamed.prop),type==='multi'?['Нет','Дополнительно']:'Нет');
      assert.equal(await renamed.db.portable.removeOption(prop,'Нет'),true);
      const removed=access.current();

      blocker.resolve();
      const delayed=await late;
      const oldRead=setup.project(delayed);
      assert.deepEqual(optionsOf(oldRead.db),pairs(choices));
      assert.deepEqual(optionsOf(removed.db),pairs(choices.slice(1)));
      assert.equal(access.current().db,removed.db);
      assert.deepEqual(removed.db.raw(removed.file,removed.prop), type==='multi'?['Дополнительно']:null);
      assert.deepEqual(removed.db.raw(setup.live.projection.fileFor(neighbor),prop),
        type==='multi'?['Дополнительно']:'Дополнительно');

      const reopen=await setup.load();
      assert.deepEqual(reopen.table.fields.find(f=>f.id===fieldId).options,choices.slice(1));
      assert.deepEqual(reopen.rows.map(r=>r.values[fieldId]),type==='multi'
        ? [['Дополнительно'],['Дополнительно']] : [null,'Дополнительно']);
      assert.deepEqual(setup.requests.slice(-2).map(r=>r.op),['field.optionRename','field.optionRemove']);
      assert.equal(setup.requests.at(-1).expectedHead,renameHead);
    });
  }
}

test('a status picker resolves the same field and stored option group after redraw',async()=>{
  const options=choices.map((option,index)=>({...option,group:index?'done':'todo'}));
  const setup=await base({type:'status',options});
  const picker=capture(setup);
  assert.equal(picker.current().db.schema(prop).type,'status');
  assert.equal(await picker.current().db.portable.renameOption(prop,'нет','Нет'),true);
  assert.deepEqual(picker.current().db.schema(prop).options,[{...options[0],name:'Нет'},...options.slice(1)]);
  assert.equal(await picker.current().db.portable.removeOption(prop,'Нет'),true);
  const {db,file}=picker.current();
  assert.deepEqual(db.schema(prop).options,options.slice(1));
  assert.equal(db.raw(file,prop),null);
  assert.equal(db.raw(setup.live.projection.fileFor(neighbor),prop),'Дополнительно');
});

test('stale picker writes keep newer row values and do not recreate a removed choice',async()=>{
  const setup=await base();
  const initial=setup.live,access=capture(setup);
  await access.current().db.portable.renameOption(prop,'нет','Нет');
  const prior=access.current();
  const seenField=prior.db.schema(prop);
  await access.current().db.portable.removeOption(prop,'Нет');
  await setup.commit({op:'cell.set',rowId,fieldId,value:['Дополнительно','Новое']});
  setup.mount(await setup.load());
  await assert.rejects(prior.db.writePickerValues(prior.file,prior.prop,seenField,['Нет']),/актуальную версию/);
  assert.equal(setup.drafts.length,1);
  const current=access.current();
  assert.deepEqual(current.db.raw(current.file,current.prop),['Дополнительно','Новое']);
  const latest=await setup.load();
  await assert.rejects(setup.commit({op:'cell.set',rowId,fieldId,value:['нет']},latest.state),/invalid field value/i);
  assert.deepEqual((await setup.load()).rows[0].values[fieldId],['Дополнительно','Новое']);
  assert.notEqual(initial.projection.db,access.current().db);
});

test('the portable accessor permits a new placement for the same row or stops on scope ambiguity',async()=>{
  const setup=await base();
  const access=capture(setup);
  assert.equal(access.current().anchor,setup.cells[0]);
  setup.mount(await setup.load(),'moved-to-other-group');
  assert.equal(access.current().anchor,setup.cells[0]);
  cellFor(setup.root,setup.live.file.path,prop,'also-shown');
  assert.equal(access.current(),null);
  const origin=setup.live;
  const binding=capturePortableTableOptionPicker({anchor:setup.cells[0],file:origin.file,prop,root:setup.root,
    projection:origin.projection,currentProjection:()=>setup.project(origin.snapshot,'/synthetic/copy.bubabase')});
  assert.equal(binding.current(),null);
});

test('the portable property menu keeps its field identity through label, option rename and deletion',async()=>{
  const setup=await base();
  const instance={},viewId=setup.live.snapshot.table.views[0].id;
  const rootContext=()=>({instance,state:setup.live.snapshot.state,editable:true,tableId:'main',viewId});
  const initial=rootContext();
  let context=initial;
  const retained=[];
  const blocked=deferred();
  const menu=createPortableMenus({
    app:{},initial,tableId:'main',viewId,load:()=>context,
    async apply(operation,expected){
      const result=await setup.commit(operation,expected);
      setup.mount(await setup.load());
      context=rootContext();
      return result;
    },
    retain:(operation,state,error)=>retained.push({operation,state,error}),
  });
  const stale=setup.load(blocked.promise);
  await menu.db.portableSettings.rename(prop,'Новое имя свойства',fieldId);
  assert.equal(menu.db.schema(prop).id,fieldId);
  assert.equal(menu.db.displayName(prop),'Новое имя свойства');
  assert.equal(await menu.db.portableSettings.renameOption(prop,'нет','Нет'),true);
  assert.deepEqual(optionsOf(menu.db),pairs([{...choices[0],name:'Нет'},...choices.slice(1)]));
  assert.equal(await menu.db.portableSettings.removeOption(prop,'Нет'),true);
  assert.deepEqual(optionsOf(menu.db),pairs(choices.slice(1)));
  blocked.resolve();
  context={...initial,state:(await stale).state};
  assert.deepEqual(optionsOf(menu.db),pairs(choices.slice(1)));
  assert.equal(await menu.db.portableSettings.removeOption(prop,'Дополнительно'),false);
  assert.equal(retained.length,1);
  assert.deepEqual((await setup.load()).table.fields.find(f=>f.id===fieldId).options,choices.slice(1));
});


test('a render already reading the old archive cannot replace a newer mounted portable option snapshot',async()=>{
  const setup=await base();
  const old=await setup.load();
  const entered=deferred(),release=deferred();
  const source=await readFile(new URL('../src/ui/main.mjs',import.meta.url),'utf8');
  const start=source.indexOf('  async drawContents(io,canReplace){');
  const end=source.indexOf('  destroyEditor(){',start);
  assert.ok(start>=0&&end>start);
  const services={
    usesDesktopFiles:()=>false,openDocument,requireInterpretableDocument,listTables,validateView,projectViewForDisplay,
    getPeopleOrder:async()=>undefined,listPeople:async()=>[],rowIds,
    rankedRows:async (io,state,tableId,ids)=>{
      if(io===old.io){
        entered.resolve();
        await release.promise;
      }
      return rankedRows(io,state,tableId,ids);
    },
    requiresRowBacklinks,portableRowFile,fieldValue,graphValue,readRow,readRowBacklinks,effectiveView,projectTable,subitemsForView,
  };
  const View=new Function(...Object.keys(services), 'return class {\n'+source.slice(start,end)+'\n}')(...Object.values(services));
  const rendered=[];
  const view=Object.assign(new View(),{
    app:{},file:{path},openedPath:path,io:old.io,origins:new WeakMap(),
    mountContents(options){rendered.push(options);},
  });
  const pending=view.drawContents(old.io);
  await entered.promise;
  await setup.commit({op:'field.optionRename',fieldId,from:'нет',to:'Нет'});
  const renamed=await setup.load();
  view.io=renamed.io;
  await view.drawContents(renamed.io);
  await setup.commit({op:'field.optionRemove',fieldId,name:'Нет'});
  const removed=await setup.load();
  view.io=removed.io;
  await view.drawContents(removed.io);
  release.resolve();
  await pending;

  assert.deepEqual(rendered.map(item=>item.state.doc.head),[renamed.state.doc.head,removed.state.doc.head]);
  assert.deepEqual(rendered.map(item=>item.table.fields.find(f=>f.id===fieldId).options.map(option=>option.name)),
    [['Нет','Дополнительно','Новое'],['Дополнительно','Новое']]);
  assert.deepEqual(rendered.at(-1).rows[0].values[fieldId],['Дополнительно']);
});
