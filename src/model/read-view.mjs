import {getTable,graphRowIds,readGraphRow} from './graph.mjs';
import {effectiveView,projectTable,groupsFor} from './table-view.mjs';
import {readCellValue} from './read-cell.mjs';
import {prepareRawFilters} from './raw-filter.mjs';
import {rankedRows} from './hierarchy.mjs';

export async function projectStoredView(io,state,table,view,rows,columns=[]){
  view=effectiveView(table,view);
  const values=new Map(),required=new Set(columns);
  for(const key of [view.sum,view.group,view.subgroup,...Object.keys(view.summaries??{}),...(view.sort??[]).map(s=>s.field),...(view.filter??[]).map(s=>s.field)])if(key)required.add(key);
  const conditions=node=>{if(!node)return;if(node.kind==='group')node.items.forEach(conditions);else if(node.kind==='rule')required.add(node.prop);};
  conditions(view.filterTree);
  let rawDependencies=new Set();
  try{rawDependencies=prepareRawFilters(view.filterTree,table.fields).dependencies;}catch{/* Projection returns the raw source diagnostic. */}
  const ordinary=new Set(required);
  for(const id of rawDependencies)required.add(id);
  for(const row of rows){
    const cells=new Map();
    for(const fieldId of required){
      try{cells.set(fieldId,await readCellValue(io,state,table.id,row,fieldId));}
      catch(error){if(ordinary.has(fieldId))throw error;cells.set(fieldId,error);}
    }
    values.set(row.id,cells);
  }
  const read=(row,id)=>{const value=values.get(row.id).get(id);if(value instanceof Error)throw value;return value;};
  return {view,read,projected:projectTable(view,rows,table.fields,read)};
}

export async function readView(io,state,tableId,viewId){
  const table=getTable(state.doc,tableId),stored=table.views.find(v=>v.id===viewId);
  if(!stored)throw Error('Unknown view');
  const archived=new Set(state.doc.archivedRows??[]),rows=[];
  const {ids}=await rankedRows(io,state,tableId,graphRowIds(state,tableId));
  for(const id of ids)if(!archived.has(tableId+'/'+id))rows.push(await readGraphRow(io,state,tableId,id));
  const {view,read,projected}=await projectStoredView(io,state,table,stored,rows,stored.columns);
  const group=(list,fieldId)=>groupsFor(list,table.fields.find(f=>f.id===fieldId),view.groupPrefs?.[fieldId]??{},read);
  const groups=view.group?group(projected.rows,view.group).map(g=>({key:g.key,rowIds:g.items.map(r=>r.id),collapsed:g.collapsed,
    ...(view.subgroup?{subgroups:group(g.items,view.subgroup).map(s=>({key:s.key,rowIds:s.items.map(r=>r.id)}))}:{})})):undefined;
  const rowsOut=projected.rows.map(r=>({id:r.id,values:Object.fromEntries(view.columns.map(id=>[id,read(r,id)])),
    ...(projected.subitems?{childRowIds:(projected.subitems.children.get(r.id)??[]).map(child=>child.id)}:{})}));
  return {viewId,tableId,columns:view.columns,rows:rowsOut,groups,sum:projected.sum,summaries:projected.summaries,...(projected.diagnostic?{diagnostic:projected.diagnostic}:{})};
}
