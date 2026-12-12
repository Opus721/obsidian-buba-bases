import {openDocument,readRow,rowIds,formatCompatibility,unmarkedSettings} from './document.mjs';
import {revisionChain} from './lineage.mjs';
import {auditGraph,getTable,listTables,validateGraphDocument} from './graph.mjs';
import {validateFilterTree,validateView} from './table-view.mjs';
import {usesExtendedView} from './view-config.mjs';
import {VIEW_SETTINGS_FEATURE} from './features.mjs';
import {recordSettings} from './record-operations.mjs';
import {validateMembers} from '../storage/check-members.mjs';
import {openZip,readJson} from '../storage/zip-store.mjs';
import {listAssets,verifyAsset} from '../storage/attachment-import.mjs';
import {attachmentImportLimit} from './attachment-limits.mjs';

// A mobile File supplies a bounded read method; the desktop reader also has a native streaming visitor.
export function withVisit(io){
  if(io.visit)return io;
  return {size:()=>io.size(),read:(start,length)=>io.read(start,length),
    async visit(start,length,consume){
      for(let p=0;p<length;p+=65536)await consume(await io.read(start+p,Math.min(65536,length-p)));
    }};
}

export async function validateFormat(input){
  const io=withVisit(input),archive=await openZip(io);
  if(archive.size!==archive.committedSize)throw Error('Незавершённая запись. Сначала восстановите отдельную копию.');
  const doc=await readJson(io,archive,'manifest.json');
  const status=formatCompatibility(doc);
  const header={version:doc.version,documentId:doc.id,head:doc.head,required:doc.required,bytes:archive.size,members:archive.entries.size};
  if(status!=='supported-v1')return {...header,status};
  attachmentImportLimit(doc);
  const state=await openDocument(io);
  if(state.schema.unreadable.length||validateGraphDocument(doc).readOnly||unmarkedSettings(doc))return {...header,status:'unsupported-schema'};
  await validateMembers(io,state);
  const history=await revisionChain(io,state);
  let views=0;
  const assets=await listAssets(io,state),assetIds=new Set(assets.map(a=>a.assetId));
  for(const table of listTables(doc)){
    for(const view of table.views){validateView(table,view);views++;}
    if(table.filterTree)validateFilterTree(table.fields,table.filterTree);
    const {page}=await recordSettings(io,state,table.id);
    for(const tab of page?.tabs??[]){
      if(!tab.view)continue;
      if(usesExtendedView(tab.view)&&!doc.required.includes(VIEW_SETTINGS_FEATURE))return {...header,status:'unsupported-schema'};
      validateView(getTable(doc,tab.base),tab.view);
    }
    if(new Set(table.views.map(v=>v.id)).size!==table.views.length)throw Error('Повторяется идентификатор представления');
    for(const id of rowIds(state,table.id)){
      const row=await readRow(io,state,id,table.id);
      // Legacy raw attachments are opaque. The embedded-files feature defines asset IDs and metadata.
      if(doc.required.includes('embedded-files-v1')){
        for(const field of table.fields.filter(f=>f.type==='files')){
          const refs=row.values[field.id]??[];
          if(!Array.isArray(refs)||refs.some(ref=>!assetIds.has(ref)))throw Error('Повреждена ссылка на вложение записи '+id);
        }
      }
    }
  }
  for(const asset of assets)await verifyAsset(io,state,asset.assetId);
  const graph=await auditGraph(io,state);
  if(!graph.valid)throw Error('Нарушена целостность внутренних связей');
  return {...header,status:'supported-v1',history:history.length-1,tables:graph.tableCount,rows:graph.rowCount,views,
    checkedAssets:assets.length,internalEdges:graph.edgeCount-graph.external.length,externalEdges:graph.external.length};
}
export async function requireCompatibleV1(io){
  const report=await validateFormat(io);
  if(report.status!=='supported-v1')throw Error('Обновите Buba Bases, чтобы открыть эту схему ('+report.status+'). Исходный файл сохранён.');
  return report;
}
