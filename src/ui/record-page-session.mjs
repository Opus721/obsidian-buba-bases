import {Modal,Notice} from 'obsidian';
import {getTable,listTables} from '../model/graph.mjs';
import {baseStructureLocked} from '../model/base-lock.mjs';
import {revisionChain} from '../model/lineage.mjs';
import {readJson} from '../storage/zip-store.mjs';
import {attachmentByMember} from '../storage/attachment-import.mjs';
import {recordSettings,placeRecordFields,readDiscussion,templateList,getTemplate,dueTemplateWork} from '../model/record-operations.mjs';
import {createCommentAttachmentHooks} from './attachments.mjs';
import {humanActor} from './people.mjs';
import {openReminderDialog} from './record-extras.mjs';
import {templateDialog,templateSnapshot} from './template-dialog.mjs';
import {RecordPageBody} from './record-page-body.mjs';
import {renderRelatedRecords} from './record-tabs.mjs';
import {flushRecordBodyBeforeClose,placeRecordModal} from './record-frame.mjs';
import {createPortableMenus} from './portable-menus.mjs';
import {createPortableProjectionCache,createPortableProperties} from './portable-buba-data.mjs';
import {listFileAlias} from './portable-file-properties.mjs';
import {bindRecordValue,createRecordValues,pageValueContext,paintRecordValue} from './record-page-values.mjs';

const uuid=()=>crypto.randomUUID();
const notify=error=>new Notice(error?.message??String(error));
const closedError=()=>Error('Запись закрыта или доступна только для чтения');
const staleError=()=>Error('Файл изменился. Откройте текущий файл перед новой правкой.');

async function includesRevision({io,state},head,revision){
  const doc=state.doc,offset=doc.revision-revision;
  if(offset<0)return false;
  if(offset===0)return doc.head===head;
  if(offset===1)return doc.parent===head;
  return (await revisionChain(io,state))[offset]===head;
}

function askName(app,document,title,value,accept){
  const modal=placeRecordModal(new Modal(app),document);modal.setTitle(title);
  const form=modal.contentEl.createEl('form');
  const input=form.createEl('input',{value,attr:{'aria-label':title,required:'true'}});
  const button=form.createEl('button',{text:'Сохранить',type:'submit'});
  form.onsubmit=async event=>{
    event.preventDefault();button.disabled=true;
    try{await accept(input.value.trim());modal.close();}catch(error){notify(error);}finally{button.disabled=false;}
  };
  modal.open();input.select();
}

export class RecordPageSession{
  pageListeners=new Set();
  discussionListeners=new Set();
  assetNames=new Map();
  projectionCache=createPortableProjectionCache();
  templateFrames=new Set();
  closed=false;

  constructor(options){
    const {app,state,row,io,sourcePath,signal,desktopPath,document,isCurrent}=options;
    Object.assign(this,{options,app,state,row,io,sourcePath,signal,desktopPath,document,isCurrent});
    this.tableId=options.tableId??'main';this.documentId=state.doc.id;this.rowId=row.id;
    this.key=JSON.stringify([app.vault.getName(),app.vault.adapter.getBasePath?.()??'',sourcePath,this.documentId,this.tableId]);
    this.media=createCommentAttachmentHooks({app,tableId:this.tableId,rowId:this.rowId,
      current:()=>({...this.current(),editable:this.editable()}),importFile:(request,file)=>this.importFile(request,file)});
    this.db=this.pageHost();
  }

  get table(){return getTable(this.state.doc,this.tableId);}

  isOpen(){return !this.closed&&!this.signal?.aborted&&!this.moved;}

  writeAccess({state}=this){return this.isOpen()&&this.options.editable&&!state.readOnly&&!getTable(state.doc,this.tableId).locked;}

  structureEditable(){return this.writeAccess()&&!baseStructureLocked(this.state.doc);}

  editable(snapshot=this){return this.writeAccess(snapshot)&&!snapshot.row.locked;}

  current(){
    const {state,io,row,sourcePath,signal,desktopPath,tableId,document,isCurrent}=this;
    return {state,io,row,sourcePath,signal,desktopPath,tableId,document,isCurrent};
  }

  properties(){
    return this.table.fields.filter(field=>field.type!=='title'&&!field.portableArchive&&!listFileAlias(field)).map(field=>field.id);
  }

  titleField(){return this.table.fields.find(field=>field.type==='title');}

  title(){return String(this.row.values[this.titleField().id]??'');}

  async initialize(snapshot=this,canInstall=()=>true){
    const {io,state,row,isCurrent}=snapshot,{tableId,rowId}=this;
    const ready=()=>this.isOpen()&&(isCurrent?.()??true)&&canInstall();
    if(!ready())return false;
    const [settings,templates,messages,author]=await Promise.all([
      recordSettings(io,state,tableId),templateList(io,state,tableId),readDiscussion(io,state,rowId,tableId),
      this.editable(snapshot)?(this.options.author??humanActor(this.app,this.sourcePath,io,state)):null
    ]);
    const layout=placeRecordFields(settings.page,getTable(state.doc,tableId).fields).layout;
    const names=new Map();
    for(const path of new Set(messages.flatMap(message=>message.files??[]))){
      if(state.archive.entries.has(path))names.set(path,(await attachmentByMember(io,state,path)).name);
    }
    const values=await createRecordValues(this,snapshot);
    if(!ready()){values.dispose();return false;}
    this.values?.dispose();
    Object.assign(this,{io,state,row,isCurrent,settings,layout,templates,messages,author,assetNames:names,values});
    return true;
  }

  async reload(){
    const next=await this.options.reload();
    if(next?.sourcePath!==this.sourcePath||next?.state?.doc.id!==this.documentId||next?.row?.id!==this.rowId)throw staleError();
    return next;
  }

  async sync(commit){
    const before=this.state;
    const active=()=>this.isOpen()&&this.state===before;
    const head=commit?.head??commit?.currentHead??before.doc.head;
    const revision=commit?.revision??before.doc.revision;
    // A concurrent render can supersede the draw used by reload before it publishes a snapshot.
    for(let attempt=0;attempt<2&&active();attempt++){
      const next=await this.reload();
      if(!active())return;
      if(!next.isCurrent()||!await includesRevision(next,head,revision))continue;
      if(!await this.initialize(next,active))continue;
      if(this.isOpen())this.updatePage();
      return;
    }
    if(active())throw staleError();
  }

  async refreshAttachment(canReplace){
    const previous=this.state,next=await this.options.reloadAttachment?.();
    if(!next||next.state===previous)return false;
    if(next.sourcePath!==this.sourcePath||next.state.doc.id!==this.documentId||next.row.id!==this.rowId)throw staleError();
    const canInstall=()=>this.state===previous&&canReplace();
    if(!canInstall()||!await this.initialize(next,canInstall))return false;
    this.updatePage();
    return true;
  }

  updatePage(){
    for(const listener of this.pageListeners)listener();
    for(const listener of this.discussionListeners)listener([this.file.path]);
    this.body?.draw();
  }

  retain(operation,state,error,text){
    return this.options.retain({tableId:this.tableId,...operation},state,error,text);
  }

  async write(operation,{base=this.state,text,structure=false}={}){
    const request={tableId:this.tableId,...operation};
    const error=!(structure?this.structureEditable():this.editable())?closedError():
      base!==this.state?staleError():this.pending?Error('Дождитесь окончания предыдущей записи'):null;
    if(error){await this.retain(request,base,error,text);throw error;}
    this.pending=(async()=>{
      const result=await this.options.change(request,base,text);
      if(result?.path&&result.path!==this.sourcePath){
        this.moved=result.path;this.close();return result;
      }
      try{await this.sync(result);}
      catch(error){
        if(this.isOpen()){
          if(!result?.head)throw error;
          notify('Правка сохранена. Откройте запись заново, чтобы увидеть текущую версию.');
        }
      }
      return result;
    })();
    try{return await this.pending;}finally{this.pending=null;}
  }

  async importFile(request,file){
    if(!this.editable()||this.pending)throw closedError();
    if(request.documentId!==this.documentId||request.expectedHead!==this.state.doc.head)throw staleError();
    this.pending=(async()=>{
      const result=await this.options.importFile(request,file,this.state);
      if(result?.path&&result.path!==this.sourcePath){
        this.moved=result.path;
        throw Error('Вложение сохранено в '+result.path+'. Черновик остался в этой записи.');
      }
      await this.sync();
      if(result?.head!==this.state.doc.head)throw staleError();
      this.assetNames.set('attachments/'+request.assetId,file.name);
      return result;
    })();
    try{return await this.pending;}finally{this.pending=null;}
  }

  attachFiles(files,base){
    if(!this.editable()||base!==this.state)return Promise.reject(staleError());
    const modal=placeRecordModal(new Modal(this.app),this.document);modal.setTitle('Сохранить вложения в базе?');
    modal.contentEl.createEl('p',{text:'Файлы будут сохранены в базе сразу после подтверждения.'});
    return new Promise((resolve,reject)=>{
      let accepted=false;
      modal.onClose=()=>{if(!accepted)resolve([]);};
      modal.contentEl.createEl('button',{text:'Сохранить файлы'}).onclick=()=>{
        accepted=true;modal.close();
        if(!this.editable()||base!==this.state){reject(staleError());return;}
        this.media.attachCommentFiles(files).then(resolve,reject);
      };
      modal.contentEl.createEl('button',{text:'Отмена'}).onclick=()=>modal.close();
      modal.open();
    });
  }

  subscribe(list,listener){list.add(listener);return ()=>list.delete(listener);}

  threadsHost(revealQuote){
    const {author,app,options,rowId}=this;
    const editable=Boolean(author&&this.editable());
    const mutate=async(op,commentId,fields={},base=this.state)=>{
      const request={op,commentId,rowId,author,at:new Date().toISOString(),...fields};
      await this.write(request,{base,text:fields.text});
      return this.messages.find(message=>message.id===commentId)??{id:commentId};
    };
    return {plugin:options.plugin,path:()=>this.file.path,readonly:!editable,revealQuote,
      quoteText:()=>this.body?.quoteText()??this.row.body,revision:()=>this.state,
      owns:comment=>Boolean(author&&comment.author?.id===author.id&&comment.author?.kind===author.kind),viewerId:author?.id,
      attach:editable&&options.importFile?(files,base)=>this.attachFiles(files,base):undefined,
      attachmentName:path=>this.assetNames.get(path),
      pickExisting:editable?async()=>{
        const path=await this.media.pickCommentFile();
        if(path)this.assetNames.set(path,(await attachmentByMember(this.io,this.state,path)).name);
        return path;
      }:undefined,
      openFile:path=>this.media.openCommentFile(path).catch(notify),
      saveFile:path=>this.media.openCommentFile(path,{save:true}).catch(notify),
      attachmentInfo:path=>{
        const entry=this.state.archive.entries.get(path);
        return entry?{path,stat:{size:entry.length??entry.size}}:null;
      },
      storage:{get:()=>({comments:this.messages}),onChange:fn=>this.subscribe(this.discussionListeners,fn),
        ...(editable?{
          addComment:(_path,text,_by,extra={})=>mutate('comment.add',uuid(),{text,files:extra.files??[],quote:extra.quote,threadId:extra.thread},extra.revision),
          editComment:(_path,id,text,revision)=>mutate('comment.edit',id,{text},revision),
          removeComment:(_path,id)=>mutate('comment.remove',id),
          restoreComment:(_path,comment)=>mutate('comment.restore',comment.id),
          setCommentDone:(_path,id,done)=>mutate('comment.resolve',id,{done}),
          reactToComment:(_path,id,emoji,on)=>mutate('comment.react',id,{emoji,on})
        }:{})}
    };
  }

  retainDiscussionDrafts(threads){
    for(const draft of threads.drafts.values()){
      if(draft.saving||draft.text===draft.initial&&!draft.files.length)continue;
      const target=draft.target?.()??{};
      const operation={...target,op:target.commentId?'comment.edit':'comment.add',rowId:this.rowId,
        files:[...draft.files],text:draft.text};
      void this.retain(operation,draft.revisionState??this.state,Error('Комментарий не отправлен перед закрытием записи'),draft.text);
    }
  }

  timeline(){
    return {
      items:async()=>{
        const {io,state,rowId,tableId}=this,items=[];
        for(const name of state.archive.entries.keys()){
          if(!name.startsWith('history/')||!name.endsWith('.json'))continue;
          const item=await readJson(io,state.archive,name),request=item.request;
          if(request?.rowId!==rowId||(request.tableId??'main')!==tableId||request.op.startsWith('comment.'))continue;
          items.push({at:Date.parse(request.at)||0,item});
        }
        return items;
      },
      draw:(parent,item)=>{
        const line=parent.createDiv({cls:'buba-base-timeline-line'});
        line.createSpan({text:'#'+item.revision+' · '+item.request.op});
        if(item.actor?.name)line.createSpan({text:' · '+item.actor.name});
      },
      more:count=>'Изменений: '+count,
      onChange:fn=>this.subscribe(this.discussionListeners,fn)
    };
  }

  makeBody(){
    const body=new RecordPageBody({app:this.app,keyScope:this.keyScope,file:this.file,current:()=>({...this.current(),editable:this.editable()}),editable:()=>this.editable(),
      commit:async (value,previous,base)=>{
        const operation={op:'body.set',rowId:this.rowId,value};
        if(this.row.body!==previous){const error=staleError();await this.retain(operation,base,error,value);throw error;}
        const result=await this.write(operation,{base,text:value});
        return result?.head===this.state.doc.head?this.state:null;
      },
      retain:(value,base,error)=>this.retain({op:'body.set',rowId:this.rowId,value},base,error,value),
      pickFile:()=>this.editable()?this.media.pickCommentFile():null,
      appendFile:(this.desktopPath||this.options.directAttachments)&&this.options.importFile?async(file,base)=>{
        if(base!==this.state)throw staleError();
        const [member]=await this.media.attachCommentFiles([file]);
        return {member,state:this.state};
      }:undefined
    });
    this.body=body;return body;
  }

  fieldMenus(){
    const {app,tableId}=this,viewId=this.options.viewId;
    const load=()=>this.isOpen()?{...this.current(),instance:this,viewId,editable:this.writeAccess(),
      actorId:this.author?.id,rows:[this.row],people:this.values.people}:null;
    return createPortableMenus({app,tableId,viewId,initial:load(),load,standalone:true,
      apply:(operation,base)=>this.write(operation,{base,structure:true}),
      retain:(operation,base,error)=>this.retain(operation,base,error)
    });
  }

  editField(anchor,id,focusName=false){
    if(!this.structureEditable()||!anchor?.isConnected)return;
    const prop=createPortableProperties(this.table).propFor(id);
    if(prop)this.fieldMenus().openProperty(anchor,prop,{focusName});
  }

  addPageProperty(anchor,group,place){
    if(!this.structureEditable()||!anchor.isConnected)return;
    this.fieldMenus().openAddProperty(anchor,group?'group':'page',(_prop,field)=>{
      if(this.isOpen()&&group)place(field.id);
    });
  }

  pageActions(){
    if(!this.editable())return [];
    const actions=this.body?.attachmentActions()??[];
    const {app,io,rowId,table,row,templates,settings}=this;
    const write=(operation,text)=>this.write(operation,{text});
    actions.push(
      {icon:'bell',label:'Напоминания',run:()=>openReminderDialog({app,...this.current(),rowId,change:write})},
      {icon:'copy',label:'Дублировать запись',run:()=>write({op:'row.duplicate',rowId,newId:uuid()})}
    );
    if(this.structureEditable())actions.push({icon:'save',label:'Сохранить запись как шаблон',run:()=>askName(app,this.document,'Название шаблона','Шаблон',name=>
      this.write({op:'template.add',templateId:uuid(),name,...templateSnapshot(table,row)},{structure:true}))});
    if(templates.some(template=>template.schedule))actions.push({icon:'calendar',label:'Создать ожидающие записи по расписанию',run:async()=>{
      const local=new Date(),now=new Date(local.getTime()-local.getTimezoneOffset()*60000).toISOString().slice(0,16);
      const due=await dueTemplateWork(io,this.state,now,this.tableId);
      if(!due.length){new Notice('Сейчас нет ожидающих записей');return;}
      for(const operation of due){await write(operation);if(this.moved)return;}
    }});
    for(const template of templates){
      if(this.structureEditable())actions.push(
        {icon:'layout-template',label:'Настроить шаблон «'+template.name+'»',run:()=>templateDialog({app,document:this.document,template,settings,write,
          fromRecord:()=>templateSnapshot(this.table,this.row),editBody:item=>this.editTemplateText(item)})},
        {icon:'star',label:(template.id===settings.defaultTemplate?'Снять шаблон по умолчанию «':'По умолчанию «')+template.name+'»',run:()=>
          this.write({op:'template.default',templateId:template.id===settings.defaultTemplate?null:template.id},{structure:true})}
      );
      actions.push({icon:'file-plus-2',label:'Создать из шаблона «'+template.name+'»',run:()=>askName(app,this.document,'Название записи',template.name,title=>
        write({op:'row.add',rowId:uuid(),templateId:template.id,title}))});
    }
    actions.push({icon:'archive',label:'Архивировать запись',divider:true,run:async()=>{
      await write({op:'row.archive',rowId});this.close();
    }});
    return actions;
  }

  async editTemplateText(template){
    if(!this.structureEditable())return;
    const {app,document,signal}=this;
    const modal=placeRecordModal(new Modal(app),document);
    modal.setTitle(template.name);modal.containerEl.addClass('buba-portable-record','buba-portable-view');
    const file=Object.assign(Object.create(Object.getPrototypeOf(this.file)),this.file,{
      path:'buba-template/'+uuid()+'.md',basename:template.name
    });
    let templateBody=template.body;
    const operation=body=>({op:'template.configure',templateId:template.id,settings:{body}});
    const body=new RecordPageBody({app,file,current:()=>({...this.current(),row:{body:templateBody},editable:this.structureEditable()}),
      editable:()=>this.structureEditable(),
      retain:(text,base,error)=>this.retain(operation(text),base,error,text),
      commit:async(value,previous,base)=>{
        if((await getTemplate(this.io,this.state,template.id,this.tableId)).body!==previous){
          const error=staleError();await this.retain(operation(value),base,error,value);throw error;
        }
        const result=await this.write(operation(value),{base,text:value,structure:true});
        templateBody=value;
        return result?.head===this.state.doc.head?this.state:null;
      }
    });
    const close=flushRecordBodyBeforeClose(modal,body,notify);
    this.templateFrames.add(close);
    modal.onClose=()=>{this.templateFrames.delete(close);signal?.removeEventListener('abort',close);body.unload();};
    signal?.addEventListener('abort',close,{once:true});
    modal.open();body.load();body.mount(modal.contentEl);
    await body.edit();
  }

  pageHost(){
    const store={
      base:id=>{const table=listTables(this.state.doc).find(item=>item.id===id);return table?{...table,history:true}:null;},
      baseFile:()=>this.app.vault.getFileByPath(this.sourcePath),
      baseName:id=>listTables(this.state.doc).find(table=>table.id===id)?.title??id,
      fields:id=>(listTables(this.state.doc).find(table=>table.id===id)?.fields??[])
        .map(field=>({...field,prop:'note.'+field.id}))
    };
    const byId=id=>this.table.fields.find(field=>field.id===id);
    return {store,baseId:this.tableId,tabScope:this.key,
      pageLayout:()=>this.layout,baseName:()=>this.table.title,baseIcon:()=>this.tableId==='main'?this.state.doc.icon:this.table.icon,
      structureLocked:()=>!this.structureEditable(),structureRefused:()=>!this.structureEditable(),
      baseLocked:()=>!this.editable(),rowRefused:()=>!this.editable(),rowIcons:()=>true,rowIcon:()=>this.row.icon,
      setRowIcon:(_file,icon)=>this.write({op:'row.configure',rowId:this.rowId,settings:{icon:icon||null}}),
      title:()=>this.title(),titleLabel:()=>this.titleField().label,titleLocked:()=>!this.editable()||Boolean(this.titleField().locked),
      revision:()=>this.state,write:(_file,_prop,value,base)=>this.write({op:'cell.set',rowId:this.rowId,fieldId:this.titleField().id,value},{base,text:value}),
      isUserProp:id=>Boolean(byId(id)),displayName:id=>byId(id)?.label??id,schema:id=>byId(id)??{type:'text'},
      setPageLayout:({labels,...settings})=>this.write({op:'page.configure',settings},{structure:true}),
      onPageChange:fn=>this.subscribe(this.pageListeners,fn),onDiscussionChange:fn=>this.subscribe(this.discussionListeners,fn),
      paintDiscussionCount:(button,label)=>{
        const count=this.messages.filter(message=>!message.thread).length;
        const mark=button.querySelector('.buba-base-page-btn-count')??button.createSpan({cls:'buba-base-page-btn-count'});
        mark.setText(count?'('+count+')':'');button.setAttr('aria-label',count?label+' ('+count+')':label);
      },
      bindPropertyLabel:(label,id,click)=>{
        if(!this.structureEditable())return;
        const menu=event=>{event.preventDefault();event.stopPropagation();this.editField(label,id);};
        label.addEventListener('contextmenu',menu);
        if(click){
          label.addClass('is-clickable');label.setAttrs({role:'button',tabindex:'0','aria-haspopup':'dialog'});
          label.addEventListener('click',menu);
          label.addEventListener('keydown',event=>{if(event.key==='Enter'||event.key===' ')menu(event);});
        }
      },
      addPageProperty:(anchor,group,place)=>this.addPageProperty(anchor,group,place),
      paintValue:(cell,id,repaint)=>paintRecordValue(this,cell,id,repaint),
      bindValue:(cell,id,zone,repaint)=>bindRecordValue(this,cell,id,zone,repaint),
      valueContext:id=>pageValueContext(this,id),
      makeBody:()=>this.makeBody(),threadsHost:reveal=>this.threadsHost(reveal),timeline:()=>this.timeline(),
      retainDiscussionDrafts:threads=>this.retainDiscussionDrafts(threads),pageActions:()=>this.pageActions(),
      drawTab:(element,tab,owner)=>renderRelatedRecords({element,tab,owner,...this.current(),rowId:this.rowId,
        openRelated:this.options.openRelated})
    };
  }
}
