import {readJson} from '../storage/zip-store.mjs';
import {readGraphRow,graphRowIds} from './graph.mjs';
import {nest,rankOf,byRank,placeRows} from './released-views.mjs';
import {PASTE_ROWS_MAX} from './released-bulk.mjs';
const key=tableId=>'structure/'+tableId+'/ranks.json';
export async function rankedRows(io,state,tableId,ids){
  const path=key(tableId);
  if(!state.archive.entries.has(path))return {ids,ranks:{}};
  const ranks=await readJson(io,state.archive,path);
  return {ids:[...byRank(ids.filter(id=>Object.hasOwn(ranks,id)),id=>rankOf(ranks[id],id),id=>id),...ids.filter(id=>!Object.hasOwn(ranks,id))],ranks};
}
export function completeRanks(ids,previous){
  return ids.some(id=>!Object.hasOwn(previous,id))?
    Object.fromEntries(ids.map((id,index)=>[id,'a'+String(index+1).padStart(9,'0')+'a'])):{...previous};
}
export async function positionNewRow(io,state,tableId,rowId,beforeId,edits){
  const order=await rankedRows(io,state,tableId,graphRowIds(state,tableId));
  const at=beforeId===null?order.ids.length:order.ids.indexOf(beforeId);
  if(at<0)throw Error('Invalid position');
  const ids=[...order.ids,rowId],ranks=completeRanks(ids,order.ranks);
  const changes=placeRows(ids.map(id=>({path:id,key:rankOf(ranks[id],id)})),[rowId],at);
  for(const [id,rank] of changes)ranks[id]=rank;
  edits.set(key(tableId),ranks);
}
export async function reorderRows(ctx){
  const {request,tableId,io,state,table,edits}=ctx;
  if(request.op!=='row.move')return false;
  const order=await rankedRows(io,state,tableId,graphRowIds(state,tableId));
  const ids=new Set(order.ids),moved=new Set(Array.isArray(request.rowIds)?request.rowIds:[]);
  if(!moved.size||moved.size!==request.rowIds.length||[...moved].some(id=>!ids.has(id)))throw Error('Unknown or repeated row');
  if(request.rankChanges!==undefined){
    // The released drag planner calculates exact ranks in the target group, including mixed-group selection.
    // Preserve the rank plan in the same revision as row values, and keep all uncarried rows in their prior order.
    if(request.beforeId!==undefined||!Array.isArray(request.rankChanges)||request.rankChanges.length>ids.size||
       !request.rankChanges.length&&!request.rows?.length)throw Error('Invalid row rank plan');
    if(request.rows?.length>PASTE_ROWS_MAX)throw Error('Expected 1–500 rows');
    const archived=new Set(state.doc.archivedRows??[]),changes=new Map();
    const available=id=>ids.has(id)&&!archived.has(tableId+'/'+id);
    if([...moved].some(id=>!available(id)))throw Error('Archived row cannot be moved');
    for(const delta of request.rankChanges){
      if(!Array.isArray(delta)||delta.length!==2)throw Error('Invalid row rank plan');
      const [id,rank]=delta;
      if(!available(id)||changes.has(id)||typeof rank!=='string'||rankOf(rank,null)!==rank)
        throw Error('Invalid row rank plan');
      changes.set(id,rank);
    }
    for(const id of new Set([...moved,...changes.keys()]))
      if((await readGraphRow(io,state,tableId,id)).locked)throw Error('Row locked');
    if(!changes.size)return true;
    const ranks=completeRanks(order.ids,order.ranks);
    let precedingId,precedingRank;
    for(const id of order.ids){
      if(moved.has(id))continue;
      const rank=changes.get(id)??rankOf(ranks[id],id);
      if(precedingId!==undefined&&(precedingRank>rank||precedingRank===rank&&precedingId>id))
        throw Error('Row rank plan would reorder other rows');
      precedingId=id;
      precedingRank=rank;
    }
    for(const [id,rank] of changes)ranks[id]=rank;
    edits.set(key(tableId),ranks);
    return true;
  }
  const at=request.beforeId==null?order.ids.length:order.ids.indexOf(request.beforeId);
  if(at<0||moved.has(request.beforeId)||table.locked)throw Error('Invalid position');
  // Initialise from the current visible file order. Generated row IDs are independent of creation order.
  const ranks=completeRanks(order.ids,order.ranks);
  const changes=placeRows(order.ids.map(id=>({path:id,key:rankOf(ranks[id],id)})),request.rowIds,at);
  for(const [id,rank] of changes){if((await readGraphRow(io,state,tableId,id)).locked)throw Error('Row locked');ranks[id]=rank;}
  edits.set(key(tableId),ranks);return true;
}
export async function validateParentField(io,state,table,fieldId){
  const field=table.fields.find(f=>f.id===fieldId);
  if(!field||field.type!=='relation'||field.reverseOf||field.target!==table.id||field.limit!=='one')throw Error('Выберите одиночную связь с этой же таблицей');
  const ids=graphRowIds(state,table.id),parent=new Map(),visited=new Set();
  for(const id of ids){
    const refs=(await readGraphRow(io,state,table.id,id)).values[fieldId]??[];
    if(!Array.isArray(refs)||refs.length>1||refs.some(r=>r.kind!=='internal'||r.tableId!==table.id))throw Error('Invalid parent reference');
    parent.set(id,refs[0]?.rowId);
  }
  for(const id of ids){
    const path=new Set();let cur=id;
    while(cur&&!visited.has(cur)){
      if(!parent.has(cur)||path.has(cur))throw Error('Цикл или отсутствующий родитель');
      path.add(cur);cur=parent.get(cur);
    }
    for(const step of path)visited.add(step);
  }
}
export function nestedRows(rows,view){
  const hidden=new Set(view.collapsedRows??[]);
  return nest(rows,r=>r.id,r=>r.values[view.parentField]?.[0]?.rowId??null,id=>!hidden.has(id));
}

export const BOARD_SUBITEMS_FEATURE='portable-board-subitems-v1';
export function boardSubitems(view,selected,active){
  const {parentField,boardSubItems:mode}=view;
  if(view.type!=='board'||!parentField||!mode||mode==='off')return null;
  const byId=new Map(active.map(row=>[row.id,row]));
  const parents=new Map(),children=new Map();
  for(const row of active){
    const ref=row.values[parentField]?.[0];
    const parent=ref?.kind==='internal'?byId.get(ref.rowId):null;
    if(!parent||parent===row)continue;
    parents.set(row.id,parent);
    if(!children.has(parent.id))children.set(parent.id,[]);
    children.get(parent.id).push(row);
  }
  const include=mode==='card'?'parents':view.boardSubItemsInclude??'parents';
  const rows=include==='all'?selected:selected.filter(row=>parents.has(row.id)===(include==='subs'));
  return {mode,include,rows,parents,children};
}
