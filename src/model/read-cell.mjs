import {getTable,graphValue} from './graph.mjs';
import {fieldValue} from './field-values.mjs';
import {portableRowFile} from './row-file.mjs';
import {readRowBacklinks} from './row-backlinks.mjs';

// A synchronous formula asks for asynchronous graph dependencies one at a time.
// Only dependencies touched by an evaluated branch incur archive reads.
class PendingGraphField extends Error{
  constructor(field){super(field.id);this.field=field;}
}
const pendingBacklinks=Symbol('Pending backlinks');
function asValue(result){
  switch(result.kind){
    case 'none':return null;
    case 'number':case 'date':return result.value;
    case 'list':return result.values;
    case 'links':return result.targets;
    default:throw Error('Unavailable relation target');
  }
}
export async function readCellValue(io,state,tableId,row,fieldId){
  const table=getTable(state.doc,tableId),field=table.fields.find(f=>f.id===fieldId);
  if(!field)throw Error('Unknown field '+fieldId);
  if(field.type==='relation'||field.type==='rollup')return asValue(await graphValue(io,state,tableId,row.id,fieldId));
  let backlinks;
  const file=portableRowFile(table,row,{backlinks:()=>{
    if(backlinks===undefined)throw pendingBacklinks;
    return backlinks;
  }});
  const known=new Map();
  const resolve=dependency=>{
    if(!known.has(dependency.id))throw new PendingGraphField(dependency);
    return known.get(dependency.id);
  };
  for(;;){
    try{return fieldValue(table.fields,row,field,{file,resolve});}
    catch(error){
      if(error===pendingBacklinks){backlinks=await readRowBacklinks(io,state,tableId,row.id);continue;}
      if(!(error instanceof PendingGraphField))throw error;
      const key=error.field.id;
      known.set(key,asValue(await graphValue(io,state,tableId,row.id,key)));
    }
  }
}
