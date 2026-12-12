import {apiVersion,DateValue,Events,FileValue,Notice,QueryController,requireApiVersion,setIcon} from 'obsidian';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {scopedNativeConfig} from './native-host-config.mjs';
import {nativeFilterDraft} from './native-host-filter.mjs';
import {hasNativeValues,nativeValue} from './native-host-values.mjs';

const supportedRuntime='1.15.1';
const unavailable=reason=>Error('Штатный редактор фильтров Obsidian Bases недоступен. '+reason);
const noop=()=>{};
const absent=()=>null;
const emptyList=()=>[];
const noLayouts={getRegistration:absent,getRegistrations:()=>({}),getViewFactory:absent};
const runtimeCompatible=()=>/^1\./.test(apiVersion??'')&&typeof requireApiVersion==='function'&&requireApiVersion(supportedRuntime)&&
  typeof QueryController==='function'&&typeof Events==='function';
const fileLabelKeys={
  'file.file':'labelFilePropFile','file.name':'labelFilePropName','file.basename':'labelFilePropBaseName',
  'file.fullname':'labelFilePropFullName','file.path':'labelFilePropPath','file.folder':'labelFilePropFolder',
  'file.ext':'labelFilePropExt','file.ctime':'labelFilePropCtime','file.mtime':'labelFilePropMtime',
  'file.size':'labelFilePropSize','file.links':'labelFilePropLinks','file.backlinks':'labelFilePropBacklinks',
  'file.embeds':'labelFilePropEmbeds','file.tags':'labelFilePropTags'
};

function nativePropertyLabels(win){
  const locale=win.i18next;
  if(typeof locale?.t!=='function')return {};
  return Object.fromEntries(Object.entries(fileLabelKeys).flatMap(([prop,key])=>{
    const token='plugins.bases.'+key.replace(/[A-Z]/g,letter=>'-'+letter.toLowerCase());
    const text=locale.t(token);
    return typeof text==='string'&&text!==token&&text!==key?[[prop,text]]:[];
  }));
}

function scopeApp(app,metadata){
  const renderLink=(path,label,el)=>el.setText(label?.toString()||String(path??''));
  return {
    scope:app.scope,keymap:app.keymap,
    metadataCache:Object.assign(new Events(),{
      getFirstLinkpathDest:absent,getFileCache:absent,iterateRefsForFile:noop,resolvedLinks:{}
    }),
    vault:Object.assign(new Events(),{
      getFiles:emptyList,getMarkdownFiles:emptyList,getFileByPath:absent,getFolderByPath:absent,
      getAbstractFileByPath:absent,getConfig:()=>undefined,getResourcePath:()=>''
    }),
    workspace:Object.assign(new Events(),{
      getActiveFile:absent,isInSidebar:()=>false,requestSaveLayout:noop,openLinkText:noop,handleLinkContextMenu:noop
    }),
    viewRegistry:new Events(),metadataTypeManager:Object.assign(new Events(),metadata),
    dragManager:{handleDrop:noop,handleDrag:noop},fileManager:{renameProperty:noop},
    internalPlugins:{getEnabledPluginById:id=>id==='bases'?noLayouts:null},
    renderContext:{renderFileLink:renderLink,renderExternalLink:renderLink,renderTag:(tag,el)=>el.setText(String(tag))}
  };
}

function configureController(controller,port){
  controller.viewName=port.config.name;
  controller.query=port.query;
  controller.getProperties=port.getProperties;
  // The native controller hosts controls only. It never queries the workspace or opens a row.
  controller.runQuery=noop;
  controller.update=noop;
  controller.requestNotifyView=noop;
  if(controller.newItemMenu)controller.newItemMenu.open=noop;
}

export function mountNativeToolbar({app,container,actions,active}){
  const fallback=()=>{
    const icons={results:'list',sort:'arrow-up-down',filter:'list-filter',search:'search'};
    const labels={results:t('mobileResults'),sort:t('sort'),filter:t('filter'),search:t('search')};
    const nodes=[];
    const buttons={};
    for(const [name,action] of Object.entries(actions)){
      const item=container.createDiv({cls:'bases-toolbar-item bases-toolbar-'+(name==='search'?'search':name+'-menu')});
      if(name==='results')item.addClass('bases-toolbar-result-count');
      const label=labels[name];
      const button=item.createEl('button',{type:'button',cls:'text-icon-button',attr:{'aria-label':label}});
      setIcon(button.createSpan({cls:'text-button-icon'}),icons[name]);
      button.createSpan({cls:'text-button-label',text:label});
      button.addEventListener('click',event=>{if(active())action(event,button);});
      nodes.push(item);buttons[name]=button;
    }
    return {buttons,dispose:()=>nodes.forEach(node=>node.remove())};
  };
  if(!runtimeCompatible())return fallback();
  let items;
  try{
    const scoped=scopeApp(app,{});
    const detached=container.ownerDocument.createElement('div');
    const controller=new QueryController(scoped,noLayouts,detached,null);
    const port=scopedNativeConfig({table:{fields:[]},view:{name:'Portable',columns:[]},widgets:{},propertyLabels:{}});
    configureController(controller,port);
    items={
      results:controller.resultsMenu.toolbarItem,sort:controller.sortMenu.toolbarItem,filter:controller.filterMenu.toolbarItem,
      search:{containerEl:controller.searchMenu.button.buttonEl.parentElement,button:controller.searchMenu.button},
    };
    if(Object.keys(actions).some(name=>!items[name]?.containerEl||!items[name]?.button?.buttonEl))return fallback();
    items.results.containerEl.addClass('bases-toolbar-result-count');
  }catch{
    return fallback();
  }
  const buttons={},nodes=[];
  for(const [name,action] of Object.entries(actions)){
    const item=items[name],button=item.button.buttonEl;
    item.button.onClick(event=>{if(active())action(event,button);});
    buttons[name]=button;
    nodes.push(item.containerEl);
    container.append(item.containerEl);
  }
  return {buttons,dispose:()=>nodes.forEach(node=>node.remove())};
}

export function canOpenNativeFilter(app){
  return runtimeCompatible()&&hasNativeValues()&&Boolean(app.internalPlugins?.getEnabledPluginById?.('bases'))&&
    typeof app.viewRegistry?.getViewCreatorByType?.('bases')==='function';
}

function nativeFilterController(app,scoped,detached,port,draft,widgets){
  const createView=app.viewRegistry.getViewCreatorByType('bases');
  const leaf={app:scoped,containerEl:detached,history:{backHistory:[],forwardHistory:[]},updateHeader:noop};
  const nativeView=createView(leaf),controller=nativeView?.controller;
  if(!controller?.filterMenu?.updateQuery||typeof nativeView.setViewData!=='function')
    throw unavailable('Редактор фильтра изменил интерфейс.');
  controller.runQuery=noop;
  controller.update=noop;
  nativeView.setViewData('{}',false);
  const Query=nativeView.query?.constructor;
  if(typeof Query?.parse!=='function')throw unavailable('Разбор фильтров Obsidian изменил интерфейс.');
  const [all,visible]=draft.initial;
  const parsed=Query.parse({...(all&&{filters:all}),views:[{name:'Portable',type:'table',...(visible&&{filters:visible})}]});
  port.query.filters=parsed.filters;
  port.config.filters=parsed.views?.[0]?.filters;
  port.query.setFilters=(base,_viewName,view)=>draft.update(base,view);
  configureController(controller,port);
  const operators=app.workspace?.operatorFuncConfigs?.bases;
  scoped.workspace.operatorFuncConfigs=Array.isArray(operators)
    ? {bases:operators.map(({funcName,display,inverseDisplay})=>({funcName,display,inverseDisplay}))}:{};
  scoped.metadataTypeManager.getWidget=type=>{
    const allowed=['checkbox','date','datetime','multitext','number','tags'];
    const widget=widgets[allowed.includes(type)?type:'text']??widgets.text;
    if(typeof widget?.render!=='function')throw unavailable('Редактор значения фильтра отсутствует.');
    return widget;
  };
  const type=prop=>{
    if(prop==='file.file')return 'file';
    if(prop.startsWith('file.')){
      const key=prop.slice(5);
      if(key==='size')return 'number';
      if(key==='ctime'||key==='mtime')return 'date';
      if(['tags','links','backlinks','embeds'].includes(key))return 'multitext';
      return 'text';
    }
    const field=port.fields.get(prop);
    return field?port.metadata.getTypeInfo(field.prop.slice(5)).inferred.type:'text';
  };
  controller.getWidgetForProperty=type;
  controller.evaluateProperty=prop=>{
    switch(type(prop)){
      case 'file':return new FileValue(scoped,{path:'',basename:'',extension:'md',stat:{size:0},parent:{path:''}});
      case 'number':return nativeValue(0);
      case 'checkbox':return nativeValue(false);
      case 'date':case 'datetime':return new DateValue(new Date(),false);
      case 'multitext':case 'tags':return nativeValue([]);
      default:return nativeValue('');
    }
  };
  controller.filterMenu.updateQuery(port.query,port.config);
  return controller;
}

export function mountNativeFilter({app,container,table,view,active,change,retain}){
  if(!canOpenNativeFilter(app))throw unavailable('Включите встроенный плагин Bases в совместимой версии Obsidian.');
  const widgets=app.metadataTypeManager?.registeredTypeWidgets??{};
  const document=container.ownerDocument;
  const port=scopedNativeConfig({table,view,widgets,propertyLabels:nativePropertyLabels(document.defaultView)});
  const filter=nativeFilterDraft({table,view,properties:port.fields});
  const scoped=scopeApp(app,port.metadata);
  const controller=nativeFilterController(app,scoped,document.createElement('div'),port,filter,widgets);
  const item=controller.filterMenu?.toolbarItem,menu=item?.menu;
  if(!menu||!['setOpen','show','close','back','setAutoDestroy','registerOnClickOutside'].every(method=>typeof menu[method]==='function')||
      !Array.isArray(menu.pageStack))throw unavailable('Меню фильтра изменило интерфейс.');
  const setOpen=menu.setOpen.bind(menu),back=menu.back.bind(menu),show=menu.show.bind(menu);
  const registerOutside=menu.registerOnClickOutside.bind(menu);
  let disposed=false,saving=false,preserved=false;
  const live=()=>!disposed&&active();
  const report=error=>{if(live())new Notice(error.message??String(error));};
  menu.registerOnClickOutside=()=>{if(live()&&menu.isOpen)registerOutside();};
  menu.menuEl?.classList.add('buba-portable-popover');

  function blurEditor(){
    const page=menu.pageStack.at(-1)?.containerEl;
    const input=page?.ownerDocument.activeElement;
    if(input&&page.contains(input)&&input.closest('.bases-filter-page'))input.blur();
  }
  function status(error){
    const page=menu.pageStack.at(-1)?.containerEl;
    if(!page||!live())return;
    const message=page.querySelector('.buba-native-menu-error')??page.createDiv({cls:'buba-native-menu-error',attr:{role:'alert'}});
    message.setText(error.message);
  }
  function preserveDraft(){
    if(!retain||preserved||!menu.isOpen||saving)return;
    preserved=true;
    blurEditor();
    try{
      const operation=filter.pending({validate:false});
      if(operation)void Promise.resolve(retain(operation,Error('Вкладка изменилась до сохранения фильтра'),filter.draftText())).catch(report);
    }catch(error){report(error);}
  }
  menu.setOpen=open=>{
    if(open&&saving)return;
    if(open||disposed||!menu.isOpen)return setOpen(open);
    if(!live()){
      preserveDraft();
      return setOpen(false);
    }
    blurEditor();
    let request;
    try{request=filter.pending();}
    catch(error){status(error);return;}
    setOpen(false);
    if(!request||saving)return;
    saving=true;
    void Promise.resolve(change(request,undefined,filter.draftText())).catch(report).finally(()=>{saving=false;});
  };
  menu.back=()=>{
    blurEditor();
    if(menu.pageStack.length>1){
      try{filter.pending();}
      catch(error){status(error);return;}
    }
    return back();
  };
  menu.show=page=>{
    if(filter.hint)page.containerEl.createEl('p',{cls:'bases-toolbar-section',text:filter.hint});
    return show(page);
  };
  item.setEnabled(true);
  return {
    open(anchor){
      if(!live()||saving)return;
      preserved=false;
      menu.parentEl=anchor?.isConnected&&anchor.getClientRects().length?anchor:container;
      menu.setAutoDestroy(menu.parentEl);
      try{menu.setOpen(true);}
      catch(error){if(menu.isOpen)setOpen(false);report(error);}
    },
    close(){
      if(disposed)return;
      preserveDraft();
      disposed=true;
      if(menu.isOpen)setOpen(false);
    }
  };
}
