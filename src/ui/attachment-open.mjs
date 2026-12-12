import {Menu,Modal,Notice} from 'obsidian';
import {openDocument} from '../model/document.mjs';
import {fileIO} from '../storage/mobile-session.mjs';
import {assetMember,attachmentByMember,verifiedMemberBytes} from '../storage/attachment-import.mjs';
import {memberBounds} from '../storage/zip-store.mjs';
import {placeRecordModal} from './record-frame.mjs';
import {canUseAttachmentDesktop,openAttachmentExternally} from './attachment-open-desktop.mjs';
import {PDF_PREVIEW_LIMIT_BYTES,renderAttachmentPdf} from './attachment-pdf.mjs';
import {uiText} from './ui-language.mjs';

import {attachmentType,attachmentMediaKind,binaryType,decodeAttachmentText,ATTACHMENT_PREVIEW_LIMIT_BYTES,TEXT_PREVIEW_LIMIT_BYTES} from './attachment-open-policy.mjs';

const saveLabel=()=>uiText('Save attachment','Сохранить вложение');
const verifyLabel=()=>uiText('Verifying attachment…','Проверяется вложение…');
function previewLimit(type){
  if(type==='application/pdf')return PDF_PREVIEW_LIMIT_BYTES;
  if(type==='text/plain')return TEXT_PREVIEW_LIMIT_BYTES;
  return ATTACHMENT_PREVIEW_LIMIT_BYTES;
}

async function verifiedSnapshotBlob(snapshot,state,member,meta,type,signal){
  const source=fileIO(snapshot),reopened=await openDocument(source);
  if(reopened.doc.head!==state.doc.head||reopened.doc.id!==state.doc.id)
    throw Error(uiText('Reopen the current version of the database.','Откройте текущую версию базы.'));
  const verified=await attachmentByMember(source,reopened,member);
  if(verified.sha256!==meta.sha256||verified.bytes!==meta.bytes||verified.crc32!==meta.crc32)
    throw Error(uiText('Attachment changed.','Вложение изменилось.'));
  for await(const _ of verifiedMemberBytes(source,reopened,member))signal.throwIfAborted();
  const {start,length}=await memberBounds(source,reopened.archive.entries.get(member),member);
  return snapshot.slice(start,start+length,type);
}

export async function mediaBlob(io,state,id,meta,signal){
  const type=attachmentType(meta.name);
  const limit=previewLimit(type);
  if(meta.bytes>limit)throw Error(uiText('This file exceeds the preview limit.','Файл превышает лимит предпросмотра.'));
  const member=meta.member??assetMember(id);
  if(io.blob)return verifiedSnapshotBlob(io.blob,state,member,meta,type,signal);
  return verifiedStreamBlob(io,state,member,type,signal);
}

function verifiedStreamBlob(io,state,member,type,signal){
  async function read(){
    const bytes=verifiedMemberBytes(io,state,member);
    const stream=new ReadableStream({
      async pull(controller){
        try{
          signal.throwIfAborted();
          const next=await bytes.next();
          if(next.done)controller.close();else controller.enqueue(next.value);
        }catch(error){await bytes.return();controller.error(error);}
      },
      cancel(){return bytes.return();}
    });
    return new Response(stream,{headers:{'Content-Type':type}}).blob();
  }
  return io.duringRead?io.duringRead(read):read();
}

export function releaseMedia(element){
  if(!element?.matches('audio, video'))return;
  element.pause();element.removeAttribute('src');element.load();
}

function attachmentModal(context,name){
  const modal=placeRecordModal(new Modal(context.app),context.document??context.cell?.ownerDocument);
  const controller=new AbortController(),urls=new Set();
  const urlAPI=modal.contentEl.ownerDocument.defaultView?.URL??URL;
  const cancel=()=>modal.close();
  modal.modalEl.addClass('buba-attachment-preview');
  modal.titleEl.setText(name);
  context.signal?.addEventListener('abort',cancel,{once:true});
  modal.onClose=()=>{
    controller.abort();
    context.signal?.removeEventListener('abort',cancel);
    for(const url of urls)urlAPI.revokeObjectURL(url);
    urls.clear();
  };
  function objectURL(blob){
    const url=urlAPI.createObjectURL(blob);
    urls.add(url);
    return url;
  }
  return {modal,signal:controller.signal,objectURL};
}

function downloadLink(container,url,name){
  const download=container.createEl('a',{text:saveLabel(),href:url});
  download.download=name;
}

function saveAttachmentDialog(context,id,meta,message){
  if(context.signal?.aborted)return;
  const {io,state}=context;
  const {modal,signal,objectURL}=attachmentModal(context,meta.name);
  const member=meta.member??assetMember(id),snapshot=io.blob;
  const desktop=canUseAttachmentDesktop(context);
  const status=modal.contentEl.createEl('p',{text:message??'',attr:{role:'status'}});
  const pathLabel=uiText('Absolute path to the new file','Абсолютный путь нового файла');
  const target=desktop?modal.contentEl.createEl('input',{type:'text',attr:{'aria-label':pathLabel,placeholder:pathLabel}}):null;
  const pickLabel=uiText('Choose the current .bubabase file','Выберите текущий файл .bubabase');
  const filePicker=!desktop&&!snapshot&&meta.bytes>ATTACHMENT_PREVIEW_LIMIT_BYTES
    ?modal.contentEl.createEl('label',{text:pickLabel}).createEl('input',{type:'file',attr:{'aria-label':pickLabel}}):null;
  const actions=modal.contentEl.createDiv({cls:'buba-attachment-actions'});
  const button=actions.createEl('button',{
    text:desktop?saveLabel():uiText('Prepare download','Подготовить скачивание'),cls:'mod-cta',type:'button'
  });
  button.onclick=async()=>{
    if(button.disabled||signal.aborted)return;
    button.disabled=true;
    try{
      if(!desktop){
        const selected=snapshot??filePicker?.files?.[0];
        if(filePicker&&!selected)throw Error(pickLabel);
        status.setText(verifyLabel());
        const blob=selected?await verifiedSnapshotBlob(selected,state,member,meta,binaryType,signal)
          :await verifiedStreamBlob(io,state,member,binaryType,signal);
        if(signal.aborted)return;
        downloadLink(actions,objectURL(blob),meta.name);
        button.remove();
        status.setText(uiText('Attachment verified.','Вложение проверено.'));
      }else{
        const {resolveAbsolutePath}=await import('../storage/desktop-file.cjs');
        const path=resolveAbsolutePath(target.value.trim());
        if(!path)throw Error(uiText('Enter the absolute path to a new file.','Укажите абсолютный путь нового файла.'));
        status.setText(uiText('Verifying and saving attachment…','Проверяется и сохраняется вложение…'));
        const {exportDesktopAttachment}=await import('../storage/desktop-attachments.mjs');
        await exportDesktopAttachment(io,state,member,path,{signal});
        if(!signal.aborted)status.setText(uiText('Attachment saved.','Вложение сохранено.'));
      }
    }catch(error){
      if(!signal.aborted)status.setText(error.code==='EEXIST'?uiText('A file already exists at this path. Choose another path.','Файл уже существует. Укажите другой путь.'):error.message);
    }finally{
      if(!signal.aborted)button.disabled=false;
    }
  };
  modal.open();
}

async function showPreview(context,id,meta,type,kind){
  const {modal,signal,objectURL}=attachmentModal(context,meta.name);
  const panel=modal.contentEl.createDiv({cls:'buba-attachment-content'});
  const actions=modal.contentEl.createDiv({cls:'buba-attachment-actions'});
  const status=panel.createEl('p',{text:verifyLabel(),attr:{role:'status'}});
  let blob;
  modal.open();
  try{
    blob=await mediaBlob(context.io,context.state,id,meta,signal);
  }catch(error){
    if(!signal.aborted)status.setText(error.message);
    return;
  }
  if(signal.aborted)return;
  const url=objectURL(blob);
  downloadLink(actions,url,meta.name);
  panel.empty();
  if(type==='text/plain'){
    const bytes=new Uint8Array(await blob.arrayBuffer());
    if(!signal.aborted)panel.createEl('pre',{text:decodeAttachmentText(bytes)});
    return;
  }
  let failed=false,rendered=false;
  const fallback=error=>{
    if(failed||signal.aborted)return;
    failed=true;
    panel.empty();
    const errorText=panel.createEl('p',{text:error?.message??uiText('Preview unavailable.','Предпросмотр недоступен.'),attr:{role:'status'}});
    if(!canUseAttachmentDesktop(context))return;
    const open=actions.createEl('button',{text:uiText('Open in default app','Открыть в приложении по умолчанию'),type:'button'});
    open.onclick=async()=>{
      if(open.disabled||signal.aborted)return;
      open.disabled=true;
      try{
        if(await openAttachmentExternally(context,id,meta,signal)){
          if(!signal.aborted)modal.close();
          return;
        }
        open.remove();
      }catch(error){if(!signal.aborted)errorText.setText(error.message);}
      finally{if(!signal.aborted)open.disabled=false;}
    };
    if(!rendered)void open.onclick();
  };
  if(type==='application/pdf'){
    try{await renderAttachmentPdf(panel,blob,signal,fallback);rendered=true;}catch(error){fallback(error);}
    return;
  }
  const media=panel.createEl(kind);
  if(kind==='img')media.alt=meta.name;
  else media.controls=true;
  const resumeInline=kind==='video'?context.suspendInlineMedia?.():undefined;
  const unsupported=()=>fallback(Error(uiText('This attachment cannot be played here.','Это вложение здесь не воспроизводится.')));
  media.addEventListener(kind==='img'?'load':'loadeddata',()=>{rendered=true;},{once:true});
  media.addEventListener('error',unsupported,{once:true});
  const cleanMedia=()=>{
    media.removeEventListener('error',unsupported);
    releaseMedia(media);
    resumeInline?.();
  };
  signal.addEventListener('abort',cleanMedia,{once:true});
  if(kind==='img'||media.canPlayType(blob.type))media.src=url;
  else unsupported();
}

export async function openAttachment(context,id,meta,{save=false}={}){
  if(context.signal?.aborted)return;
  if(save){saveAttachmentDialog(context,id,meta);return;}
  const type=attachmentType(meta.name),kind=attachmentMediaKind(meta.name);
  const inline=kind||type==='application/pdf'||type==='text/plain';
  if(inline&&meta.bytes<=previewLimit(type))return showPreview(context,id,meta,type,kind);
  let message=inline
    ?uiText('This file exceeds the preview limit. You can save it separately.','Файл превышает лимит предпросмотра. Его можно сохранить отдельно.')
    :uiText('You can save this attachment separately.','Это вложение можно сохранить отдельно.');
  try{
    if(await openAttachmentExternally(context,id,meta,context.signal))return;
  }catch(error){message=error.message;}
  if(!context.signal?.aborted)saveAttachmentDialog(context,id,meta,message);
}

export function attachmentSaveMenu(event,save){
  event.preventDefault();
  event.stopPropagation();
  const menu=new Menu();
  menu.addItem(item=>item.setTitle(saveLabel()).setIcon('download').onClick(()=>Promise.resolve().then(save).catch(error=>new Notice(error.message))));
  menu.showAtMouseEvent(event);
}
