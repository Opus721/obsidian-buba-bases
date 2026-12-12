import {movedValue} from './released-views.mjs';
import {movedRelationTargets} from './graph-projection.mjs';

export function portableMoveRequest({files,keys,transitions,localRow,byPath,fieldFor,canWrite,value}){
  const rows=[];
  const rowIds=files.map(file=>{
    const row=localRow(file);
    if(!row||row.locked||row.portablePending)throw Error('Запись недоступна для перемещения');
    const values=Object.create(null),relations=Object.create(null);
    for(const {prop,from,to} of transitions(file)){
      if(!prop||!to||from===to.key)continue;
      const field=fieldFor(prop);
      if(!field||to.fixed||!canWrite(file,prop))throw Error('Группа недоступна для перемещения');
      if(field.type==='relation')
        relations[field.id]=movedRelationTargets(value(row,field.id),{key:from},to);
      else values[field.id]=movedValue(row.values[field.id],field.type,from,to.key,to.sample);
    }
    if(Object.keys(values).length||Object.keys(relations).length)rows.push({rowId:row.id,values,relations});
    return row.id;
  });
  const rankChanges=Array.from(keys??[],([path,rank])=>{
    const row=localRow(byPath(path));
    if(!row)throw Error('Позиция строки больше недоступна');
    return [row.id,rank];
  });
  if(!rankChanges.length&&!rows.length)return;
  return {op:'row.move',rowIds,rankChanges,...(rows.length&&{rows})};
}
