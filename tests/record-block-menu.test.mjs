import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {blockRemoval,markdownBlockAt} from '../src/model/released-markdown-blocks.mjs';

const fixture = {menus: [], notices: [], objectCalls: [], platform: {isMobile: false}};
globalThis.__bubaRecordBlockMenuTest = fixture;

class Menu {
  items = [];
  addItem(build) {
    const item = {
      setIcon(icon) { this.icon = icon; return this; },
      setTitle(title) { this.title = title; return this; },
      setWarning(warning) { this.warning = warning; return this; },
      onClick(action) { this.action = action; return this; },
    };
    build(item);
    this.items.push(item);
  }
  addSeparator() { this.items.push({separator: true}); }
  showAtPosition(at, document) {
    Object.assign(this, {at, document});
    fixture.menus.push(this);
  }
}

class Notice {
  constructor(text) { fixture.notices.push(text); }
}
class Scope {
  constructor(parent) { this.parent = parent; }
  bindings = [];
  register(modifiers,key,callback) { this.bindings.push({modifiers,key,callback}); }
}
Object.assign(fixture, {Menu, Notice, Scope});

const fake = {
  obsidian: 'export const {Menu, Notice, Scope, platform: Platform} = f; export const setIcon = () => {};',
  '@codemirror/view': [
    'export const EditorView = {editable: Symbol(), domEventHandlers: handlers => ({handlers})};',
    'export const ViewPlugin = {define: create => ({create}), fromClass: type => ({type})};',
    'export const Decoration = {line: spec => ({spec}), set: marks => marks};',
  ].join('\n'),
  '@codemirror/state': [
    'export const Prec = {highest: extension => ({highest: extension})};',
    'export const EditorState = {transactionExtender: {of: extend => ({extend})}};',
    'export const StateEffect = {define: () => ({of: value => ({value})})};',
    'export const StateField = {define: field => field};',
    'export const EditorSelection = {}; export const Transaction = {};',
  ].join('\n'),
  '@codemirror/language': 'export const foldable=()=>null, foldEffect={}, foldedRanges=()=>null, syntaxTree=()=>null, unfoldEffect={};',
  './record-block-objects.mjs': [
    'export function recordBlockObjects(host,showBlockMenu,renderedAt) {',
    '  const extension = {host,showBlockMenu,renderedAt}; f.objectCalls.push(extension); return extension;',
    '}',
  ].join('\n'),
};
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (Object.hasOwn(fake, specifier)) {
      const source = 'const f = globalThis.__bubaRecordBlockMenuTest;\n' + fake[specifier];
      return {url: 'data:text/javascript,' + encodeURIComponent(source), shortCircuit: true};
    }
    return next(specifier, context);
  },
});
const {showBlockMenu} = await import('../src/ui/record-block-menu.mjs');
const {markdownBlockEditing,setRecordEditorLanguage} = await import('../src/ui/released-record-editor.mjs');
hooks.deregister();

function text(value) {
  const lines = value.split('\n');
  let from = 0;
  const records = lines.map((line, index) => {
    const record = {from,to:from+line.length,text:line,number:index+1};
    from = record.to + 1;
    return record;
  });
  return {
    length: value.length,
    lines: records.length,
    toString: () => value,
    sliceString: (from,to) => value.slice(from,to),
    lineAt: (offset) => records.find((line) => line.from <= offset && offset <= line.to),
    line: (number) => records[number-1],
  };
}

function clear() {
  fixture.menus.length = 0;
  fixture.notices.length = 0;
  fixture.objectCalls.length = 0;
  fixture.platform.isMobile = false;
  setRecordEditorLanguage('en');
}

function menuView(body) {
  const written = [], transactions = [];
  const ownerDocument = {defaultView:{navigator:{clipboard:{async writeText(value) { written.push(value); }}}}};
  const view = {
    dom: {isConnected: true,ownerDocument},
    state: {doc:text(body),readOnly:false,facet:()=>true},
    composing: false,
    dispatch(transaction) { transactions.push(transaction); },
  };
  return {view,written,transactions,ownerDocument};
}

function item(menu,title) {
  return menu.items.find((item)=>item.title===title);
}

function apply(body, {from,to=from,insert=''}) {
  return body.slice(0,from)+insert+body.slice(to);
}

test('portable block menu uses the native labels, icons and history-friendly removal', async () => {
  clear();
  const body = 'Before\n\nSelected [Sketch](attachments/known).\n\nAfter';
  const {view,written,transactions,ownerDocument} = menuView(body);
  const block = markdownBlockAt(body,body.indexOf('Selected'));
  const at = {x:104,y:82};
  assert.equal(block.kind,'paragraph');
  showBlockMenu(view,{
    writable:()=>true,
    attachment:()=>assert.fail('An ordinary paragraph must not be resolved as an attachment'),
  },block,at);
  const menu = fixture.menus[0];
  assert.equal(item(menu,'Open'),undefined);
  assert.deepEqual(menu.at,at);
  assert.equal(menu.document,ownerDocument);
  assert.equal(item(menu,'Cut').icon,'scissors');
  assert.equal(item(menu,'Copy').icon,'copy');
  assert.equal(item(menu,'Remove from page').icon,'minus-circle');
  assert.equal(item(menu,'Remove from page').warning,true);
  assert.equal(item(menu,'Move up'),undefined);
  await item(menu,'Copy').action();
  assert.deepEqual(written,[body.slice(block.from,block.to)]);
  assert.equal(transactions.length,0);
  item(menu,'Remove from page').action();
  assert.equal(apply(body,transactions[0].changes),'Before\n\nAfter');
  assert.equal(transactions[0].userEvent,'delete');
  assert.equal(transactions[0].annotations,undefined);
});

test('a block protecting the neighboring list boundary offers copy without cut or removal', async () => {
  clear();
  const body = '- Parent\n# Boundary\n  Outside';
  const {view,written,transactions} = menuView(body);
  const block = markdownBlockAt(body,body.indexOf('Boundary'));
  assert.equal(blockRemoval(body,block),null);
  showBlockMenu(view,{writable:()=>true},block,{x:0,y:0});
  const menu = fixture.menus[0];
  assert.deepEqual(menu.items.map(({title})=>title),['Copy']);
  await item(menu,'Copy').action();
  assert.deepEqual(written,['# Boundary']);
  assert.equal(transactions.length,0);
});

test('removing blocks next to nested lists and at the end preserves the remaining structure', () => {
  const list = '- Parent\n  - Child\n  - Sibling';
  for (const [body,marker,expected] of [
    [list+'\n# Remove\nAfter','Remove',list+'\n\nAfter'],
    [list+'\n\nLast','Last',list+'\n\n'],
    [list+'\n',null,list],
  ]) {
    clear();
    const {view,transactions} = menuView(body);
    const block = markdownBlockAt(body,marker === null ? body.length : body.indexOf(marker));
    showBlockMenu(view,{writable:()=>true},block,{x:0,y:0});
    item(fixture.menus[0],'Remove from page').action();
    assert.equal(transactions.length,1);
    assert.equal(apply(body,transactions[0].changes),expected);
    assert.equal(markdownBlockAt(expected,expected.indexOf('Child')).parentFrom,0);
  }
});

test('there is no empty menu for the protected blank after frontmatter', () => {
  clear();
  fixture.platform.isMobile = true;
  const body = '---\ntitle: Example\n---\n';
  const {view} = menuView(body);
  const block = markdownBlockAt(body,body.length);
  assert.equal(block.kind,'blank');
  assert.equal(blockRemoval(body,block),null);
  showBlockMenu(view,{writable:()=>true},block,{x:0,y:0});
  assert.equal(fixture.menus.length,0);
});

test('clipboard cut rechecks the original document after awaiting the owning window', async () => {
  clear();
  const {view,written,transactions,ownerDocument} = menuView('Original');
  let release;
  ownerDocument.defaultView.navigator.clipboard.writeText = (value) => {
    written.push(value);
    return new Promise((resolve)=>{release=resolve;});
  };
  showBlockMenu(view,{writable:()=>true},markdownBlockAt('Original',0),{x:0,y:0});
  const pending = item(fixture.menus[0],'Cut').action();
  view.state.doc = text('Replacement');
  release();
  await pending;
  assert.deepEqual(written,['Original']);
  assert.equal(transactions.length,0);
  assert.deepEqual(fixture.notices,['The original insertion point has changed.']);
});


test('clipboard failure leaves the document and undo history intact', async () => {
  clear();
  const {view,ownerDocument,transactions} = menuView('Original');
  ownerDocument.defaultView.navigator.clipboard.writeText = async () => { throw new Error('denied'); };
  showBlockMenu(view,{writable:()=>true},markdownBlockAt('Original',0),{x:0,y:0});
  await item(fixture.menus[0],'Cut').action();
  assert.equal(transactions.length,0);
  assert.deepEqual(fixture.notices,["Couldn't copy: Error: denied"]);
});

test('mobile block moves use the localized native actions and reject a read-only or stale view', () => {
  clear();
  fixture.platform.isMobile = true;
  setRecordEditorLanguage('ru');
  const body = 'Первый\n\nВторой\n\nТретий';
  const {view,transactions} = menuView(body);
  const block = markdownBlockAt(body,body.indexOf('Второй'));
  const host = {writable:()=>true};
  view.state.readOnly = true;
  showBlockMenu(view,host,block,{x:0,y:0});
  assert.equal(fixture.menus.length,0);
  view.state.readOnly = false;
  showBlockMenu(view,host,block,{x:0,y:0});
  const menu = fixture.menus[0];
  assert.equal(item(menu,'Переместить выше').icon,'arrow-up');
  assert.equal(item(menu,'Переместить ниже').icon,'arrow-down');
  item(menu,'Переместить выше').action();
  assert.equal(apply(body,transactions[0].changes),'Второй\n\nПервый\n\nТретий');
  assert.equal(transactions[0].userEvent,'move.drop');
  view.state.doc = text('Иной текст');
  item(menu,'Переместить ниже').action();
  assert.equal(transactions.length,1);
  assert.deepEqual(fixture.notices,['Исходное место вставки изменилось.']);
});

test('recognized portable attachments open only through their supplied action', () => {
  clear();
  const body = '[Sketch](attachments/known)';
  const {view,transactions} = menuView(body);
  let opened = 0;
  const host = {
    writable: ()=>true,
    attachment: (source) => source === body ? {name:'Sketch',icon:'paperclip',open:()=>opened++} : null,
  };
  const block = markdownBlockAt(body,0);
  assert.equal(block.kind,'embed');
  showBlockMenu(view,host,block,{x:0,y:0});
  const menu = fixture.menus[0];
  assert.equal(item(menu,'Open').icon,'arrow-up-right');
  assert.equal(menu.items[1].separator,true);
  item(menu,'Open').action();
  assert.equal(opened,1);
  assert.equal(transactions.length,0);
  view.dom.isConnected = false;
  item(menu,'Open').action();
  assert.equal(opened,1);
});

const rect = (left,top,width,height) => ({left,top,width,height,right:left+width,bottom:top+height});

class TestElement extends EventTarget {
  nodeType = 1;
  isConnected = true;
  children = [];
  classNames = new Set();
  attrs = {};
  style = {};
  dataset = {};
  classList = {add: (...names) => names.forEach((name)=>this.classNames.add(name))};
  constructor(document,tag,bounds,...names) {
    super();
    Object.assign(this,{ownerDocument:document,tag,bounds,classNames:new Set(names)});
  }
  append(...nodes) {
    for (const child of nodes) {
      child.parentElement = this;
      this.children.push(child);
    }
  }
  setAttribute(name,value) { this.attrs[name]=value; }
  toggleClass(name,on) { if (on) this.classNames.add(name); else this.classNames.delete(name); }
  setCssProps(props) { Object.assign(this.style,props); }
  getBoundingClientRect() { return this.bounds; }
  getClientRects() { return [this.bounds]; }
  matches(selector) {
    return selector.split(',').some((part) => this.classNames.has(part.trim().slice(1)) || part.trim()===this.tag);
  }
  closest(selector) { return this.matches(selector) ? this : this.parentElement?.closest(selector) ?? null; }
  querySelectorAll(selector) {
    return this.children.flatMap((child)=>[...(child.matches(selector)?[child]:[]),...child.querySelectorAll(selector)]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  contains(node) { return this===node || this.children.some((child)=>child.contains(node)); }
  setPointerCapture(pointer) { this.capture=pointer; }
  hasPointerCapture(pointer) { return this.capture===pointer; }
  releasePointerCapture() { this.capture=undefined; }
  removeClass(...names) { for (const name of names) this.classNames.delete(name); }
  remove() {
    if (this.parentElement) {
      this.parentElement.children=this.parentElement.children.filter((child)=>child!==this);
    }
  }
}

function gestureFixture({inModal = false,body = '[Sketch](attachments/known)',app,keyScope} = {}) {
  const doc = new EventTarget();
  const frames = new Map();
  let nextFrame = 0;
  const win = Object.assign(new EventTarget(),{
    innerHeight:600,
    requestAnimationFrame(callback) { frames.set(++nextFrame,callback); return nextFrame; },
    cancelAnimationFrame(id) { frames.delete(id); },
    setTimeout,
    clearTimeout,
  });
  Object.assign(doc,{
    defaultView:win,
    body:new TestElement(doc,'body',rect(0,0,500,600)),
    createElement: (tag)=>new TestElement(doc,tag,rect(25,10,20,20)),
    createTreeWalker: ()=>({nextNode:()=>null}),
  });
  const dom = new TestElement(doc,'div',rect(90,10,300,27),'cm-editor');
  const contentDOM = new TestElement(doc,'div',rect(100,10,280,27),'cm-content');
  const link = new TestElement(doc,'div',rect(100,10,220,27),'buba-page-block-link');
  const icon = new TestElement(doc,'div',rect(110,12,9,8),'buba-link-row-icon');
  let editorParent = doc.body;
  let modal;
  if (inModal) {
    const container = new TestElement(doc,'div',rect(0,0,500,600),'modal-container');
    modal = new TestElement(doc,'div',rect(40,4,420,564),'modal','buba-base-peek');
    editorParent = new TestElement(doc,'div',rect(40,4,420,564),'modal-content');
    doc.body.append(container);
    container.append(modal);
    modal.append(editorParent);
  }
  editorParent.append(dom);
  dom.append(contentDOM);
  contentDOM.append(link);
  link.append(icon);
  doc.elementFromPoint = (_,y) => y>=10 && y<37 ? link : null;
  const {view,transactions,written,ownerDocument} = menuView(body);
  win.navigator = ownerDocument.defaultView.navigator;
  Object.assign(view,{
    dom,contentDOM,hasFocus:true,documentTop:10,defaultLineHeight:20,defaultCharacterWidth:7,
    domAtPos: ()=>({node:link,offset:0}),posAtDOM:()=>0,
    lineBlockAt: ()=>({top:0,bottom:27}),
  });
  view.state.selection = {main:{head:0}};
  const extensions = markdownBlockEditing(()=>true,{app,keyScope,attachment:()=>null});
  const plugin = extensions.find((extension)=>typeof extension.create==='function').create(view);
  const flushFrames = () => {
    const scheduled = [...frames.values()];
    frames.clear();
    scheduled.forEach((run)=>run());
  };
  const refresh = () => {
    plugin.update({selectionSet:true});
    flushFrames();
  };
  refresh();
  return {body,doc,modal,view,plugin,refresh,flushFrames,pendingFrames:()=>frames.size,
    translations:fixture.objectCalls[0],transactions,written,link};
}

function event(name,options={}) {
  return Object.assign(new Event(name,{cancelable:true}),{
    button:0,isPrimary:true,pointerId:1,clientX:28,clientY:16,...options,
  });
}

test('a compact-link grip follows the icon, opens on activation and never reopens after a drag', () => {
  clear();
  const {body,doc,view,plugin,refresh,translations,transactions,link} = gestureFixture();
  try {
    const {handle,marker} = plugin;
    assert.equal(handle.parentElement,doc.body);
    assert.equal(marker.parentElement,doc.body);
    assert.equal(translations.showBlockMenu,showBlockMenu);
    assert.equal(translations.renderedAt(view,markdownBlockAt(body,0)),link);
    assert.equal(handle.style.top,'16px');
    assert.equal(handle.attrs['aria-haspopup'],'menu');
    handle.dispatchEvent(event('pointerdown'));
    handle.dispatchEvent(event('pointerup'));
    handle.dispatchEvent(event('click',{detail:1}));
    assert.equal(fixture.menus.length,1);
    refresh();
    handle.dispatchEvent(event('click',{detail:0}));
    assert.equal(fixture.menus.length,2);
    refresh();
    handle.dispatchEvent(event('contextmenu'));
    assert.equal(fixture.menus.length,3);
    handle.dispatchEvent(event('pointerdown'));
    handle.dispatchEvent(event('pointermove',{clientY:90}));
    handle.dispatchEvent(event('contextmenu'));
    handle.dispatchEvent(event('pointerup',{clientY:90}));
    handle.dispatchEvent(event('click',{detail:1}));
    assert.equal(fixture.menus.length,3);
    assert.equal(transactions.length,0);
  } finally {
    plugin.destroy();
  }
});

test('a modal owns the keyboard grip while the drop marker and coordinates stay viewport-based', () => {
  clear();
  const {doc,modal,plugin} = gestureFixture({inModal:true});
  const {handle,marker} = plugin;
  try {
    assert.ok(handle.parentElement === modal,'the modal must directly contain its grip');
    assert.equal(marker.parentElement,doc.body);
    assert.equal(handle.style.left,'96px');
    assert.equal(handle.style.top,'16px');
    assert.equal(handle.type,'button');

    for (const key of ['Enter',' ']) {
      assert.equal(handle.dispatchEvent(event('keydown',{key})),true);
      assert.equal(handle.dispatchEvent(event('keyup',{key})),true);
      // EventTarget does not synthesize the native button click from a key press.
      handle.dispatchEvent(event('click',{detail:0}));
    }
    assert.deepEqual(fixture.menus.map(({at})=>at),[{x:25,y:30},{x:25,y:30}]);
  } finally {
    plugin.destroy();
  }
  assert.equal(modal.contains(handle),false);
  assert.equal(doc.body.contains(marker),false);
});

test('a focused grip follows its original checklist item through reflow, and mouse hover resumes on blur', async () => {
  clear();
  const body = '# Title\n\n- Parent\n  - [ ] Target\n- End';
  const {doc,view,plugin,flushFrames,pendingFrames,written,link} = gestureFixture({body});
  const {handle} = plugin;
  const originalDoc = view.state.doc;
  const rows = [];
  link.remove();
  view.dom.bounds = rect(90,10,300,500);
  view.contentDOM.bounds = rect(100,10,280,500);
  for (let number = 1; number <= originalDoc.lines; number++) {
    const row = new TestElement(doc,'div',rect(100,10,220,20),'cm-line');
    rows.push(row);
    view.contentDOM.append(row);
  }
  function layout(extra) {
    rows.forEach((row,index) => {
      const top = 10+index*20+(index > 1 ? extra : 0);
      row.bounds = rect(100,top,220,index === 1 ? 20+extra : 20);
    });
  }
  view.domAtPos = (offset) => ({node:rows[originalDoc.lineAt(offset).number-1],offset:0});
  view.posAtDOM = (row) => originalDoc.line(rows.indexOf(row)+1).from;
  view.lineBlockAt = (offset) => {
    const {top,bottom} = view.domAtPos(offset).node.bounds;
    return {top:top-view.documentTop,bottom:bottom-view.documentTop};
  };
  doc.elementFromPoint = (_x,y) => rows.find(({bounds})=>bounds.top <= y && y < bounds.bottom) ?? null;
  function movePointer(type,y) {
    const hit = doc.elementFromPoint(102,y);
    const move = event(type,{clientX:102,clientY:y});
    Object.defineProperty(move,'target',{value:hit});
    doc.dispatchEvent(move);
  }
  try {
    layout(0);
    movePointer('pointermove',80);
    assert.equal(handle.style.top,'80px');

    doc.dispatchEvent(event('keydown',{key:'Tab'}));
    view.hasFocus = false;
    doc.activeElement = handle;
    handle.dispatchEvent(event('focus'));
    assert.equal(pendingFrames(),1);

    // Move the checklist line without a resize, scroll, document or selection event.
    layout(94);
    assert.equal(doc.elementFromPoint(102,80),rows[1]);
    flushFrames();
    assert.equal(handle.style.top,'174px');

    movePointer('pointerover',80);
    doc.dispatchEvent(event('pointerout',{relatedTarget:null}));
    doc.dispatchEvent(event('scroll'));
    doc.defaultView.dispatchEvent(event('resize'));
    plugin.update({geometryChanged:true,viewportChanged:true});
    flushFrames();
    assert.equal(handle.style.top,'174px');

    // The clicks from native buttons are simulated because EventTarget lacks browser key handling.
    layout(95);
    for (const key of ['Enter',' ']) {
      doc.dispatchEvent(event('keydown',{key}));
      assert.equal(handle.dispatchEvent(event('keydown',{key})),true);
      assert.equal(handle.dispatchEvent(event('keyup',{key})),true);
      handle.dispatchEvent(event('click',{detail:0}));
      assert.equal(handle.style.top,'175px');
      await item(fixture.menus.at(-1),'Copy').action();
    }
    assert.deepEqual(written,['  - [ ] Target','  - [ ] Target']);
    assert.equal(view.state.doc,originalDoc);
    assert.equal(view.state.selection.main.head,0);

    doc.activeElement = view.contentDOM;
    handle.dispatchEvent(event('blur'));
    assert.equal(pendingFrames(),0);
    movePointer('pointermove',80);
    assert.equal(handle.style.top,'87.5px');

    doc.activeElement = handle;
    handle.dispatchEvent(event('focus'));
    view.state.doc = text(body+'\nOther');
    plugin.update({docChanged:true});
    assert.equal(pendingFrames(),0);
    assert.equal(handle.hidden,true);
    handle.dispatchEvent(event('click',{detail:0}));
    assert.equal(fixture.menus.length,2);
  } finally {
    plugin.destroy();
  }
});

test('the grip scope consumes Enter once and is removed on blur, hiding and teardown', () => {
  for (const inModal of [false,true]) {
    clear();
    const rootScope = new Scope();
    const parent = inModal ? new Scope(rootScope) : rootScope;
    const scopes = [parent];
    const keymap = {
      pushScope(scope) { scopes.push(scope); },
      popScope(scope) {
        const index = scopes.indexOf(scope);
        assert.ok(index > 0,'only a pushed grip or menu scope may be removed');
        scopes.splice(index,1);
      },
    };
    const app = {scope:rootScope,keymap};
    const {doc,view,plugin,refresh,flushFrames,pendingFrames} =
      gestureFixture({app,inModal,keyScope:inModal ? parent : undefined});
    const {handle} = plugin;
    const focus = () => {
      view.hasFocus = false;
      doc.activeElement = handle;
      handle.dispatchEvent(event('focus'));
    };
    const press = (scope,target,options={}) => {
      const key = event('keydown',{key:'Enter',...options});
      Object.defineProperty(key,'target',{value:target});
      if (scope.bindings[0].callback(key) === false) key.preventDefault();
      return key.defaultPrevented;
    };
    try {
      assert.deepEqual(scopes,[parent]);
      focus();
      focus();
      assert.equal(scopes.length,2);
      const scope = scopes.at(-1);
      assert.equal(scope.parent,parent);
      assert.equal(scope.bindings.length,1);
      assert.deepEqual(scope.bindings.map(({modifiers,key})=>({modifiers,key})),[{modifiers:[],key:'Enter'}]);

      assert.equal(press(scope,view.contentDOM),false);
      assert.equal(press(scope,handle,{isComposing:true}),false);
      assert.equal(press(scope,handle,{keyCode:229}),false);
      assert.equal(press(scope,handle,{shiftKey:true}),false);
      assert.equal(press(scope,handle,{key:' '}),false);
      assert.equal(press(scope,handle,{repeat:true}),true);
      assert.equal(fixture.menus.length,0);
      assert.equal(press(scope,handle),true);
      assert.equal(fixture.menus.length,1);
      assert.equal(press(scope,handle,{repeat:true}),true);
      assert.equal(fixture.menus.length,1);

      const menuScope = new Scope(parent);
      keymap.pushScope(menuScope);
      doc.activeElement = view.contentDOM;
      handle.dispatchEvent(event('blur'));
      assert.deepEqual(scopes,[parent,menuScope]);
      assert.equal(pendingFrames(),0);
      assert.equal(press(scope,handle),false);
      keymap.popScope(menuScope);

      focus();
      assert.equal(scopes.length,2);
      doc.activeElement = view.contentDOM;
      flushFrames();
      assert.deepEqual(scopes,[parent]);

      focus();
      const hit = doc.elementFromPoint;
      doc.elementFromPoint = () => null;
      doc.defaultView.dispatchEvent(event('resize'));
      flushFrames();
      assert.equal(handle.hidden,true);
      assert.deepEqual(scopes,[parent]);

      doc.elementFromPoint = hit;
      doc.activeElement = view.contentDOM;
      view.hasFocus = true;
      refresh();
      focus();
      assert.equal(scopes.length,2);
    } finally {
      plugin.destroy();
    }
    assert.deepEqual(scopes,[parent]);
    assert.equal(pendingFrames(),0);
  }
});
