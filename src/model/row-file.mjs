import {planBodyMarkdown} from './body-attachments.mjs';
import {compileFormula} from './formula.mjs';

const utf8=new TextEncoder();

export const logicalRowPath=(tableId,rowId)=>'tables/'+tableId+'/rows/'+rowId;
export const portableFileProperty=field=>field.fileProperty??field.extra?.fileProperty??field.prop?.replace(/^note\./,'');

export function requiresRowBacklinks(fields){
  return fields.some(field=>{
    if(field?.type==='file')return portableFileProperty(field)==='backlinks';
    if(field?.type!=='formula')return false;
    const expression=field.expression??field.extra?.expression;
    if(typeof expression!=='string'||!expression.includes('backlinks'))return false;
    try{return compileFormula(expression).references.some(ref=>ref.space==='file'&&ref.key==='backlinks');}
    catch{return false;}
  });
}

export function portableRowFile(table,row,{backlinks}={}){
  const title=table.fields.find(field=>field.type==='title');
  const name=String(row.values[title?.id]??''),folder='tables/'+table.id+'/rows';
  const path=logicalRowPath(table.id,row.id);
  let media;
  const refs=()=>media??=planBodyMarkdown(row.body??'').refs;
  return {
    file:path,name,basename:name,fullname:name+'.md',folder,path,ext:'md',
    ctime:row.createdAt??null,mtime:row.editedAt??null,
    get size(){return utf8.encode(row.body??'').length;},
    get tags(){return [...new Set(table.fields.filter(field=>field.type==='tags').flatMap(field=>
      Array.isArray(row.values[field.id])?row.values[field.id]:[]))];},
    get links(){return refs().filter(ref=>!ref.embed).map(ref=>ref.label||ref.member);},
    get embeds(){return refs().filter(ref=>ref.embed).map(ref=>ref.label||ref.member);},
    get backlinks(){return typeof backlinks==='function'?backlinks():backlinks??[];}
  };
}
