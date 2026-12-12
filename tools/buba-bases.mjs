import {readFile} from 'node:fs/promises';
import {resolve,extname} from 'node:path';
import {DesktopFile} from '../src/storage/desktop-file.cjs';
import {createFile,applyRequest} from '../src/storage/desktop-session.mjs';
import {openDocument,rowIds,requireInterpretableDocument} from '../src/model/document.mjs';
import {listTables,getTable,graphRowIds,readGraphRow,graphValue,auditGraph,graphDependencies} from '../src/model/graph.mjs';
import {runExchange,publishNewFile} from '../src/storage/portable-exchange-commands.mjs';
import {createPresetDocument} from '../src/model/base-presets.mjs';
import {listReminders,dueReminders} from '../src/model/reminders.mjs';
import {listPeople,readPerson} from '../src/model/people.mjs';
import {runMaintenance} from '../src/storage/desktop-maintenance.mjs';
import {previewFieldLifecycle,readFieldHistory} from '../src/model/field-lifecycle.mjs';
import {FIELD_TYPES} from '../src/model/buba-fields.mjs';
import {filterOpsOf} from '../src/model/released-views.mjs';
import {rollupFnsFor} from '../src/model/released-rollup.mjs';
import {readCellValue} from '../src/model/read-cell.mjs';
import {recordSettings,templateList,getTemplate,dueTemplateWork,readDiscussion} from '../src/model/record-operations.mjs';
import {readView} from '../src/model/read-view.mjs';
import {runAttachmentCommand} from '../src/storage/desktop-attachments.mjs';
import {readJson} from '../src/storage/zip-store.mjs';
import {searchRows} from '../src/model/search-rows.mjs';
import {VIEW_LAYOUTS} from '../src/model/view-config.mjs';
import {agentHelp} from './agent-help.mjs';

async function main(){
  const [command,file,...args]=process.argv.slice(2);
  if((command==='--help'||command==='help')&&file===undefined)return agentHelp;
  if(!file||extname(file).toLowerCase()!=='.bubabase')throw Error('Supply a .bubabase file');
  const path=resolve(file);
  if(['backup','recover'].includes(command)&&args.length===1){
    const target=resolve(args[0]);
    if(extname(target).toLowerCase()!=='.bubabase')throw Error('Supply a new .bubabase target');
    const {copyCommitted}=await import('../src/storage/recover-file.mjs');
    return await copyCommitted(path,target,{backup:command==='backup'});
  }
  if(['validate-format','upgrade-copy'].includes(command))return runMaintenance(command,path,args);
  if(['export-csv','plan-csv','import-csv','export-exchange','plan-exchange','import-exchange'].includes(command))return runExchange(command,path,args);
  if(command==='create-preset'&&args.length===2){
    await publishNewFile(path,createPresetDocument(args[1],args[0]),true);return {created:true,preset:args[0]};
  }
  if(command==='create'&&args.length===1){await createFile(path,args[0]);return {created:true};}
  if((command==='apply'||command==='plan'||command==='field-impact')&&args.length===1){
    const req=JSON.parse(await readFile(args[0],'utf8'));
    const fieldOps=['field.convert','field.archive','field.restore','field.remove'];
    if(command==='field-impact'||command==='plan'&&fieldOps.includes(req.op)){
      const reader=await DesktopFile.open(path);
      let impact;
      try{impact=await previewFieldLifecycle(reader,requireInterpretableDocument(await openDocument(reader)),req);}finally{await reader.close();}
      if(command==='field-impact'||!impact.allowed)return {dryRun:true,impact};
      return {...await applyRequest(path,req,{dryRun:true}),impact};
    }
    return applyRequest(path,req,{dryRun:command==='plan'});
  }
  if(['plan-attachment','import-attachment','list-assets','asset-uses','export-asset','clean-without-asset'].includes(command))return runAttachmentCommand(command,path,args);
  const io=await DesktopFile.open(path);
  try{
    const state=await openDocument(io);
    if(command==='inspect'&&!args.length)return state.opaque?
      {document:state.doc,readOnly:true,status:state.opaque}:
      {document:state.doc,rowIds:rowIds(state),readOnly:state.readOnly};
    requireInterpretableDocument(state);
    if(command==='attachments'&&!args.length){
      const {listAttachments}=await import('../src/storage/attachment-export.mjs');
      return listAttachments(state);
    }
    if(command==='extract'&&args.length===2){
      const {exportAttachment}=await import('../src/storage/attachment-export.mjs');
      return await exportAttachment(io,state,args[0],resolve(args[1]));
    }
    if(command==='reminders'&&(!args.length||args.length===1&&args[0]==='all'))return await listReminders(io,state,{includeDisabled:args[0]==='all'});
    if(command==='due-reminders'&&args.length===1)return await dueReminders(io,state,args[0]);
    if(command==='people'&&(!args.length||args.length===1&&args[0]==='all'))return await listPeople(io,state,{archived:args[0]==='all'});
    if(command==='person'&&args.length===1){
      const person=await readPerson(io,state,args[0]);if(!person)throw Error('Unknown participant');return person;
    }
    if(command==='capabilities'&&args.length<=1){
      const table=getTable(state.doc,args[0]);
      return {documentVersion:state.doc.version,readOnly:state.readOnly,fieldTypes:FIELD_TYPES,views:VIEW_LAYOUTS,fields:table.fields.map(f=>({id:f.id,type:f.type,filters:filterOpsOf(f),rollups:['relation','rollup','formula'].includes(f.type)?['count']:rollupFnsFor(f.type,f.prop)}))};
    }
    if(command==='field-history'&&(args.length===1||args.length===2||args.length===3))return await readFieldHistory(io,state,args[1]??'main',args[0],args[2]);
    if(command==='tables'&&!args.length)return listTables(state.doc).map(t=>({id:t.id,title:t.title}));
    if(command==='schema'&&args.length<=1)return getTable(state.doc,args[0]);
    if(command==='rows'&&args.length<=1)return graphRowIds(state,args[0]);
    if(command==='search'&&[1,2,4].includes(args.length))return await searchRows(io,state,...args);
    if(command==='cell'&&(args.length===2||args.length===3)){
      const [rowId,fieldId,tableId='main']=args;
      const row=await readGraphRow(io,state,tableId,rowId);
      return {rowId,fieldId,tableId,value:await readCellValue(io,state,tableId,row,fieldId)};
    }
    if(command==='view'&&(args.length===1||args.length===2)){
      const [viewId,tableId='main']=args;
      return await readView(io,state,tableId,viewId);
    }
    if(command==='graph-value'&&(args.length===2||args.length===3))return await graphValue(io,state,args[2]??'main',args[0],args[1]);
    if(command==='audit-graph'&&!args.length)return await auditGraph(io,state);
    if(command==='dependencies'&&!args.length)return await graphDependencies(io,state);
    if(command==='record-settings'&&args.length<=1)return await recordSettings(io,state,args[0]);
    if(command==='templates'&&args.length<=1)return await templateList(io,state,args[0]);
    if(command==='template'&&(args.length===1||args.length===2))return await getTemplate(io,state,args[0],args[1]);
    if(command==='due'&&(args.length===1||args.length===2))return await dueTemplateWork(io,state,args[0],args[1]);
    if(['discussion','discussion-all'].includes(command)&&(args.length===1||args.length===2)){
      await readGraphRow(io,state,args[1]??'main',args[0]);
      return await readDiscussion(io,state,args[0],args[1],{includeDeleted:command==='discussion-all'});
    }
    if(command==='row'&&(args.length===1||args.length===2))return await readGraphRow(io,state,args[1]??'main',args[0]);
    if(command==='history'&&!args.length){
      const events=[];
      for(const name of state.archive.entries.keys())if(name.startsWith('history/'))events.push(await readJson(io,state.archive,name));
      return events.sort((a,b)=>a.revision-b.revision);
    }
    throw Error('Unknown command or invalid arguments. See docs/CLI.md.');
  }finally{await io.close();}
}
main().then(result=>console.log(JSON.stringify(result))).catch(error=>{console.error(JSON.stringify({error:error.message}));process.exitCode=1;});
