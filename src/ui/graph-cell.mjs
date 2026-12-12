import {Modal,Notice,setIcon} from 'obsidian';
import {renderRelationChip} from './released-field-controls.mjs';
import {formatNumber} from '../model/released-values.mjs';
import {rollupFnsFor} from '../model/released-rollup.mjs';
import {relationPickerPlan,loadPickerRows,pickerPreview} from '../model/relation-picker.mjs';
import {readCellValue} from '../model/read-cell.mjs';
import {getTable,listTables,graphRowIds,readGraphRow,graphValue} from '../model/graph.mjs';
import {placeRecordModal} from './record-frame.mjs';

const names={original:'Исходные значения',unique:'Уникальные значения',count:'Количество записей',countValues:'Количество значений',countUnique:'Количество уникальных',sum:'Сумма',average:'Среднее',min:'Минимум',max:'Максимум',percentChecked:'Процент отмеченных',percentGroup:'Процент группы',earliest:'Ранняя дата',latest:'Поздняя дата'};
const notify=e=>new Notice(e?.message??String(e));
function key(ref){
  return ref.kind==='internal'?JSON.stringify([ref.tableId,ref.rowId]):JSON.stringify([ref.documentId,ref.tableId,ref.rowId]);
}
function clean(ref){
  if(ref.kind==='internal')return {kind:'internal',tableId:ref.tableId,rowId:ref.rowId};
  const {resolved,...external}=ref;return external;
}
function iconButton(parent,icon,title,fn){
  const button=parent.createEl('button',{cls:'clickable-icon',attr:{type:'button','aria-label':title,title}});
  setIcon(button,icon);
  button.onclick=e=>{e.stopPropagation();Promise.resolve().then(fn).catch(notify);};
  return button;
}
function pickerLabel(parent,title) {
  const label=parent.createEl('label',{cls:'setting-item'});
  label.createSpan({text:title,cls:'setting-item-name'});
  return label.createSpan({cls:'setting-item-control'});
}

function openTargets({app,io,state,tableId,field,row,change,done,document},initial){
  const target=getTable(state.doc,field.target);
  const parentField=getTable(state.doc,tableId).views.some(view=>view.parentField===field.id);
  const modal=placeRecordModal(new Modal(app),document),selected=new Map(initial.map(ref=>[key(ref),ref]));
  modal.titleEl.setText(field.label||field.id);
  modal.contentEl.addClass('buba-portable-view','buba-base-rel-picker');
  const chosen=modal.contentEl.createDiv({cls:'buba-base-pills',attr:{'aria-label':'Выбранные записи'}});
  const search=modal.contentEl.createEl('input',{type:'search',attr:{placeholder:'Поиск по названию или ID','aria-label':'Поиск записей'}});
  const list=modal.contentEl.createDiv({cls:'buba-base-rel-body'});
  const next=modal.contentEl.createEl('button',{text:'Показать ещё',attr:{type:'button'}});
  const status=modal.contentEl.createDiv({attr:{role:'status'}});
  const save=modal.contentEl.createEl('button',{text:'Сохранить',cls:'mod-cta',attr:{type:'button'}});
  const archived=new Set(state.doc.archivedRows??[]);
  const ids=graphRowIds(state,target.id).filter(id=>!archived.has(target.id+'/'+id));
  const titleId=target.fields.find(f=>f.type==='title').id,plan=relationPickerPlan(field,target);
  const configured=Boolean(field.pickerSort||field.pickerGroup||field.pickerFilter?.length);
  let catalog,at=0,token=0,closed=false,lastCaption;
  const shown=new Map();
  if(field.limit!=='one'){
    const all=modal.contentEl.createEl('button',{text:'Выбрать показанные',attr:{type:'button'}});
    all.onclick=()=>{for(const ref of shown.values())selected.set(key(ref),ref);updateChosen();
      for(const item of list.querySelectorAll('input[type=checkbox]'))item.checked=selected.has(item.dataset.key);
    };
  }
  const updateChosen=()=>{
    chosen.empty();
    for(const [k,ref] of selected){
      const chip=renderRelationChip(chosen,{label:ref.label||ref.rowId,icon:slot=>setIcon(slot,ref.kind==='external'?'file-question':'file-text')});
      iconButton(chip,'minus','Убрать '+(ref.label||ref.rowId),()=>{
        selected.delete(k);updateChosen();
        for(const item of list.querySelectorAll('input[type=checkbox]'))item.checked=selected.has(item.dataset.key);
      });
    }
  };
  const choose=ref=>{
    if(field.limit==='one')selected.clear();
    selected.set(key(ref),ref);updateChosen();
    for(const item of list.querySelectorAll('input[type=checkbox]'))item.checked=selected.has(item.dataset.key);
  };
  async function page(reset){
    const current=++token;
    if(reset){at=0;list.empty();shown.clear();lastCaption=null;}
    next.disabled=true;
    let visible=0;
    const query=search.value.trim().toLocaleLowerCase();
    if(configured)catalog??=loadPickerRows(io,state,field,()=>closed);
    const entries=configured?await catalog:ids;
    while(at<entries.length&&visible<40){
      const batch=entries.slice(at,at+Math.min(32,40-visible));
      const rows=configured?batch:await Promise.all(batch.map(async id=>{
        const row=await readGraphRow(io,state,target.id,id);
        const values={...row.values};
        for(const f of plan.props)values[f.id]=await readCellValue(io,state,target.id,row,f.id);
        return {row:{id,values},caption:null};
      }));
      if(current!==token||closed)return;
      at+=batch.length;
      for(const {row:record,caption} of rows){
        if(parentField&&record.id===row.id)continue;
        const text=String(record.values[titleId]||record.id);
        const previews=plan.props.map(f=>({field:f,text:pickerPreview(record.values[f.id])})).filter(p=>p.text);
        if(query&&![text,record.id,...previews.map(p=>p.text)].join(' ').toLocaleLowerCase().includes(query))continue;
        if(caption&&caption!==lastCaption){list.createDiv({cls:'buba-base-group-head',text:caption});lastCaption=caption;}
        visible++;
        const ref={kind:'internal',tableId:target.id,rowId:record.id,label:text};
        shown.set(key(ref),ref);
        const label=list.createEl('label',{cls:'buba-base-pop-row',attr:{'data-target-row':record.id}});
        const box=label.createEl('input',{type:'checkbox',attr:{'aria-label':text+' · '+record.id}});
        box.dataset.key=key(ref);box.checked=selected.has(box.dataset.key);
        label.createSpan({cls:'buba-base-rel-title',text});
        label.createEl('small',{text:record.id,cls:'buba-base-rel-props'});
        for(const p of previews)label.createSpan({cls:'buba-base-rel-props',text:p.text,attr:{title:p.field.label||p.field.id}});
        box.onchange=()=>{if(box.checked)choose(ref);else{selected.delete(key(ref));updateChosen();}};
      }
    }
    next.hidden=at>=entries.length;next.disabled=false;
    status.setText(list.childElementCount?'':'Записей не найдено');
  }
  const fail=e=>{status.setText(e.message);next.disabled=false;};
  search.oninput=()=>void page(true).catch(fail);
  next.onclick=()=>void page(false).catch(fail);
  if(!field.reverseOf&&!parentField){
    const details=modal.contentEl.createEl('details');
    details.createEl('summary',{text:'Ссылка на внешний документ'});
    const inputs={};
    for(const [name,text] of [['documentId','ID документа'],['rowId','ID записи'],['label','Название'],['locator','Исходный адрес']]){
      inputs[name]=pickerLabel(details,text).createEl('input',{type:'text',attr:{'aria-label':text}});
    }
    const add=details.createEl('button',{text:'Добавить внешнюю ссылку',attr:{type:'button'}});
    add.onclick=()=>{
      const ref={kind:'external',tableId:target.id,...Object.fromEntries(Object.entries(inputs).map(([k,input])=>[k,input.value.trim()]))};
      if(!ref.documentId||!ref.rowId||!ref.label||!ref.locator){status.setText('Заполните адрес и идентификаторы внешней цели');return;}
      choose(ref);details.open=false;status.empty();
    };
  }
  save.onclick=async()=>{
    save.disabled=true;
    try{
      await change({op:'relation.set',tableId,rowId:row.id,fieldId:field.id,targets:[...selected.values()].map(clean)});
      modal.close();
    }catch(error){status.setText(error.message);save.disabled=false;}
  };
  modal.onClose=()=>{closed=true;token++;done?.();};
  modal.open();updateChosen();void page(true).catch(fail);search.focus();
  return ()=>modal.close();
}

export {openTargets as openRelationTargets};
const renderTokens=new WeakMap();
export async function renderGraphCell(options){
  const {cell,io,state,tableId,field,row,editable,openRow}=options;
  const render=Symbol();renderTokens.set(cell,render);
  try{
    const result=await graphValue(io,state,tableId,row.id,field.id);
    if(renderTokens.get(cell)!==render)return;
    cell.empty();cell.dataset.graphKind=result.kind;
    if(result.kind==='links'){
      const box=cell.createDiv({cls:field.relationDisplay==='list'?'buba-linked-list buba-base-list':'buba-base-pills'});
      const showLinks=(parent)=>{for(const target of result.targets){
        const description=(target.resolved?'Открыть запись ':'Зависимость недоступна: ')+target.label+' · '+target.rowId;
        const chip=renderRelationChip(parent,{label:target.label,tag:'button',attr:{type:'button','aria-label':description,title:description,'data-target-table':target.tableId,'data-target-row':target.rowId},
          icon:slot=>setIcon(slot,target.resolved?'file-text':'file-question')});
        chip.onclick=e=>{
          e.stopPropagation();
          if(target.resolved)Promise.resolve().then(()=>openRow(target.tableId,target.rowId)).catch(notify);
          else new Notice('Зависимость недоступна · '+(target.locator||target.tableId+'/'+target.rowId));
        };
      }};
      if(field.relationDisplay==='count'){
        const count=box.createEl('button',{cls:'buba-relation-count',text:String(result.targets.length),attr:{type:'button','aria-label':(field.label||field.id)+' · '+result.targets.length}});
        count.onclick=e=>{e.stopPropagation();const modal=new Modal(options.app);modal.modalEl.addClass('buba-portable-view');modal.titleEl.setText(field.label||field.id);showLinks(modal.contentEl);modal.open();};
      }else showLinks(box);
      if(editable&&!row.locked&&!field.locked){
        const edit=iconButton(box,'link','Изменить связи',()=>openTargets(options,result.targets));
        edit.dataset.graphAction='targets';
      }
    }else if(result.kind==='unavailable'){
      cell.createSpan({cls:'buba-base-text',text:'Зависимость недоступна',attr:{title:result.targets.map(ref=>ref.label||ref.rowId).join(', ')}});
    }else if(result.kind==='number'){
      cell.createSpan({cls:'buba-base-num',text:formatNumber(result.value,result.percent?'percent':field.format,undefined,field.decimals)});
    }else if(result.kind==='list'){
      cell.createSpan({cls:'buba-base-text',text:result.values.map(v=>typeof v==='object'?v.label||v.rowId||String(v):String(v)).join(', ')});
    }else if(result.kind==='date')cell.createSpan({cls:'buba-base-text',text:result.value});
  }catch(error){if(renderTokens.get(cell)===render){cell.empty();cell.createSpan({cls:'buba-base-text',text:error.message});}}
}

function optionsFor(select,options){
  select.empty();
  for(const [value,text] of options)select.createEl('option',{text,attr:{value}});
}
export function openGraphSettings({app,tableId='main',state,change,viewId,fieldId}){
  const table=getTable(state.doc,tableId),modal=new Modal(app);
  modal.titleEl.setText('Таблицы и связи');modal.contentEl.addClass('buba-portable-view');
  const kind=pickerLabel(modal.contentEl,'Действие').createEl('select',{attr:{'aria-label':'Действие'}});
  const rollups=table.fields.filter(f=>f.type==='rollup'&&!f.locked);
  optionsFor(kind,[['relation','Новую связь'],['rollup','Новую сводку'],['table','Новую таблицу'],...rollups.map(f=>['edit/'+f.id,'Настроить сводку · '+(f.label||f.id)])]);
  if(rollups.some(f=>f.id===fieldId))kind.value='edit/'+fieldId;
  const body=modal.contentEl.createDiv(),message=modal.contentEl.createDiv({attr:{role:'status'}});
  const save=modal.contentEl.createEl('button',{text:'Создать',cls:'mod-cta',attr:{type:'button'}});
  let request;
  const draw=()=>{
    body.empty();message.empty();save.disabled=false;
    const editing=kind.value.startsWith('edit/')?rollups.find(f=>f.id===kind.value.slice(5)):null;
    const name=editing?null:pickerLabel(body,'Название').createEl('input',{type:'text',attr:{'aria-label':'Название'}});
    save.setText(editing?'Сохранить':'Создать');
    const newId=crypto.randomUUID(),visible=viewId??table.views[0]?.id;
    if(kind.value==='table'){
      request=()=>({op:'table.add',tableId:newId,title:name.value.trim()});
      return;
    }
    if(kind.value==='relation'){
      const target=pickerLabel(body,'Целевая таблица').createEl('select',{attr:{'aria-label':'Целевая таблица'}});
      optionsFor(target,listTables(state.doc).map(t=>[t.id,t.title]));
      const reverse=pickerLabel(body,'Обратная связь').createEl('input',{type:'text',attr:{placeholder:'Название обратного поля','aria-label':'Обратная связь'}});
      const one=pickerLabel(body,'Одна цель').createEl('input',{type:'checkbox'});
      request=()=>{
        const field={id:newId,prop:'note.'+newId,type:'relation',label:name.value.trim(),target:target.value,...(one.checked?{limit:'one'}:{})};
        const payload={op:'relation.add',tableId,field,viewId:visible};
        if(reverse.value.trim()){
          const reverseId=crypto.randomUUID();
          payload.reverseField={id:reverseId,prop:'note.'+reverseId,label:reverse.value.trim()};
          payload.reverseViewId=getTable(state.doc,target.value).views[0]?.id;
        }
        return payload;
      };
      return;
    }
    const relations=table.fields.filter(f=>f.type==='relation');
    if(!relations.length){message.setText('Сначала создайте связь в этой таблице');save.disabled=true;return;}
    const relation=pickerLabel(body,'Связь').createEl('select',{attr:{'aria-label':'Связь'}});
    const property=pickerLabel(body,'Свойство связанной записи').createEl('select',{attr:{'aria-label':'Свойство связанной записи'}});
    const fn=pickerLabel(body,'Расчёт').createEl('select',{attr:{'aria-label':'Расчёт'}});
    optionsFor(relation,relations.map(f=>[f.id,f.label||f.id]));
    const group=pickerLabel(body,'Группа статусов').createEl('select',{attr:{'aria-label':'Группа статусов'}});
    optionsFor(group,[['todo','К выполнению'],['progress','В работе'],['done','Завершено']]);
    const only=pickerLabel(body,'Учитывать значения').createEl('select',{attr:{multiple:'',size:'3','aria-label':'Учитывать значения'}});
    const open=pickerLabel(body,'Только незавершённые записи').createEl('input',{type:'checkbox'});
    open.checked=editing?.openOnly===true;
    const target=()=>getTable(state.doc,relations.find(f=>f.id===relation.value).target);
    const typeChanged=()=>{
      const f=target().fields.find(f=>f.id===property.value);
      const functions=rollupFnsFor(f.type,f.prop);
      optionsFor(only,(f.options??[]).map(o=>[o.name,o.name]));
      only.closest('label').hidden=!only.options.length;
      optionsFor(fn,functions.map(v=>[v,names[v]||v]));
      fn.onchange=()=>{group.closest('label').hidden=fn.value!=='percentGroup';};
      fn.onchange();
    };
    relation.onchange=()=>{optionsFor(property,target().fields.map(f=>[f.id,f.label||f.id]));typeChanged();};
    property.onchange=typeChanged;relation.onchange();
    if(editing){
      relation.value=editing.rollup.relation;relation.onchange();
      property.value=editing.rollup.prop;property.onchange();
      fn.value=editing.rollup.fn;fn.onchange();
      for(const o of only.options)o.selected=editing.rollup.only?.includes(o.value)??false;
    }
    group.value=editing?.rollup.group??'done';
    request=()=>{
      const rollup={relation:relation.value,prop:property.value,fn:fn.value};
      if(fn.value==='percentGroup')rollup.group=group.value;
      if(only.selectedOptions.length)rollup.only=[...only.selectedOptions].map(o=>o.value);
      if(editing)return {op:'rollup.configure',tableId,fieldId:editing.id,rollup,openOnly:open.checked};
      return {op:'rollup.add',tableId,viewId:visible,field:{id:newId,prop:'note.'+newId,type:'rollup',label:name.value.trim(),rollup,openOnly:open.checked}};
    };
  };
  kind.onchange=draw;
  save.onclick=async()=>{
    save.disabled=true;
    try{const payload=request();if(payload.op!=='rollup.configure'&&!String(payload.title??payload.field?.label??'').trim())throw Error('Укажите название');await change(payload);modal.close();}
    catch(error){message.setText(error.message);save.disabled=false;}
  };
  modal.open();draw();
}
