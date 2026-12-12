import {uiText} from './ui-language.mjs';

const hosts=new WeakMap();

export function registerAttachmentOpening(plugin,{openPath,notify,showRecovery}){
  const {app}=plugin;
  const origins=new WeakMap(),listeners=new Set();
  let loading,manager,disposed=false;
  const host={origins,listeners,openPath,async open(context,id,meta,signal){
    const origin=origins.get(context.state);
    if(!openPath||!origin||origin.io!==context.io||disposed||signal?.aborted)return false;
    const {canEditExternalAttachment,canOpenExternalAttachment,createExternalAttachments}=await import('../storage/external-attachment.mjs');
    if(!canOpenExternalAttachment(meta)||disposed||signal?.aborted)return false;
    const editable=Boolean(context.editable&&!context.state.readOnly&&canEditExternalAttachment(meta));
    const actor=editable?await origin.actor():undefined;
    signal?.throwIfAborted();
    if(disposed)return false;
    if(!loading){
      loading=Promise.resolve().then(()=>createExternalAttachments({
        vaultRoot:app.vault.adapter.getBasePath(),openPath,
        notify:event=>event.kind==='recovery'?showRecovery(event):notify(event.message),
        onCommitted:event=>{
          if(disposed)return;
          for(const listener of [...listeners])Promise.resolve().then(()=>listener(event)).catch(error=>notify(error.message));
        }
      })).then(value=>{
        manager=value;
        return value;
      }).catch(error=>{
        loading=null;
        throw error;
      });
    }
    const ready=await loading;
    signal?.throwIfAborted();
    if(disposed)return false;
    await ready.open({
      path:origin.path,io:context.io,state:context.state,id,meta,signal,actor,
      expectedSnapshot:origin.stamp,editable
    });
    return true;
  }};
  hosts.set(app,host);
  plugin.register(()=>{
    disposed=true;
    if(hosts.get(app)===host)hosts.delete(app);
    listeners.clear();
    if(loading)void loading.then(()=>manager?.dispose()).catch(error=>notify(error.message));
  });
}

// The record or list that supplied these bytes also supplies the path and stamp.
// Paths cannot be reconstructed from whichever leaf receives focus after launch.
export function rememberAttachmentOrigin(app,state,origin){
  hosts.get(app)?.origins.set(state,origin);
}

export function attachmentOrigin(app,io,state){
  const origin=hosts.get(app)?.origins.get(state);
  return origin?.io===io?origin:null;
}

export function canUseAttachmentDesktop({app,io,state}){
  return Boolean(hosts.get(app)?.openPath&&attachmentOrigin(app,io,state));
}

export function openAttachmentExternally(context,id,meta,signal){
  return hosts.get(context.app)?.open(context,id,meta,signal)??false;
}

export function watchAttachmentCommits(app,listener){
  const listeners=hosts.get(app)?.listeners;
  listeners?.add(listener);
  return ()=>listeners?.delete(listener);
}

export function attachmentCommitMatches(app,io,state,event){
  return Boolean(state&&state.doc.id===event.documentId&&state.doc.head!==event.head&&
    attachmentOrigin(app,io,state)?.path===event.path);
}

export function attachmentRefreshBlocked(container){
  if(!container)return false;
  const doc=container.ownerDocument,focused=doc.activeElement;
  const edit='input, textarea, select, [contenteditable="true"]';
  const editing='.is-editing, .cm-editor, [contenteditable="true"]';
  return Boolean(
    focused?.matches(edit)&&(container.contains(focused)||focused.closest('.buba-base-pop'))||
    container.querySelector(editing)||doc.querySelector('.buba-base-pop .is-editing')
  );
}

export function attachmentRefreshMessage(container,onRefresh){
  const line=container.createDiv({cls:'buba-attachment-refresh',attr:{role:'status'}});
  line.createSpan({text:uiText('An attachment was updated.','Вложение обновилось.')});
  line.createEl('button',{text:uiText('Refresh','Обновить'),type:'button'}).onclick=onRefresh;
  container.prepend(line);
  return line;
}
