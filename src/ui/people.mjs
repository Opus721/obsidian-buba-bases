import {Modal,Notice,Setting} from 'obsidian';
import {GLYPH_CHOICES,listPeople,personColors} from '../model/people.mjs';
import {personChip} from './released-field-controls.mjs';
import {actorChoice,chooseActor,clearActorChoice} from './actor-preferences.mjs';

function defaultDevice(app){
  const key='buba-bases-human/'+(app.appId||'local');
  let id=localStorage.getItem(key);
  if(!id){id=crypto.randomUUID();localStorage.setItem(key,id);}
  return id;
}
export async function humanActor(app,path,io,state){
  const device=defaultDevice(app);
  const selected=await actorChoice(localStorage,app.appId,path,io,state);
  if(selected)return {id:selected.id,kind:'person',name:selected.name,device};
  return {id:device,kind:'person',name:'Участник '+device.slice(0,8),device};
}

export function registerPeoplePreferences(plugin){
  const {app}=plugin,{vault}=app;
  const clear=path=>{
    if(path.toLowerCase().endsWith('.bubabase'))clearActorChoice(localStorage,app.appId,path);
  };
  plugin.registerEvent(vault.on('delete',file=>clear(file.path)));
  plugin.registerEvent(vault.on('rename',(file,oldPath)=>{clear(oldPath);clear(file.path);}));
  plugin.registerEvent(vault.on('create',file=>{
    if(app.workspace.layoutReady)clear(file.path);
  }));
}

export async function openPeopleSettings({app,path,state,io,change,isCurrent}){
  const people=await listPeople(io,state,{archived:true});
  const modal=new Modal(app),current=await humanActor(app,path,io,state);
  modal.modalEl.addClass('buba-portable-view');modal.titleEl.setText('Участники');
  const form=modal.contentEl;
  const list=form.createDiv({attr:{'aria-label':'Справочник участников'}});
  for(const p of people){
    const line=new Setting(list);
    personChip(line.nameEl,p.name,p.color,p.kind);
    line.setDesc((p.kind==='agent'?'Агент':'Человек')+' · '+p.id+(p.archived?' · в архиве':''));
    if(!p.archived&&p.kind==='person')line.addButton(b=>b.setButtonText(current.id===p.id?'Вы':'Это я').setDisabled(current.id===p.id).onClick(()=>{
      try{
        if(!isCurrent())throw Error('Откройте участников из текущей версии файла.');
        chooseActor(localStorage,app.appId,path,state,p.id);
        new Notice('Правки будут подписаны: '+p.name);modal.close();
      }catch(error){new Notice(error.message);}
    }));
    if(!state.readOnly)line.addButton(b=>b.setButtonText('Изменить').onClick(()=>edit(p)));
  }
  const panel=form.createDiv({attr:{'aria-label':'Настройки участника'}});
  if(!state.readOnly)new Setting(form).addButton(b=>b.setButtonText('Добавить участника').onClick(()=>edit(null)));
  function edit(p){
    panel.empty();panel.createEl('h3',{text:p?'Изменить участника':'Новый участник'});
    let display=p?.name??'',type=p?.kind??'person',color=p?.color,glyph=p?.glyph;
    new Setting(panel).setName('Имя').addText(t=>{t.inputEl.setAttribute('aria-label','Имя участника');t.setValue(display).onChange(v=>display=v);});
    new Setting(panel).setName('Тип').addDropdown(d=>d.addOption('person','Человек').addOption('agent','Агент').setValue(type).setDisabled(Boolean(p)).onChange(v=>type=v));
    new Setting(panel).setName('Цвет').addDropdown(d=>{d.addOption('','Автоматически');for(const v of personColors)d.addOption(v,v);d.setValue(color??'').onChange(v=>color=v);});
    new Setting(panel).setName('Значок').addDropdown(d=>{d.addOption('','Автоматически');for(const v of GLYPH_CHOICES)d.addOption(v,v);d.setValue(glyph??'').onChange(v=>glyph=v);});
    const error=panel.createEl('p',{attr:{role:'status'}});
    const save=async(button,payload)=>{
      button.setDisabled(true);
      try{await change(payload);modal.close();}catch(e){error.setText(e.message);button.setDisabled(false);}
    };
    new Setting(panel).addButton(b=>b.setButtonText('Сохранить').setCta().onClick(()=>{
      const changes={name:display.trim(),...(color?{color}:{}),...(glyph?{glyph}:{})};
      return save(b,p?{op:'person.configure',personId:p.id,settings:changes}:{op:'person.add',person:{kind:type,...changes}});
    }));
    if(p)new Setting(panel).addButton(b=>b.setButtonText(p.archived?'Вернуть из архива':'Архивировать').setDisabled(p.id===current.id&&!p.archived).onClick(()=>save(b,{op:p.archived?'person.restore':'person.archive',personId:p.id})));
  }
  modal.open();
}
