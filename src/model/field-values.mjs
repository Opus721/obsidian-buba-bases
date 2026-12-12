import {isFieldType, newerField, parseField} from './buba-fields.mjs';
import {compileFormula, EMPTY_NUMBER, evaluateFormula, formulaValueOrNull} from './formula.mjs';
import {portableFileProperty} from './row-file.mjs';
import {FIELDS_LIMIT, ITEMS_LIMIT, NUMBER_LIMIT, OPTIONS_LIMIT, PRIORITIES, TEXT_LIMIT, TITLE_LIMIT, civilToday, defaultValue, parseCivil, parseRepeat, repeatOnDone} from './released-values.mjs';

const direct=new Set(['title','text','number','select','multi','date','checkbox','url','email','phone','status','priority','tags','repeat']);
const safeId=/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/;
const text=(value,limit=TEXT_LIMIT)=>typeof value==='string'&&value.length<=limit;
const list=value=>Array.isArray(value)&&value.length<=ITEMS_LIMIT&&value.every(v=>text(v)&&v.trim())&&new Set(value).size===value.length;
const expression=field=>field.expression??field.extra?.expression;
const option=(field,value)=>field.options?.some(o=>o.name===value)===true;

function validDate(value){
  if(!text(value,40))return false;
  const parts=/^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:\.\d{1,3})?)?(?:Z|[+-](\d\d):(\d\d))?)?$/.exec(value);
  if(!parts)return false;
  const [year,month,day,hour,minute,second,zoneHours,zoneMinutes]=parts.slice(1).map(v=>v===undefined?0:Number(v));
  const leap=year%4===0&&(year%100!==0||year%400===0);
  return month>=1&&month<=12&&day>=1&&day<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][month-1]&&hour<24&&minute<60&&second<60&&zoneHours<24&&zoneMinutes<60;
}
export function writableFieldValue(field,value){
  if(!field||field.locked||field.portableArchive||field.reverseOf||!direct.has(field.type)||newerField(field))return false;
  if(value===null)return true;
  switch(field.type){
    case 'title':return text(value,TITLE_LIMIT);
    case 'text':case 'phone':case 'email':return text(value);
    case 'number':return Number.isFinite(value)&&Math.abs(value)<=NUMBER_LIMIT;
    case 'checkbox':return typeof value==='boolean';
    case 'date':return validDate(value);
    case 'priority':return PRIORITIES.includes(value);
    case 'select':case 'status':return option(field,value);
    case 'url':return field.many?list(value):text(value);
    case 'tags':return list(value);
    case 'repeat':return text(value)&&!!parseRepeat(value);
    case 'multi':{
      if(!list(value)||!value.every(v=>option(field,v)))return false;
      const used=new Set();
      for(const v of value){
        const group=field.options.find(o=>o.name===v)?.set;
        if(!field.optionSets?.some(s=>s.name===group&&s.one))continue;
        if(used.has(group))return false;
        used.add(group);
      }
      return true;
    }
    default:return false;
  }
}
function reference(fields,space,key){
  const prop=space+'.'+key;
  return fields.find(f=>f.prop===prop)??fields.find(f=>f.id===key&&(space==='formula')===(f.type==='formula'));
}
export function validateFieldDefinition(raw,fields=[]){
  const parsed=parseField(raw);
  if(!parsed||!isFieldType(raw.type)||newerField(parsed)||!safeId.test(raw.id))throw Error('Unsupported field schema');
  if(raw.label!==undefined&&(!text(raw.label,TITLE_LIMIT)||!raw.label.trim()))throw Error('Invalid field label');
  const all=fields.filter(f=>f.id!==raw.id).concat(raw);
  if(all.length>FIELDS_LIMIT||all.some(f=>f.id!==raw.id&&f.prop===raw.prop))throw Error('Duplicate property or too many fields');
  if(raw.options!==undefined){
    if(!Array.isArray(raw.options)||raw.options.length>OPTIONS_LIMIT)throw Error('Invalid options');
    const names=new Set();
    for(const o of raw.options){
      if(!text(o?.name,TITLE_LIMIT)||!o.name.trim()||names.has(o.name.trim().toLowerCase()))throw Error('Invalid or duplicate option');
      names.add(o.name.trim().toLowerCase());
    }
  }
  if(raw.optionSets!==undefined){
    if(!Array.isArray(raw.optionSets)||raw.optionSets.length>OPTIONS_LIMIT||raw.optionSets.some(s=>!text(s?.name,TITLE_LIMIT)||!s.name.trim())||new Set(raw.optionSets.map(s=>s.name)).size!==raw.optionSets.length)throw Error('Invalid option sets');
  }
  if(raw.decimals!=null&&(!Number.isInteger(raw.decimals)||raw.decimals<0||raw.decimals!==parsed.decimals))throw Error('Invalid decimals');
  if(raw.type==='formula'){
    const ready=new Set(),active=new Set();
    function visit(f){
      if(ready.has(f.id))return;
      if(active.has(f.id))throw Error('Циклическая формула: '+f.id);
      active.add(f.id);
      for(const {space,key} of compileFormula(expression(f)).references){
        if(space==='file')continue;
        const dependency=reference(all,space,key);
        if(!dependency)throw Error('Неизвестное свойство: '+space+'.'+key);
        if(dependency.type==='formula')visit(dependency);
      }
      active.delete(f.id);ready.add(f.id);
    }
    visit(raw);
  }
  return parsed;
}
export function defaultsForFields(fields,today){
  const result={};
  if(today&&typeof today==='object')today=String(today.year).padStart(4,'0')+'-'+String(today.month).padStart(2,'0')+'-'+String(today.day).padStart(2,'0');
  for(const field of fields){
    if(field.locked||field.portableArchive)continue;
    const value=defaultValue(field,today);
    if(value!==undefined&&value!==null&&writableFieldValue(field,value))result[field.id]=value;
  }
  return result;
}
export function fieldValue(fields,row,field,context={}){
  const memo=new Map(),active=new Set();
  function readFile(key){
    if(!context.file||!Object.hasOwn(context.file,key))throw Error('Недоступно свойство файла: '+key);
    return context.file[key];
  }
  function get(f){
    if(memo.has(f.id))return memo.get(f.id);
    if(active.has(f.id)||active.size>=FIELDS_LIMIT)throw Error('Циклическая или слишком глубокая формула: '+f.id);
    active.add(f.id);
    let value=Object.hasOwn(row.values,f.id)?row.values[f.id]:null;
    if(f.type==='formula'){
      value=evaluateFormula(compileFormula(expression(f)),(space,key)=>{
        if(space==='file')return readFile(key);
        const target=reference(fields,space,key);
        if(!target)throw Error('Неизвестное свойство: '+space+'.'+key);
        const value=get(target);
        return target.type==='number'&&value===null?EMPTY_NUMBER:value;
      });
    }else if(f.type==='file')value=readFile(portableFileProperty(f));
    else if(f.type==='rollup'||(f.type==='relation'&&f.reverseOf)){
      if(!context.resolve)throw Error('Требуются связанные записи');
      value=context.resolve(f,row);
      if(value===undefined||typeof value?.then==='function')throw Error('Связанные записи ещё не загружены');
    }else if(f.type==='created')value=row.createdAt??value;
    else if(f.type==='edited')value=row.editedAt??value;
    else if(f.type==='uid')value=[row.uid,value].find(v=>Number.isSafeInteger(v)&&v>0)??null;
    active.delete(f.id);memo.set(f.id,value);
    return value;
  }
  return formulaValueOrNull(get(field));
}
export function applyFieldChange(fields,row,field,value,today=civilToday()){
  if(row.locked||!writableFieldValue(field,value))throw Error('Unsupported or invalid field value');
  const values={...row.values,[field.id]:value};
  if(field.type!=='status')return {values};
  const date=typeof today==='string'?parseCivil(today):today;
  if(!date)throw Error('Invalid transaction date');
  const props=Object.fromEntries(fields.filter(f=>f.prop.startsWith('note.')).map(f=>[f.prop.slice(5),values[f.id]]));
  const repeat=repeatOnDone(fields,field,row.values[field.id],value,props,date);
  if(!repeat)return {values};
  const due=fields.find(f=>f.prop==='note.'+repeat.dueKey);
  if(!writableFieldValue(due,repeat.due))throw Error('Repeat due date is locked or invalid');
  values[due.id]=repeat.due;
  values[field.id]=repeat.status;
  return {values,repeated:{status:repeat.status,due:repeat.due}};
}
