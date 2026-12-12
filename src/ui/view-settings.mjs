import {columnWidth} from './column-width.mjs';
import {showColorSettings} from './color-settings.mjs';
import {drawQuerySettings} from './query-settings.mjs';
import {Menu,Modal,Setting,Notice,setIcon} from 'obsidian';

const types={table:'Таблица',list:'Список',board:'Доска'};
const icons={table:'table',list:'list',board:'columns-3'};
export function iconButton(parent,label,icon,action){
  const button=parent.createEl('button',{cls:'clickable-icon',attr:{type:'button','aria-label':label,title:label}});
  setIcon(button,icon);
  button.onclick=action;
  return button;
}
export function askName(app,title,initial,apply){
  const modal=new Modal(app);modal.setTitle(title);
  const input=modal.contentEl.createEl('input',{type:'text',value:initial,attr:{'aria-label':title}});
  const save=async()=>{
    if(!input.value.trim())return;
    try{await apply(input.value.trim());modal.close();}catch(e){new Notice(e.message);}
  };
  new Setting(modal.contentEl).addButton(b=>b.setButtonText('Сохранить').setCta().onClick(save));
  input.onkeydown=e=>{if(e.key==='Enter'&&!e.isComposing){e.preventDefault();void save();}};
  modal.open();input.focus();input.select();
}
export function drawViewBar({el,app,table,view,editable,select,mutate,addField}){
  const header=el.createDiv({cls:'bases-header buba-base-header'});
  const bar=header.createDiv({cls:'bases-toolbar'});
  const tabs=bar.createDiv({cls:'buba-base-tabs',attr:{role:'tablist','aria-label':'Виды'}});
  for(const item of table.views){
    const b=tabs.createEl('button',{cls:'buba-tab has-icon buba-base-tab',attr:{role:'tab','aria-selected':String(item.id===view.id),'data-view-id':item.id}});
    setIcon(b.createSpan({cls:'buba-tab-icon buba-base-tab-icon'}),icons[item.type]||'table');
    b.createSpan({cls:'buba-tab-label',text:item.name});b.toggleClass('is-active',item.id===view.id);
    b.onclick=()=>select(item.id);
  }
  if(!editable)return bar;
  const add=iconButton(bar,'Новый вид','plus',()=>{
    const menu=new Menu();
    for(const [type,label] of Object.entries(types))menu.addItem(i=>i.setTitle(label).setIcon(icons[type]).onClick(()=>{
      askName(app,'Название вида',label,async name=>{
        const id=crypto.randomUUID();
        const group=table.fields.find(f=>f.type==='status'||f.type==='select')?.id;
        await mutate({op:'view.add',view:{id,type,name,columns:[...view.columns],...(type==='board'&&group?{group}:{})}},id);
      });
    }));
    const box=add.getBoundingClientRect();menu.showAtPosition({x:box.left,y:box.bottom});
  });
  const options=iconButton(bar,'Настройки вида','settings-2',()=>openViewSettings({app,table,view,mutate}));
  options.dataset.action='view-settings';
  const menuButton=iconButton(bar,'Действия с видом','more-horizontal',()=>{
    const menu=new Menu();
    menu.addItem(i=>i.setTitle('Переименовать').setIcon('pencil').onClick(()=>askName(app,'Название вида',view.name,name=>mutate({op:'view.configure',viewId:view.id,settings:{name}}))));
    menu.addItem(i=>i.setTitle('Дублировать').setIcon('copy').onClick(()=>askName(app,'Название копии',view.name+' (копия)',name=>{
      const id=crypto.randomUUID();return mutate({op:'view.duplicate',viewId:view.id,newId:id,name},id);
    })));
    menu.addItem(i=>i.setTitle('Открывать первым').setIcon('move-up').onClick(()=>mutate({op:'view.move',viewId:view.id,index:0})));
    menu.addItem(i=>i.setTitle('Добавить свойство').setIcon('plus').onClick(addField));
    if(table.views.length>1)menu.addItem(i=>i.setTitle('Удалить вид').setIcon('trash').onClick(()=>{
      const confirm=new Modal(app);confirm.setTitle('Удалить вид «'+view.name+'»?');
      new Setting(confirm.contentEl).addButton(b=>b.setButtonText('Отмена').onClick(()=>confirm.close()))
        .addButton(b=>b.setWarning().setButtonText('Удалить вид').onClick(async()=>{await mutate({op:'view.remove',viewId:view.id});confirm.close();}));
      confirm.open();
    }));
    const box=menuButton.getBoundingClientRect();menu.showAtPosition({x:box.left,y:box.bottom});
  });
  return bar;
}
export function openViewSettings({app,table,view,mutate}){
  const modal=new Modal(app);modal.setTitle(view.name);
  const updates={},fields=table.fields.filter(f=>!f.portableArchive);
  let columns=[...view.columns];
  const scope=modal.contentEl;
  function dropdown(label,choices,value,change,parent=scope){
    new Setting(parent).setName(label).addDropdown(b=>{
      for(const [id,title] of choices)b.addOption(id,title);
      b.selectEl.setAttribute('aria-label',label);
      b.setValue(value).onChange(change);
    });
  }
  let query;
  const choices=[['','Без группировки'],...fields.map(f=>[f.id,f.label||f.id])];
  let updateBoardControls;
  dropdown('Вид',Object.entries(types),view.type,x=>{updates.type=x;updateBoardControls();});
  dropdown('Группировка',choices,view.group||'',x=>{updates.group=x||null;if(!x)updates.subgroup=null;query?.refreshGroups();});
  dropdown('Родительская связь',[['','Без вложенности'],...fields.filter(f=>f.type==='relation'&&!f.reverseOf&&f.target===table.id&&f.limit==='one').map(f=>[f.id,f.label])],view.parentField||'',x=>{updates.parentField=x||null;updateBoardControls();});
  dropdown('Подгруппы',choices,view.subgroup||'',x=>{updates.subgroup=x||null;query?.refreshGroups();});
  if(view.type==='list'){
    dropdown('Плотность',[['compact','Компактная'],['medium','Средняя'],['spacious','Просторная']],view.density||'medium',x=>{updates.density=x;});
    new Setting(scope).setName('Две строки на телефоне').addToggle(b=>b.setValue(Boolean(view.phoneTwoLines)).onChange(x=>{updates.phoneTwoLines=x;}));
  }
  if(view.type==='board'){
    dropdown('Размер карточек',[['s','Маленькие'],['m','Средние'],['l','Большие']],view.cardSize||'m',x=>{updates.cardSize=x;});
    dropdown('Компоновка карточки',[['compact','Компактная'],['linear','Linear']],view.cardLayout||'compact',x=>{updates.cardLayout=x;});
    new Setting(scope).setName('Перенос текста').addToggle(b=>b.setValue(Boolean(view.wrap)).onChange(x=>{updates.wrap=x;}));
  }
  const boardChildren=scope.createDiv(),boardInclude=boardChildren.createDiv();
  dropdown('Подэлементы',[['card','Свойство карточки'],['flat','Плоский список'],['off','Выключено']],view.boardSubItems??'off',x=>{updates.boardSubItems=x;updateBoardControls();},boardChildren);
  boardChildren.appendChild(boardInclude);
  dropdown('Фильтр применяется к',[['parents','Родителям'],['all','Родителям и подэлементам'],['subs','Подэлементам']],view.boardSubItemsInclude??'parents',x=>{updates.boardSubItemsInclude=x;},boardInclude);
  updateBoardControls=()=>{
    boardChildren.hidden=(updates.type??view.type)!=='board'||!(Object.hasOwn(updates,'parentField')?updates.parentField:view.parentField);
    boardInclude.hidden=(updates.boardSubItems??view.boardSubItems)!=='flat';
  };
  updateBoardControls();
  if(view.type==='table'){
    new Setting(scope).setName('Закреплено столбцов').addText(b=>{b.inputEl.type='number';b.inputEl.min='0';b.inputEl.max=String(fields.length);
      b.setValue(String(view.frozen||0)).onChange(x=>{updates.frozen=Number(x);});});
  }
  scope.createEl('h4',{text:'Свойства'});
  const props=scope.createDiv();
  function drawFields(){
    props.empty();
    const sorted=[...columns,...fields.map(f=>f.id).filter(id=>!columns.includes(id))];
    for(const id of sorted){
      const field=fields.find(f=>f.id===id),at=columns.indexOf(id);
      const setting=new Setting(props).setName(field.label||id);
      setting.addToggle(b=>b.setValue(at>=0).onChange(show=>{columns=show?[...columns,id]:columns.filter(k=>k!==id);drawFields();}));
      if(at>=0){
        for(const [step,icon,label] of [[-1,'arrow-up','Выше'],[1,'arrow-down','Ниже']])setting.addExtraButton(b=>b.setIcon(icon).setTooltip(label).setDisabled(at+step<0||at+step>=columns.length).onClick(()=>{
          [columns[at],columns[at+step]]=[columns[at+step],columns[at]];drawFields();
        }));
        if(view.type==='table')setting.addText(b=>{b.inputEl.type='number';b.inputEl.min='40';b.inputEl.max='2000';b.inputEl.setAttribute('aria-label','Ширина '+field.label);
          b.setValue(String(updates.widths?.[id]??columnWidth(field,view))).onChange(x=>{updates.widths={...(updates.widths||view.widths),[id]:Number(x)};});});
      }
    }
  }
  drawFields();
  showColorSettings(scope,table,view,updates);
  query=drawQuerySettings({scope,table,view,updates});
  modal.onClose=()=>query.dispose();
  new Setting(scope).addButton(b=>b.setButtonText('Отмена').onClick(()=>modal.close()))
    .addButton(b=>b.setCta().setButtonText('Сохранить').onClick(async()=>{
      try{query.validate();await mutate({op:'view.configure',viewId:view.id,settings:{...updates,columns}});modal.close();}
      catch(e){new Notice(e.message);}
    }));
  modal.open();
}
