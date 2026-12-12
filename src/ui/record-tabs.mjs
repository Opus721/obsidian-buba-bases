import {projectStoredView} from '../model/read-view.mjs';
import {getTable,readGraphRow} from '../model/graph.mjs';
import {relatedTabRows} from '../model/record-operations.mjs';
import {Notice} from 'obsidian';
const notify=e=>new Notice(e.message);
export async function renderRelatedRecords({element,io,state,tableId,rowId,tab,owner,openRelated}){
  let mounted=true;owner.register(()=>{mounted=false;});
  const list=element.createDiv({cls:'buba-base-list buba-base-body',attr:{role:'list'}});
  const target=getTable(state.doc,tab.base),title=target.fields.find(f=>f.type==='title');
  const archived=new Set(state.doc.archivedRows);
  let ids=(await relatedTabRows(io,state,tableId,rowId,tab)).filter(id=>!archived.has(tab.base+'/'+id));
  const byId=new Map();
  if(tab.view){
    for(let offset=0;offset<ids.length&&mounted;offset+=40){
      const batch=await Promise.all(ids.slice(offset,offset+40).map(id=>readGraphRow(io,state,tab.base,id)));
      for(const row of batch)byId.set(row.id,row);
    }
    if(!mounted)return;
    const {projected}=await projectStoredView(io,state,target,tab.view,[...byId.values()]);
    if(!mounted)return;
    if(projected.diagnostic){element.createEl('p',{text:projected.diagnostic,attr:{role:'alert'}});return;}
    ids=projected.rows.map(r=>r.id);
  }
  let offset=0;
  async function more(){
    const batch=ids.slice(offset,offset+50);offset+=batch.length;
    const entries=await Promise.all(batch.map(id=>byId.get(id)??readGraphRow(io,state,tab.base,id)));
    if(!mounted)return;
    for(const entry of entries){
      const item=list.createDiv({attr:{role:'listitem'}});
      const name=item.createEl('button',{cls:'buba-base-list-row',text:String(entry.values[title.id]??entry.id)});
      name.onclick=()=>Promise.resolve().then(()=>openRelated(tab.base,entry.id)).catch(notify);
    }
    if(offset<ids.length){const next=list.createEl('button',{text:'Ещё записи'});next.onclick=()=>{next.remove();void more().catch(notify);};}
  }
  await more();if(mounted&&!ids.length)list.createDiv({cls:'buba-base-empty-state',text:'Связанных записей нет'});
}
