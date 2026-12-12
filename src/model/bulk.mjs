import {applyFieldChange,validateFieldDefinition,writableFieldValue} from './field-values.mjs';
import {applyRelationPatch,replaceTable} from './graph.mjs';
import {readAsset} from '../storage/attachment-import.mjs';
import {parseTsv,pasteRefusal,pastePlan,PASTE_ROWS_MAX,tsvText,safeCell} from './released-bulk.mjs';

const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
function expanded(request){
  if(request.op==='bulk.set'){
    if(!Array.isArray(request.rowIds)||typeof request.fieldId!=='string'||!Object.hasOwn(request,'value'))throw Error('Expected rowIds, fieldId and value');
    return request.rowIds.map(rowId=>({rowId,values:{[request.fieldId]:request.value}}));
  }
  return request.rows;
}
function fieldOptions(table,extra){
  if(extra===undefined)return table;
  if(!record(extra))throw Error('Invalid option additions');
  const additions=new Map(Object.entries(extra));
  const fields=table.fields.map(field=>{
    if(!additions.has(field.id))return field;
    const names=additions.get(field.id);additions.delete(field.id);
    if(field.locked||field.people||!['select','multi'].includes(field.type)||!Array.isArray(names)||!names.length)throw Error('Cannot extend these options');
    const updated={...field,options:[...(field.options??[]),...names.map(name=>({name}))]};
    validateFieldDefinition(updated,table.fields);
    return updated;
  });
  if(additions.size)throw Error('Unknown option field');
  return {...table,fields};
}
export async function applyBulkOperation(ctx){
  const {request,edits,io,state,tableId,readRow,rowName,now}=ctx;
  if(!['bulk.set','rows.patch'].includes(request.op))return null;
  if(state.readOnly||ctx.table.locked||request.documentId!==state.doc.id||request.expectedHead!==state.doc.head)throw Error('Locked or outdated table');
  const rows=expanded(request);
  if(!Array.isArray(rows)||!rows.length||rows.length>PASTE_ROWS_MAX)throw Error('Expected 1–500 rows');
  const table=fieldOptions(ctx.table,request.newOptions),seen=new Set(),knownAssets=new Set();
  const staged=new Map(edits);
  for(const patch of rows){
    if(!record(patch)||typeof patch.rowId!=='string'||seen.has(patch.rowId))throw Error('Invalid or duplicate row');
    seen.add(patch.rowId);
    const member=rowName(patch.rowId),old=staged.get(member)??await readRow(patch.rowId);
    if(old.locked)throw Error('Row locked');
    const values=patch.values??{},relations=patch.relations??{};
    if(!record(values)||!record(relations)||!Object.keys(values).length&&!Object.keys(relations).length)throw Error('Expected field values or relations');
    const targets=Object.assign(Object.create(null),relations);
    let row={...old,values:{...old.values}};
    for(const [key,value] of Object.entries(values)){
      const field=table.fields.find(f=>f.id===key);
      if(!field||field.locked||Object.hasOwn(targets,key))throw Error('Unknown, locked or repeated field '+key);
      if(field.type==='relation'){targets[key]=value;continue;}
      if(field.type==='files'){
        if(!Array.isArray(value)||new Set(value).size!==value.length)throw Error('Expected distinct embedded file IDs');
        for(const id of value)if(!knownAssets.has(id)){await readAsset(io,state,id);knownAssets.add(id);}
        row.values[key]=[...value];
      }else row.values=applyFieldChange(table.fields,row,field,value).values;
    }
    if(old.editedAt||table.fields.some(f=>f.type==='edited'))row.editedAt=now;
    staged.set(member,row);
    if(Object.keys(targets).length)await applyRelationPatch(io,state,tableId,patch.rowId,targets,staged);
  }
  for(const [key,value] of staged)edits.set(key,value);
  return table===ctx.table?ctx.next:replaceTable(ctx.next,tableId,table);
}

function exportValue(value){
  const text=Array.isArray(value)?value.map(item=>item?.label??String(item)).join(', '):String(value??'');
  return /^[ \u00a0]+[=+@-]/.test(text)?"'"+text:text;
}
export function clipboardRangeText(cells){return tsvText(cells.map(row=>row.map(exportValue)));}
export function csvRangeText(cells){
  const quote=value=>{const text=safeCell(exportValue(value));return /[\",\r\n]/.test(text)?'\"'+text.replaceAll('\"','\"\"')+'\"':text;};
  return cells.map(row=>row.map(quote).join(',')).join('\r\n');
}
export function clipboardChanges(text,rows,fields,start,fill,resolveLink=()=>null){
  if(typeof text!=='string'||text.length>2*1024*1024)throw Error('Слишком большой текст для вставки');
  const grid=parseTsv(text),refusal=pasteRefusal(grid);
  if(refusal)throw Error('Превышен лимит вставки: '+refusal.count+' / '+refusal.max);
  const columns=fields.map(f=>{
    if(f.locked||f.reverseOf||(!writableFieldValue(f,null)&&f.type!=='relation')||['repeat','title'].includes(f.type))return null;
    return {...f,key:f.id,name:f.label??f.id};
  });
  const plan=pastePlan(grid,start,rows.length,columns,resolveLink,fill);
  if(plan.readOnly||plan.notFit||plan.cut)throw Error('Вставка отменена. Только чтение: '+plan.readOnly+', неверные значения: '+plan.notFit+', вне диапазона: '+plan.cut);
  if(!plan.writes.length)throw Error('Нет значений для вставки');
  const byRow=new Map();
  for(const w of plan.writes){
    const row=rows[w.row],field=fields[w.col];
    if(!byRow.has(row.id))byRow.set(row.id,{rowId:row.id,values:Object.create(null)});
    const patch=byRow.get(row.id);
    if(field.type==='relation'){
      const refs=(Array.isArray(w.value)?w.value:w.value?[w.value]:[]).map(id=>({kind:'internal',tableId:field.target,rowId:id}));
      patch.values[field.id]=refs;
    }else patch.values[field.id]=w.value;
    if(Object.hasOwn(w,'end')){
      const end=fields.find(f=>f.id===field.end||f.prop==='note.'+field.end);
      if(!end)throw Error('Поле окончания диапазона недоступно');
      patch.values[end.id]=w.end;
    }
  }
  return {op:'rows.patch',rows:[...byRow.values()],...(plan.newOptions.size?{newOptions:Object.fromEntries(plan.newOptions)}:{})};
}
