import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {setLanguage} from '../vendor/buba-obsidian/src/core/i18n/index.ts';
import {markdownBlockAt,moveMarkdownBlock} from '../src/model/released-markdown-blocks.mjs';
import {planBodyMarkdown,standaloneAttachmentLink} from '../src/model/body-attachments.mjs';

const url=script=>'data:text/javascript,'+encodeURIComponent(script);
const stubs={
  obsidian:`export const Platform={isMobile:false};
    export const setIcon=(element,name)=>{element.icon=name;};`,
  '@codemirror/state':`export const StateEffect={define(){
    const effect={of:value=>({value,is:type=>type===effect})};return effect;
  }};`,
  '@codemirror/view':`export class WidgetType {}
    export const Decoration={none:[],set:marks=>marks,replace:spec=>({range:(from,to)=>({from,to,spec})})};
    export const ViewPlugin={fromClass:(Plugin,spec)=>({Plugin,spec})};
    export const EditorView={editable:Symbol('editable'),atomicRanges:{of:atomic=>({atomic})}};`
};
const hooks=registerHooks({resolve(spec,context,next){
  return Object.hasOwn(stubs,spec)?{url:url(stubs[spec]),shortCircuit:true}:next(spec,context);
}});
const {Platform}=await import('obsidian');
const {recordBlockObjects,refreshRecordBlockObjects}=await import('../src/ui/record-block-objects.mjs');
hooks.deregister();

class Element{
  constructor(tag,doc){
    this.tag=tag;
    this.ownerDocument=doc;
    this.className='';
    this.attrs=new Map();
    this.children=[];
    this.events=new Map();
    this.isConnected=true;
  }
  get classList(){
    return {add:(...names)=>{this.className=[this.className,...names].filter(Boolean).join(' ');}};
  }
  setAttribute(name,value){this.attrs.set(name,value);}
  appendChild(el){this.children.push(el);el.parent=this;return el;}
  append(...items){for(const item of items)this.appendChild(item);}
  matches(s){
    return s.split(',').some(sel=>sel.startsWith('.')?
      this.className.split(' ').includes(sel.slice(1)):sel===this.tag);
  }
  closest(s){return this.matches(s)?this:this.parent?.closest(s)??null;}
  contains(el){return this===el||this.children.some(child=>child.contains(el));}
  getBoundingClientRect(){return {left:12,bottom:38};}
  addEventListener(type,listener,options={}){
    const events=this.events.get(type)??[];
    events.push({listener,signal:options.signal});
    this.events.set(type,events);
  }
  emit(type,fields={}){
    const event={
      target:this,detail:1,defaultPrevented:false,cancelable:true,button:0,clientX:20,clientY:31,timeStamp:0,
      preventDefault(){this.defaultPrevented=true;},
      stopPropagation(){this.stopped=true;},
      ...fields
    };
    for(const {listener,signal} of this.events.get(type)??[])if(!signal?.aborted)listener(event);
    return event;
  }
}

function textDoc(text){
  let from=0;
  const lines=text.split('\n').map((value,index)=>{
    const row={from,to:from+value.length,number:index+1,text:value};
    from=row.to+1;
    return row;
  });
  return {
    length:text.length,toString:()=>text,line:number=>lines[number-1],
    lineAt:pos=>lines.find(line=>pos<=line.to)??lines.at(-1),lines:lines.length
  };
}

function fixture(text,{mobile=false,writable=true,present=['attachments/alpha','attachments/beta']}={}){
  Platform.isMobile=mobile;
  const owner=new Element('document');
  let time=0;
  owner.defaultView={AbortController,performance:{now:()=>time,timeOrigin:1_700_000_000_000}};
  owner.createElement=tag=>new Element(tag,owner);
  owner.elementFromPoint=()=>owner.hit;
  const dom=owner.createElement('div');
  const contentDOM=owner.createElement('div');
  dom.className='cm-editor';
  dom.appendChild(contentDOM);
  const state={doc:textDoc(text),readOnly:false,facet:()=>true};
  const lines=[];
  for(let number=1;number<=state.doc.lines;number++){
    const line=owner.createElement('div');
    line.className='cm-line';
    line.offset=state.doc.line(number).from;
    contentDOM.appendChild(line);
    lines.push(line);
  }
  const report={opened:[],menu:[],changes:[],lookups:[],focusCount:0};
  const view={
    dom,contentDOM,state,visibleRanges:[{from:0,to:state.doc.length}],
    posAtDOM:el=>el.closest('.cm-line').offset,
    dispatch:change=>report.changes.push(change),
    focus:()=>report.focusCount++,
    plugin:()=>instance
  };
  const host={
    writable:()=>writable,
    attachment:source=>{
      report.lookups.push(source);
      const ref=standaloneAttachmentLink(source);
      if(!ref||!present.includes(ref.member))return null;
      return {name:'Name '+ref.member,icon:'paperclip',open:()=>report.opened.push(ref.member)};
    }
  };
  const [extension,atomic]=recordBlockObjects(host,(_view,_host,block,at)=>report.menu.push({block,at}),
    (current,block)=>lines[current.state.doc.lineAt(block.from).number-1]);
  const instance=new extension.Plugin(view);
  for(const mark of instance.decorations){
    const line=lines[state.doc.lineAt(mark.from).number-1];
    line.appendChild(mark.spec.widget.toDOM(view));
  }
  return {report,view,instance,atomic,lines,owner,setTime:value=>{time=value;}};
}

test('only complete owned attachment syntax gets an atomic replacement',()=>{
  const fence=String.fromCharCode(96).repeat(3);
  const cases=[
    '[[attachments/alpha|Wiki label]]',
    '[Markdown label](attachments/beta)',
    '[Angled](<attachments/alpha>)',
    '[[attachments/missing|Missing]]',
    '![[attachments/alpha]]',
    '![Picture](attachments/beta)',
    '[Outside](https://example.invalid/attachments/alpha)',
    '[[vault/path|Vault pointer]]',
    '[[attachments/../alpha|Invalid path]]',
    '[Unpaired](<attachments/alpha)',
    '[Unpaired](attachments/alpha>)',
    'paragraph [[attachments/alpha|inline]]',
    fence+'md\n[[attachments/alpha|fenced]]\n'+fence,
    '    [[attachments/alpha|indented code]]'
  ];
  const source=cases.join('\n\n');
  const {report,view,instance,atomic}=fixture(source);
  assert.deepEqual(instance.decorations.map(({from,to})=>source.slice(from,to)),cases.slice(0,3));
  assert.equal(atomic.atomic(view),instance.decorations);
  assert.equal(view.state.doc.toString(),source);
  assert.deepEqual(report.changes,[]);
  assert.ok(report.lookups.includes(cases[0]));
  assert.ok(report.lookups.includes(cases[1]));
  assert.ok(!report.lookups.includes('attachments/alpha'));
  assert.equal(standaloneAttachmentLink(cases[9]),null);
  assert.equal(standaloneAttachmentLink(cases[10]),null);
  instance.destroy();
});

test('preview and source require paired angle delimiters for attachment links and images',()=>{
  const member='attachments/alpha';
  for(const prefix of ['','!']){
    const open=prefix+'[Report](';
    const bare=open+member+')';
    const wrapped=open+'<'+member+'>)';
    const missingClose=open+'<'+member+')';
    const missingOpen=open+member+'>)';
    const input='Before '+missingClose+' / '+bare+'\r\n'+wrapped+' / '+missingOpen+' after.';
    const {output,refs,originals}=planBodyMarkdown(input,'angle-pairs');
    assert.equal(refs.length,2);
    assert.equal(output,'Before '+missingClose+' / '+refs[0].marker+'\r\n'+refs[1].marker+' / '+missingOpen+' after.');
    assert.deepEqual([...originals.values()],[bare,wrapped]);
    for(const source of [bare,wrapped]){
      assert.deepEqual(standaloneAttachmentLink(source),{member,embed:prefix==='!',label:'Report',offset:0});
    }
    for(const source of [missingClose,missingOpen]){
      assert.equal(standaloneAttachmentLink(source),null);
    }
    assert.ok(refs.every(ref=>ref.member===member&&ref.embed===(prefix==='!')&&ref.label==='Report'));
  }
});

test('a link in a list keeps its original indentation outside the replacement',()=>{
  const source='- parent\n  - child\n    before\n    [[attachments/alpha]]\n    after';
  const fixtureView=fixture(source);
  const [mark]=fixtureView.instance.decorations;
  const link=source.indexOf('[[');
  const block=markdownBlockAt(source,link);
  assert.equal(block.depth,2);
  assert.equal(block.kind,'embed');
  assert.equal(mark.from,link);
  assert.equal(source.slice(block.from,mark.from),'    ');
  assert.equal(source.slice(mark.from,mark.to),'[[attachments/alpha]]');
  fixtureView.instance.destroy();
});

test('opening, selecting its source, and the menu resolve the current exact widget',()=>{
  const value='[[attachments/alpha|Visible label]]';
  const {report,view,instance,lines}=fixture(value);
  const row=lines[0].children[0];
  const [open,more]=row.children;
  assert.equal(open.children[1].textContent,'Visible label');
  assert.equal(more.attrs.get('aria-haspopup'),'menu');
  open.emit('click');
  open.emit('click',{metaKey:true});
  assert.deepEqual(report.opened,['attachments/alpha']);
  assert.deepEqual(report.changes,[{selection:{anchor:0,head:value.length}}]);
  assert.equal(report.focusCount,1);
  more.emit('click',{detail:0});
  assert.ok(view.dom.emit('contextmenu',{target:open}).defaultPrevented);
  assert.deepEqual(report.menu.map(item=>item.at),[{x:12,y:38},{x:20,y:31}]);

  view.state.doc=textDoc('[[attachments/beta|Different asset]]');
  open.emit('click');
  assert.equal(report.opened.length,1,'a delayed widget event cannot open a different member');
  instance.destroy();
  assert.ok(!view.dom.emit('contextmenu',{target:open}).defaultPrevented);
});

test('middle click opens the same member only on the opening button auxclick',()=>{
  const {report,instance,lines}=fixture('[[attachments/alpha]]');
  const [open,more]=lines[0].children[0].children;
  assert.ok(open.emit('mousedown',{button:1}).defaultPrevented);
  open.emit('click',{button:1});
  assert.deepEqual(report.opened,[]);
  assert.ok(open.emit('auxclick',{button:1}).defaultPrevented);
  assert.ok(!open.emit('auxclick',{button:2}).defaultPrevented);
  assert.ok(!more.emit('mousedown',{button:1}).defaultPrevented);
  assert.ok(!more.emit('auxclick',{button:1}).defaultPrevented);
  assert.deepEqual(report.opened,['attachments/alpha']);
  assert.deepEqual(report.menu,[]);
  instance.destroy();
});

test('the button is localized using the Buba locale',t=>{
  setLanguage('ru');
  t.after(()=>setLanguage('en'));
  const {instance,lines}=fixture('[[attachments/alpha]]');
  assert.equal(lines[0].children[0].children[1].attrs.get('aria-label'),'Ещё');
  instance.destroy();
});

test('raw archive embeds get a menu without becoming compact objects',()=>{
  const fence=String.fromCharCode(96).repeat(3);
  const input=['![[attachments/alpha]]','![Media](attachments/beta)','![[attachments/missing]]',
    '[Outside](https://example.invalid/alpha)','paragraph ![[attachments/alpha]]',fence+'\n![[attachments/alpha]]\n'+fence].join('\n\n');
  const {instance,report,view,lines}=fixture(input);
  assert.equal(instance.decorations.length,0);
  assert.ok(view.dom.emit('contextmenu',{target:lines[0]}).defaultPrevented);
  assert.ok(view.dom.emit('contextmenu',{target:lines[2]}).defaultPrevented);
  for(const n of [4,6,8,11])assert.ok(!view.dom.emit('contextmenu',{target:lines[n]}).defaultPrevented);
  assert.equal(report.menu.length,2);
  instance.destroy();
});

test('long press deduplicates a native menu, ignores scroll and cannot alter the source',()=>{
  const source='[[attachments/alpha]]';
  const {view,report,instance,owner,lines,setTime}=fixture(source,{mobile:true});
  const open=lines[0].children[0].children[0];
  owner.hit=open;
  const touch={identifier:7,clientX:20,clientY:30};
  setTime(100);
  view.dom.emit('touchstart',{target:open,touches:[touch],timeStamp:100});
  setTime(610);
  assert.ok(view.dom.emit('touchend',{target:open,changedTouches:[touch],timeStamp:610}).defaultPrevented);
  view.dom.emit('contextmenu',{target:open});
  open.emit('click');
  assert.equal(report.menu.length,1);
  assert.equal(report.opened.length,0);

  setTime(700);
  view.dom.emit('touchstart',{target:open,touches:[touch],timeStamp:700});
  owner.emit('scroll');
  setTime(1400);
  view.dom.emit('touchend',{target:open,changedTouches:[touch],timeStamp:1400});
  assert.equal(report.menu.length,1);
  assert.equal(view.state.doc.toString(),source);
  assert.deepEqual(report.changes,[]);
  instance.destroy();
});

test('the mobile hold opens menus on raw wiki and Markdown embeds only once',()=>{
  for(const input of ['![[attachments/alpha]]','![Media](attachments/alpha)']){
    const {view,report,instance,owner,lines,setTime}=fixture(input,{mobile:true});
    const [line]=lines,touch={identifier:3,clientX:20,clientY:30};
    owner.hit=line;
    setTime(100);
    view.dom.emit('touchstart',{target:line,touches:[touch],timeStamp:100});
    setTime(620);
    assert.ok(view.dom.emit('touchend',{target:line,changedTouches:[touch],timeStamp:620}).defaultPrevented);
    view.dom.emit('contextmenu',{target:line});
    assert.equal(report.menu.length,1);
    assert.equal(instance.decorations.length,0);
    assert.equal(view.state.doc.toString(),input);
    assert.deepEqual(report.changes,[]);
    instance.destroy();
  }
});

test('a metadata refresh reuses candidate ranges and does not write the document',()=>{
  const working=['attachments/alpha'];
  const {instance,view,report}=fixture('[[attachments/alpha]]',{present:working});
  assert.equal(instance.decorations.length,1);
  const scanned=instance.candidates;
  working.pop();
  instance.update({view,transactions:[{effects:[refreshRecordBlockObjects.of(null)]}]});
  assert.equal(instance.candidates,scanned);
  assert.equal(instance.decorations.length,0);
  assert.deepEqual(report.changes,[]);
  instance.destroy();
});

test('the shared move leaves one source token and its inverse restores the entire document',()=>{
  const link='[Attachment](attachments/alpha)';
  const source='A paragraph.\n\n'+link+'\n\nLast block.\n';
  const block=markdownBlockAt(source,source.indexOf(link));
  const target=markdownBlockAt(source,source.indexOf('Last block.'));
  const edit=moveMarkdownBlock(source,block,target,'after');
  assert.ok(edit);
  const moved=source.slice(0,edit.from)+edit.insert+source.slice(edit.to);
  assert.equal(moved.split(link).length,2);
  const restored=moved.slice(0,edit.from)+source.slice(edit.from,edit.to)+moved.slice(edit.from+edit.insert.length);
  assert.equal(restored,source);
});
