import {getTable,graphRowIds,readGraphRow} from './graph.mjs';
import {readCellValue} from './read-cell.mjs';
import {groupsFor,projectTable,portableFilterOps} from './table-view.mjs';
import {doneField} from './released-rollup.mjs';

export function relationPickerPlan(field,target){
  function find(key){
    const match=target.fields.find(f=>f.id===key)??target.fields.find(f=>f.prop===key);
    if(!match)throw Error('Неизвестное свойство связанной таблицы: '+key);
    return match;
  }
  const props=(field.pickerProps??[]).map(find).filter(f=>f.type!=='title');
  const sort=field.pickerSort?find(field.pickerSort):null,group=field.pickerGroup?find(field.pickerGroup):null;
  const conditions=(field.pickerFilter??[]).map(condition=>{
    const f=find(condition.prop);
    if(!portableFilterOps(f).includes(condition.op))throw Error('Неизвестное условие фильтра связи: '+condition.op);
    return {...condition,kind:'rule',prop:f.id};
  });
  const required=new Set([target.fields.find(f=>f.type==='title').id,...props.map(f=>f.id)]);
  if(sort)required.add(sort.id);if(group)required.add(group.id);
  for(const c of conditions)required.add(c.prop);
  const status=doneField(target.fields);
  if(status&&conditions.some(c=>c.op==='overdue'))required.add(status.id);
  return {props,group,required,view:{filterTree:{kind:'group',conj:'and',items:conditions},sort:sort?[{field:sort.id,direction:field.pickerDescending?'desc':'asc'}]:[]}};
}
export function arrangedPickerRows(plan,target,rows){
  const ordered=projectTable(plan.view,rows,target.fields).rows;
  return groupsFor(ordered,plan.group).filter(g=>g.items.length).flatMap(g=>g.items.map(row=>({row,caption:plan.group?g.label:null})));
}
export async function loadPickerRows(io,state,field,cancelled){
  const target=getTable(state.doc,field.target),plan=relationPickerPlan(field,target);
  const archived=new Set(state.doc.archivedRows??[]),ids=graphRowIds(state,target.id).filter(id=>!archived.has(target.id+'/'+id));
  const rows=[];
  for(let start=0;start<ids.length;start+=32){
    if(cancelled())return [];
    rows.push(...await Promise.all(ids.slice(start,start+32).map(async id=>{
      const data=await readGraphRow(io,state,target.id,id),values=Object.create(null);
      for(const fieldId of plan.required)values[fieldId]=await readCellValue(io,state,target.id,data,fieldId);
      return {id,values};
    })));
  }
  return arrangedPickerRows(plan,target,rows);
}
export function pickerPreview(value){
  if(value===null||value===undefined)return '';
  if(Array.isArray(value))return value.map(pickerPreview).filter(Boolean).join(', ');
  if(typeof value==='object')return value.label??value.rowId??value.name??'';
  return typeof value==='boolean'?(value?'Да':'Нет'):String(value);
}
