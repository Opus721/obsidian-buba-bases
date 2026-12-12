import {FuzzySuggestModal,Menu,Modal,Notice,setIcon} from 'obsidian';
import {readRow} from '../model/document.mjs';
import {attachmentImportLimit} from '../model/attachment-limits.mjs';
import {assetMember,inspectAttachmentSource,readAsset,attachmentByMember,verifyAsset} from '../storage/attachment-import.mjs';
import {readJson} from '../storage/zip-store.mjs';
import {placeRecordModal} from './record-frame.mjs';
import {uiText} from './ui-language.mjs';
import {mediaBlob,openAttachment} from './attachment-open.mjs';
import {attachmentMediaKind} from './attachment-open-policy.mjs';

const mib=1024*1024;
const notify=error=>new Notice(error.message||String(error));

async function linkPicker(options){
  const {app,io,state,row,field,tableId,change}=options;
  const modal=new Modal(app);modal.titleEl.setText('Прикрепить из этой базы');
  const existing=new Set(row.values[field.id]||[]);
  const search=modal.contentEl.createEl('input',{type:'search',attr:{placeholder:'Поиск по имени'}});
  const list=modal.contentEl.createDiv();
  let closed=false,generation=0;
  const draw=async()=>{
    const token=++generation;list.empty();let count=0;
    for(const member of state.archive.entries.keys()){
      if(!member.startsWith('assets/')||!member.endsWith('.json'))continue;
      const id=member.slice('assets/'.length,-5);
      if(existing.has(id))continue;
      const meta=await readAsset(io,state,id);
      if(closed||token!==generation)return;
      if(!meta.name.toLocaleLowerCase().includes(search.value.trim().toLocaleLowerCase()))continue;
      const entry=list.createEl('button',{text:meta.name,attr:{title:id}});
      entry.onclick=async()=>{modal.close();try{await change({op:'attachment.link',tableId,rowId:row.id,fieldId:field.id,assetId:id});}catch(error){notify(error);}};
      if(++count===50)break;
    }
    if(!closed&&token===generation&&!count)list.createEl('p',{text:'Подходящих вложений нет'});
  };
  modal.onClose=()=>{closed=true;};search.oninput=()=>void draw().catch(notify);
  modal.open();await draw();
}
export function renderAttachmentCell(options){
  const {app,cell,io,state,row,field,editable,change,importFile,tableId='main'}=options;
  const ids=row.values[field.id]??[];
  if(!Array.isArray(ids)){cell.createSpan({text:'Некорректная ссылка на файл'});return;}
  for(const id of ids){
    const button=cell.createEl('button',{cls:'buba-base-file-chip',attr:{'aria-label':'Открыть вложение'}});
    setIcon(button.createSpan({cls:'buba-base-file-chip-icon'}),'paperclip');
    const name=button.createSpan({text:'…'});
    readAsset(io,state,id).then(meta=>{
      name.setText(meta.name);button.setAttribute('aria-label',meta.name);
      const open=()=>openAttachment(options,id,meta).catch(notify);
      button.onclick=event=>{
        event.stopPropagation();
        const menu=new Menu();
        menu.addItem(item=>item.setTitle('Открыть вложение').setIcon('eye').onClick(open));
        menu.addItem(item=>item.setTitle(uiText('Save attachment','Сохранить вложение')).setIcon('download').onClick(()=>openAttachment(options,id,meta,{save:true}).catch(notify)));
        if(editable)menu.addItem(item=>item.setTitle('Убрать из этой ячейки').setIcon('unlink').onClick(()=>change({op:'attachment.unlink',tableId,rowId:row.id,fieldId:field.id,assetId:id}).catch(notify)));
        const rect=button.getBoundingClientRect();menu.showAtPosition({x:rect.left,y:rect.bottom},button.ownerDocument);
      };
    }).catch(error=>{button.disabled=true;name.setText('Файл недоступен');button.title=error.message;});
  }
  if(!editable)return;
  const add=cell.createEl('button',{cls:'buba-base-file-chip',attr:{'aria-label':'Добавить вложение'}});setIcon(add,'plus');
  const input=cell.createEl('input',{type:'file'});input.hidden=true;
  input.onchange=async()=>{
    const file=input.files?.[0];if(!file)return;
    try{
      if(file.size>attachmentImportLimit(state.doc))throw Error('Файл превышает настроенный лимит базы.');
      const info=await inspectAttachmentSource(file);
      await importFile({op:'attachment.import',operationId:crypto.randomUUID(),documentId:state.doc.id,expectedHead:state.doc.head,
        tableId,rowId:row.id,fieldId:field.id,assetId:crypto.randomUUID(),name:file.name,bytes:info.bytes,sha256:info.sha256},file);
    }catch(error){notify(error);}finally{input.value='';}
  };
  add.onclick=event=>{
    event.stopPropagation();const menu=new Menu();
    menu.addItem(item=>item.setTitle('Загрузить файл').setIcon('upload').onClick(()=>input.click()));
    menu.addItem(item=>item.setTitle('Прикрепить из этой базы').setIcon('link').onClick(()=>linkPicker(options).catch(notify)));
    const rect=add.getBoundingClientRect();menu.showAtPosition({x:rect.left,y:rect.bottom},add.ownerDocument);
  };
}

export function createCommentAttachmentHooks({app,tableId='main',rowId,current,importFile}){
  async function resolveMember(path){
    if(typeof path!=='string'||!path.startsWith('attachments/'))throw Error('Недопустимый путь вложения');
    const context=await current();
    const meta=await attachmentByMember(context.io,context.state,path);
    return {id:meta.assetId,meta,context};
  }
  return {
    async attachCommentFiles(files){
      const paths=[];
      for(const file of files){
        if(typeof file==='string'){await resolveMember(file);paths.push(file);continue;}
        const {state}=await current();
        if(file.size>attachmentImportLimit(state.doc))throw Error('Файл превышает настроенный лимит базы.');
        const {bytes,sha256}=await inspectAttachmentSource(file),assetId=crypto.randomUUID();
        await importFile({op:'attachment.import',operationId:crypto.randomUUID(),documentId:state.doc.id,expectedHead:state.doc.head,
          rowId,tableId,assetId,name:file.name,bytes,sha256},file);
        paths.push(assetMember(assetId));
      }
      return paths;
    },
    async pickCommentFile(){
      const {io,state,document}=await current(),assets=[];
      for(const member of state.archive.entries.keys())if(member.startsWith('attachments/'))assets.push(await attachmentByMember(io,state,member));
      return new Promise(resolve=>{
        class Picker extends FuzzySuggestModal{
          getItems(){return assets;}
          getItemText(asset){return asset.name;}
          onChooseItem(asset){resolve(asset.member??assetMember(asset.assetId));}
          onClose(){super.onClose();setTimeout(()=>resolve(null),0);}
        }
        const picker=placeRecordModal(new Picker(app),document);
        picker.setPlaceholder('Найти вложение в этой базе');
        picker.open();
      });
    },
    async openCommentFile(path,options){
      const {id,meta,context}=await resolveMember(path);
      await openAttachment({app,...context},id,meta,options);
    }
  };
}

export async function archiveAttachmentBlob(context,member,signal){
  const meta=await attachmentByMember(context.io,context.state,member);
  return mediaBlob(context.io,context.state,meta.assetId,meta,signal);
}
export async function openArchiveAttachment(context,member,options){
  const meta=await attachmentByMember(context.io,context.state,member);
  return openAttachment(context,meta.assetId,meta,options);
}

// Native row layouts render synchronously. Load names for the visible rows before drawing, then
// verify image content when a thumbnail needs it. Object URLs belong to this draw only.
export function createPortableAttachmentHooks({app,io,state,table,active,change,importFile,continueUpload,document,editable,suspendInlineMedia}){
  const meta=new Map(),images=new Map(),urls=new Set();
  const scope=new AbortController();
  const context={app,io,state,document,editable,signal:scope.signal,suspendInlineMedia};
  const live=()=>!scope.signal.aborted&&active();
  const fields=table.fields.filter(field=>field.type==='files');
  let thumbnailBytes=0;
  async function preload(rows){
    const ids=new Set();
    for(const row of rows)for(const field of fields){
      const value=row.values[field.id];
      if(Array.isArray(value))for(const id of value)if(typeof id==='string')ids.add(id);
    }
    const pending=[...ids].filter(id=>!meta.has(id));
    for(let at=0;at<pending.length&&live();at+=16){
      await Promise.all(pending.slice(at,at+16).map(async id=>{
        try{
          const asset=await readAsset(io,state,id);
          if(live())meta.set(id,asset);
        }catch{
          // A broken link stays visible as an unavailable attachment.
          if(live())meta.set(id,null);
        }
      }));
    }
  }
  function putImage(slot,src){
    const image=slot.ownerDocument.createElement('img');
    image.alt='';image.draggable=false;image.src=src;
    slot.replaceChildren(image);
  }
  function thumbnail(file,slot,asset){
    const data=asset?.meta;
    if(!live()||!data||attachmentMediaKind(file.name)!=='img'||data.bytes>8*mib)return false;
    if(!images.has(asset.id)){
      if(thumbnailBytes+data.bytes>24*mib)return false;
      thumbnailBytes+=data.bytes;
      const image={src:null};
      image.loading=mediaBlob(io,state,asset.id,data,scope.signal).then(async blob=>{
        if(!live())return null;
        const url=URL.createObjectURL(blob);
        urls.add(url);
        const preview=slot.ownerDocument.createElement('img');
        preview.src=url;
        await preview.decode();
        image.src=url;
        return url;
      }).catch(()=>null);
      images.set(asset.id,image);
    }
    const image=images.get(asset.id);
    // Mobile BoardLayout invalidates the card after the first preview event. Reattached cached previews
    // must already have their dimensions when rendered so they do not schedule another invalidation.
    if(image.src){putImage(slot,image.src);return true;}
    return image.loading.then(src=>{
      if(!src||!live()||!slot.isConnected)return false;
      putImage(slot,src);
      return true;
    });
  }
  function requireLive(){
    if(!live())throw Error('Откройте актуальную версию базы перед записью.');
  }
  const options=(row,field)=>({app,io,state,row,field,tableId:table.id,change});
  function upload(row,field,files){
    if(!files.length)return;
    if(!importFile)throw Error('Загрузка вложений в этой базе недоступна.');
    const queue=files.map(file=>({file,operationId:crypto.randomUUID(),assetId:crypto.randomUUID()}));
    const modal=new Modal(app),body=modal.contentEl;
    modal.setTitle(files.length===1?'Добавить вложение':'Добавить вложения');
    const progress=body.createDiv({attr:{role:'status','aria-live':'polite'}});
    const list=body.createEl('ul');
    for(const item of queue){
      const line=list.createEl('li');
      line.createSpan({text:item.file.name});
      item.status=line.createSpan({text:' · ожидает загрузки'});
    }
    const resume=body.createEl('button',{text:'Продолжить',cls:'mod-cta',attr:{type:'button'}});
    resume.hidden=true;
    let lastHost={io,state,importFile};
    let host=live()?lastHost:null,closed=false,running=false,saved=0;
    const count=()=>`Прикреплено ${saved} из ${queue.length}`;
    modal.onClose=()=>{closed=true;};
    async function run(retry){
      if(running||closed)return;
      running=true;resume.hidden=true;
      try{
        if(retry)host=await continueUpload?.(lastHost,null);
        for(const item of queue.slice(saved)){
          if(closed)return;
          if(!host)throw Error('Откройте актуальную версию этого файла в исходном виде.');
          lastHost=host;
          item.status.setText(' · загружается');
          progress.setText(count());
          const result=await uploadSelectedAttachment(host,{tableId:table.id,rowId:row.id,fieldId:field.id},item);
          item.status.setText(' · прикреплено');
          saved++;
          progress.setText(count());
          if(closed){new Notice(count());return;}
          if(saved<queue.length)host=await continueUpload?.(host,result);
        }
        modal.close();
        new Notice(count());
      }catch(error){
        if(closed){new Notice(count()+'. '+error.message);return;}
        queue[saved]?.status.setText(' · ожидает загрузки');
        progress.setText(count()+'. '+error.message+' Оставшиеся файлы сохранены в этом окне.');
        resume.hidden=!continueUpload;
      }finally{running=false;}
    }
    resume.onclick=()=>void run(true);
    modal.open();
    return run(false);
  }
  return {
    meta,preload,thumbnail,
    open:(_file,{id,meta},options)=>openAttachment({...context,editable:options?.editable??editable},id,meta,options).catch(notify),
    upload,
    async unlink(row,field,assetId){
      requireLive();
      return change({op:'attachment.unlink',tableId:table.id,rowId:row.id,fieldId:field.id,assetId});
    },
    async link(row,field){
      requireLive();
      return linkPicker(options(row,field));
    },
    dispose(){
      scope.abort();
      for(const url of urls)URL.revokeObjectURL(url);
      images.clear();
      urls.clear();
    }
  };
}

// A retry can reach a verified head after an ambiguous close. Recognize that exact already-linked
// selection, but never attach the same input again merely because its name matches a vault file.
export async function uploadSelectedAttachment({io,state,importFile},target,item){
  const {file,operationId,assetId}=item;
  const event='history/'+operationId+'.json';
  const alreadySaved=state.archive.entries.has(event);
  if(!alreadySaved&&file.size>attachmentImportLimit(state.doc))throw Error('Файл превышает настроенный лимит базы.');
  const info=item.info??=await inspectAttachmentSource(file);
  if(alreadySaved){
    const {request}=await readJson(io,state.archive,event);
    if(!request||request.op!=='attachment.import'||request.assetId!==assetId||
      request.name!==file.name||request.bytes!==info.bytes||request.sha256!==info.sha256||
      request.tableId!==target.tableId||request.rowId!==target.rowId||request.fieldId!==target.fieldId)
      throw Error('История сохранения вложения изменилась. Проверьте текущую версию базы.');
    const row=await readRow(io,state,target.rowId,target.tableId);
    if(!row.values[target.fieldId]?.includes(assetId))
      throw Error('Ранее сохранённое вложение больше не прикреплено к этой записи.');
    const meta=await verifyAsset(io,state,assetId);
    if(meta.sha256!==info.sha256||meta.name!==file.name||meta.bytes!==info.bytes)
      throw Error('Ранее сохранённое вложение не совпадает с выбранным файлом.');
    return {head:state.doc.head,revision:state.doc.revision,replayed:true};
  }
  const result=await importFile({
    op:'attachment.import',operationId,documentId:state.doc.id,expectedHead:state.doc.head,
    ...target,assetId,name:file.name,bytes:info.bytes,sha256:info.sha256
  },file);
  if(!result?.head)throw Error('Запись вложения не подтверждена.');
  return result;
}
