/* Buba Obsidian 1.7.4 90d5703bc (MIT). See vendor/README.md. */
import {StateEffect} from '@codemirror/state';
import {Decoration,EditorView,ViewPlugin,WidgetType} from '@codemirror/view';
import {Platform,setIcon} from 'obsidian';
import {LongPress,pressTimeStamp} from '../../vendor/buba-obsidian/src/core/gestures/long-press.ts';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {onMiddleClick} from '../../vendor/buba-obsidian/src/platform/middle-click.ts';
import {standaloneAttachmentLink} from '../model/body-attachments.mjs';
import {markdownBlockAt} from '../model/released-markdown-blocks.mjs';

export const refreshRecordBlockObjects=StateEffect.define();

const compactSelector='.buba-page-block-link';
const ownRows=new WeakMap();

function attachmentCandidate(source,line){
  if(!line.text.includes('attachments/'))return null;
  const link=standaloneAttachmentLink(line.text);
  if(!link)return null;
  const block=markdownBlockAt(source,line.from);
  return block&&block.from===line.from&&block.to===line.to&&
    (block.kind==='embed'||block.kind==='image')?{line,block,link}:null;
}

function attachmentBlock(candidate,host){
  if(!candidate)return null;
  const {line,block,link}=candidate;
  const attachment=host.attachment(line.text);
  if(!attachment)return null;
  return {block,member:link.member,embed:link.embed,attachment,
    title:link.label.trim()?link.label:attachment.name};
}

function canEdit(view,host){
  return view.dom.isConnected&&!view.composing&&!view.state.readOnly&&
    view.state.facet(EditorView.editable)&&host.writable();
}

function blockAtElement(view,target,host,renderedAt){
  const widget=target?.closest?.(compactSelector);
  const row=widget??target?.closest?.('.cm-embed-block,.internal-embed,.cm-line');
  if(!row||!view.contentDOM.contains(row)||row.closest('.cm-editor')!==view.dom)return null;
  const original=widget&&ownRows.get(row);
  if(widget&&original?.view!==view)return null;
  const {doc}=view.state;
  const line=doc.lineAt(view.posAtDOM(row));
  const item=attachmentBlock(attachmentCandidate(doc.toString(),line),host);
  if(!item|| (widget?(item.embed||item.member!==original.member):!item.embed))return null;
  const painted=renderedAt(view,item.block);
  if(!painted||painted!==row&&!painted.contains(row)&&!row.contains(painted))return null;
  return {...item,row};
}

function menuBlock(view,host,event,renderedAt){
  const target=event.target;
  if(event.defaultPrevented||!canEdit(view,host)||target?.closest?.('input,textarea,select'))return null;
  return blockAtElement(view,target,host,renderedAt);
}

function menuPoint(target){
  const rect=target.getBoundingClientRect();
  return {x:rect.left,y:rect.bottom};
}

function button(parent,classes){
  const el=parent.ownerDocument.createElement('button');
  el.className=classes;
  el.type='button';
  parent.appendChild(el);
  return el;
}

class CompactLink extends WidgetType{
  constructor(item,host,showBlockMenu,renderedAt,allowClick){
    super();
    this.member=item.member;
    this.title=item.title;
    this.icon=item.attachment.icon;
    this.host=host;
    this.showBlockMenu=showBlockMenu;
    this.renderedAt=renderedAt;
    this.allowClick=allowClick;
  }

  eq(other){
    return this.host===other.host&&this.icon===other.icon&&this.title===other.title&&this.member===other.member;
  }

  toDOM(view){
    const doc=view.dom.ownerDocument;
    const row=doc.createElement('span');
    row.className='buba-link-row buba-page-block-link';
    if(Platform.isMobile)row.classList.add('is-mobile');
    ownRows.set(row,{view,member:this.member});

    const open=button(row,'buba-link-row-open buba-page-block-open');
    const icon=doc.createElement('span');
    icon.className='buba-link-row-icon';
    icon.setAttribute('aria-hidden','true');
    setIcon(icon,this.icon||'paperclip');
    const title=doc.createElement('span');
    title.className='buba-link-row-title';
    title.textContent=this.title;
    open.append(icon,title);

    const more=button(row,'clickable-icon buba-icon-button buba-link-row-more buba-page-block-more');
    more.setAttribute('aria-label',t('more'));
    more.setAttribute('aria-haspopup','menu');
    setIcon(more,'more-horizontal');

    const current=event=>{
      event.stopPropagation();
      if(event.detail!==0&&!this.allowClick()){
        event.preventDefault();
        return null;
      }
      return blockAtElement(view,row,this.host,this.renderedAt);
    };
    open.addEventListener('click',event=>{
      if(event.button!==0)return;
      const item=current(event);
      if(!item)return;
      if(event.ctrlKey||event.metaKey){
        event.preventDefault();
        if(!canEdit(view,this.host))return;
        view.dispatch({selection:{anchor:item.block.from,head:item.block.to}});
        view.focus();
      }else item.attachment.open();
    });
    onMiddleClick(open,
      event=>event.defaultPrevented?null:blockAtElement(view,row,this.host,this.renderedAt),
      item=>item.attachment.open());
    more.addEventListener('click',event=>{
      if(event.button!==0)return;
      const item=current(event);
      if(item&&canEdit(view,this.host))this.showBlockMenu(view,this.host,item.block,menuPoint(more));
    });
    return row;
  }

  ignoreEvent(){return true;}
}

function visibleCompactLinks(view){
  const {doc}=view.state;
  const source=doc.toString(),candidates=[];
  let previous=0;
  for(const range of view.visibleRanges){
    const last=doc.lineAt(range.to).number;
    for(let n=Math.max(previous+1,doc.lineAt(range.from).number);n<=last;n++){
      const candidate=attachmentCandidate(source,doc.line(n));
      if(candidate&&!candidate.link.embed)candidates.push(candidate);
    }
    previous=last;
  }
  return candidates;
}

function compactLinks(candidates,host,showBlockMenu,renderedAt,allowClick){
  const marks=[];
  for(const candidate of candidates){
    const item=attachmentBlock(candidate,host);
    if(!item)continue;
    const {line,link}=candidate;
    const widget=new CompactLink(item,host,showBlockMenu,renderedAt,allowClick);
    marks.push(Decoration.replace({widget,inclusive:true}).range(line.from+link.offset,line.to));
  }
  return Decoration.set(marks);
}

// On WebKit a hold can omit contextmenu. Release only opens the same mounted occurrence.
function touchHold(view,host,showBlockMenu,renderedAt,signal){
  const press=new LongPress();
  const doc=view.dom.ownerDocument,clock=doc.defaultView.performance;
  const stamp=event=>pressTimeStamp(event.timeStamp,clock.timeOrigin);
  const options={capture:true,signal,passive:true};
  let held;
  const cancel=()=>{
    held=undefined;
    press.cancel(clock.now());
  };
  view.dom.addEventListener('touchstart',event=>{
    cancel();
    const finger=event.touches[0];
    const item=event.touches.length===1&&menuBlock(view,host,event,renderedAt);
    if(!finger||!item){press.touchOutside(stamp(event));return;}
    held={doc:view.state.doc,row:item.row,from:item.block.from,id:finger.identifier};
    press.start(finger.clientX,finger.clientY,stamp(event));
  },options);
  view.dom.addEventListener('touchmove',event=>{
    const finger=event.touches[0];
    if(!held||!finger||event.touches.length!==1||finger.identifier!==held.id)return cancel();
    press.move(finger.clientX,finger.clientY);
  },options);
  doc.addEventListener('scroll',cancel,options);
  view.dom.addEventListener('touchcancel',cancel,options);
  view.dom.addEventListener('touchend',event=>{
    const finger=event.changedTouches[0],active=held;
    held=undefined;
    if(!active||!finger||finger.identifier!==active.id||active.doc!==view.state.doc)return cancel();
    const item=blockAtElement(view,doc.elementFromPoint(finger.clientX,finger.clientY),host,renderedAt);
    if(!item||item.row!==active.row||item.block.from!==active.from||!canEdit(view,host))return cancel();
    press.move(finger.clientX,finger.clientY);
    const show=press.due(stamp(event));
    if(press.end(stamp(event))==='long'&&event.cancelable)event.preventDefault();
    if(show)showBlockMenu(view,host,item.block,{x:finger.clientX,y:finger.clientY});
  },{...options,passive:false});
  return {press,now:()=>clock.now()};
}

export function recordBlockObjects(host,showBlockMenu,renderedAt){
  const plugin=ViewPlugin.fromClass(class{
    constructor(view){
      const Controller=view.dom.ownerDocument.defaultView?.AbortController??AbortController;
      this.events=new Controller();
      const {signal}=this.events;
      const touch=Platform.isMobile?touchHold(view,host,showBlockMenu,renderedAt,signal):null;
      this.allowClick=()=>!touch||touch.press.click();
      this.candidates=visibleCompactLinks(view);
      this.decorations=compactLinks(this.candidates,host,showBlockMenu,renderedAt,this.allowClick);
      view.dom.addEventListener('contextmenu',event=>{
        const item=menuBlock(view,host,event,renderedAt);
        if(!item)return;
        event.preventDefault();
        event.stopPropagation();
        if(touch&&!touch.press.nativeMenu(touch.now()))return;
        const point=event.clientX||event.clientY?{x:event.clientX,y:event.clientY}:menuPoint(item.row);
        showBlockMenu(view,host,item.block,point);
      },{capture:true,signal});
    }

    update(update){
      const changed=update.docChanged||update.viewportChanged;
      if(changed)this.candidates=visibleCompactLinks(update.view);
      if(changed||update.transactions.some(tr=>tr.effects.some(effect=>effect.is(refreshRecordBlockObjects)))){
        this.decorations=compactLinks(this.candidates,host,showBlockMenu,renderedAt,this.allowClick);
      }
    }

    destroy(){this.events.abort();}
  },{decorations:instance=>instance.decorations});
  return [plugin,EditorView.atomicRanges.of(view=>view.plugin(plugin)?.decorations??Decoration.none)];
}
