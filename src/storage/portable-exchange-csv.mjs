import {CSV_ROWS_MAX,csvPlan,csvText,parseCsv,safeCell} from '../model/released-values.mjs';
import {getTable,replaceTable,graphRowIds,graphRowName,readGraphRow,applyRelationPatch} from '../model/graph.mjs';
import {allocateUid} from '../model/row-identity.mjs';
import {defaultsForFields,validateFieldDefinition,writableFieldValue} from '../model/field-values.mjs';
import {readView} from '../model/read-view.mjs';
import {readAsset} from './attachment-import.mjs';
import {priorityLabel,parseRepeat,repeatLabel} from '../model/released-values.mjs';
import {sha256} from '@noble/hashes/sha2.js';

export const CSV_FEATURE='portable-exchange-v1';
export const CSV_BYTES_MAX=512*1024;
const encoder=new TextEncoder();
const folded=s=>s.trim().toLowerCase();
const hex=bytes=>Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
const stableId=(id,kind,index)=>'csv-'+hex(sha256(encoder.encode(id+'/'+kind+'/'+index))).slice(0,32);
export {csvText};
function csvCell(value){
  const text=String(value??'');
  // Keep release numeric handling, also guard formula text following a line break or leading whitespace.
  const safe=/^\s+[=+@-]/u.test(text)&&safeCell(text.trimStart())!==text.trimStart()?"'"+text:safeCell(text);
  return /[,"\r\n]/.test(safe)?'"'+safe.replace(/"/g,'""')+'"':safe;
}
export async function exportViewCsv(io,state,tableId='main',viewId='table'){
  const table=getTable(state.doc,tableId),view=table.views.find(v=>v.id===viewId);
  if(!view)throw Error('Unknown view');
  const projection=await readView(io,state,tableId,viewId),fields=view.columns.map(id=>table.fields.find(f=>f.id===id));
  const byId=new Map(projection.rows.map(r=>[r.id,r]));
  const ids=projection.groups?[...new Set(projection.groups.filter(g=>!g.collapsed).flatMap(g=>g.subgroups?g.subgroups.flatMap(s=>s.rowIds):g.rowIds))]:[...byId.keys()];
  const lines=[fields.map(f=>csvCell(f.label??f.id)).join(',')],assets=new Map();
  for(const id of ids){
    const values=byId.get(id).values,cells=[];
    for(const field of fields){
      let v=values[field.id];
      if(field.type==='files'&&Array.isArray(v)){
        const names=[];for(const assetId of v){
          if(!assets.has(assetId))assets.set(assetId,(await readAsset(io,state,assetId)).name);
          names.push(assets.get(assetId));
        }v=names;
      }else if(field.type==='relation'&&Array.isArray(v))v=v.map(r=>r.label??r.rowId);
      else if(field.type==='priority'&&v)v=priorityLabel(v);
      else if(field.type==='repeat'&&parseRepeat(v))v=repeatLabel(parseRepeat(v),day=>new Intl.DateTimeFormat('ru',{weekday:'short',timeZone:'UTC'}).format(Date.UTC(2023,0,1+day)));
      else if(field.type==='date'&&v&&field.end){
        const end=table.fields.find(f=>f.id===field.end||f.prop===field.end||f.prop==='note.'+field.end);
        if(end){const row=await readGraphRow(io,state,tableId,id);if(row.values[end.id])v=v+' → '+row.values[end.id];}
      }else if(field.type==='uid'&&field.prefix&&Number.isInteger(v))v=field.prefix+'-'+v;
      cells.push(csvCell(Array.isArray(v)?v.join(', '):v));
    }
    lines.push(cells.join(','));
  }
  return '\ufeff'+lines.join('\r\n')+'\r\n';
}
function assertQuotes(src){
  let quote=false,begin=true,closed=false;
  // The release parser determines the delimiter from the header outside quoted cells.
  const counts=new Map([[',',0],[';',0],['\t',0]]);
  for(const c of src){if(c==='"')quote=!quote;else if(!quote&&/[\r\n]/.test(c))break;else if(!quote&&counts.has(c))counts.set(c,counts.get(c)+1);}
  const sep=[...counts.entries()].sort((a,b)=>b[1]-a[1])[0][0];quote=false;
  for(let i=0;i<src.length;i++){
    const c=src[i];
    if(quote){if(c==='"'){if(src[i+1]==='"')i++;else{quote=false;closed=true;}}continue;}
    if(c===sep||c==='\r'||c==='\n'){begin=true;closed=false;continue;}
    if(closed||c==='"'&&!begin)throw Error('Malformed CSV quoting');
    if(c==='"'){quote=true;}begin=false;
  }
  if(quote)throw Error('Unclosed CSV quotation');
}
async function analyze(io,state,request){
  const {operationId,csvText:text,tableId='main',importId=operationId}=request;
  if(request.documentId!==state.doc.id||request.expectedHead!==state.doc.head)throw Error('Document revision conflict');
  if(typeof importId!=='string'||!/^[a-z0-9][a-z0-9_-]{0,79}$/i.test(importId)||typeof text!=='string'||encoder.encode(text).length>CSV_BYTES_MAX)throw Error('Invalid CSV request or size limit');
  const table=getTable(state.doc,tableId),src=text.replace(/^\uFEFF/,''),before=table.fields.find(f=>f.type==='title');
  if(!before||before.locked||state.readOnly||table.locked)throw Error('Table is read-only');
  assertQuotes(src);
  const parsed=parseCsv(src),header=parsed[0]?.map(v=>v.trim());
  if(!header?.length||parsed.length<2||parsed.length-1>CSV_ROWS_MAX||header.length>200||header.some(v=>!v)||new Set(header.map(folded)).size!==header.length)throw Error('CSV requires unique named columns and 1–10000 rows');
  if(parsed.some(line=>line.length!==header.length))throw Error('Inconsistent CSV column count');
  const names=new Map(),fields=[...table.fields],made=[],blocked=[];
  const titleAt=Math.max(0,header.findIndex(name=>folded(name)===folded(before.label??before.id)));
  for(const [i,name] of header.entries()){
    if(i===titleAt)continue;
    const matches=fields.filter(f=>folded(f.label??f.id)===folded(name));
    if(matches.length>1)throw Error('Ambiguous column '+name);
    let field=matches[0];
    if(!field){
      const id=stableId(importId,'field',i);
      if(fields.some(other=>other.id===id))throw Error('CSV field ID collision');
      field={id,prop:'note.'+id,type:'text',label:name};
      validateFieldDefinition(field,fields);fields.push(field);made.push(name);
    }
    names.set(name,field);
    if(field.portableArchive||field.locked)blocked.push(name);
  }
  const targets=new Map();
  for(const f of names.values())if(f.type==='relation'&&!f.reverseOf&&!targets.has(f.target)){
    const target=getTable(state.doc,f.target),title=target.fields.find(x=>x.type==='title'),labels=new Map();
    for(const id of graphRowIds(state,f.target)){
      if(state.doc.archivedRows?.includes(f.target+'/'+id))continue;
      const r=await readGraphRow(io,state,f.target,id),label=folded(String(r.values[title.id]??''));
      labels.set(label,labels.has(label)?null:id);
    }targets.set(f.target,labels);
  }
  const importFields=[...names].map(([name,f])=>({...f,key:f.id,name,computed:!!f.reverseOf||f.portableArchive||f.locked}));
  const converted=csvPlan(parsed,importFields,header[titleAt],(key,value)=>targets.get(fields.find(f=>f.id===key)?.target)?.get(folded(value))??null,request.language??'ru');
  if(state.doc.structureLocked===true&&(made.length||converted.newOptions.size))throw Error('Структура базы заблокирована');
  for(const [id,options] of converted.newOptions){
    const pos=fields.findIndex(f=>f.id===id),field=fields[pos];
    fields[pos]={...field,options:[...(field.options??[]),...options.map(name=>({name}))]};
    validateFieldDefinition(fields[pos],fields);
  }
  const report={rows:converted.rows.length,newFields:made,newOptions:Object.fromEntries(converted.newOptions),ignoredColumns:converted.ignored,skippedCells:converted.skipped,lockedColumns:blocked,errors:[],allowed:false};
  const records=converted.rows.map((r,index)=>{
    const id=stableId(importId,'row',index),values={[before.id]:r.title},relations={};
    if(state.archive.entries.has(graphRowName(tableId,id)))report.errors.push({row:index+2,error:'Row ID collision'});
    for(const [key,v] of Object.entries(r.values)){
      const f=fields.find(item=>item.id===key);
      if(f.type==='relation')relations[key]=(Array.isArray(v)?v:[v]).map(rowId=>({kind:'internal',tableId:f.target,rowId}));
      else values[key]=v;
    }
    for(const [key,value] of Object.entries(values))if(!writableFieldValue(fields.find(f=>f.id===key),value))report.errors.push({row:index+2,field:key,error:'Invalid typed value'});
    return {id,values,relations};
  });
  report.allowed=!report.ignoredColumns.length&&!report.skippedCells&&!blocked.length&&!report.errors.length;
  return {report,table:{...table,fields},records};
}
export async function previewCsvImport(io,state,request){return (await analyze(io,state,request)).report;}
export async function applyCsvImport({io,state,request,tableId=request.tableId??'main',next,edits,now}){
  const {report,table,records}=await analyze(io,state,request);
  if(!report.allowed)throw Error('CSV contains ignored columns, invalid or unmapped values; see plan-csv');
  const featureDoc=replaceTable(next,tableId,table);
  next=featureDoc;
  for(const r of records){
    const allocation=await allocateUid(io,state,tableId,next);next=allocation.next;
    const values={...defaultsForFields(table.fields,now.slice(0,10)),...r.values};
    edits.set(graphRowName(tableId,r.id),{id:r.id,uid:allocation.uid,createdAt:now,editedAt:now,values,body:''});
    await applyRelationPatch(io,state,tableId,r.id,r.relations,edits);
  }
  return {next,report};
}
