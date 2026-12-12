import {FuzzySuggestModal,Modal,Notice,getLanguage} from 'obsidian';
import {createPresetDocument,presetChoices} from '../model/base-presets.mjs';
import {listReminders,dueReminders} from '../model/reminders.mjs';
import {readGraphRow,getTable} from '../model/graph.mjs';
import {setRecordUiLanguage} from './released-record-ui.mjs';
import {pickRecordEditorLanguage,setRecordEditorLanguage} from './released-record-editor.mjs';
import {uiText} from './ui-language.mjs';

const choices={once:'Один раз',daily:'Каждые сутки (UTC)',weekly:'Каждые 7 суток (UTC)'};
const notify=e=>new Notice(e.message);
function stamp(date){return new Date(date.getTime()-date.getTimezoneOffset()*60000).toISOString().slice(0,16);}
export async function openReminderDialog({app,io,state,tableId,rowId,change}){
  const rows=(await listReminders(io,state,{includeDisabled:true})).filter(r=>r.tableId===tableId&&r.rowId===rowId);
  const modal=new Modal(app);modal.titleEl.setText('Напоминания записи');
  const selected=modal.contentEl.createEl('select',{attr:{'aria-label':'Напоминание'}});
  selected.createEl('option',{text:'Новое напоминание',value:''});
  for(const r of rows)selected.createEl('option',{text:new Date(r.at).toLocaleString()+(r.enabled?'':' · отключено'),value:r.id});
  const form=modal.contentEl.createEl('form'),label=form.createEl('label',{text:'Дата и время на этом устройстве '});
  const date=label.createEl('input',{type:'datetime-local',attr:{required:'true'}});
  const repeat=form.createEl('select',{attr:{'aria-label':'Повторение'}});
  for(const [value,text] of Object.entries(choices))repeat.createEl('option',{value,text});
  form.createEl('p',{text:'Уведомление появится при открытой базе. Для повтора используется одно и то же время UTC.'});
  const save=form.createEl('button',{text:'Сохранить',type:'submit'}),off=form.createEl('button',{text:'Отключить',type:'button'});
  const draw=()=>{const item=rows.find(r=>r.id===selected.value);date.value=stamp(item?new Date(item.at):new Date(Date.now()+3600000));repeat.value=item?.repeat??'once';off.disabled=!item?.enabled;};
  selected.onchange=draw;draw();
  async function commit(op){save.disabled=true;try{await change({...op,rowId,tableId});modal.close();}catch(error){notify(error);}finally{save.disabled=false;}}
  form.onsubmit=e=>{e.preventDefault();const at=new Date(date.value);if(!Number.isFinite(at.getTime()))return;
    void commit({op:'reminder.set',reminderId:selected.value||crypto.randomUUID(),at:at.toISOString(),repeat:repeat.value,enabled:true});};
  off.onclick=()=>void commit({op:'reminder.disable',reminderId:selected.value});
  modal.open();
}
export function registerRecordExtras(plugin){
  const {app}=plugin;
  const language=pickRecordEditorLanguage(getLanguage());
  setRecordUiLanguage(language);setRecordEditorLanguage(language);
  plugin.addCommand({id:'new-from-preset',name:uiText('Create portable database from a template','Создать переносимую базу по шаблону'),callback:()=>{
    const names={
      empty:uiText('Empty database','Пустая база'),tasks:uiText('Tasks','Задачи'),
      projects:uiText('Projects','Проекты'),areas:uiText('Areas','Области')
    };
    class Picker extends FuzzySuggestModal{
      getItems(){return presetChoices;}
      getItemText(id){return names[id];}
      onChooseItem(choice){
        const modal=new Modal(app);modal.titleEl.setText(names[choice]);
        const form=modal.contentEl.createEl('form'),input=form.createEl('input',{attr:{'aria-label':uiText('Database name','Название базы'),required:'true'}});
        input.value=names[choice];const button=form.createEl('button',{text:uiText('Create','Создать'),type:'submit'});
        form.onsubmit=async e=>{e.preventDefault();button.disabled=true;
          try{const title=input.value.trim();
            if(!title||title.length>120||/[<>:"/\\|?*\x00-\x1f]/.test(title)||/[. ]$/.test(title)||/^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(title))throw Error(uiText('Choose a valid file name','Выберите допустимое имя файла'));
            const path=title+'.bubabase';if(app.vault.getAbstractFileByPath(path))throw Error(uiText('A file with that name already exists','Файл с таким именем уже есть'));
            const bytes=createPresetDocument(title,choice,crypto.randomUUID(),getLanguage());
            const file=await app.vault.createBinary(path,bytes.buffer);
            modal.close();await app.workspace.getLeaf('tab').openFile(file);
          }catch(error){notify(error);}finally{button.disabled=false;}};
        modal.open();input.select();
      }
    }
    const picker=new Picker(app);picker.setPlaceholder(uiText('Portable database template','Шаблон переносимой базы'));picker.open();
  }});
  const shown=new Map();
  let running=false,alive=true;
  async function check(){
    if(running||!alive||document.visibilityState==='hidden')return;
    running=true;
    try{
      const now=new Date().toISOString(),stillDue=new Set();
      for(const leaf of app.workspace.getLeavesOfType('buba-bases-portable')){
        const v=leaf.view,{state,io}=v;if(!state||!io)continue;
        const due=await dueReminders(io,state,now);
        for(const r of due){
          if(!alive||v.state!==state)break;
          const marker=[state.doc.id,r.tableId,r.rowId,r.id,r.occurrence].join('/');
          stillDue.add(marker);if(shown.has(marker))continue;
          const table=getTable(state.doc,r.tableId),row=await readGraphRow(io,state,r.tableId,r.rowId);
          if(!alive||v.state!==state)break;
          const text=row.values[table.fields.find(f=>f.type==='title').id]||r.rowId;
          const frag=document.createDocumentFragment();
          frag.createDiv({text:'Напоминание · '+text});frag.createDiv({text:new Date(r.occurrence).toLocaleString()});
          const open=frag.createEl('button',{text:'Открыть запись'});
          open.onclick=()=>void v.openRecord(r.tableId,r.rowId).catch(notify);
          if(!state.readOnly){
            const dismiss=frag.createEl('button',{text:'Подтвердить'});
            dismiss.onclick=async()=>{dismiss.disabled=true;
              try{await v.change({op:'reminder.dismiss',tableId:r.tableId,rowId:r.rowId,reminderId:r.id,occurrence:r.occurrence},state);await v.draw();notice.hide();}
              catch(error){notify(error);dismiss.disabled=false;}};
          }
          const notice=new Notice(frag,30000);shown.set(marker,notice);
        }
      }
      for(const [key,notice] of shown)if(!stillDue.has(key)){notice.hide();shown.delete(key);}
    }catch(error){if(alive)console.error('Buba Bases: напоминание не прочитано',error);}
    finally{running=false;}
  }
  plugin.registerInterval(window.setInterval(()=>void check(),60000));
  plugin.registerEvent(app.workspace.on('file-open',()=>window.setTimeout(()=>void check(),1500)));
  plugin.registerDomEvent(document,'visibilitychange',()=>void check());
  plugin.registerDomEvent(window,'focus',()=>void check());
  plugin.register(()=>{alive=false;for(const notice of shown.values())notice.hide();shown.clear();});
  app.workspace.onLayoutReady(()=>void check());
}
