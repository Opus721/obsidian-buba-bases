import {getTable,graphRowIds,readGraphRow} from './graph.mjs';

const PAGE_SIZE=50;
const MAX_SCAN=1000;
const normalize=value=>value.normalize('NFC').toLowerCase();

export async function searchRows(io,state,query,tableId='main',offset,head){
  query=query?.trim();
  if(!query||query.length>200)throw Error('Supply a search query of 1 to 200 characters');
  if(offset!==undefined&&(!/^(0|[1-9]\d*)$/.test(offset)||!Number.isSafeInteger(Number(offset))||!head)){
    throw Error('Supply a valid search offset and the previous page head');
  }
  if(head!==undefined&&head!==state.doc.head)throw Error('Search revision changed; restart without an offset');
  const table=getTable(state.doc,tableId),ids=graphRowIds(state,tableId);
  const titleId=table.fields.find(field=>field.type==='title')?.id;
  const archived=new Set(state.doc.archivedRows??[]);
  const needle=normalize(query),matches=[];
  let index=Number(offset??0);
  if(index>ids.length)throw Error('Search offset exceeds the number of rows');
  const end=Math.min(index+MAX_SCAN,ids.length);
  while(index<end&&matches.length<PAGE_SIZE){
    const rowId=ids[index++];
    if(archived.has(tableId+'/'+rowId))continue;
    const row=await readGraphRow(io,state,tableId,rowId);
    const title=String(row.values[titleId]??rowId);
    if(normalize(title).includes(needle)||normalize(rowId).includes(needle))matches.push({rowId,title});
  }
  return {tableId,head:state.doc.head,matches,nextOffset:index<ids.length?index:null};
}
