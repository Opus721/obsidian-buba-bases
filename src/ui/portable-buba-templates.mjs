import {Modal,Notice,setIcon} from 'obsidian';
import {repeatLabel,parseRepeat} from '../../vendor/buba-obsidian/src/core/bases/repeat.ts';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {menuRow,Popover} from '../../vendor/buba-obsidian/src/platform/bases/ui/popover.ts';
import {weekdayName} from '../../vendor/buba-obsidian/src/platform/bases/ui/repeat-cell.ts';
import {rule} from '../../vendor/buba-obsidian/src/platform/ui/rule.ts';
import {getTemplate,recordSettings} from '../model/record-operations.mjs';
import {flushRecordBodyBeforeClose,placeRecordModal} from './record-frame.mjs';
import {templateDialog} from './template-dialog.mjs';

const report=error=>new Notice(error.message??String(error));

export async function portableDefaultTemplate(io,state,tableId){
  const read=async()=>{
    const {defaultTemplate}=await recordSettings(io,state,tableId);
    return defaultTemplate?getTemplate(io,state,defaultTemplate,tableId):null;
  };
  return io.duringRead?io.duringRead(read):read();
}

// Row template menu from the released Buba UI. A menu session binds its actions to one archive revision.
export function openPortableTemplates({app,anchor,session,tableId,readOnly,structureLocked,write,retain,newRow}){
  if(!session.active()||readOnly()||!anchor.isConnected)return;
  const pop=new Popover(app,anchor,'buba-base-menu buba-base-templates',300);
  pop.backTo=anchor;
  const canConfigure=()=>session.active()&&!structureLocked();
  const configure=(templateId,settings)=>({op:'template.configure',templateId,settings});
  const save=async request=>{
    if(!await write(request))throw Error(t('saveFailed'));
  };
  function current(){return session.snapshot;}
  async function read(){
    const {io,state}=current();
    const templates=async()=>{
      const settings=await recordSettings(io,state,tableId);
      const items=await Promise.all(settings.templateOrder.map(id=>getTemplate(io,state,id,tableId)));
      return {settings,items};
    };
    return io.duringRead?io.duringRead(templates):templates();
  }
  async function editBody(template){
    if(!canConfigure())return;
    const {RecordPageBody}=await import('./record-page-body.mjs');
    if(!canConfigure())return;
    const {file}=current();
    const document=anchor.ownerDocument;
    const modal=placeRecordModal(new Modal(app),document);
    modal.setTitle(template.name);
    modal.containerEl.addClass('buba-portable-record','buba-portable-view');
    const synthetic=Object.assign(Object.create(Object.getPrototypeOf(file)),file,{
      path:'buba-template/'+crypto.randomUUID()+'.md',basename:template.name
    });
    let savedBody=template.body;
    const operation=body=>configure(template.id,{body});
    const body=new RecordPageBody({app,file:synthetic,current:()=>({...current(),row:{body:savedBody}}),
      editable:canConfigure,
      retain:(text,expected,error)=>retain?.(operation(text),expected,error,text),
      commit:async(text,previous,expected)=>{
        const {io,state}=current();
        if(!canConfigure()||state!==expected||(await getTemplate(io,state,template.id,tableId)).body!==previous){
          const error=Error('Шаблон изменился. Откройте его заново.');
          await retain?.(operation(text),expected,error,text);
          throw error;
        }
        await save(operation(text));
        savedBody=text;
        return current().state;
      },
    });
    flushRecordBodyBeforeClose(modal,body,report);
    modal.onClose=()=>body.unload();
    modal.open();body.load();body.mount(modal.contentEl);
    void body.edit().catch(report);
  }
  function edit(template,settings){
    if(!template||!canConfigure())return;
    pop.close();
    templateDialog({app,document:anchor.ownerDocument,template,settings,write:save,editBody});
  }
  async function render(){
    const {settings,items}=await read();
    if(pop.isClosed||!session.active())return;
    pop.el.empty();
    pop.el.createDiv({cls:'buba-base-pop-section',text:t('templatesFor',{base:current().state.doc.title})});
    const def=settings.defaultTemplate;
    function make(template){
      const row=pop.el.createDiv({cls:'buba-base-pop-row buba-base-template-row'});
      setIcon(row.createSpan({cls:'buba-base-pop-icon'}),template?'file-text':'file');
      row.createSpan({cls:'buba-base-pop-label',text:template?.name??t('templateEmpty')});
      const id=template?.id??null;
      if(id===def)row.createSpan({cls:'buba-base-template-badge',text:t('templateDefault')});
      const cadence=template?.schedule&&parseRepeat(template.schedule.rule);
      if(cadence){
        const mark=row.createSpan({cls:'buba-base-pop-btn buba-base-template-repeat',
          attr:{'aria-label':repeatLabel(cadence,weekdayName)}});
        setIcon(mark,'repeat');
        if(canConfigure())mark.addEventListener('click',event=>{event.stopPropagation();edit(template,settings);});
      }
      if(canConfigure()&&(template||id!==def)){
        const more=row.createSpan({cls:'buba-base-pop-btn buba-base-more'});
        setIcon(more,'more-horizontal');
        more.addEventListener('click',event=>{
          event.stopPropagation();
          if(!canConfigure())return;
          const menu=new Popover(app,more,'buba-base-menu',template?240:220);
          const action=(spec,run)=>menuRow(menu.el,spec,()=>{
            menu.close();
            if(canConfigure())void Promise.resolve().then(run).catch(report);
          });
          if(template)action({icon:'repeat',label:t('templateRepeat'),value:cadence?repeatLabel(cadence,weekdayName):''},()=>edit(template,settings));
          if(id!==def)action({icon:'check-circle',label:t('templateSetDefault')},()=>save({op:'template.default',templateId:id}).then(render));
          if(!template)return;
          action({icon:'pencil',label:t('templateEdit')},()=>edit(template,settings));
          action({icon:'copy',label:t('templateDuplicate')},()=>{
            const {values,bindings,body,schedule,name}=template;
            return save({op:'template.add',templateId:crypto.randomUUID(),values,bindings,body,schedule,
              name:t('templateCopyName',{name})}).then(render);
          });
          rule(menu.el);
          action({icon:'trash-2',label:t('templateDelete'),danger:true},()=>save({op:'template.remove',templateId:id}).then(render));
        });
      }
      row.addEventListener('click',()=>{
        if(!session.active()||readOnly())return;
        pop.close();
        void newRow(template);
      });
    }
    for(const item of items)make(item);
    make(null);
    if(canConfigure()){
      pop.el.createDiv({cls:'buba-base-pop-sep'});
      menuRow(pop.el,{icon:'plus',label:t('newTemplate')},()=>{
        if(!canConfigure())return;
        const templateId=crypto.randomUUID();
        void save({op:'template.add',templateId,name:t('newTemplate'),body:''}).then(read).then(({settings,items})=>{
          if(!pop.isClosed)edit(items.find(item=>item.id===templateId),settings);
        }).catch(report);
      });
    }
    pop.place(anchor);
  }
  void render().catch(error=>{if(!pop.isClosed){pop.close();report(error);}});
}
