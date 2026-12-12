import {Modal,ItemView} from 'obsidian';
import {uiText} from './ui-language.mjs';
const TYPE='buba-bases-record-page';
class RecordFilePage extends ItemView{
  getViewType(){return TYPE;}
  getDisplayText(){return this.recordTitle||uiText('Record page','Страница записи');}
  async onOpen(){this.contentEl.createEl('p',{text:uiText('Open a record from a portable database.','Откройте запись из переносимой базы.')});}
  async onClose(){this.closed?.();}
}
export function registerRecordFrame(plugin){plugin.registerView(TYPE,leaf=>new RecordFilePage(leaf));}

// Native Modal defaults to Obsidian's active window, which can be an editor iframe.
// Keep its keyboard and Back behavior, while displaying it in the originating leaf's document.
export function placeRecordModal(modal,document){
  if(!document)return modal;
  const onOpen=modal.onOpen.bind(modal);
  modal.onOpen=()=>{
    if(modal.containerEl.parentElement!==document.body)document.body.appendChild(modal.containerEl);
    onOpen();
  };
  return modal;
}

export function flushRecordBodyBeforeClose(modal,body,report){
  const close=modal.close.bind(modal);
  let closing=false;
  modal.close=()=>{
    if(closing)return;
    closing=true;
    void body.flush().then(close,async error=>{
      report(error);
      if(await body.retainForClose(error))close();
    }).catch(report).finally(()=>{closing=false;});
  };
  return close;
}

export async function recordFrame(app,mode,title,origin){
  if(mode!=='page'){
    const frame=placeRecordModal(new Modal(app),origin?.view.containerEl.ownerDocument??app.workspace.containerEl.ownerDocument);
    frame.shouldRestoreSelection=false;
    frame.hasInitialInputFocus=false;
    return frame;
  }
  const leaf=origin?.parent&&app.workspace.createLeafInParent
    ?app.workspace.createLeafInParent(origin.parent,origin.parent.children.indexOf(origin)+1)
    :app.workspace.getLeaf('tab');
  await leaf.setViewState({type:TYPE,active:true});await app.workspace.revealLeaf(leaf);
  if(leaf.isDeferred)await leaf.loadIfDeferred();
  const view=leaf.view;if(!(view instanceof RecordFilePage))throw Error(uiText('Obsidian could not open the record page','Obsidian не открыл страницу'));
  view.recordTitle=title;view.contentEl.empty();
  const frame={containerEl:view.containerEl,modalEl:view.contentEl,contentEl:view.contentEl,open(){},
    setTitle(value){view.recordTitle=value;leaf.updateHeader?.();},
    close(){if(view.containerEl.isConnected)leaf.detach();}};
  frame.setTitle(title);
  view.closed=()=>frame.onClose?.();return frame;
}
