import {Notice,Platform,setIcon} from 'obsidian';
import {LAYOUTS} from '../../vendor/buba-obsidian/src/platform/bases/ui/menus.ts';
import {boardAdd} from '../../vendor/buba-obsidian/src/platform/bases/ui/board-layout.ts';
import {makeSortable} from '../../vendor/buba-obsidian/src/platform/bases/ui/drag.ts';
import {openIconPicker,renderIcon} from '../../vendor/buba-obsidian/src/platform/bases/ui/icon.ts';
import {menuRow,Popover,popHeader} from '../../vendor/buba-obsidian/src/platform/bases/ui/popover.ts';
import {told} from '../../vendor/buba-obsidian/src/platform/bases/ui/refused.ts';
import {openResultsMenu} from '../../vendor/buba-obsidian/src/platform/bases/ui/results-menu.ts';
import {appendMobileToolbarActions,mountMobileToolbar,openMobileTemplates,openMobileViews,refocusListSearch,unmountMobileToolbar} from '../../vendor/buba-obsidian/src/platform/bases/ui/mobile-toolbar.ts';
import {barFolded,barNeeds,planBar} from '../../vendor/buba-obsidian/src/core/bases/bar-plan.ts';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {reachable} from '../../vendor/buba-obsidian/src/core/bases/view-list.ts';
import {asSegments,barTarget} from '../../vendor/buba-obsidian/src/platform/ui/bar-button.ts';
import {rule} from '../../vendor/buba-obsidian/src/platform/ui/rule.ts';
import {mountNativeToolbar} from './native-host.mjs';
import {bindPortableResults} from './portable-results-session.mjs';
import '../../vendor/buba-obsidian/src/platform/ui/tab.css';
import '../../vendor/buba-obsidian/src/platform/bases/ui/view.css';
import '../../vendor/buba-obsidian/src/bases/row-templates.css';

const HEADER_HOST='buba-base-host';

// The build supplies the released header methods. This host supplies the native toolbar slots and file-local actions.
export class PortableBubaToolbar{
  #root;
  #header;
  #search;
  #searchInput;
  #searchCount;
  #deps;
  #owner=crypto.randomUUID();
  #tabsShape='';
  #tabsWidth=-1;
  #tabsFrame=0;
  #localFolds=new Map();
  #fit=null;
  #barObserver=null;
  #barWatched=null;
  #barMigrated=null;
  #barNeeds=null;
  #barKey='';
  #barMeasured=false;
  #barDpr=0;
  #cssEpoch=0;
  #toolbarShapedFor=null;
  #searchControls=new WeakSet();
  #resultsButtons=new WeakSet();
  #filterButtons=new WeakSet();
  #nativeFilter=false;
  #resultsPopup=null;
  #native;
  #controller=new AbortController();
  #searchTimer;
  #drawnCount;
  #viewRowCount;

  constructor(parent,root,options){
    this.#root=root;
    this.options=options;
    this.app=options.app;
    this.#deps={enabled:()=>!this.#controller.signal.aborted,gone:()=>this.#controller.signal.aborted,
      store:{},hooks:{templatesButton:(_host,after)=>addTemplatesButton({
        openTemplates:anchor=>this.options.openTemplates(anchor,template=>this.newRow(template)),
      },after)}};
    this.#header=parent.createDiv({cls:'bases-header'});
    this.bar=this.#header.createDiv({cls:'bases-toolbar'});
    this.#native=mountNativeToolbar({app:this.app,container:this.bar,
      active:()=>this.baseFile()!==null,
      actions:{
        results:(_event,button)=>this.#openResults(button),
        sort:(_event,button)=>{if(!this.locked())this.options.menus.openView(button,'sort');},
        filter:(_event,button)=>this.options.menus.openFilter(button),
        search:()=>this.#toggleSearch(this.#search.style.display==='none'),
      },
    });
    this.#search=parent.createDiv({cls:'bases-search-row'});
    root.before(this.#header,this.#search);
    this.#search.style.display='none';
    this.#searchInput=this.#search.createEl('input',{type:'search',attr:{'aria-label':t('search'),placeholder:t('search')}});
    this.#searchCount=this.#search.createSpan({cls:'document-search-count'});
    this.#searchInput.addEventListener('keydown',event=>{
      if(event.key==='Escape'){
        event.preventDefault();
        event.stopPropagation();
        this.#toggleSearch(false);
        this.#native.buttons.search?.focus({preventScroll:true});
      }
    });
    this.#searchInput.addEventListener('input',()=>{
      clearTimeout(this.#searchTimer);
      this.#searchTimer=setTimeout(()=>{
        if(this.#searchInput.isConnected)this.options.saveSearch(true,this.#searchInput.value);
      },150);
    });
    this.refresh(options);
  }

  refresh(options=this.options){
    this.options=options;
    this.#drawnCount=options.count;
    this.#viewRowCount=options.total;
    this.#native.buttons.sort?.toggleClass('is-active',Boolean(options.view.sort?.length));
    this.#native.buttons.filter?.toggleClass('is-active',options.menus.filterCount()>0);
    this.#native.buttons.search?.toggleClass('is-active',options.searchOpen);
    const visible=options.searchOpen?'':'none';
    if(this.#search.style.display!==visible)this.#search.style.display=visible;
    if(this.#searchInput!==this.#searchInput.ownerDocument.activeElement)this.#searchInput.value=options.search??'';
    this.#decorateHeader();
    const color=options.baseColor;
    const icon=this.#header.parentElement.querySelector('.buba-base-document-icon');
    icon?.toggleClass('has-color',!!color);
    if(color)icon?.style.setProperty('--buba-base-icon',color);
    else icon?.style.removeProperty('--buba-base-icon');
    this.#header.parentElement.querySelector('.buba-base-document-heading')?.toggleClass('is-embedded',options.embedded===true);
  }

  destroy(){
    clearTimeout(this.#searchTimer);
    this.#controller.abort();
    if(this.#tabsFrame)this.#header.win.cancelAnimationFrame(this.#tabsFrame);
    this.#resultsPopup?.close();
    unmountMobileToolbar(this.#header);
    this.#unwatchBar();
    this.#native.dispose();
  }

  focusFilterAnchor(){
    return this.#barAnchor('.bases-toolbar-filter-menu');
  }

  focusSortAnchor(){
    return this.#barAnchor('.bases-toolbar-sort-menu');
  }

  get db(){return this.options.toolbarDb;}
  headerEl(){return this.#header;}
  baseFile(){return this.options.active()?this.options.file:null;}
  embedKind(){return this.options.embedded?'block':'own';}
  viewNames(){return this.options.views.map(view=>view.name);}
  currentViewName(){return this.options.view.name;}
  layout(){return this.options.view.type;}
  get(key){return this.options.view[key];}
  locked(){return this.options.locked;}
  viewStructureLocked(){return !this.options.editable;}
  filterCount(){return this.options.menus.filterCount();}
  getSort(){return this.options.view.sort??[];}
  groupBy(){return this.options.view.group;}
  openFilter(anchor){this.options.menus.openFilter(anchor);}
  renameBase(name){return this.options.renameBase(name);}
  renameView(name){return this.changeTab('rename',name);}
  duplicateView(){return this.changeTab('duplicate');}
  deleteView(){return this.changeTab('delete');}
  setLocked(value){return this.options.setLocked(value);}
  resultsBinding(){
    return bindPortableResults(()=>this.options,()=>this.#resultsPopup?.refresh(),error=>new Notice(error?.message??String(error)));
  }
  exportCsv(){return this.options.exportCsv();}
  newRow(template){return this.options.newRow(template);}
  quickAdd(){return this.options.newRow();}

  registerDomEvent(element,event,listener,options={}){
    element.addEventListener(event,listener,{...options,signal:this.#controller.signal});
  }

  #shownPlace(){return this.options.views.findIndex(view=>view.id===this.options.view.id);}
  #shownExists(){return this.#shownPlace()>=0;}
  #shownAt(){return {index:this.#shownPlace(),name:this.currentViewName(),revision:this.options.revision};}
  #layoutOf(index){return this.options.views[index]?.type??'table';}
  #selectAt(index){
    const item=this.options.views[index];
    if(item&&this.options.active())this.options.selectView(item.id);
  }
  async changeTab(action,value,captured={file:this.baseFile(),at:this.#shownAt()}){
    const {file,at}=captured;
    const current=this.#shownAt();
    const name=value||at.name;
    if(!file||file!==this.baseFile()||at.revision!==current.revision||at.index!==current.index||at.name!==current.name||
      this.viewStructureLocked()||this.locked()&&(action!=='duplicate'||name!==at.name))return;
    if((action==='rename'&&name===at.name)||(action==='delete'&&this.viewNames().length<2))return;
    if(name!==at.name&&this.viewNames().includes(name))return void new Notice(t('viewNameTaken',{name}));
    if(action==='rename')return this.options.renameView(name);
    if(action==='duplicate')return this.options.duplicateView(name);
    if(action==='delete')return this.options.deleteView();
  }
  #addView(type){return this.options.addView(type,LAYOUTS.find(layout=>layout.id===type).label());}

  get #rows(){return this.options.selection;}

  #sayCounts(){
    this.#searchCount.setText(t('resultCount',{count:this.#drawnCount}));
  }

  #toggleSearch(open){
    clearTimeout(this.#searchTimer);
    this.#search.style.display=open?'':'none';
    if(!open)this.#searchInput.value='';
    this.options.saveSearch(open,this.#searchInput.value);
    if(open)this.#searchInput.focus({preventScroll:true});
  }

  #mobileToolbar(bar,filterCount){
    const view=this.options.view;
    mountMobileToolbar(bar,{
      viewName:view.name,viewIcon:LAYOUTS.find(l=>l.id===view.type)?.icon,
      lock:this.#mobileLock(),
      filterCount,canCreate:!this.db.baseLocked(),
      openViews:anchor=>this.#openMobileViews(anchor),
      openSettings:anchor=>this.#openSettingsDoor(anchor),
      newRow:()=>void this.newRow(),
      onCreateShown:()=>this.options.onCreateShown?.(),
      selection:this.#rows.phoneSelection?{
        count:this.#rows.size,
        done:()=>this.#rows.setPhoneSelection(false),
        openActions:anchor=>this.#rows.openActions(anchor),
      }:undefined,
    });
  }

  #moreMenu(anchor){
    const pop=new Popover(this.app,anchor,'buba-base-menu',240);
    for(const action of this.options.actions){
      menuRow(pop.el,{icon:action.icon,label:action.label},()=>{
        pop.close();
        if(this.options.active())action.run(anchor);
      });
    }
  }

  /* RELEASED_HEADER_METHODS */
}

/* RELEASED_HEADER_FUNCTIONS */

export function mountEmptyBoard(root,create){
  const state=root.createDiv({cls:'buba-base-empty-state'});
  state.createDiv({text:t('boardNeedsProperty')});
  if(create)boardAdd(state,create,true);
}
