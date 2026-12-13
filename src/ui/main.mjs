import '../../vendor/buba-obsidian/src/platform/ui/tokens.css';
import '../../vendor/buba-obsidian/src/platform/ui/check.css';
import '../../vendor/buba-obsidian/src/platform/ui/buba-modal.css';
import '../../vendor/buba-obsidian/src/platform/color/palette.css';
import '../../vendor/buba-obsidian/src/platform/ui/soft-edge.css';
import {fileIO,matchRevision,saveMobileVersion,saveMobileHandle} from '../storage/mobile-session.mjs';
import {androidVaultSnapshot,saveAndroidVaultEdit} from '../storage/android-vault.mjs';
import {readStage,chooseVaultFile} from './mobile-files.mjs';
import {effectiveView,validateView,projectTable} from '../model/table-view.mjs';
import {projectViewForDisplay} from '../model/view-config.mjs';
import {Plugin,FileView,Platform,Notice} from 'obsidian';
import {openDocument,rowIds,readRow,createDocument,requireInterpretableDocument} from '../model/document.mjs';
import {baseStructureLocked,canChangeBaseLock} from '../model/base-lock.mjs';
import {subitemsForView} from '../model/subitems-settings.mjs';
import {humanActor,openPeopleSettings,registerPeoplePreferences} from './people.mjs';
import {registerExchangeCommands,importCsv,exportCsv} from './exchange.mjs';
import {registerLibrary} from './library.mjs';
import {registerMaintenanceCommands} from './maintenance.mjs';
import {watchAppearance} from './environment.mjs';
import {askName} from './view-settings.mjs';
import {baseColorCss} from '../model/base-settings.mjs';
import {openGraphSettings} from './graph-cell.mjs';
import {createPortableAttachmentHooks} from './attachments.mjs';
import {attachmentCommitMatches,attachmentRefreshBlocked,attachmentRefreshMessage,registerAttachmentOpening,rememberAttachmentOrigin,watchAttachmentCommits} from './attachment-open-desktop.mjs';
import {openRecordPage,registerRecordEditor} from './record-page.mjs';
import {getPeopleOrder,listPeople} from '../model/people.mjs';
import {listTables,getTable,graphValue} from '../model/graph.mjs';
import {rankedRows} from '../model/hierarchy.mjs';
import {fieldValue} from '../model/field-values.mjs';
import {portableRowFile,requiresRowBacklinks} from '../model/row-file.mjs';
import {readRowBacklinks} from '../model/row-backlinks.mjs';
import {clipboardRangeText} from '../model/bulk.mjs';
import {draftScope} from './draft-store.mjs';
import {initAndroidDrafts,retainProfileDraft} from './profile-drafts.mjs';
import {renderUnsavedDrafts,showUnsavedDrafts,openUnsavedDrafts} from './unsaved-drafts.mjs';
import {setLanguage,pickLanguage,currentLanguage} from '../../vendor/buba-obsidian/src/core/i18n/index.ts';
import {obsidianLanguage} from '../../vendor/buba-obsidian/src/platform/locale.ts';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {freeViewName} from '../../vendor/buba-obsidian/src/platform/bases/yaml.ts';
import {createPortableMenus} from './portable-menus.mjs';
import {capturePortableTableOptionPicker,createPortableProjection,createPortableProjectionCache} from './portable-buba-data.mjs';
import {mountReleasedLayout} from './portable-buba-layout.mjs';
import {PortableBubaToolbar} from './portable-buba-toolbar.ts';
import {portableDefaultTemplate} from './portable-buba-templates.mjs';
import {canOpenNativeFilter,mountNativeFilter} from './native-host.mjs';
import {uiText} from './ui-language.mjs';
import './portable-buba-shell.css';
const VIEW='buba-bases-portable';
function usesDesktopFiles(app){
  return Platform.isDesktopApp && !Platform.isMobile && !app.isMobile && !document.body.classList.contains('is-mobile');
}

function openDesktopAttachment(path){
  const {shell}=require('electron');
  if(typeof shell?.openPath!=='function')throw Error(uiText('The default app is unavailable.','Приложение по умолчанию недоступно.'));
  return shell.openPath(path);
}

function showAttachmentRecovery(app,{localPath,error,message}){
  const doc=app.workspace.containerEl.ownerDocument,fragment=doc.createDocumentFragment();
  fragment.createDiv({text:uiText('An external attachment copy is available for recovery.','Сохранена внешняя копия вложения для восстановления.')});
  fragment.createDiv({text:error?.message??message});
  fragment.createEl('code',{cls:'buba-attachment-recovery-path',text:localPath});
  const copy=fragment.createEl('button',{text:uiText('Copy path','Скопировать путь'),type:'button'});
  copy.onclick=event=>{
    event.stopPropagation();
    void doc.defaultView.navigator.clipboard.writeText(localPath).then(()=>{
      copy.setText(uiText('Path copied','Путь скопирован'));
    }).catch(error=>new Notice(error.message));
  };
  new Notice(fragment,0);
}

class PortableView extends FileView{
  origins=new WeakMap();
  constructor(leaf){
    super(leaf);
    this.register(watchAttachmentCommits(this.app,event=>{
      if(!attachmentCommitMatches(this.app,this.io,this.state,event))return;
      this.externalAttachment=event;
      this.showAttachmentRefresh();
      return this.refreshExternalAttachment();
    }));
  }
  attachmentRefreshBlocked(){
    return this.saving||attachmentRefreshBlocked(this.shell?.parent);
  }
  showAttachmentRefresh(){
    const container=this.shell?.status;
    if(!container||!this.externalAttachment||container.querySelector('.buba-attachment-refresh'))return;
    if(!attachmentCommitMatches(this.app,this.io,this.state,this.externalAttachment)){this.externalAttachment=null;return;}
    attachmentRefreshMessage(container,async()=>{
      if(!await this.refreshExternalAttachment()&&this.attachmentRefreshBlocked())
        new Notice(uiText('Finish the current edit before refreshing.','Завершите текущую правку перед обновлением.'));
    });
  }
  async refreshExternalAttachment(){
    if(this.externalAttachmentTask)return this.externalAttachmentTask;
    const io=this.io;
    const task=this.externalAttachmentTask=(async()=>{
      while(this.io===io&&this.externalAttachment){
        const event=this.externalAttachment,state=this.state;
        const canReplace=()=>this.io===io&&this.state===state&&this.externalAttachment===event&&!this.attachmentRefreshBlocked();
        if(!canReplace())return false;
        let rendered;
        try{rendered=await this.draw(canReplace);}
        catch(error){new Notice(error.message);return false;}
        if(this.externalAttachment!==event)continue;
        if(!rendered)return false;
        this.externalAttachment=null;
        this.shell?.status.querySelector('.buba-attachment-refresh')?.remove();
      }
      return this.io===io;
    })();
    try{return await task;}finally{if(this.externalAttachmentTask===task)this.externalAttachmentTask=null;}
  }
  getViewType(){return VIEW;}
  drafts(path,container=this.contentEl){
    const reload=async()=>{
      if(this.file?.path!==path||this.saving)throw Error('Дождитесь сохранения и откройте файл по этому пути');
      await this.onLoadFile(this.file);
    };
    renderUnsavedDrafts({container,app:this.app,path,reload});
  }
  async retain(path,state,operation,error,text){
    if(!path)return;
    const {persisted,added}=await retainProfileDraft(draftScope(this.app),path,{
      head:state.doc.head,operation,text:text??(typeof operation.value==='string'?operation.value:undefined),reason:error.message
    });
    if(this.file?.path===path)this.drafts(path,this.shell?.status??this.contentEl);
    if(added){
      if(persisted)new Notice('Правка не записана в базу. Несохранённые правки доступны в файле «'+path+'».');
      else showUnsavedDrafts({app:this.app,path});
    }
    return {persisted,added};
  }
  getDisplayText(){return this.file?.basename||'Buba Bases';}
  getIcon(){return 'table';}
  async onLoadFile(file){
    const sequence=this.sequence=(this.sequence||0)+1,path=file.path;
    this.contentEl.empty();this.contentEl.addClass('buba-portable-view','buba-base-host');
    await this.release();
    if(sequence!==this.sequence||file.path!==path)return;
    this.openedPath=path;
    if(usesDesktopFiles(this.app)){
      try{
        const {openViewReader}=await import('../storage/desktop-file.cjs');
        const reader=await openViewReader(this.app.vault.adapter.getFullPath(path));
        if(sequence!==this.sequence||file.path!==path){await reader.close();return;}
        this.io=reader;
        await this.draw();
      }catch(error){if(sequence===this.sequence&&file.path===path)this.error(error);}
    }else{
      this.drafts(file.path);
      this.contentEl.createEl('p',{text:uiText(`Choose “${file.name}” from this vault’s folder so Obsidian can read the table in parts.`,`Выберите файл «${file.name}» из папки этого хранилища. Так Obsidian сможет читать таблицу по частям.`)});
      const label=this.contentEl.createEl('label',{text:uiText('Open file for reading ','Открыть файл для чтения ')});
      // Safari may grey out an unregistered UTI if accept filters by our custom extension.
      const picker=label.createEl('input',{attr:{type:'file','aria-label':uiText('Choose '+file.name,'Выбрать '+file.name)}});
      picker.onchange=async()=>{
        const selected=picker.files?.[0];
        if(!selected||sequence!==this.sequence||file.path!==path)return;
        if(selected.name!==file.name){new Notice(uiText('Choose '+file.name,'Выберите '+file.name));return;}
        this.io=fileIO(selected);
        try{await this.draw();if(sequence===this.sequence&&this.pendingRoute?.file===path)await this.followRoute(this.pendingRoute);}
        catch(e){if(sequence===this.sequence&&file.path===path)this.error(e);}
      };
    }
  }
  async onUnloadFile(){this.sequence=(this.sequence||0)+1;await this.release();}
  async onClose(){
    try{await this.onUnloadFile();}finally{
      this.containerEl.removeClasses(['buba-base-own-tab','is-buba-base-title-locked']);
      await super.onClose();
    }
  }
  async onRename(file){
    await super.onRename(file);
    if(this.file===file&&this.openedPath!==file.path)await this.onLoadFile(file);
  }
  async release(){
    const io=this.io,session=this.recordSession;
    this.viewIdentity?.sortDropScope?.pending?.abort();
    this.destroyEditor();
    this.shell?.toolbar?.destroy();
    this.shell=null;
    this.contentEl.removeClass('buba-portable-shell');
    this.portableProjectionCache=null;this.menuContext=null;
    this.io=null;this.openedPath=null;this.state=null;this.mobileMode=null;this.mobileHandle=null;
    this.snapshot=null;this.projection=null;this.recordSession=null;
    this.externalAttachment=null;this.externalAttachmentTask=null;
    session?.abort();
    if(io?.close)await io.close();
  }
  error(err){
    this.viewIdentity?.sortDropScope?.pending?.abort();
    this.destroyEditor();
    this.shell?.toolbar?.destroy();this.shell=null;
    this.contentEl.removeClass('buba-portable-shell');
    this.contentEl.empty();
    this.contentEl.createEl('p',{text:'Buba Bases · '+err.message});
    if(this.file)this.drafts(this.file.path);
  }
  draw(canReplace){
    const io=this.io;
    const read=()=>this.drawContents(io,canReplace);
    return io?.duringRead?io.duringRead(read):read();
  }
  async drawContents(io,canReplace){
    const file=this.file;
    if(this.io!==io||canReplace&&!canReplace())return;
    if(!file||!io)return;
    if(this.openedPath!==file.path)return this.onLoadFile(file);
    const token=this.paint=(this.paint||0)+1;
    const path=file.path,desktop=usesDesktopFiles(this.app);
    const stamp=desktop?await io.stat():null;
    // The selected mobile File is a snapshot. Page navigation can reuse its directory.
    const sameSnapshot=desktop?(await import('../storage/desktop-file.cjs')).sameSnapshot:null;
    const cachedSnapshot=this.snapshot?.io===io&&(!desktop||sameSnapshot(stamp,this.snapshot.stamp));
    const state=cachedSnapshot?this.snapshot.state:await openDocument(io);
    if(desktop){
      if(!sameSnapshot(stamp,await io.stat()))throw Error('Файл изменился во время чтения. Откройте его заново.');
    }
    if(this.io!==io||this.paint!==token||this.file?.path!==path)return;
    requireInterpretableDocument(state);
    this.origins.set(state,{path,stamp});
    if(desktop)rememberAttachmentOrigin(this.app,state,{io,path:this.app.vault.adapter.getFullPath(path),stamp,
      actor:()=>humanActor(this.app,path,io,state)});
    this.snapshot={io,state,stamp};
    if(this.documentPath!==path||this.documentId!==state.doc.id){
      this.viewIdentity?.sortDropScope?.pending?.abort();
      this.documentPath=path;this.documentId=state.doc.id;
      this.tableId=null;this.viewId=null;this.search='';this.searchOpen=false;
      this.selectedRows=null;this.peopleCache=null;this.viewIdentity=null;this.outsideFilterRows=null;
    }
    const tables=listTables(state.doc),table=tables.find(t=>t.id===this.tableId)||tables[0];
    this.tableId=table.id;
    const storedView=table.views.find(v=>v.id===this.viewId)||table.views[0];
    validateView(table,storedView);
    const view=projectViewForDisplay(table,storedView);
    this.viewId=view.id;
    const fields=view.columns.map(id=>table.fields.find(f=>f.id===id));
    if(!canReplace)this.state=state;
    if(this.peopleCache?.head!==state.doc.head){
      const order=await getPeopleOrder(io,state);
      this.peopleCache={head:state.doc.head,order,items:await listPeople(io,state,{archived:true,order})};
    }
    const search=(this.search||'').trim().toLocaleLowerCase(),cacheKey=[table.id,view.id,search].join('|');
    const cached=this.projection?.io===io&&this.projection?.head===state.doc.head&&this.projection?.key===cacheKey?this.projection:null;
    const archived=new Set(state.doc.archivedRows||[]);
    const ranks=await rankedRows(io,state,table.id,rowIds(state,table.id));
    const registered=ranks.ids.filter(id=>!archived.has(table.id+'/'+id));
    const calculated=cached?.calculated||new Map(),backlinks=cached?.backlinks||new Map();
    const fresh=()=>this.io===io&&this.paint===token&&this.file?.path===path;
    const query=effectiveView(table,view);
    const projected=Boolean(search||query.parentField||query.filter?.length||query.filterTree||view.sort?.length||view.sum||view.group||view.subgroup||view.limit||view.type==='board'||Object.keys(view.summaries||{}).length);
    const resolve=(f,row)=>calculated.get(row.id)?.get(f.id);
    const wantsBacklinks=requiresRowBacklinks(table.fields);
    const context=row=>({resolve,file:portableRowFile(table,row,{backlinks:backlinks.get(row.id)})});
    const fieldsById=new Map(table.fields.map(field=>[field.id,field]));
    const value=(row,id)=>{const f=fieldsById.get(id);if(!row||!f)return null;return f.type==='relation'?resolve(f,row):fieldValue(table.fields,row,f,context(row));};
    const derived=table.fields.filter(f=>f.type==='rollup'||f.type==='relation');
    const readRows=async ids=>{
      const result=[];
      for(let offset=0;offset<ids.length&&fresh();offset+=32){
        result.push(...await Promise.all(ids.slice(offset,offset+32).map(async id=>{
          const row=await readRow(io,state,id,table.id);
          if(wantsBacklinks&&!backlinks.has(id))backlinks.set(id,await readRowBacklinks(io,state,table.id,id));
          if(derived.length){
            const computed=new Map();calculated.set(id,computed);
            for(const f of derived){
              const item=await graphValue(io,state,table.id,id,f.id);
              computed.set(f.id,item.kind==='unavailable'?null:item.value??item.values??item.targets??null);
            }
          }
          return row;
        })));
      }
      return result;
    };
    let ids=registered,projection,supportRows,total=registered.length;
    if(projected){
      if(cached){projection=cached.value;supportRows=cached.rows;}
      else{
        const rows=await readRows(registered);if(!fresh())return;
        const visibleText=(v)=>Array.isArray(v)?v.map(visibleText).join(' '):v&&typeof v==='object'?String(v.label??v.value??''):String(v??'');
        const matches=search?rows.filter(row=>fields.some(f=>visibleText(value(row,f.id)).toLocaleLowerCase().includes(search))):rows;
        projection=projectTable(query,matches,table.fields,value,undefined,rows);
        projection.total=view.limit&&projection.rows.length===view.limit
          ?projectTable({...query,limit:0},matches,table.fields,value,undefined,rows).rows.length
          :projection.rows.length;
        supportRows=rows;
        this.projection={io,head:state.doc.head,key:cacheKey,value:projection,calculated,backlinks,rows};
      }
      ids=projection.rows.map(r=>r.id);
      total=projection.total;
    }
    const lazy=!projected&&['table','list'].includes(view.type)&&ids.length>150;
    const rows=projection?.rows??await readRows(lazy?ids.slice(0,64):ids);
    if(!fresh())return;
    const initial=lazy?[...rows,...ids.slice(rows.length).map(id=>({id,values:{},portablePending:true}))]:rows;
    const completeRows=()=>verifiedRead(ids);
    const loadRows=lazy?verifiedRead:null;
    async function verifiedRead(ids){
      const read=async()=>{
        if(!fresh()||desktop&&!sameSnapshot(stamp,await io.stat()))throw Error('Откройте актуальную версию базы');
        const result=await readRows(ids);
        if(!fresh()||desktop&&!sameSnapshot(stamp,await io.stat()))throw Error('База изменилась во время чтения');
        return result;
      };
      return io.duringRead?io.duringRead(read):read();
    }
    return this.mountContents({file,path,io,state,table,view:subitemsForView(table,view),fields,tables,canReplace,
      rows:initial,supportRows:supportRows??initial,value,ids,registered,ranks,total,fresh,loadRows,completeRows,
      diagnostic:projection?.diagnostic});
  }
  destroyEditor(){
    this.editor?.destroy();
    this.editor=null;
  }
  async mountContents(options){
    const {file,path,io,state,table,view,fields,tables,rows,supportRows,value,ids,registered,total,fresh,diagnostic,loadRows,completeRows,canReplace}=options;
    const app=this.app;
    const writableTransport=usesDesktopFiles(app)||Boolean(this.mobileMode);
    const canEditDocument=writableTransport&&!state.readOnly;
    const editable=canEditDocument&&!table.locked;
    const structureEditable=editable&&!baseStructureLocked(state.doc);
    const changeLock=writableTransport&&canChangeBaseLock(state);
    const viewIsCurrent=()=>this.file===file&&file.path===path&&
      this.tableId===table.id&&this.viewId===view.id;
    const active=()=>viewIsCurrent()&&this.state===state&&this.io===io;
    const notify=error=>new Notice(error?.message??String(error));
    const redraw=()=>this.file===file&&file.path===path&&this.io?this.draw():Promise.resolve();
    const apply=async(op,expected=state,selected,text)=>{
      const result=await this.change({tableId:table.id,...op},expected,text);
      if(selected&&this.file===file&&file.path===path)this.viewId=selected;
      await redraw();return result;
    };
    const mutate=(op,selected,text)=>apply(op,state,selected,text);
    const configure=settings=>mutate({op:'view.configure',viewId:view.id,settings});
    const people=this.peopleCache?.head===state.doc.head?this.peopleCache.items:[];
    const actorId=people.length?(await humanActor(app,path,io,state)).id:null;
    const attachment=createPortableAttachmentHooks({app,io,state,table,active:()=>active()||Boolean(canReplace&&fresh()&&canReplace()),
      document:this.contentEl.ownerDocument,editable,change:mutate,
      importFile:(operation,file)=>this.importFile(operation,file,state),
      continueUpload:async(before,result)=>{
        const here=()=>this.file===file&&file.path===path&&this.tableId===table.id&&this.viewId===view.id;
        if(!here()||this.origins.get(before.state)?.path!==path)return null;
        if(!result)await redraw();
        const next=this.state;
        if(!here()||!next||next.readOnly||next.doc.id!==state.doc.id||
            (result&&next.doc.head!==result.head))return null;
        return {io:this.io,state:next,importFile:(operation,file)=>this.importFile(operation,file,next)};
      },
    });
    await attachment.preload(rows);
    if(!fresh()||canReplace&&!canReplace()){attachment.dispose();return;}
    this.state=state;
    const waiting=new Map();
    let waitingTimer,loadErrorReported=false;
    function hydrate(row,redraw){
      if(!loadRows||!row?.portablePending||row.portableError||!active()||waiting.has(row.id))return;
      waiting.set(row.id,row);
      if(waitingTimer)return;
      waitingTimer=setTimeout(async()=>{
        waitingTimer=null;
        const read=new Map(waiting);
        try{
          const loaded=await loadRows([...read.keys()]);
          await attachment.preload(loaded);
          if(!active())return;
          for(const data of loaded)Object.assign(read.get(data.id),data,{portablePending:false});
        }catch(error){
          for(const row of read.values())row.portableError=true;
          if(active()&&!loadErrorReported){notify(error);loadErrorReported=true;}
        }finally{
          for(const id of read.keys())waiting.delete(id);
          redraw();
        }
      },0);
    }
    const projection=createPortableProjection({app,io,state,table,view,rows,supportRows,value,editable,active,mutate,
      path,cache:this.portableProjectionCache??=createPortableProjectionCache(),people,attachment,language:currentLanguage(),
      openRow:(tableId,rowId)=>this.openRecord(tableId,rowId),notify,
      retain:(op,error,text)=>this.retain(path,state,{tableId:table.id,...op},error,text),
      write:(row,field,value,text)=>mutate({op:'cell.set',rowId:row.id,fieldId:field.id,value},undefined,text),
      editProperty:(anchor,prop,done)=>{
        const pop=menus.openProperty(anchor,prop);
        if(!pop){done();return;}
        const onClose=pop.onClose;
        pop.onClose=()=>{onClose?.();done();};
      },
    });
    const canWrite=projection.db.portable.canWrite;
    projection.db.portable.canWrite=(file,prop)=>!projection.rowFor(file)?.portablePending&&canWrite(file,prop);
    if(!this.shell){
      this.contentEl.empty();
      const parent=this.contentEl;
      parent.addClass('buba-portable-shell');
      this.containerEl.addClass('buba-base-own-tab');
      const status=parent.createDiv({cls:'buba-portable-status'});
      const viewport=parent.createDiv({cls:'bases-view buba-portable-layout-host'});
      const layout=viewport.createDiv({cls:'buba-base buba-portable-layout-root'});
      this.shell={parent,status,viewport,layout,toolbar:null};
    }
    const shell=this.shell,el=shell.status;
    el.empty();
    this.drafts(path,el);
    this.showAttachmentRefresh();
    if(!usesDesktopFiles(this.app)&&canChangeBaseLock(state)&&!this.mobileMode){
      const version=el.createEl('button',{text:uiText('Edit in a separate version','Редактировать в отдельной версии')});
      version.onclick=()=>{this.mobileMode='version';void this.draw().catch(e=>this.error(e));};
      if(Platform.isAndroidApp||typeof window.showDirectoryPicker==='function'){
        const direct=el.createEl('button',{text:uiText('Edit original file','Редактировать исходный файл')});
        direct.onclick=async()=>{
          try{
            if(Platform.isAndroidApp){
              if(typeof navigator.locks?.request!=='function')throw Error(uiText('This WebView does not support write locks. Edit in a separate version.','WebView не поддерживает блокировку записи. Выберите сохранение отдельной версии.'));
              const snapshot=await androidVaultSnapshot(this.app.vault,file,path);
              await matchRevision(state,await openDocument(snapshot.io),{allowBaseLockChange:state.doc.locked===true});
              if(this.io!==io||this.state!==state||this.file?.path!==path)return;
              this.mobileMode='android-vault';
              await this.draw();
              return;
            }
            const handle=await chooseVaultFile(this.app,this.file);
            if(handle.name!==this.file.name)throw Error(uiText('Choose '+this.file.name,'Выберите '+this.file.name));
            if(await handle.requestPermission({mode:'readwrite'})!=='granted')throw Error(uiText('Write access was not granted','Доступ на запись не предоставлен'));
            const selected=await handle.getFile(), fresh=await openDocument(fileIO(selected));
            await matchRevision(state,fresh,{allowBaseLockChange:state.doc.locked===true});
            if(this.io!==io||this.state!==state||this.file?.path!==path)return;
            this.mobileMode='handle';this.mobileHandle=handle;
            await this.draw();
          }catch(e){if(e.name!=='AbortError')new Notice(e.message);}
        };
      }
    }
    if(this.mobileMode==='version')el.createEl('p',{text:uiText('Changes will be saved in a new version next to the original database.','Правка сохранится в новой версии рядом с исходной базой.')});
    if(!editable)el.createEl('p',{text:uiText('Read only','Только чтение')});
    if(diagnostic)el.createEl('p',{text:diagnostic,attr:{role:'alert'}});
    if(tables.length>1){
      const select=el.createEl('select',{attr:{'aria-label':uiText('Table in this file','Таблица в файле')}});
      for(const t of tables)select.createEl('option',{text:t.title,attr:{value:t.id}});
      select.value=table.id;
      select.onchange=()=>{
        this.tableId=select.value;this.viewId=null;
        this.search='';this.searchOpen=false;
        void redraw().catch(notify);
      };
    }
    const identityKey=JSON.stringify([path,table.id,view.id]);
    if(this.viewIdentity?.key!==identityKey){
      this.viewIdentity?.sortDropScope?.pending?.abort();
      this.viewIdentity={key:identityKey,folds:new Map(),sortDropScope:{}};
    }
    const instance=this.viewIdentity;
    const previous=this.editor;
    const oldScroll=previous?.instance===instance&&previous.search===this.search
      ?previous.layouts?.getScroll?.()??{left:shell.layout.scrollLeft,top:shell.layout.scrollTop}:null;
    const snapshot={state,instance,io,file,path,table,view,rows,allRows:rows,supportRows:new Map([[table.id,supportRows]]),value,people,actorId,editable,changeLock,
      peopleOrder:this.peopleCache?.head===state.doc.head?this.peopleCache.order:undefined};
    this.menuContext=snapshot;
    const menus=createPortableMenus({
      app,initial:snapshot,tableId:table.id,viewId:view.id,
      load:()=>this.file===file&&file.path===path&&this.menuContext?.instance===instance?this.menuContext:null,
      apply,retain:(op,expected,error,text)=>this.retain(this.origins.get(expected)?.path,expected,{tableId:table.id,...op},error,text),
      filterAnchor:()=>this.shell?.toolbar?.focusFilterAnchor(),
      columnAnchor:prop=>Array.from(shell.layout.querySelectorAll('[data-prop]')).find(element=>element.dataset.prop===prop),
      fitColumns:count=>this.editor?.layouts?.layout?.fitsFrozen?.(count)??true,
      nativeFilter:canOpenNativeFilter(app)?(anchor,expected)=>{
        if(this.file!==file||file.path!==path||this.menuContext?.instance!==instance||this.state!==expected)return;
        this.editor?.openNativeFilter(anchor);
      }:undefined,
    });
    projection.db.portableSettings=menus.db.portableSettings;
    projection.db.view.fieldHost=()=>menus.host;
    this.destroyEditor();
    shell.layout.empty();
    const root=shell.layout;
    root.className='buba-base buba-portable-layout-root';
    projection.db.portable.tableOptionPicker=(anchor,rowFile,prop)=>capturePortableTableOptionPicker({
      anchor,file:rowFile,prop,root,projection,
      currentProjection:()=>{
        const menu=this.menuContext, editor=this.editor;
        if(!viewIsCurrent()||this.shell!==shell||menu?.instance!==instance||editor?.instance!==instance||
            menu.state!==this.state||menu.state.doc.id!==state.doc.id)return null;
        return editor.projection;
      },
    });
    const createRow=async({title,values={},relations={},before,open=true,edit=false,templateId})=>{
      const rowId=crypto.randomUUID();
      const operation={op:'row.add',viewId:view.id,rowId,title,values,relations,
        ...(before!==undefined&&{beforeId:before}),...(templateId!==undefined&&{templateId})};
      const result=await this.change({tableId:table.id,...operation},state);
      if(this.state&&this.file===file&&file.path===path&&this.tableId===table.id){
        this.outsideFilterRows??=new Set();
        this.outsideFilterRows.add(rowId);
      }
      await redraw();
      const latest=this.menuContext;
      const rowFile=this.editor?.projection.fileFor(rowId);
      if(edit&&rowFile&&latest?.instance===instance&&this.file===file&&file.path===path){
        this.editor.layouts?.layout?.editTitleOf?.(rowFile.path);
      }
      if(open&&this.file===file&&file.path===path)
        return this.openRecord(table.id,rowId,{focusTitle:true});
      return result;
    };
    const performRows=async(items,operation)=>{
      let expected=state;
      for(const row of items){
        const result=await apply(operation(row),expected);
        const current=this.menuContext;
        if(this.file!==file||file.path!==path||current?.instance!==instance||current.state.doc.head!==result?.head)
          throw Error('Откройте актуальную версию записи');
        expected=current.state;
      }
    };
    const layouts=mountReleasedLayout(root,projection,{
      ...options,app,editable,structureEditable,active,mutate,configure,redraw,createRow,menus,order:registered,
      hydrate,
      search:this.search,clearSearch:()=>saveSearch(false,''),
      localFolds:instance.folds,outside:this.outsideFilterRows,
      sortDropScope:instance.sortDropScope,
      currentDropLayout:()=>this.file===file&&file.path===path&&this.menuContext?.instance===instance
        ?this.editor?.layouts?.dropContext:null,
      sortDropAnchor:()=>shell.toolbar?.focusSortAnchor(),
      archiveRows:items=>performRows(items,row=>({op:'row.archive',rowId:row.id})),
      duplicateRows:items=>performRows(items,row=>({op:'row.duplicate',rowId:row.id,newId:crypto.randomUUID()})),
      undoMove:head=>{
        const current=this.menuContext;
        if(this.file!==file||file.path!==path||current?.instance!==instance||current.state.doc.id!==state.doc.id||
            current.state.doc.head!==head)return;
        return apply({op:'history.undo'},current.state);
      },
      openRecord:(rowId,mode)=>this.openRecord(table.id,rowId,{mode}),
      rowAddress:row=>'obsidian://buba-bases?'+new URLSearchParams({file:path,document:state.doc.id,table:table.id,view:view.id,row:row.id}),
      retainCreation:title=>this.retain(path,state,{op:'row.add',tableId:table.id,viewId:view.id,rowId:crypto.randomUUID(),title},Error('Редактор закрыт до записи'),title).catch(notify),
      selectionChanged:()=>shell.toolbar?.refresh(),
    });
    if(oldScroll)layouts.setScroll?.(oldScroll);
    const saveSearch=(open,search)=>{
      if(this.searchOpen===open&&this.search===search)return;
      this.searchOpen=open;this.search=search;
      void redraw().catch(notify);
    };
    const viewNames=table.views.map(item=>item.name);
    const action=callback=>(...args)=>Promise.resolve().then(()=>callback(...args)).catch(notify);
    const selectView=id=>{
      if(this.viewId===id)return;
      this.viewId=id;
      void redraw().catch(notify);
    };
    const icon=state.doc.color?(state.doc.icon??'database')+':'+state.doc.color:state.doc.icon;
    const toolbarOptions={
      app,view,views:table.views.map(item=>projectViewForDisplay(table,item)),file,active,viewIsCurrent,instance,revision:state,
      editable:structureEditable,locked:!structureEditable||view.locked===true,
      search:this.search,searchOpen:this.searchOpen,saveSearch,
      count:ids.length,total,menus,selectView,onCreateShown:layouts?.showCreate,
      toolbarDb:{
        baseId:table.id,
        baseName:()=>state.doc.title,baseIcon:()=>icon,baseLocked:()=>!editable,structureLocked:()=>!structureEditable,
        rowRefused:()=>!editable,
        setBaseIcon:value=>{
          const [icon,color]=value?.split(':')??[];
          return mutate({op:'base.configure',settings:{icon:icon??null,color:color??null}});
        },
        setBaseLocked:locked=>mutate({op:'base.setLocked',tableId:'main',locked}),
        lockedNotice:()=>t(state.doc.structureLocked?'structureLockedNotice':'baseLockedNotice'),
        store:{base:()=>table,newer:()=>!!state.hardReadOnly,refusal:(_id,action)=>{
          if(action==='lock-change')return changeLock?null:'legacy-lock';
          if(state.hardReadOnly)return 'newer-format';
          if(!editable)return 'legacy-lock';
          return action!=='row-write'&&state.doc.structureLocked?'structure-lock':null;
        }},
      },
      setBaseLocked:changeLock?action(locked=>mutate({op:'base.setLocked',tableId:'main',locked})):undefined,
      baseColor:baseColorCss(state.doc.color),
      renameBase:name=>mutate({op:'base.configure',settings:{title:name}}),
      setLocked:action(locked=>configure({locked})),
      moveView:action((from,to)=>mutate({op:'view.move',viewId:table.views[from].id,index:to})),
      addView:action((type,label)=>{
        const id=crypto.randomUUID();
        return mutate({op:'view.add',view:{id,name:freeViewName(viewNames,label),type,columns:view.columns}},id);
      }),
      renameView:action(name=>{
        if(table.views.some(other=>other.id!==view.id&&other.name===name))
          throw Error(t('viewNameTaken',{name}));
        return configure({name});
      }),
      duplicateView:action((name=view.name)=>{
        const id=crypto.randomUUID();
        const copy=freeViewName([...viewNames,name],t('viewCopy',{name}));
        return mutate({op:'view.duplicate',viewId:view.id,newId:id,name:copy,...(name!==view.name&&{sourceName:name})},id);
      }),
      deleteView:action(()=>{
        const next=table.views.find(item=>item.id!==view.id);
        if(next)return mutate({op:'view.remove',viewId:view.id},next.id);
      }),
      selection:layouts.selection,
      newRow:action(async template=>{
        if(!active()||!editable)return;
        const chosen=template===undefined?await portableDefaultTemplate(io,state,table.id):template;
        if(!active())throw Error('Откройте актуальную версию базы');
        return layouts.ctx.newRow({},{template:chosen});
      }),
      openTemplates:(anchor,newRow)=>menus.openTemplates(anchor,newRow),
      exportCsv:()=>exportCsv(app,this),
      results:{
        canWrite:()=>structureEditable&&view.locked!==true,total:()=>total,limit:()=>view.limit??0,actions:[],
        setLimit:limit=>configure({limit}),
        copy:action(async()=>{
          const result=await completeRows();
          if(!active()||!fresh())throw Error('Вид изменился. Откройте результат ещё раз.');
          await shell.parent.win.navigator.clipboard.writeText(clipboardRangeText(result.map(row=>fields.map(field=>value(row,field.id)))));
        }),
      },
      actions:[
        {icon:'file-down',label:t('exportCsv'),run:action(()=>exportCsv(app,this))},
        ...(editable?[
          {icon:'file-spreadsheet',label:t('csvImport'),run:()=>importCsv(app,this)},
          {icon:'folder-plus',label:'Добавить таблицу',run:()=>askName(app,'Название таблицы','Таблица',async title=>{
            const id=crypto.randomUUID();
            await this.change({op:'table.add',tableId:id,title},state);
            if(this.file===file&&file.path===path){this.tableId=id;this.viewId=null;await redraw();}
          })},
          {icon:'users',label:'Участники',run:action(()=>openPeopleSettings({app,path,state,io,change:mutate,isCurrent:active}))},
          {icon:'git-fork',label:'Связи и сводки',run:()=>openGraphSettings({app,state,io,tableId:table.id,viewId:view.id,change:mutate})},
        ]:[]),
      ],
    };
    shell.toolbar??=new PortableBubaToolbar(shell.parent,shell.viewport,toolbarOptions);
    shell.toolbar.refresh(toolbarOptions);
    let nativeFilter;
    const openNativeFilter=anchor=>{
      if(!active()||!structureEditable||view.locked===true)return;
      try{
        nativeFilter??=mountNativeFilter({app,table,view,active,container:shell.toolbar.bar,change:mutate,
          retain:(operation,error,text)=>this.retain(path,state,operation,error,text)});
        nativeFilter.open(anchor);
      }catch(error){notify(error);}
    };
    this.editor={projection,layouts,openNativeFilter,instance,search:this.search,destroy(){
      clearTimeout(waitingTimer);
      layouts.destroy();nativeFilter?.close();attachment.dispose();
    }};
    return true;
  }
  async followRoute(opts){
    if(!this.state){this.pendingRoute=opts;return;}
    this.pendingRoute=null;
    if(opts.document&&opts.document!==this.state.doc.id)throw Error('Документ по ссылке изменился');
    const table=getTable(this.state.doc,opts.table??'main');
    if(opts.view&&!table.views.some(v=>v.id===opts.view))throw Error('Вид по ссылке не найден');
    this.tableId=table.id;this.viewId=opts.view??table.views[0]?.id;
    await this.draw();
    if(opts.row)await this.openRecord(table.id,opts.row);
  }
  async openRecord(tableId,id,{mode,focusTitle=false}={}){
    const sourcePath=this.file.path,documentId=this.state.doc.id;
    this.recordSession??=new AbortController();
    const {signal}=this.recordSession;
    const load=async()=>{
      if(this.file?.path!==sourcePath||this.state?.doc.id!==documentId)throw Error('Откройте запись из текущей версии');
      const io=this.io,state=this.state;
      const isCurrent=()=>!signal.aborted&&this.io===io&&this.state===state&&this.file?.path===sourcePath;
      return {state,io,sourcePath,isCurrent,row:await readRow(io,state,id,tableId)};
    };
    const data=await load();
    const recordTable=getTable(data.state.doc,tableId);
    const editable=(usesDesktopFiles(this.app)||!!this.mobileMode)&&!data.state.readOnly&&!recordTable.locked;
    const openedView=recordTable.views.find(view=>view.id===this.viewId);
    const orderedRows=()=>{
      if(signal.aborted||this.file?.path!==sourcePath||this.state?.doc.id!==documentId||
          this.tableId!==tableId||this.viewId!==openedView?.id)return [];
      const projection=this.editor?.projection;
      const visible=this.editor?.layouts?.layout?.order?.();
      const rows=visible&&projection?visible.map(path=>projection.rowFor(projection.fileByPath(path))):this.menuContext?.rows??[];
      return rows.filter(row=>row&&!row.portablePending).map(row=>row.id);
    };
    return openRecordPage({...data,app:this.app,plugin:this.app.plugins.getPlugin('buba-portable-bases'),origin:this.leaf,mode:mode??openedView?.openRowsIn,focusTitle,tableId,editable,signal,desktopPath:usesDesktopFiles(this.app)?this.app.vault.adapter.getFullPath(sourcePath):null,
      importFile:(request,file,state)=>this.importFile(request,file,state),
      directAttachments:this.mobileMode==='android-vault',
      viewId:this.tableId===tableId?this.viewId:undefined,
      retain:(operation,state,error,text)=>this.retain(sourcePath,state,{tableId,...operation},error,text),
      openRelated:(targetTableId,targetRowId)=>this.openRecord(targetTableId,targetRowId),
      ...(orderedRows().includes(id)?{
        neighbors:()=>{
          const order=orderedRows(),at=order.indexOf(id);
          return at<0?{prev:null,next:null}:{prev:order[at-1]??null,next:order[at+1]??null};
        },
        openNeighbor:(rowId,openMode)=>orderedRows().includes(rowId)?this.openRecord(tableId,rowId,{mode:openMode}):null
      }:{}),
      change:(op,state,text)=>this.change(op,state,text),reload:async()=>{await this.draw();return load();},
      reloadAttachment:async()=>await this.refreshExternalAttachment()?load():null,
    });
  }
  async importFile(request,file,state){
    const source=this.origins.get(state);
    if(!source||this.file?.path!==source.path||this.state!==state||this.saving)throw Error('Дождитесь сохранения или обновите базу');
    const actor=await humanActor(this.app,source.path,this.io,state);
    if(this.file?.path!==source.path||this.state!==state||this.saving)throw Error('Дождитесь сохранения или обновите базу');
    request={...request,actor};
    this.saving=true;
    try{
      if(usesDesktopFiles(this.app)){
        const {importDesktopAttachment}=await import('../storage/desktop-attachments.mjs');
        const result=await importDesktopAttachment(this.app.vault.adapter.getFullPath(source.path),request,file,{expectedSnapshot:source.stamp});
        await this.draw();return result;
      }
      if(this.mobileMode==='android-vault')return await this.appendAndroidEdit(state,request,file);
      if(!this.mobileMode)throw Error('Включите редактирование');
      const {importMobileAttachment}=await import('../storage/mobile-attachments.mjs');
      const sequence=this.sequence,io=this.io;
      const result=await importMobileAttachment({adapter:this.app.vault.adapter,sourcePath:source.path,state,request,source:file,
        selectSnapshot:(path,phase)=>readStage(this.app,path,phase)});
      new Notice(uiText('Saved version: '+result.path,'Сохранена версия: '+result.path));
      await this.showMobileSave(result.path,{sequence,io,path:source.path});
      return result;
    }finally{this.saving=false;}
  }
  async appendAndroidEdit(state,request,attachment){
    const {file,io,sequence}=this,path=this.origins.get(state)?.path;
    const active=()=>this.io===io&&this.sequence===sequence&&this.file===file&&file.path===path;
    const result=await saveAndroidVaultEdit({vault:this.app.vault,file,path,state,request,attachment,active,
      scope:draftScope(this.app),locks:navigator.locks});
    if(active()){
      this.io=result.io;
      this.snapshot=null;
      await this.draw().catch(error=>this.error(error));
    }
    return {head:result.head,revision:result.revision,asset:result.asset};
  }
  async showMobileSave(target,{sequence,io,path}){
    const current=()=>this.sequence===sequence&&this.io===io&&this.file?.path===path&&this.leaf.view===this;
    if(!current())return;
    const vault=this.app.vault;
    const file=vault.getFileByPath(target)??await new Promise(resolve=>{
      let timeout;
      const finish=file=>{clearTimeout(timeout);vault.offref(event);resolve(file);};
      const event=vault.on('create',file=>{if(file.path===target)finish(vault.getFileByPath(target));});
      timeout=setTimeout(()=>finish(vault.getFileByPath(target)),1500);
    });
    if(!file||!current())return;
    try{await this.leaf.openFile(file,{active:false});}catch(error){new Notice(error.message);}
  }
  async change(operation,state,text){
    const origin=this.origins.get(state),path=origin?.path;
    try{
      if(!origin||this.file?.path!==path||this.state!==state||this.saving)
        throw Error('Дождитесь сохранения или откройте актуальную версию базы');
      const actor=operation.op==='comment.import'?{}:{actor:await humanActor(this.app,path,this.io,state)};
      if(this.file?.path!==path||this.state!==state||this.saving)
        throw Error('Дождитесь сохранения или откройте актуальную версию базы');
      const request={...operation,...actor,operationId:crypto.randomUUID(),documentId:state.doc.id,expectedHead:state.doc.head};
      if(usesDesktopFiles(this.app)){
        const {applyRequest}=await import('../storage/desktop-session.mjs');
        return await applyRequest(this.app.vault.adapter.getFullPath(path),request,{expectedSnapshot:origin.stamp});
      }
      const io=this.io,sequence=this.sequence;
      this.saving=true;
      try{
        if(this.mobileMode==='android-vault')return await this.appendAndroidEdit(state,request);
        if(this.mobileMode==='handle'){
          let result;
          try{result=await saveMobileHandle(this.mobileHandle,state,request);}
          catch(error){
            if(this.io===io){
              this.mobileMode=null;this.mobileHandle=null;
              if(this.file?.path===path)await this.onLoadFile(this.file);
            }
            throw error;
          }
          if(this.io===io){this.io=fileIO(result.file);this.snapshot=null;}
          new Notice(uiText('Change saved and verified','Правка сохранена и проверена'));return result;
        }
        if(this.mobileMode!=='version')throw Error(uiText('Choose how to save changes','Выберите способ сохранения'));
        const result=await saveMobileVersion({adapter:this.app.vault.adapter,sourcePath:path,state,request,
          selectSnapshot:(path,phase)=>readStage(this.app,path,phase)});
        this.lastMobileSave=result;
        new Notice(uiText('Saved version: '+result.path,'Сохранена версия: '+result.path));
        await this.showMobileSave(result.path,{sequence,io,path});
        return result;
      }finally{this.saving=false;}
    }catch(error){
      await this.retain(path,state,operation,error,text);
      throw error;
    }
  }
}
export default class BubaBases extends Plugin{
  async onload(){
    setLanguage(pickLanguage(obsidianLanguage()));
    if(Platform.isAndroidApp)await initAndroidDrafts(draftScope(this.app));
    watchAppearance(this);
    registerAttachmentOpening(this,{openPath:usesDesktopFiles(this.app)?openDesktopAttachment:undefined,
      notify:message=>new Notice(message),showRecovery:event=>showAttachmentRecovery(this.app,event)});
    registerPeoplePreferences(this);
    registerMaintenanceCommands(this);
    registerLibrary(this);
    registerExchangeCommands(this);
    registerRecordEditor(this);
    this.registerView(VIEW,leaf=>new PortableView(leaf));
    this.registerExtensions(['bubabase'],VIEW);
    this.addCommand({id:'unsaved-drafts',name:uiText('Unsaved edits','Несохранённые правки'),callback:()=>openUnsavedDrafts(this.app)});
    {
      const commands=[
        ['backup',uiText('Create backup','Создать резервную копию'),uiText('backup','копия')],
        ['recover',uiText('Recover to a separate file','Восстановить в отдельный файл'),uiText('recovered','восстановлено')]
      ];
      for(const [id,title,label] of commands){
        this.addCommand({id,name:title,checkCallback:checking=>{
          const file=this.app.workspace.getActiveFile();
          if(file?.extension!=='bubabase'&&!(id==='recover'&&file?.extension==='buba-stage'&&!usesDesktopFiles(this.app)))return false;
          if(!checking)this.copyDocument(file,label,id==='backup').catch(e=>new Notice(e.message));
          return true;
        }});
      }
    }
    this.addCommand({id:'create',name:uiText('Create portable database','Создать переносимую базу'),callback:async()=>{
      try{
        const existing=new Set(this.app.vault.getFiles().map(f=>f.path.toLowerCase()));
        const defaultName=uiText('New database','Новая база');
        let index=1;let name=defaultName;
        while(existing.has((name+'.bubabase').toLowerCase()))name=defaultName+' '+(++index);
        const bytes=createDocument(name,undefined,currentLanguage());
        const file=await this.app.vault.createBinary(name+'.bubabase',bytes.buffer);
        await this.app.workspace.getLeaf(true).openFile(file);
      }catch(e){new Notice(e.message);}
    }});
  }
  async copyDocument(file,label,backup){
    if(!usesDesktopFiles(this.app)){
      const {copyMobileCommitted}=await import('../storage/mobile-recovery.mjs');
      const result=await copyMobileCommitted({adapter:this.app.vault.adapter,sourcePath:file.path,backup,
        selectSnapshot:(path,phase)=>readStage(this.app,path,phase)});
      new Notice(uiText('Saved file '+result.path,'Сохранён файл '+result.path));
      return result;
    }
    const {copyCommitted}=await import('../storage/recover-file.mjs');
    const adapter=this.app.vault.adapter;
    const suffix=new Date().toISOString().replace(/[:.]/g,'-');
    const target=file.path.slice(0,-'.bubabase'.length)+' ('+label+' '+suffix+').bubabase';
    await copyCommitted(adapter.getFullPath(file.path),adapter.getFullPath(target),{backup});
    new Notice(uiText('Saved file '+target,'Сохранён файл '+target));
  }

}
