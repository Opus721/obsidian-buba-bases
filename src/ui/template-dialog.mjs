import {Modal,Notice} from 'obsidian';
import {writableFieldValue} from '../model/field-values.mjs';
import {placeRecordModal} from './record-frame.mjs';

export function templateSnapshot(table,row){
  const values={},bindings={};
  for(const field of table.fields){
    if(field.locked||field.reverseOf||field.type==='title'||!Object.hasOwn(row.values,field.id))continue;
    const value=row.values[field.id];
    if(writableFieldValue(field,value))values[field.id]=value;
    else if((field.type==='files'||field.type==='relation')&&Array.isArray(value))bindings[field.id]=value;
  }
  return {values,bindings,body:row.body};
}
export function templateDialog({app,template,settings,write,editBody,fromRecord,document}){
  const modal=placeRecordModal(new Modal(app),document);modal.titleEl.setText('Настройки шаблона');
  const form=modal.contentEl.createEl('form');
  function input(title,value,type='text'){
    const label=form.createEl('label',{cls:'setting-item'});label.createSpan({text:title});
    const control=label.createEl('input',{type});control.value=value??'';return control;
  }
  const name=input('Название',template.name);
  const rule=input('Повторение',template.schedule?.rule);rule.placeholder='Ежедневно';
  const from=input('Начиная',template.schedule?.from,'date'),until=input('До',template.schedule?.until,'date'),at=input('Время',template.schedule?.at,'time');
  const base=form.createEl('button',{type:'submit',text:'Сохранить'});
  form.onsubmit=async e=>{
    e.preventDefault();base.disabled=true;
    try{
      const schedule=rule.value.trim()?{rule:rule.value.trim(),from:from.value,...(at.value?{at:at.value}:{}),...(until.value?{until:until.value}:{})}:null;
      await write({op:'template.configure',templateId:template.id,settings:{name:name.value, schedule}});modal.close();
    }catch(error){new Notice(error.message);}finally{base.disabled=false;}
  };
  function button(text,run){
    modal.contentEl.createEl('button',{text,type:'button'}).onclick=()=>void Promise.resolve().then(run).then(()=>modal.close()).catch(error=>new Notice(error.message));
  }
  button('Редактировать текст шаблона',()=>editBody(template));
  if(fromRecord)button('Заменить свойства и текст значениями этой записи',()=>write({op:'template.configure',templateId:template.id,settings:fromRecord()}));
  const ids=settings.templateOrder,i=ids.indexOf(template.id);
  for(const [offset,text] of [[-1,'Переместить выше'],[1,'Переместить ниже']]){
    const j=i+offset;if(j<0||j>=ids.length)continue;
    button(text,()=>{const order=[...ids];[order[i],order[j]]=[order[j],order[i]];return write({op:'template.order',order});});
  }
  button('Удалить шаблон',()=>new Promise((resolve,reject)=>{
    const confirm=placeRecordModal(new Modal(app),document);confirm.titleEl.setText('Удалить шаблон «'+template.name+'»?');
    confirm.contentEl.createEl('p',{text:'Созданные по шаблону записи сохранятся.'});
    confirm.contentEl.createEl('button',{text:'Удалить'}).onclick=()=>{confirm.close();write({op:'template.remove',templateId:template.id}).then(resolve,reject);};
    confirm.contentEl.createEl('button',{text:'Отмена'}).onclick=()=>{confirm.close();resolve();};confirm.open();
  }));
  modal.open();
}
