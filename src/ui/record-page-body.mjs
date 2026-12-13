import {Component,Notice} from 'obsidian';
import {EditorState,Prec,StateEffect} from '@codemirror/state';
import {EditorView,keymap} from '@codemirror/view';
import {taskText} from '../../vendor/buba-obsidian/src/bases/task-text.ts';
import {setBodyTask} from '../model/body-tasks.mjs';
import {standaloneAttachmentLink} from '../model/body-attachments.mjs';
import {attachmentByMember} from '../storage/attachment-import.mjs';
import {uniqueQuote} from '../model/released-records.mjs';
import {previewBodyOffset,renderBodyMarkdown} from './body-attachments.mjs';
import {bindRecordAttachmentInput} from './record-attachment-input.mjs';
import {bodyTypingScroll} from './released-record-ui.mjs';
import {insertionRanges,markdownBlockEditing,recordEditorText} from './released-record-editor.mjs';
import {recordTaskMarkers} from './record-task-markers.mjs';
import {releaseMedia} from './attachment-open.mjs';
import {openArchiveAttachment} from './attachments.mjs';
import {refreshRecordBlockObjects} from './record-block-objects.mjs';

const notice=error=>new Notice(error?.message??String(error));
const noop=()=>{};
const previewActions='input,button,select,textarea,a,summary,[role="button"],[data-archive-member],[contenteditable],img,video,audio,canvas';
const textRail='.buba-base-page-main,.buba-base-page-doc,.buba-base-page-tab-body,.buba-base-page-body,'+
  '.markdown-embed-content,.markdown-source-view,.cm-editor,.cm-scroller,.cm-sizer,.cm-content';
const blockEnd=/^(?:`{3,}|~{3,}|(?:-[ \t]*){3,}|(?:\*[ \t]*){3,}|(?:_[ \t]*){3,})$/;
const previewGesture=event=>event.button===0&&!event.defaultPrevented&&!event.shiftKey&&!event.altKey&&!event.ctrlKey&&!event.metaKey;
const stillOwnsFocus=(doc,from)=>doc.activeElement===from&&(!globalThis.activeDocument||globalThis.activeDocument===doc);

function scrollPosition(body,y){
  const pane=body.closest('.buba-base-page-main');
  if(!pane||!Number.isFinite(pane.scrollTop))return null;
  const {top,bottom}=pane.getBoundingClientRect();
  return {pane,scrollTop:pane.scrollTop,offsetY:y>=top&&y<=bottom?y-top:null};
}

function preserveBodyHeight(body){
  const previous=body.style.minHeight;
  body.style.minHeight=`${body.getBoundingClientRect().height}px`;
  return ()=>{body.style.minHeight=previous;};
}

function restoreScroll(position,rect){
  if(!position?.pane.isConnected)return;
  const {pane,scrollTop,offsetY}=position;
  pane.scrollTop=rect&&offsetY!==null
    ?pane.scrollTop+(rect.top+rect.bottom)/2-pane.getBoundingClientRect().top-offsetY
    :scrollTop;
}

// Match the selected source line to the rendered Markdown block. Prefer the matching
// text run so a wrapped paragraph stays at the same line on screen after switching modes.
function previewCaretBox(preview,line,column){
  const blocks=[...preview.querySelectorAll('[data-body-lines]')].filter(block=>{
    const [start,end]=block.dataset.bodyLines.split(':').map(Number);
    return start<line.number&&line.number<=end;
  });
  const block=blocks.at(-1);
  if(!block)return null;
  const doc=preview.ownerDocument;
  const walker=doc.createTreeWalker(block,doc.defaultView.NodeFilter.SHOW_TEXT);
  let nearest=null;
  for(let node=walker.nextNode();node;node=walker.nextNode()){
    const text=node.textContent;
    if(!text.trim())continue;
    const start=line.text.indexOf(text);
    if(start<0||line.text.indexOf(text,start+1)>=0)continue;
    const at=Math.max(0,Math.min(column-start,text.length));
    const distance=Math.abs(start+at-column);
    if(nearest&&distance>=nearest.distance)continue;
    nearest={node,at,distance};
  }
  if(!nearest)return block.getBoundingClientRect();
  const range=doc.createRange();
  range.setStart(nearest.node,nearest.at);
  range.collapse(true);
  const box=range.getBoundingClientRect();
  return box.height?box:block.getBoundingClientRect();
}

// The same Markdown embed factory that RowPage's NoteBody calls. Only this embed sees the
// substitute vault. Its reader starts with empty text, and its native preview never sees the draft.
function markdownHost(app,file){
  const emptyEvents=object=>({on:object.on.bind(object),offref:object.offref.bind(object)});
  const absent=()=>null;
  const blocked=()=>{throw Error('Редактор записи открывает файлы только из этой базы');};
  const suggestions={close:noop,trigger:noop,reposition:noop,isShowingSuggestion:()=>false};
  let activeEditor=null;
  const workspace=new Proxy(app.workspace,{
    get(target,property){
      if(property==='editorSuggest')return suggestions;
      if(property==='editorExtensions')return [];
      if(property==='activeEditor')return activeEditor;
      if(property==='unsetActiveEditor')return editor=>{if(activeEditor===editor)activeEditor=null;};
      if(['onQuickPreview','openLinkText','trigger','handleLinkContextMenu','handleExternalLinkContextMenu'].includes(property))return noop;
      if(property==='getActiveFile')return absent;
      const value=Reflect.get(target,property,target);
      return typeof value==='function'?value.bind(target):value;
    },
    set(_target,property,value){
      if(property==='activeEditor')activeEditor=value;
      return true;
    }
  });
  const vault={...emptyEvents(app.vault),
    getConfig:key=>key==='livePreview'?false:key==='propertiesInDocument'?'hidden':app.vault.getConfig(key),
    cachedRead:async candidate=>{if(candidate!==file)blocked();return '';},
    getAbstractFileByPath:absent,getFileByPath:absent,getFiles:()=>[],getMarkdownFiles:()=>[],
    read:blocked,modify:blocked,process:blocked,create:blocked,createBinary:blocked,delete:blocked,rename:blocked
  };
  const metadataCache={...emptyEvents(app.metadataCache),getFileCache:absent,getCache:absent,
    getFirstLinkpathDest:absent,getTags:()=>({}),getCachedFiles:()=>[]};
  const fileManager={renameFile:blocked,processFrontMatter:blocked,storeTextFileBackup:noop};
  const foldManager={load:absent,save:noop};
  return new Proxy(app,{
    get(target,property){
      switch(property){
        case 'vault':return vault;
        case 'workspace':return workspace;
        case 'metadataCache':return metadataCache;
        case 'fileManager':return fileManager;
        case 'foldManager':return foldManager;
        case 'internalPlugins':return {getEnabledPluginById:absent};
        case 'plugins':return {plugins:{},getPlugin:absent};
        case 'mobileToolbar':return {update:noop};
        default:{const value=Reflect.get(target,property,target);return typeof value==='function'?value.bind(target):value;}
      }
    }
  });
}

// The editor needs a synchronous answer. The current archive index proves ownership
// immediately. Resolve the display name once per member and archive snapshot.
function editorAttachments(host,view,current,suspendInlineMedia){
  const names=new Map();
  let queued=false;
  const refresh=()=>{
    if(queued)return;
    queued=true;
    view.dom.ownerDocument.defaultView.requestAnimationFrame(()=>{
      queued=false;
      if(current()&&view.dom.isConnected)view.dispatch({effects:refreshRecordBlockObjects.of(null)});
    });
  };
  return source=>{
    const link=standaloneAttachmentLink(source);
    if(!link)return null;
    const {member}=link;
    if(!current())return null;
    const {io,state,signal}=host.current();
    if(signal?.aborted||!state.archive.entries.has(member))return null;
    let item=names.get(member);
    if(item?.state!==state){
      item={state,name:member.split('/').at(-1)};
      names.set(member,item);
      const pending=item;
      void attachmentByMember(io,state,member).then(meta=>{
        if(!current()||signal?.aborted||!view.dom.isConnected||host.current().state!==state||
          names.get(member)!==pending||meta.name===pending.name)return;
        pending.name=meta.name;
        refresh();
      }).catch(noop);
    }
    return {name:item.name,icon:'paperclip',open:()=>{
      if(!current())return;
      const context=host.current();
      if(context.signal?.aborted||!context.state.archive.entries.has(member))return;
      void openArchiveAttachment({app:host.app,...context,suspendInlineMedia},member).catch(notice);
    }};
  };
}

export class RecordPageBody extends Component{
  constructor(host){super();this.host=host;}

  mount(parent){
    if(this.el){
      parent.appendChild(this.el);
      if(this.refocus)this.editor()?.focus();
      this.refocus=false;
      return;
    }
    this.el=parent.createDiv({cls:'buba-base-page-body'});
    this.el.addEventListener('click',event=>this.activatePreview(event));
    this.el.addEventListener('keydown',event=>{
      if(event.target!==this.previewEl||event.defaultPrevented||event.altKey||event.shiftKey||!this.host.editable())return;
      const mod=event.metaKey||event.ctrlKey;
      if(mod?event.key.toLowerCase()!=='e':event.key!=='Enter')return;
      event.preventDefault();this.focusStart();
    });
    this.draw();
  }

  detach(){
    this.stopPreviewScroll?.();
    this.refocus=this.has(this.el?.ownerDocument.activeElement);
    this.el?.remove();
  }

  has(element){return Boolean(element&&this.el?.contains(element));}

  editor(){return this.native?.embed?.editor??this.native?.embed?.editMode?.editor;}

  quoteText(){return this.editor()?.getValue()??this.host.current().row.body;}

  focusStart(){
    if(!this.el||!this.host.editable())return;
    const editor=this.editor();
    if(editor){editor.setCursor({line:0,ch:0});editor.focus();}
    else if(this.native){
      const doc=this.el.ownerDocument;
      this.native.activation={edge:'start',doc,from:doc.activeElement};
    }else void this.edit({edge:'start'}).catch(notice);
  }

  activatePreview(event){
    const preview=this.previewEl,target=event.target;
    if(!preview?.contains(target)||!previewGesture(event)||!this.host.editable()||target.closest?.(previewActions))return;
    // Let a drag select preview text for the page's discussion action.
    const selection=preview.ownerDocument.getSelection?.();
    if(selection&&!selection.isCollapsed&&this.has(selection.anchorNode))return;
    const point={x:event.clientX,y:event.clientY};
    const offset=previewBodyOffset(preview,this.host.current().row.body,point.x,point.y);
    void this.edit({point,offset}).catch(notice);
  }

  continueBelow(event,newParagraph=false){
    const body=this.el,target=event.target;
    if(!body?.isConnected||!this.host.editable()||!previewGesture(event)||
      body.parentElement?.classList.contains('buba-base-page-tab-view')||!target?.matches?.(textRail)||
      !(target.contains(body)||body.contains(target)))return;
    const bounds=body.getBoundingClientRect(),point={x:event.clientX,y:event.clientY};
    if(point.x<bounds.left||point.x>bounds.right||point.y<bounds.top)return;
    const view=this.native?.view;
    if(view){
      if(point.y<view.documentTop+view.lineBlockAt(view.state.doc.length).bottom)return;
    }else if(!this.previewEl||point.y<this.previewEl.getBoundingClientRect().bottom)return;
    event.preventDefault();event.stopPropagation();
    if(view)this.focusBelow(view,newParagraph);
    else void this.edit({below:newParagraph}).catch(notice);
  }

  focusBelow(view,newParagraph){
    if(!view?.dom.isConnected||!this.host.editable()||view.state.readOnly||!view.state.facet(EditorView.editable))return;
    const end=view.state.doc.length,line=view.state.doc.lineAt(end),trimmed=line.text.trim();
    const last=view.contentDOM.lastElementChild,media='.internal-embed,.cm-embed-block,img,video,audio,iframe,table,pre,hr';
    const boundary=blockEnd.test(trimmed);
    let insert=trimmed&&(boundary||trimmed.startsWith('![')||last?.matches(media)||last?.querySelector(media))?'\n':'';
    if(newParagraph){
      const previous=line.number>1?view.state.doc.line(line.number-1).text.trim():'';
      if(trimmed)insert=boundary?'\n':'\n\n';
      else if(previous&&!blockEnd.test(previous))insert='\n';
    }
    view.dispatch({...(insert?{changes:{from:end,insert},userEvent:'input'}:{}),selection:{anchor:end+insert.length}});
    view.focus();
  }

  revealQuote(quote){
    const pos=uniqueQuote(quote,this.quoteText());
    if(pos==null||!this.el)return;
    this.el.scrollIntoView({block:'nearest'});
    const editor=this.editor();
    if(editor){
      editor.setSelection(editor.offsetToPos(pos.from),editor.offsetToPos(pos.to));
    }
  }

  revealLine(line){
    this.el?.scrollIntoView({block:'start'});
    const editor=this.editor();if(editor)editor.setCursor({line,ch:0});
  }

  suspendMedia(){
    const preview=this.preview;
    const videos=[...this.el?.querySelectorAll('video[src]')??[]].map(video=>({video,src:video.src,time:video.currentTime}));
    for(const {video} of videos)releaseMedia(video);
    return ()=>{
      if(this.preview!==preview)return;
      for(const {video,src,time} of videos){
        if(!video.isConnected||video.hasAttribute('src'))continue;
        if(time>0)video.addEventListener('loadedmetadata',()=>{video.currentTime=time;},{once:true});
        video.src=src;
      }
    };
  }

  draw(){
    if(!this.el||this.editing)return;
    this.preview?.unload();this.el.empty();
    const {app}=this.host,context={...this.host.current(),suspendInlineMedia:()=>this.suspendMedia()};
    this.preview=new Component();this.preview.load();
    this.el.addClass('markdown-embed');
    const preview=this.previewEl=this.el.createDiv({cls:'markdown-embed-content markdown-rendered buba-portable-record-preview'});
    const markdown=context.row.body;
    const writable=this.host.editable();
    this.el.dataset.placeholder=recordEditorText('writeSomething');
    this.markEmpty(markdown);
    if(writable){
      preview.tabIndex=0;
      preview.setAttribute('aria-label',recordEditorText('pageContent'));
      preview.setAttribute('aria-keyshortcuts','Enter Control+E Meta+E');
    }
    const toggleTask=writable?async (line,mark,checked)=>{
      const next=setBodyTask(markdown,line,mark,checked);
      if(next===null)throw Error('Список изменился. Откройте запись заново.');
      if(next!==markdown)await this.host.commit(next,markdown,context.state);
    }:undefined;
    void renderBodyMarkdown({app,container:preview,component:this.preview,markdown,context,toggleTask}).catch(notice);
    if(this.editError)this.el.createDiv({cls:'buba-portable-record-editor-status',text:this.editError,attr:{role:'alert'}});
  }

  markEmpty(markdown){this.el.toggleClass('is-empty',this.host.editable()&&!markdown.trim());}

  attachmentActions(){
    const actions=[];
    if(!this.el?.isConnected)return actions;
    const activate=action=>async()=>{
      await this.edit({edge:'end'});
      await this.attachments?.[action]?.();
    };
    if(this.host.appendFile)actions.push({icon:'upload',label:'Загрузить файл в текст записи',run:activate('upload')});
    if(this.host.pickFile)actions.push({icon:'paperclip',label:'Вставить вложение из базы',run:activate('pick')});
    return actions;
  }

  async edit(activation={}){
    if(this.editing)return this.native.ready;
    if(!this.el?.isConnected||!this.host.editable())return;
    const {app,file}=this.host;
    const make=app.embedRegistry?.embedByExtension?.md;
    this.editError=null;
    if(typeof make!=='function'){
      this.editError='В этой версии Obsidian недоступен встроенный редактор Markdown.';this.draw();return;
    }
    const context=this.host.current();
    const scroll=activation.point?scrollPosition(this.el,activation.point.y):null;
    const releaseHeight=scroll?preserveBodyHeight(this.el):null;
    this.preview?.unload();this.preview=null;this.previewEl=null;
    this.editing=true;this.el.removeClass('markdown-embed');this.el.empty();
    const scrollAfterClear=scroll?.pane.scrollTop;
    const doc=this.el.ownerDocument;
    const native=this.native={embed:null,base:context.state,saved:context.row.body,pending:null,
      releaseHeight,activation:{...activation,scroll,scrollAfterClear,doc,from:doc.activeElement}};
    native.ready=this.openNative(native,make,app,file);
    return native.ready;
  }

  async openNative(native,make,app,file){
    const host=this.el;
    const current=()=>this.native===native&&this.editing;
    try{
      const embed=native.embed=make({app:markdownHost(app,file),containerEl:host,state:{}},file,'');
      // Native calls this on every document change. Store the text in the portable draft;
      // the built-in save also writes a TFile and updates a live-rendering preview.
      embed.save=(text,clear=false)=>{
        if(!current())return;
        if(typeof text==='string')embed.text=text;
        this.markEmpty(embed.text??'');
        if(clear)return this.save(native);
        this.scheduleSave(native);
      };
      const leave=()=>{if(current()&&this.editor())void this.finish(native).catch(notice);};
      embed.showPreview=leave;
      embed.toggleMode=leave;
      embed.load();await embed.loadFile?.();
      if(!current())return;
      if(!host.isConnected||!this.host.editable()){
        this.editing=false;this.destroyNative();this.draw();return;
      }
      embed.editable=true;embed.text=native.saved;
      const position=native.activation.scroll;
      const preservePosition=position?.pane.scrollTop===native.activation.scrollAfterClear?position:null;
      // As in NoteBody, the native embed is mounted without letting its automatic focus take over.
      const display=host.style.display;host.style.display='none';
      try{embed.showEditor();}finally{host.style.display=display;}
      const mode=embed.editMode,focus=mode?.focus?.bind(mode);
      if(focus)mode.focus=()=>{mode.focus=focus;};
      const editor=this.editor();if(!editor)throw Error('Obsidian не открыл редактор Markdown');
      if(embed.editMode?.sourceMode===false)throw Error('Obsidian не открыл исходный Markdown');
      native.savedEditor=editor.getValue();
      const cm=host.querySelector('.cm-editor');
      const view=(cm&&EditorView.findFromDOM(cm))??embed.editMode?.cm;
      native.view=view;
      const writable=()=>current()&&view?.dom.isConnected&&this.host.editable();
      if(view){
        const attachment=editorAttachments(this.host,view,current,()=>this.suspendMedia());
        view.dispatch({effects:StateEffect.appendConfig.of([
          EditorState.changeFilter.of(writable),taskText,recordTaskMarkers(writable),
          markdownBlockEditing(writable,{app,attachment,keyScope:this.host.keyScope}),bodyTypingScroll(host),insertionRanges,
          Prec.highest(keymap.of([
            {key:'Mod-s',run:()=>{void this.save(native).catch(notice);return true;}},
            {key:'Mod-e',run:()=>{leave();return true;}}
          ]))
        ])});
        this.attachments=bindRecordAttachmentInput({view,element:this.el,writable,
          pickFile:this.host.pickFile,
          appendFile:this.host.appendFile?file=>this.appendAttachment(file,writable,native):undefined
        });
      }
      if(embed.editMode?.triggerClickableToken)embed.editMode.triggerClickableToken=noop;
      host.querySelector('.markdown-embed-link')?.remove();
      for(const part of host.querySelectorAll('.inline-title,.metadata-container,.embed-title')){part.inert=true;part.hidden=true;}
      native.passiveLink=event=>{
        if(event.target.closest?.('a,.cm-link,.cm-hmd-internal-link,.cm-url'))event.stopImmediatePropagation();
      };
      host.addEventListener('click',native.passiveLink,true);
      host.addEventListener('mouseover',native.passiveLink,true);
      this.status=host.createDiv({cls:'buba-portable-record-editor-status',attr:{role:'status'}});
      const activation=native.activation;
      native.activation=null;
      native.releaseHeight?.();native.releaseHeight=null;
      if(!stillOwnsFocus(activation.doc,activation.from))return;
      if(view&&activation.below!==undefined){this.focusBelow(view,activation.below);return;}
      restoreScroll(preservePosition);
      let offset;
      if(view){
        offset=activation.edge==='end'?view.state.doc.length:activation.edge==='start'?0:
          activation.offset??(activation.point?view.posAtCoords(activation.point,false):null);
        if(offset!=null){
          offset=Math.min(offset,view.state.doc.length);
          view.dispatch({selection:{anchor:offset}});
        }
      }
      editor.focus();
      if(preservePosition&&offset!=null){
        restoreScroll(preservePosition,view.coordsAtPos(offset));
        const {pane}=preservePosition,scrollTop=pane.scrollTop;
        view.requestMeasure({
          read:()=>view.coordsAtPos(offset),
          write:rect=>{
            if(rect&&this.native===native&&view.hasFocus&&view.state.selection.main.head===offset&&pane.scrollTop===scrollTop){
              restoreScroll(preservePosition,rect);
            }
          }
        });
      }
    }catch(error){
      if(!current()||!this.el)return;
      this.editError='Встроенный редактор Markdown не открылся. Запись доступна для чтения. '+error.message;
      this.editing=false;this.destroyNative();this.draw();
    }
  }

  async appendAttachment(file,writable,native){
    if(native.pending){await native.pending;return this.appendAttachment(file,writable,native);}
    if(!writable())throw Error('Редактор записи закрыт или доступен только для чтения');
    native.pending=(async()=>{
      const {member,state}=await this.host.appendFile(file,native.base);
      native.base=state;
      return member;
    })();
    try{return await native.pending;}finally{native.pending=null;}
  }

  scheduleSave(native){
    clearTimeout(native.timer);
    native.timer=setTimeout(()=>void this.save(native).catch(notice),2000);
  }

  async save(native=this.native){
    if(!native||this.native!==native||!this.editing||!this.editor())return;
    clearTimeout(native.timer);
    if(native.pending){await native.pending;return this.save(native);}
    const value=this.quoteText();if(value===native.savedEditor)return;
    native.pending=(async()=>{
      const next=await this.host.commit(value,native.saved,native.base);
      native.saved=value;native.savedEditor=value;if(next)native.base=next;
    })();
    try{
      await native.pending;
      if(this.native===native)this.status?.setText('');
    }catch(error){
      if(this.native===native)this.status?.setText('Текст не сохранён. '+error.message);
      throw error;
    }finally{native.pending=null;}
  }

  async flush(native=this.native){
    while(this.native===native&&this.editing){
      await this.attachments?.pending();
      await this.save(native);
      if(this.native!==native||!this.editor()||(!this.attachments?.pending()&&this.quoteText()===native.savedEditor))return;
    }
  }

  async finish(native=this.native){
    await this.flush(native);
    if(this.native!==native||!this.editing)return;
    const restoreFocus=this.has(this.el.ownerDocument.activeElement);
    const view=native.view,offset=view?.state.selection.main.head;
    const caret=restoreFocus?view?.coordsAtPos?.(offset):null;
    const position=scrollPosition(this.el,caret?(caret.top+caret.bottom)/2:undefined);
    const line=position?.offsetY!=null?view.state.doc.lineAt(offset):null;
    this.editing=false;this.destroyNative();this.draw();
    if(restoreFocus&&this.host.editable())this.previewEl.focus({preventScroll:true});
    if(line)this.restorePreviewScroll(position,line,offset-line.from);
    else restoreScroll(position);
  }

  restorePreviewScroll(position,line,column){
    const preview=this.previewEl,{pane}=position;
    const align=()=>restoreScroll(position,previewCaretBox(preview,line,column));
    align();
    const win=preview.ownerDocument.defaultView;
    if(!win.ResizeObserver||!preview.querySelector('[data-archive-member]'))return;
    // Inline archive media load after rendering. Keep the anchor through the resulting reflow
    // while the preview settles, and yield as soon as the reader resumes using the page.
    const input=new AbortController();
    let scrollTop=pane.scrollTop,scrollHeight=pane.scrollHeight;
    const width=pane.clientWidth;
    const observer=new win.ResizeObserver(()=>{
      if(input.signal.aborted)return;
      if(!preview.isConnected||pane.clientWidth!==width){stop();return;}
      align();scrollTop=pane.scrollTop;scrollHeight=pane.scrollHeight;
    });
    const stop=()=>{
      observer.disconnect();input.abort();win.clearTimeout(timer);
      if(this.stopPreviewScroll===stop)this.stopPreviewScroll=null;
    };
    const timer=win.setTimeout(stop,2000);
    this.stopPreviewScroll=stop;
    const options={capture:true,passive:true,signal:input.signal};
    for(const type of ['pointerdown','wheel','keydown','touchstart'])pane.addEventListener(type,stop,options);
    pane.addEventListener('scroll',()=>{
      // A media resize may clamp scrollTop before ResizeObserver delivers its size change.
      if(pane.scrollTop!==scrollTop&&pane.scrollHeight===scrollHeight)stop();
    },options);
    this.preview.register(stop);
    observer.observe(preview);
  }

  async retainForClose(error){
    const native=this.native,editor=this.editor();
    if(!native||!editor)return false;
    const text=editor.getValue(),base=native.base;
    if(text===native.savedEditor)return false;
    const result=await this.host.retain(text,base,error);
    return result?.persisted===true&&this.native===native&&native.base===base&&editor.getValue()===text;
  }

  destroyNative(){
    const native=this.native;this.native=null;
    native?.releaseHeight?.();
    this.attachments?.destroy();this.attachments=null;
    if(native?.passiveLink){
      this.el?.removeEventListener('click',native.passiveLink,true);
      this.el?.removeEventListener('mouseover',native.passiveLink,true);
    }
    clearTimeout(native?.timer);
    if(native?.embed){native.embed.requestSave?.cancel?.();native.embed.unload();}
  }

  onunload(){
    const native=this.native,editor=this.editing&&this.editor();
    // If the host closes synchronously, retain any text that the pending write did not include.
    if(native&&editor){
      const text=editor.getValue();
      void Promise.resolve(native.pending).catch(()=>{}).then(()=>{
        if(text!==native.savedEditor)this.host.retain(text,native.base,Error('Черновик текста закрытой записи'));
      });
    }
    this.editing=false;
    this.preview?.unload();this.destroyNative();this.el?.remove();this.el=null;
  }
}
