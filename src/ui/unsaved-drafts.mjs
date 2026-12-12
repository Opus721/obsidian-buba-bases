import {Modal,Notice} from 'obsidian';
import {readDrafts,listDraftPaths,draftScope} from './draft-store.mjs';
import {profileDraftStorage,discardProfileDraft} from './profile-drafts.mjs';

export function showUnsavedDrafts({app,path,reload,onEmpty}){
  const scope=draftScope(app);
  const modal=new Modal(app);
  modal.setTitle('Несохранённые правки');
  const content=modal.contentEl;
  const draw=()=>{
    content.empty();
    content.createEl('p',{text:path});
    content.createEl('p',{text:'Черновики хранятся в этом профиле Obsidian. Перечитайте файл и внесите нужные правки вручную.'});
    if(reload){
      content.createEl('button',{text:'Перечитать файл',attr:{'data-action':'reload-draft-source'}}).onclick=()=>{
        modal.close();
        Promise.resolve().then(reload).catch(error=>new Notice(error.message));
      };
    }
    const {entries,storeUnavailable}=readDrafts(profileDraftStorage,scope,path);
    if(storeUnavailable)content.createEl('p',{text:'Не удалось прочитать локальные черновики'});
    for(const entry of entries){
      const item=content.createEl('details',{attr:{open:''}});
      item.createEl('summary',{text:entry.operation.op+' · '+new Date(entry.savedAt).toLocaleString()});
      item.createEl('p',{text:entry.reason});
      if(entry.temporary)item.createEl('p',{text:'Локальное сохранение недоступно. Скопируйте правку до закрытия Obsidian.'});
      const value=typeof entry.text==='string'?entry.text:JSON.stringify(entry.operation,null,2);
      const input=item.createEl('textarea',{attr:{readonly:'','aria-label':'Текст черновика',rows:'4'}});
      input.value=value;
      const target=[entry.operation.tableId,entry.operation.rowId,entry.operation.fieldId].filter(Boolean);
      if(target.length)item.createEl('p',{text:target.join(' / ')});
      if(entry.operation.threadId)item.createEl('p',{text:'Ветка: '+entry.operation.threadId});
      if(entry.operation.commentId)item.createEl('p',{text:'Комментарий: '+entry.operation.commentId});
      if(entry.operation.quote)item.createEl('blockquote',{text:entry.operation.quote});
      item.createEl('button',{text:'Скопировать'}).onclick=async()=>{
        try{await navigator.clipboard.writeText(value);new Notice('Черновик скопирован');}
        catch{input.focus();input.select();new Notice('Текст выделен. Скопируйте его вручную.');}
      };
      item.createEl('button',{text:'Удалить черновик'}).onclick=async()=>{
        try{
          await discardProfileDraft(scope,path,entry.id);
          if(readDrafts(profileDraftStorage,scope,path).entries.length)draw();
          else{onEmpty?.();modal.close();}
        }catch(error){new Notice(error.message);}
      };
    }
  };
  draw();modal.open();
}

export function openUnsavedDrafts(app){
  const modal=new Modal(app);
  modal.setTitle('Несохранённые правки');
  const {entries,storeUnavailable}=listDraftPaths(profileDraftStorage,draftScope(app));
  const content=modal.contentEl;
  if(storeUnavailable)content.createEl('p',{text:'Не удалось прочитать часть локальных черновиков'});
  if(!entries.length)content.createEl('p',{text:'Для этого хранилища черновиков нет.'});
  else{
    content.createEl('p',{text:'Выберите исходный путь файла, чтобы посмотреть сохранённый черновик.'});
    for(const {path,count} of entries){
      content.createDiv().createEl('button',{text:path+' · '+count,attr:{'data-draft-path':path}}).onclick=()=>{
        modal.close();
        showUnsavedDrafts({app,path});
      };
    }
  }
  modal.open();
}

export function renderUnsavedDrafts({container,app,path,reload}){
  container.querySelector(':scope > .buba-unsaved-drafts')?.remove();
  const {entries,storeUnavailable}=readDrafts(profileDraftStorage,draftScope(app),path);
  if(!entries.length&&!storeUnavailable)return;
  const section=container.createDiv({cls:'buba-unsaved-drafts'});
  if(storeUnavailable)section.createEl('p',{text:'Не удалось прочитать локальные черновики'});
  if(entries.length){
    section.createEl('p',{text:'Есть несохранённые правки для этого файла',attr:{role:'status'}});
    section.createEl('button',{text:'Показать несохранённые правки',attr:{'data-action':'show-unsaved-drafts'}}).onclick=()=>{
      showUnsavedDrafts({app,path,reload,onEmpty:()=>section.remove()});
    };
  }
  container.prepend(section);
}
