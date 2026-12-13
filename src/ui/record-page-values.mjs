import {Notice} from 'obsidian';
import {editValue,renderValue} from '../../vendor/buba-obsidian/src/platform/bases/ui/cells.ts';
import {pickAndUpload} from '../../vendor/buba-obsidian/src/platform/bases/ui/files.ts';
import {renderPinnedValue} from '../../vendor/buba-obsidian/src/bases/pinned-value.ts';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {currentLanguage} from '../../vendor/buba-obsidian/src/core/i18n/index.ts';
import {getTable,graphValue} from '../model/graph.mjs';
import {fieldValue} from '../model/field-values.mjs';
import {listPeople} from '../model/people.mjs';
import {portableRowFile,requiresRowBacklinks} from '../model/row-file.mjs';
import {readRowBacklinks} from '../model/row-backlinks.mjs';
import {createPortableAttachmentHooks} from './attachments.mjs';
import {openRelationPicker} from '../../vendor/buba-obsidian/src/platform/bases/ui/relation-picker.ts';
import {createPortableProjection} from './portable-buba-data.mjs';
import {recordOptionAnchor} from './record-option-order.ts';

export async function createRecordValues(session,snapshot=session){
  const {app,sourcePath,document}=session,{io,state,row}=snapshot;
  const table=getTable(state.doc,session.tableId);
  const editable=session.editable(snapshot);
  const view=table.views.find(view=>view.id===session.options.viewId)??table.views[0];
  let preparing=true;
  const active=()=>session.isOpen()&&(preparing||session.state===state);
  const mutate=(operation,_selected,text)=>session.write(operation,{base:state,text});
  const writeAttachment=(operation,file)=>session.importFile(operation,file);
  const attachment=createPortableAttachmentHooks({app,io,state,table,document,editable,active,change:mutate,importFile:writeAttachment,
    suspendInlineMedia:()=>session.body?.suspendMedia(),
    continueUpload:(before,result)=>{
      if(!session.editable()||session.state.doc.head!==(result?.head??before.state.doc.head))return null;
      return {io:session.io,state:session.state,importFile:writeAttachment};
    }});
  const fields=new Map(table.fields.map(field=>[field.id,field]));
  const results=new Map(),failures=new Map();
  const derived=table.fields.filter(field=>['relation','rollup'].includes(field.type)&&!field.portableArchive);
  const people=table.fields.some(field=>field.people)?listPeople(io,state,{archived:true}):[];
  const backlinks=requiresRowBacklinks(table.fields)?readRowBacklinks(io,state,table.id,row.id):undefined;
  try{
    const [members,links]=await Promise.all([people,backlinks,attachment.preload([row]),...derived.map(async field=>{
      try{
        const item=await graphValue(io,state,table.id,row.id,field.id);
        results.set(field.id,item.kind==='unavailable'?null:item.value??item.values??item.targets??null);
      }catch(error){failures.set(field.id,error);}
    })]);
    const projection=createPortableProjection({app,io,state,table,view,rows:[row],path:sourcePath,
      cache:session.projectionCache,people:members,attachment,active,mutate,editable,language:currentLanguage(),
      retain:(operation,error,text)=>session.retain(operation,state,error,text),notify:message=>new Notice(message),
      openRow:session.options.openRelated,
      value:(record,id)=>{
        if(failures.has(id))throw failures.get(id);
        const field=fields.get(id);
        if(field.type==='relation')return results.get(id);
        return fieldValue(table.fields,record,field,{file:portableRowFile(table,record,{backlinks:links}),resolve:source=>results.get(source.id)});
      },
      editProperty:(anchor,prop,done)=>{
        const field=projection.props.fieldFor(prop);
        if(field)session.editField(anchor,field.id);
        done?.();
      },
    });
    // The record page's synthetic note handle and property IDs are local to this exact page.
    const recordStatusAddress=(anchor,file,prop)=>{
      const field=projection.props.fieldFor(prop);
      const rowPath=session.file?.path;
      if(!active()||!session.structureEditable()||!rowPath||anchor.ownerDocument!==session.document||
        file!==projection.fileFor(row.id)||field?.type!=='status'||!projection.db.portable.canWrite(file,prop))return null;
      const page=anchor.closest('.buba-base, .buba-base-page');
      if(!page?.classList.contains('buba-base-page')||page.dataset.rowPath!==rowPath||
        anchor.closest('[data-prop]')?.dataset.prop!==field.id)return null;
      return {fieldId:field.id,rowPath};
    };
    projection.db.portable.recordStatusAddress=recordStatusAddress;
    projection.db.portable.openStatusProperty=(anchor,prop,options)=>{
      if(anchor.isConnected&&recordStatusAddress(anchor,projection.fileFor(row.id),prop))
        return session.fieldMenus().openProperty(anchor,prop,options);
    };
    projection.db.portable.recordOptionPicker=(anchor,file,prop)=>{
      const field=projection.props.fieldFor(prop);
      const rowPath=session.file?.path;
      if(!active()||!rowPath||file!==projection.fileFor(row.id)||
        !['select','multi','status'].includes(field?.type)||field.people)return null;
      const locate=recordOptionAnchor(anchor,session.document,rowPath,field.id);
      if(!locate)return null;
      return {current:()=>{
        if(!session.isOpen()||!session.values||session.file?.path!==rowPath)return null;
        const anchor=locate();
        if(!anchor)return null;
        const next=pageValueContext(session,field.id);
        if(!next.prop)return null;
        const live=next.db.schema(next.prop);
        if(live.id!==field.id||live.type!==field.type||live.people||!next.db.portable.canWrite(next.file,next.prop))return null;
        return {...next,anchor};
      }};
    };
    projection.db.portable.openRecordOptionProperty=(anchor,prop,options)=>{
      const binding=projection.db.portable.recordOptionPicker(anchor,projection.fileFor(row.id),prop);
      const current=binding?.current();
      return current&&session.structureEditable()?session.fieldMenus().openProperty(current.anchor,current.prop,options):null;
    };
    preparing=false;
    return {projection,people:members,dispose:()=>attachment.dispose()};
  }catch(error){attachment.dispose();throw error;}
}

export function pageValueContext(session,id){
  const {projection}=session.values;
  return {db:projection.db,file:projection.fileFor(session.rowId),prop:projection.props.propFor(id)};
}

export function paintRecordValue(session,cell,id,repaint){
  const {db,file,prop}=pageValueContext(session,id);
  const heading=cell.hasClass('buba-base-page-hvalue');
  const {pinnedTagDisplay,pinnedLayout,labels}=session.layout;
  const pinLabels=pinnedLayout==='row'&&labels;
  const open=(anchor,path)=>openRecordValue(session,cell,id,anchor,repaint,path);
  const pinned=heading&&renderPinnedValue(db,cell,file,prop,open,pinLabels,pinnedTagDisplay==='individual');
  if(!pinned&&!renderValue(db,cell,file,prop,{page:true,openRelation:open,openValue:open})){
    cell.createSpan({cls:'buba-base-empty',text:heading&&!pinLabels?db.displayName(prop):t('empty')});
  }
}

export function bindRecordValue(session,cell,id,zone,repaint){
  const {db,file,prop}=pageValueContext(session,id);
  const field=db.schema(prop),canEdit=db.portable.canWrite(file,prop);
  const settings=['formula','rollup'].includes(field.type)&&session.structureEditable();
  if(!canEdit&&!settings&&field.type!=='files')return;
  cell.addClass('is-editable');zone.addClass('is-editable');
  const control=cell.querySelector('input,button,a[href],[role="button"],[role="link"],[data-buba-open]');
  cell.setAttrs({role:control?'group':'button',tabindex:'0','aria-label':db.displayName(prop),'aria-keyshortcuts':'Enter Space'});
  zone.onclick=event=>{
    const control=event.target.closest?.('button,a[href],input,textarea,select,[role="button"],[role="link"],[data-buba-open]');
    if(control&&control!==cell&&zone.contains(control))return;
    openRecordValue(session,cell,id,cell,repaint);
  };
  cell.onkeydown=event=>{
    if(event.target!==cell||!['Enter',' '].includes(event.key))return;
    event.preventDefault();event.stopPropagation();openRecordValue(session,cell,id,cell,repaint);
  };
  if(canEdit&&field.type==='files'){
    zone.ondragover=event=>{
      if(!Array.from(event.dataTransfer?.types??[]).includes('Files'))return;
      event.preventDefault();event.stopPropagation();
    };
    zone.ondrop=event=>{
      const files=Array.from(event.dataTransfer?.files??[]);if(!files.length)return;
      event.preventDefault();event.stopPropagation();
      const latest=pageValueContext(session,id);
      void Promise.resolve(latest.db.portable.uploadAttachments(latest.file,latest.prop,files)).catch(error=>new Notice(error.message));
    };
  }
}

function openRecordValue(session,cell,id,anchor,repaint,revealPath){
  if(!cell.isConnected||cell.hasClass('is-editing'))return;
  const {db,file,prop}=pageValueContext(session,id);
  const type=db.schema(prop).type,editable=db.portable.canWrite(file,prop);
  if(type==='checkbox'){
    if(editable)cell.querySelector('input[type="checkbox"]')?.click();
    return;
  }
  if(type==='relation'){
    openRelationPicker(db,anchor,file,prop,repaint,undefined,revealPath);
    return;
  }
  if(type==='files'&&cell.hasClass('can-add-file')&&editable){pickAndUpload(db,file,prop);return;}
  const redraw=()=>{if(cell.isConnected&&session.isOpen())repaint();};
  if(editable||type==='files'||(['formula','rollup'].includes(type)&&session.structureEditable())){
    editValue(db,anchor,file,prop,redraw,redraw);
  }
}
