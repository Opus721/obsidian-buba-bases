import {Notice,Platform,TFile} from 'obsidian';
import {registerRecordExtras} from './record-extras.mjs';
import {registerRecordFrame,recordFrame} from './record-frame.mjs';
import {RowPage} from './released-record-ui.mjs';
import {RecordPageSession} from './record-page-session.mjs';
import {attachmentCommitMatches,attachmentRefreshBlocked,attachmentRefreshMessage,watchAttachmentCommits} from './attachment-open-desktop.mjs';
import {uiText} from './ui-language.mjs';

const openPages=new WeakMap();
const notice=error=>new Notice(error?.message??String(error));

export function registerRecordEditor(plugin){
  registerRecordFrame(plugin);registerRecordExtras(plugin);
  const pages=new Set();openPages.set(plugin,pages);
  plugin.register(()=>{
    for(const close of [...pages])close();
    openPages.delete(plugin);
  });
}

export async function openRecordPage(options){
  const {app,plugin,signal}=options;
  const origin=options.origin??app.workspace.getMostRecentLeaf();
  const document=origin?.view.containerEl.ownerDocument??app.workspace.containerEl.ownerDocument;
  const record=new RecordPageSession({...options,document});
  const canMount=()=>record.isOpen()&&(record.isCurrent?.()??true);
  const refresh=async()=>record.isOpen()&&options.reload&&record.initialize(await record.reload());
  let frame,mode;
  try{
    if((!await record.initialize()||!canMount())&&(!await refresh()||!canMount())){
      record.values?.dispose();return;
    }
    mode=options.mode??record.layout.openIn;
    frame=await recordFrame(app,mode,record.title(),origin);
    if(!canMount()){
      if(!await refresh()||!canMount()){frame.close();record.values.dispose();return;}
      frame.setTitle?.(record.title());
    }
  }catch(error){
    frame?.close();record.values?.dispose();
    if(record.isOpen())throw error;
    return;
  }
  record.keyScope=frame.scope;
  const pageSet=openPages.get(plugin);
  frame.containerEl.addClass('buba-portable-record','buba-portable-view');
  record.document=origin?.view.containerEl.ownerDocument??frame.contentEl.ownerDocument;
  for(const name of ['is-phone','is-mobile','theme-dark','theme-light']){
    frame.containerEl.toggleClass(name,record.document.body.classList.contains(name));
  }
  const layer=mode==='center'&&(Platform.isPhone||frame.containerEl.hasClass('is-phone'));
  if(mode==='center')frame.modalEl.addClass('buba-base-peek');
  if(layer){frame.modalEl.addClass('is-layer');frame.containerEl.addClass('buba-row-layer');}

  // This handle is private to the rendered page and the native Markdown embed. It never enters
  // the vault or resolves as a regular note even when the same row ID occurs in two copied bases.
  const file=Object.assign(Object.create(TFile.prototype),{
    path:'buba-record/'+crypto.randomUUID()+'.md',
    name:'record.md',basename:record.title(),extension:'md',stat:{ctime:0,mtime:0,size:0}
  });
  record.file=file;
  const close=frame.close.bind(frame);
  const confirmNavigation=async()=>{
    if(record.pending)await record.pending;
    await record.body?.flush();
    if(!record.isOpen())return null;
    return record.current();
  };
  let closing=false;
  const closeAfterEdits=()=>{
    if(closing)return;
    closing=true;
    void confirmNavigation().then(current=>{if(current)close();},async error=>{
      notice(error);
      if(record.isOpen()&&await record.body?.retainForClose(error))close();
    }).catch(notice).finally(()=>{closing=false;});
  };
  if(mode!=='page')frame.close=closeAfterEdits;
  const reopen=(nextMode,background)=>void confirmNavigation().then(async current=>{
    if(!current)return;
    if(!background)close();
    await openRecordPage({...options,...current,mode:nextMode,origin,focusTitle:false});
  }).catch(notice);

  let stepping=false;
  const step=mode==='center'&&options.neighbors?{
    near:options.neighbors,keys:Platform.isMacOS?{prev:'⌃⇧K',next:'⌃⇧J'}:{prev:'Ctrl+K',next:'Ctrl+J'},
    go:async direction=>{
      if(stepping)return;
      stepping=true;
      try{
        if(!await confirmNavigation())return;
        const target=options.neighbors()[direction<0?'prev':'next'];
        if(target&&await options.openNeighbor(target,mode))close();
      }catch(error){notice(error);}finally{stepping=false;}
    }
  }:null;
  if(step&&frame.scope){
    const modifiers=Platform.isMacOS?['Ctrl','Shift']:['Ctrl'];
    for(const [key,dir] of [['K',-1],['J',1]])frame.scope.register(modifiers,key,()=>{
      const active=record.document.activeElement;
      if(active?.matches('input,textarea:not(.buba-base-page-title),[contenteditable="true"]'))return true;
      void step.go(dir);return false;
    });
  }

  record.close=close;
  const page=new RowPage(app,record.db,file,frame.contentEl,{
    mode,layer,props:()=>record.properties(),reopen,close:closeAfterEdits,
    focusTitle:mode==='center'&&Boolean(options.focusTitle)&&!record.db.titleLocked(),
    openHere:closeAfterEdits,
    onTitle:()=>{file.basename=record.title();frame.setTitle?.(file.basename);},
    ...(mode==='center'?{back:{can:()=>!record.closed,go:closeAfterEdits}}:{}),
    ...(step?{step}:{})
  });
  let refreshNotice,refreshEvent,refreshTask;
  const busy=()=>record.pending||record.body?.editing||record.templateFrames.size||attachmentRefreshBlocked(frame.contentEl);
  async function refreshAttachment(manual=false){
    if(refreshTask)return refreshTask;
    const task=refreshTask=(async()=>{
      while(record.isOpen()&&refreshEvent){
        const event=refreshEvent;
        const canReplace=()=>record.isOpen()&&refreshEvent===event&&!busy();
        if(!canReplace()){
          if(manual&&busy())notice(uiText('Finish the current edit before refreshing.','Завершите текущую правку перед обновлением.'));
          return;
        }
        if(!attachmentCommitMatches(app,record.io,record.state,event)||await record.refreshAttachment(canReplace)){
          if(refreshEvent!==event)continue;
          refreshEvent=null;
          refreshNotice?.remove();
          refreshNotice=null;
        }else if(refreshEvent===event)return;
      }
    })();
    try{await task;}catch(error){notice(error);}finally{if(refreshTask===task)refreshTask=null;}
  }
  const stopAttachmentRefresh=watchAttachmentCommits(app,event=>{
    if(!record.isOpen()||!attachmentCommitMatches(app,record.io,record.state,event))return;
    refreshEvent=event;
    refreshNotice??=attachmentRefreshMessage(frame.contentEl,()=>void refreshAttachment(true));
    return refreshAttachment();
  });
  pageSet?.add(close);
  frame.onClose=()=>{
    if(record.closed)return;
    stopAttachmentRefresh();refreshNotice?.remove();
    pageSet?.delete(close);signal?.removeEventListener('abort',close);
    for(const closeTemplate of record.templateFrames)closeTemplate();
    page.unload();record.closed=true;record.values.dispose();
  };
  signal?.addEventListener('abort',close,{once:true});
  frame.open();
  if(!canMount()){close();return;}
  try{page.load();}catch(error){close();throw error;}
  return frame;
}
