import {Notice,Platform,Scope} from 'obsidian';
import {RowsLayout,TITLE_COLUMN_MIN,carryTitle,dropCarry} from '../../vendor/buba-obsidian/src/platform/bases/ui/rows-layout.ts';
import {BoardLayout} from '../../vendor/buba-obsidian/src/platform/bases/ui/board-layout.ts';
import {CellNav} from '../../vendor/buba-obsidian/src/platform/bases/ui/cell-nav.ts';
import {RowsController,viewGrouping} from '../../vendor/buba-obsidian/src/platform/bases/ui/row-select.ts';
import {RowSelection} from '../../vendor/buba-obsidian/src/core/bases/selection.ts';
import {baseViewport} from '../../vendor/buba-obsidian/src/platform/bases/ui/scroll-axis.ts';
import {scrollBox} from '../../vendor/buba-obsidian/src/platform/bases/ui/created-row.ts';
import {rowActionsMenu} from '../../vendor/buba-obsidian/src/platform/bases/ui/row-actions-menu.ts';
import {sameGroup} from '../../vendor/buba-obsidian/src/platform/bases/ui/drag.ts';
import {editValue,optionLabel,pill,showDate} from '../../vendor/buba-obsidian/src/platform/bases/ui/cells.ts';
import {priorityMark,statusMark} from '../../vendor/buba-obsidian/src/platform/bases/ui/status-cell.ts';
import {groupLabel,parsePriority,priorityLabel,statusLook,statusOption} from '../../vendor/buba-obsidian/src/core/bases/status.ts';
import {initialRowTitle} from '../../vendor/buba-obsidian/src/core/bases/row-creation.ts';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {newerField,TITLE_PROP} from '../../vendor/buba-obsidian/src/core/bases/fields.ts';
import {phoneListPropertyOrder} from '../../vendor/buba-obsidian/src/core/bases/order.ts';
import {arrange} from '../../vendor/buba-obsidian/src/core/bases/subitems.ts';
import {formatMaybeNumber,formatNumber} from '../../vendor/buba-obsidian/src/core/bases/values.ts';
import {openMobileSelectionActions} from '../../vendor/buba-obsidian/src/platform/bases/ui/mobile-toolbar.ts';
import {keepFieldAboveKeyboard} from '../../vendor/buba-obsidian/src/platform/bases/ui/keyboard.ts';
import {watchPhoneTableKeyboard} from '../../vendor/buba-obsidian/src/platform/bases/ui/table-keyboard.ts';
import {groupsFor,defaultsForView,summaryKind} from '../model/table-view.mjs';
import {nest,summarize,parseGroupPrefs,movedValue,optionColorCss,rankOf} from '../model/released-views.mjs';
import {completeRanks} from '../model/hierarchy.mjs';
import {portableMoveRequest} from '../model/portable-row-move.mjs';
import {rowColor} from '../model/color-rules.mjs';
import {civilToday} from '../model/released-values.mjs';
import {relationTargetLabel} from '../model/graph-projection.mjs';
import {clipboardChanges,clipboardRangeText} from '../model/bulk.mjs';
import {writableFieldValue} from '../model/field-values.mjs';
import {mountEmptyBoard} from './portable-buba-toolbar.ts';
import {sortedPortableDrop} from './portable-buba-drag.mjs';

const WIDTH={title:280,status:140,priority:110,rollup:140,number:120,select:140,multi:180,relation:180,files:200,date:130,checkbox:70,url:180,email:200,phone:160,formula:140};
const isInput=target=>!!target?.closest('input,textarea,select,[contenteditable=true]');
const run=task=>Promise.resolve().then(task).catch(error=>new Notice(error.message??String(error)));

function formatGroup(parent,group,field,schema,db,board,prefs){
  const {key,sample,label}=group;
  if(!key){
    parent.createSpan({cls:'buba-base-group-empty',text:board?t('withoutValue',{name:field.label??field.id}):t('noValue')});
    return;
  }
  switch(field.type){
    case 'select':case 'multi':
      optionLabel(parent,schema,key,db.optionColor(schema.prop,key),db.personKind(key));
      return;
    case 'tags':pill(parent,key);return;
    case 'status':{
      const box=parent.createSpan({cls:'buba-base-status'});
      const option=statusOption(schema.options,key);
      const group=prefs.by==='group';
      statusMark(box,group?(key==='done'||key==='progress'?key:'todo'):statusLook(option),option?.color??'gray');
      box.createSpan({cls:'buba-base-status-label',text:group?groupLabel(key):key});
      return;
    }
    case 'priority':{
      const priority=parsePriority(key),box=parent.createSpan({cls:'buba-base-priority'});
      priorityMark(box,priority);
      box.createSpan({cls:'buba-base-status-label',text:priorityLabel(priority)});
      return;
    }
    case 'checkbox':
      parent.createSpan({
        cls:key==='true'?'buba-square-check is-checked':'buba-square-check',
        attr:{role:'img','aria-label':key==='true'?t('checked'):t('unchecked')},
      });
      parent.createSpan({text:db.displayName(schema.prop)});
      return;
    case 'relation':parent.createSpan({text:sample?relationTargetLabel(sample):label});return;
    case 'date':case 'created':case 'edited':
      parent.createSpan({text:prefs.dates&&prefs.dates!=='day'?label:showDate(schema,key,false)});
      return;
    case 'number':
      parent.createSpan({text:formatNumber(Number(key),schema.format,undefined,schema.decimals)});
      return;
    default:
      parent.createSpan({text:formatMaybeNumber(key)});
  }
}

function asGroup(group,field,projection,view,board){
  const prop=field&&projection.props.propFor(field.id);
  const color=prop&&['select','multi','status'].includes(field.type)?projection.db.optionColor(prop,group.key):undefined;
  const prefs=view.groupPrefs?.[field?.id]??{};
  const fixed=group.fixed||field&&(['created','edited','formula','file','rollup','uid','files'].includes(field.type)||prefs.by==='letter');
  const value=field?.type==='relation'
    ?(group.sample?[group.sample]:[])
    :field&&group.key?movedValue(undefined,field.type,'',group.key,group.sample):null;
  return {
    key:group.key,
    prop,
    entries:group.items.map(projection.entryOf).filter(Boolean),
    label:field?element=>formatGroup(element,group,field,projection.props.schema(prop),projection.db,board,prefs):()=>{},
    color,values:prop&&!fixed&&group.key?{[prop]:value}:{},sample:group.sample,fixed,
    collapsed:group.collapsed,
    ...(view.groupLines&&prop&&!board&&{line:optionColorCss(color)??'var(--background-modifier-border-hover)'}),
  };
}

function readableSummary(total,field){
  if(!total)return '';
  if(total.kind==='date')return showDate(field,total.value,false);
  if(total.kind==='span')return String(total.minutes);
  if(total.as==='percent')return formatNumber(total.value,'percent');
  return formatNumber(total.value,total.as==='field'?field.format:'plain',undefined,field.decimals);
}

export function mountReleasedLayout(root,projection,options){
  const {app,state,table,view,rows,value,mutate,configure,editable,active,redraw,createRow,menus,editSpecial}=options;
  const {db,props,fileFor,fileByPath,rowFor,entryOf}=projection;
  const structureLocked=!(options.structureEditable??editable)||view.locked===true;
  const controller=new AbortController();
  const win=root.ownerDocument.defaultView;
  let layout,nav,observer,frame;
  const inlineCreations=new Map();
  const selection=options.rowSelection??(options.sortDropScope
    ?options.sortDropScope.selection??=new RowSelection()
    :new RowSelection());
  const order=()=>layout?.order?.()??rows.map(row=>fileFor(row.id).path);
  const indexOf=path=>layout instanceof RowsLayout?layout.indexOf(path):order().indexOf(path);
  const open=file=>run(()=>db.openRow(file));
  const apply=settings=>run(()=>configure(settings));
  const visible=new Set(rows.map(row=>row.id));
  const phoneList=Platform.isPhone&&view.type==='list';
  const orderOfColumns=(phoneList?view.phoneColumns??view.columns:view.columns).map(props.propFor);
  const columns=phoneList?phoneListPropertyOrder(orderOfColumns,prop=>props.schema(prop).type):orderOfColumns;
  const cellText=(file,prop)=>{
    const raw=value(rowFor(file),props.fieldFor(prop)?.id);
    return Array.isArray(raw)?raw.map(item=>item?.label??item).join(', '):String(raw??'');
  };
  const peek=file=>run(()=>options.openRecord(rowFor(file).id,'center'));
  const field=id=>table.fields.find(f=>f.id===id);
  const firstOfType=type=>view.columns.map(field).find(f=>f?.type===type)??table.fields.find(f=>f.type===type);
  const groupField=field(view.group)??(view.type==='board'?firstOfType('status')??firstOfType('select'):undefined);
  const laneField=view.type==='board'?field(view.subgroup):undefined;
  const groupProp=groupField&&props.propFor(groupField.id);
  const laneProp=laneField&&props.propFor(laneField.id);
  const groupAt=key=>layout instanceof RowsLayout?layout.groupAt(key):null;
  const groupsOf=path=>layout instanceof RowsLayout?layout.groupsOf(path):[];
  const manual=()=>!view.sort?.length;
  const nested=()=>Boolean(view.parentField&&(!view.subitemsMode||view.subitemsMode.show==='nested'));
  const grouping=group=>{
    const target=viewGrouping(group,groupProp??null,prop=>props.schema(prop).type);
    if(!target?.prop)return target;
    const field=props.fieldFor(target.prop);
    return {...target,closed:target.closed||!field||field.locked||field.reverseOf||field.portableArchive||newerField(field)};
  };
  const localFile=path=>{
    const file=fileByPath(path);
    return file?.portableRow&&db.store.baseIdOf(file.path)===table.id?file:null;
  };
  const localRow=file=>file&&localFile(file.path)===file?rowFor(file):null;
  const writable=files=>editable&&active()&&files.length>0&&files.every(file=>{
    const row=localRow(file);
    return row&&!row.locked&&!row.portablePending;
  });
  let moveRanks;
  const rowRank=path=>{
    const file=localFile(path);
    if(!file)return path;
    const ranks=options.ranks;
    moveRanks??=completeRanks(ranks?.ids??options.order,ranks?.ranks??{});
    return rankOf(moveRanks[file.basename],file.basename);
  };
  function writeMove(files,keys,transitions){
    if(!writable(files))return;
    const operation=portableMoveRequest({files,keys,transitions,localRow,byPath:localFile,
      fieldFor:props.fieldFor,canWrite:db.portable.canWrite,value});
    if(operation)return mutate(operation);
  }
  const {sort:_sort,...configuration}=view;
  const dropContext={
    head:state.doc.head,active,manual:manual(),locked:structureLocked,selection,writable,indexOf,grouping,groupsOf,
    config:JSON.stringify([configuration,options.search]),
    sortLabels:(view.sort??[]).map(({field})=>db.displayName(props.propFor(field))),
    byPath:localFile,raw:(file,prop)=>db.raw(file,prop),title:file=>db.title(file),
    parentProp:()=>nested()?props.propFor(view.parentField):null,
    parentOf:file=>nested()?db.parentRow(file)?.path??null:null,
    dropChosen:(...args)=>rowsController.dropChosen(...args),
  };
  const rowsController=new RowsController({
    app,db,root,store:db.store,order,open,peek,cellText,
    shown:()=>columns,layout:()=>layout instanceof RowsLayout?layout:null,indexOf,
    manual,nested,groupAt,groupsOf,grouping,
    boardOrder:card=>layout instanceof BoardLayout?layout.cardOrder(card):undefined,
    scroller:()=>layout instanceof RowsLayout?baseViewport(layout.scroller):null,
    dropContextRows:group=>layout instanceof RowsLayout?layout.dropContextRows(group):[],
    dropContextGroups:path=>layout instanceof RowsLayout?layout.dropContextGroups(path):undefined,
    dropDepth:(path,group)=>layout instanceof RowsLayout?layout.dropDepth(path,group):null,
    activeDropView:()=>view,
    current:()=>active()&&root.isConnected,
    redraw:()=>{if(active())void run(redraw);},
    duplicate:files=>run(()=>options.duplicateRows(files.map(rowFor))),
    selectionChanged:()=>{options.selectionChanged?.();requestUpdate();},
    portable:{
      selection,writable,fileByPath:localFile,rank:rowRank,signal:controller.signal,navigation:()=>nav,
      cancelSorted:()=>options.sortDropScope?.pending?.abort(),
      sortedDrop:(...args)=>sortedPortableDrop({app,options,context:dropContext,menus},...args),
      writeDrop:(files,plan,into,source)=>writeMove(files,plan.keys,file=>
        into?[{prop:into.prop,from:source(file.path),to:into.g}]:[]),
      undoMove:options.undoMove&&(head=>run(()=>options.undoMove(head)).then(()=>undefined)),
      archive:files=>run(()=>options.archiveRows(files.map(rowFor))),
    },
  });
  const localFolds=options.localFolds??new Map();
  const rowTint=row=>{
    const found=rowColor(table.fields,view.colorRules,row,value,civilToday());
    return found&&{target:found.target,css:found.color};
  };
  function groupPrefs(prop){
    const fieldId=props.fieldFor(prop)?.id;
    return parseGroupPrefs(view.groupPrefs?.[fieldId]);
  }
  function setGroupPrefs(prop,prefs){
    const {id}=props.fieldFor(prop)??{};
    if(!id||structureLocked)return;
    return apply({groupPrefs:{...view.groupPrefs,[id]:prefs}});
  }
  function toggleGroup(prop,key){
    const prefs=groupPrefs(prop),folded=new Set(prefs.collapsed);
    if(folded.has(key))folded.delete(key);else folded.add(key);
    setGroupPrefs(prop,{...prefs,collapsed:[...folded]});
  }
  function redrawSelection(){
    rowsController.refresh();
  }
  const selections={
    get size(){return selection.size;},
    get phoneSelection(){return rowsController.phoneSelection;},
    setPhoneSelection:on=>rowsController.setPhoneSelection(on),
    openActions(anchor){
      const targets=rowsController.chosenFiles();
      const actions=[
        {icon:'copy',label:t('resultsCopy'),run:()=>copy(targets,columns)},
        ...(rowsController.writable(targets)?[
          {icon:'pencil',label:t('editPropertyOfAll'),run:()=>rowsController.editMenu(anchor)},
          {icon:'copy-plus',label:t('itemDuplicate'),run:()=>run(()=>options.duplicateRows(targets.map(rowFor)))},
          {icon:'archive',label:'Архивировать',run:()=>rowsController.deleteChosen(targets)},
        ]:[]),
      ];
      openMobileSelectionActions(app,anchor,actions);
    },
  };
  function create(values={},params={}){
    const carry=params.carry;
    const entered=params.draft?.title||carryTitle(carry)||values[TITLE_PROP]||values.title;
    const title=initialRowTitle(entered,defaultsForView(view,table.fields)[fieldForTitle()?.id],params.template?.name);
    const entryDefaults=Object.create(null),relations=Object.create(null);
    for(const [prop,value] of Object.entries(values)){
      const field=props.fieldFor(prop)??props.fieldFor('note.'+prop);
      if(!field||field.type==='title')continue;
      (field.type==='relation'?relations:entryDefaults)[field.id]=value;
    }
    if(params.parent&&view.parentField&&rowFor(params.parent)){
      relations[view.parentField]=[{kind:'internal',tableId:table.id,rowId:rowFor(params.parent).id}];
    }
    const after=params.after&&rowFor(params.after)?.id;
    const before=after?options.order[options.order.indexOf(after)+1]??null:undefined;
    const templateId=params.template===undefined?undefined:params.template?.id??null;
    const input={title,values:entryDefaults,relations,before,templateId,edit:params.edit,open:!params.edit&&!params.draft};
    const draft=params.draft;
    if(draft){
      const off=draft.listen(()=>{
        if(!draft.done)return;
        inlineCreations.delete(draft);
        off();
        // One guarded commit keeps a row shell and its composed title together in an append-only archive.
        void run(()=>createRow({...input,title:draft.title,edit:false}));
      });
      inlineCreations.set(draft,off);
      draft.bind('portable-creation:'+draft.id,title,async()=>{});
      return Promise.resolve();
    }
    return createRow(input).then(result=>{if(carry)dropCarry(root,carry);return result;});
  }
  const fieldForTitle=()=>table.fields.find(f=>f.type==='title');
  function rowMenu(at,file,extra){
    const row=rowFor(file);
    if(!row||!active())return;
    rowActionsMenu(at,file,db,rowsController,{
      newTab:file=>run(()=>options.openRecord(rowFor(file).id,'page')),
      duplicate:files=>run(()=>options.duplicateRows(files.map(rowFor))),
      canSubitem:file=>editable&&Boolean(view.parentField)&&!rowFor(file)?.locked,
      subitem:file=>run(()=>create({}, {parent:file})),
      archive:file=>run(()=>options.archiveRows([rowFor(file)])),
      copyAddress:file=>options.rowAddress(rowFor(file)),
    },extra);
  }
  function editAt(anchor,file,prop,list,key){
    const row=rowFor(file),field=props.fieldFor(prop);
    if(!row||row.portablePending||!field||!active())return;
    list?.pin(key);
    const done=()=>{
      list?.unpin(key);
      requestUpdate();
    };
    if(editSpecial?.(anchor,file,prop,done))return;
    if(!editable||row.locked||field.locked||field.reverseOf){done();return;}
    editValue(db,anchor,file,prop,done);
  }
  function update(){
    frame=0;
    if(!layout?.scroller.isConnected)return;
    const rect=baseViewport(layout.scroller).getBoundingClientRect();
    const top=Math.max(0,rect.top);
    layout.update(top,Math.max(top,Math.min(rect.bottom,win.innerHeight)));
    // A virtual Board update can replace a selected card with a new element.
    if(layout instanceof BoardLayout&&selection.size)rowsController.sync();
  }
  function requestUpdate(){
    if(!frame)frame=win.requestAnimationFrame(update);
  }
  function copy(files,fields){
    const cells=files.map(file=>fields.map(prop=>{
      const f=props.fieldFor(prop),row=rowFor(file);
      return f&&row?value(row,f.id):'';
    }));
    return run(()=>win.navigator.clipboard.writeText(clipboardRangeText(cells)));
  }
  const ctx={
    app,db,shown:()=>columns,searching:()=>Boolean(options.search?.trim()),searchText:()=>options.search??'',
    clearSearch:options.clearSearch,locked:()=>structureLocked,
    frozenColumns:()=>view.frozen??0,
    width:prop=>{
      const width=view.widths?.[props.fieldFor(prop)?.id]??WIDTH[props.schema(prop)?.type]??200;
      return prop===TITLE_PROP?Math.max(TITLE_COLUMN_MIN,width):width;
    },
    alignColumns:()=>!Platform.isPhone||view.alignColumns===true,listHoverReveal:()=>view.listHoverReveal!==false,listDensity:()=>view.density??'medium',
    phoneTwoLines:()=>view.phoneTwoLines===true,listPin:()=>typeof view.listPin==='string'?props.propFor(view.listPin):view.listPin??null,
    listWidth:prop=>view.listWidths?.[props.fieldFor(prop)?.id]??null,
    setListPin:pin=>{if(!structureLocked)apply({listPin:typeof pin==='string'?props.fieldFor(pin)?.id??null:pin});},
    setListWidth:(prop,width)=>{
      if(structureLocked)return;
      const widths={...view.listWidths},id=props.fieldFor(prop)?.id;
      if(width==null)delete widths[id];else widths[id]=width;
      apply({listWidths:widths});
    },
    relationCountProps:()=>[...(view.relationCountProps??[])].map(props.propFor),
    setWidth:(prop,width)=>{if(!structureLocked)apply({widths:{...view.widths,[props.fieldFor(prop)?.id]:Math.min(2000,Math.max(40,width))}});},
    setShownOrder:order=>{if(!structureLocked)apply({columns:order.map(prop=>props.fieldFor(prop)?.id).filter(Boolean)});},
    openRow:open,rowMenu,fileByPath,
    creationTitle:values=>initialRowTitle(values[TITLE_PROP]??values.title,defaultsForView(view,table.fields)[fieldForTitle()?.id]),
    newRow:(values,params)=>params?.draft?create(values,params):run(()=>create(values,params)),
    newSubitem:(parent,values,params)=>params?.draft?create(values,{...params,parent}):run(()=>create(values,{...params,parent})),
    revealCreation:file=>layout?.revealCreated?.(file.path),
    manualOrder:manual,
    canCarryRow:path=>writable([localFile(path)]),
    canCreateNext:(file,child)=>editable&&!rowFor(file)?.locked&&(!child||!!view.parentField),
    isSelected:path=>selection.has(path),
    toggleSelected:(path,range)=>rowsController.choose(path,{toggle:true,range}),
    toggleAllSelected:()=>rowsController.toggleAll(),
    dragRows:(event,path)=>rowsController.drag(event,path),
    dropRow:(path,from,at)=>void rowsController.dropRow(path,from,at),
    rowRank,dragSignal:controller.signal,
    moveCard:(file,board,from,to,keys)=>run(()=>writeMove([file],keys,()=>[
      {prop:board.prop,from:from.column.key,to:to.column},
      {prop:board.laneProp,from:from.lane.key,to:to.lane},
    ])),
    rowGoes:(from,to,path)=>rowsController.goes(from,to)&&(
      sameGroup(from,to)||db.portable.canWrite(localFile(path),grouping(to)?.prop)),
    rowPosition:(path,from,anchor,to)=>rowsController.position(path,from,anchor,to),
    rowCarried:from=>{options.sortDropScope?.pending?.abort();rowsController.tellSorted(from);},
    outsideFilter:file=>options.outside?.has(rowFor(file)?.id)??false,
    rowVersion:entry=>{
      const row=rowFor(entry.file);
      options.hydrate?.(row,requestUpdate);
      return state.doc.head+':'+entry.file.path+':'+selection.version+':'+String(row?.portablePending)+':'+String(row?.portableError);
    },
    rowTint:entry=>rowTint(rowFor(entry.file)),
    dataEpoch:()=>state.doc.revision,
    editAt,
    fieldMenu:(anchor,prop)=>menus.openProperty(anchor,prop,{header:true}),
    createProperty:anchor=>{if(anchor&&!structureLocked)menus.openAddProperty(anchor);},
    summaryKey:prop=>view.summaries?.[props.fieldFor(prop)?.id]??null,
    setSummaryKey:(prop,key)=>{
      if(structureLocked)return;
      const summaries={...view.summaries},id=props.fieldFor(prop)?.id;
      if(key)summaries[id]=key;else delete summaries[id];
      apply({summaries});
    },
    summary:(entries,prop,key)=>{
      const f=props.fieldFor(prop);
      return readableSummary(summarize(key,entries.map(entry=>value(rowFor(entry.file),f.id)),summaryKind(f)),props.schema(prop));
    },
    toggleCollapsed:toggleGroup,groupPrefs,setGroupPrefs,
    toggleItem:(path,desired,defer)=>{
      const row=rowFor(fileByPath(path));
      if(!row)return;
      const open=desired??!ctx.itemOpen(path,true);
      localFolds.set(row.id,open);
      if(!defer)loadData();
    },
    itemOpen:(path,initial)=>localFolds.get(rowFor(fileByPath(path))?.id)??initial,
    requestUpdate,redraw:()=>{if(!inlineCreations.size)void run(redraw);},
    markRow:(element,key)=>nav?.mark(element,key),
  };
  const rootScope=controller.signal;
  const observe=(element,type,listener,options={})=>element?.addEventListener(type,listener,{...options,signal:rootScope});
  function groupRows(field,board=false,entries=options.all??rows){
    const nested=field&&view.subitemsMode?.show==='nested'&&!board;
    const byId=nested?new Map(entries.map(row=>[row.id,row])):null,parents=new Map();
    function groupValue(row,id){
      if(!byId)return value(row,id);
      const seen=new Set(),branch=[];
      let owner=row;
      while(!seen.has(owner.id)&&!parents.has(owner.id)){
        seen.add(owner.id);
        branch.push(owner.id);
        const parent=byId.get(owner.values[view.parentField]?.[0]?.rowId);
        if(!parent||parent===owner)break;
        owner=parent;
      }
      owner=parents.get(owner.id)??owner;
      for(const key of branch)parents.set(key,owner);
      return value(owner,id);
    }
    return groupsFor(entries,field,view.groupPrefs?.[field?.id],groupValue).map(group=>{
      const data=asGroup(group,field,projection,view,board);
      data.entries=data.entries.filter(entry=>visible.has(rowFor(entry.file)?.id));
      return data;
    });
  }
  const parentPaths=entry=>db.parentRow(entry.file)?.path??null;
  const nesting=!view.parentField||view.subitemsMode?.show==='off'?null:entries=>{
    if(view.subitemsMode)return arrange(entries,{
      keyOf:entry=>entry.file.path,
      parentOf:entry=>{const parent=db.parentRow(entry.file);return parent?entryOf(rowFor(parent)):null;},
      childrenOf:entry=>db.childRows(entry.file).map(file=>entryOf(rowFor(file))),
      isOpen:path=>!view.collapsedRows?.includes(rowFor(fileByPath(path))?.id),
      explicitOpen:path=>localFolds.get(rowFor(fileByPath(path))?.id),
      mode:view.subitemsMode,
    });
    return nest(entries,entry=>entry.file.path,parentPaths,path=>{
      const id=rowFor(fileByPath(path))?.id;
      return ctx.itemOpen(path,!view.collapsedRows?.includes(id));
    }).map(item=>({...item,count:db.childRows(item.item.file).length,context:false,flat:false}));
  };
  function loadData(){
    if(view.type==='board'){
      if(!groupProp)return;
      const cols=groupRows(groupField,true);
      const lanes=laneProp&&rows.length?groupRows(laneField):groupRows(null);
      const byLane=new Map(lanes.map(lane=>[lane.key,new Set(lane.entries.map(entry=>entry.file.path))]));
      layout.setData({prop:groupProp,laneProp:laneProp&&rows.length?laneProp:null,columns:cols,lanes,
        cell:(lane,column)=>column.entries.filter(entry=>byLane.get(lane.key).has(entry.file.path)),
        ...(view.parentField&&{
          subItemsOf:file=>db.childRows(file),
          ...(view.boardSubItems==='flat'&&view.boardSubItemsInclude!=='parents'&&{parentOf:file=>db.parentRow(file)}),
        }),
      },options.search&&!rows.length?options.search:null);
    }else layout.setData(groupRows(groupField),groupProp??null,nesting);
    update();
  }

  root.dataset.layout=view.type;
  root.dataset.bubaBase=table.id;
  root.toggleClass('is-locked',structureLocked);
  root.toggleClass('is-base-locked',!editable);
  root.toggleClass('no-vertical-lines',view.verticalLines===false);
  root.toggleClass('no-row-icons',!db.rowIcons());
  root.tabIndex=0;
  if(view.type==='board'&&!groupProp){
    mountEmptyBoard(root,editable?()=>ctx.newRow({}):null);
    return {destroy(){controller.abort();rowsController.destroy();},selection:selections,ctx};
  }
  if(view.type==='board'){
    const coverId=Object.hasOwn(view,'cover')?view.cover:firstOfType('files')?.id;
    const cover=coverId?props.propFor(coverId):null;
    layout=new BoardLayout(ctx,root,{
      layout:view.cardLayout??'compact',size:view.cardSize??'m',icon:view.cardIcon!==false,wrap:view.wrap===true,
      cover,colored:view.colorColumns!==false,laneLines:view.laneLines===true,subItems:view.boardSubItems??'off',
    },columns.filter(prop=>prop!==cover));
    // Obsidian gives an open menu or modal its own higher-priority key scope.
    const scope=new Scope(app.scope);
    scope.register([],'Escape',event=>{
      if(event.defaultPrevented||event.isComposing||event.repeat||!selection.size||
          !root.contains(event.target)||isInput(event.target)||
          root.ownerDocument.body.classList.contains('buba-base-dragging'))return true;
      rowsController.clear();
      rowsController.refocus();
      return false;
    });
    let scopePushed=false;
    const popScope=()=>{
      if(!scopePushed)return;
      scopePushed=false;
      app.keymap.popScope(scope);
    };
    observe(root,'focusin',()=>{
      if(scopePushed)return;
      scopePushed=true;
      app.keymap.pushScope(scope);
    });
    observe(root,'focusout',event=>{
      if(!root.contains(event.relatedTarget))popScope();
    });
    rootScope.addEventListener('abort',popScope,{once:true});
  }else{
    layout=new RowsLayout(ctx,root,view.type,columns);
    nav=new CellNav({
      app,db,root,selection,fileByPath,layout:()=>layout,refresh:redrawSelection,open,peek,cellText,
      indexOf,
      pastePortable:(text,files,columns,start,rect)=>{
        if(!editable||!active())return;
        const byColumn=columns.map(props.fieldFor);
        return mutate(clipboardChanges(text,files.map(rowFor),byColumn,start,rect));
      },
      clearPortable:cells=>run(()=>{
        if(!editable||!active())return;
        const byId=new Map();
        for(const {file,prop} of cells){
          const field=props.fieldFor(prop),row=rowFor(file);
          if(!field||!row||!db.portable.canWrite(file,prop))continue;
          const value=field.type==='title'?'':null;
          if(!writableFieldValue(field,value))continue;
          if(!byId.has(row.id))byId.set(row.id,Object.create(null));
          byId.get(row.id)[field.id]=value;
        }
        if(byId.size)return mutate({op:'rows.patch',rows:[...byId].map(([rowId,values])=>({rowId,values}))});
      }),
    });
    nav.attach((element,type,listener,capture)=>observe(element,type,listener,{capture}));
    observe(root,'keydown',event=>{
      if(event.defaultPrevented||isInput(event.target))return;
      if((event.ctrlKey||event.metaKey)&&event.code==='KeyA'){
        selection.all(order());redrawSelection();event.preventDefault();return;
      }
      if(editable&&(event.ctrlKey||event.metaKey)&&['KeyZ','KeyY'].includes(event.code)&&!event.altKey){
        event.preventDefault();
        const redo=event.code==='KeyY'||event.shiftKey;
        void run(()=>mutate({op:redo?'history.redo':'history.undo'}));
        return;
      }
      if(nav.key(event)===false)event.preventDefault();
    });
  }
  rowsController.attachSelection((element,type,listener,capture)=>observe(element,type,listener,{capture}));
  loadData();
  rowsController.sync();
  const scroller=layout.scroller,viewport=baseViewport(scroller);
  observe(scroller,'scroll',requestUpdate,{passive:true});
  if(viewport!==scroller)observe(viewport,'scroll',requestUpdate,{passive:true});
  const outer=scrollBox(scroller);
  if(outer!==scroller&&outer!==viewport)observe(outer,'scroll',requestUpdate,{passive:true});
  observer=new win.ResizeObserver(requestUpdate);
  observer.observe(root);
  const stopKeyboard=Platform.isMobile?watchPhoneTableKeyboard(root.ownerDocument):null;
  const stopFieldScroll=Platform.isMobile?keepFieldAboveKeyboard(root,()=>scrollBox(scroller),false):null;
  requestUpdate();
  return {
    ctx,layout,selection:selections,dropContext,
    getScroll:()=>({left:scroller.scrollLeft,top:outer.scrollTop}),
    setScroll:position=>{
      scroller.scrollLeft=position.left;
      outer.scrollTop=position.top;
      requestUpdate();
    },
    showCreate:()=>layout?.phoneCreateShown?.(),
    destroy(){
      controller.abort();
      observer.disconnect();
      if(frame)win.cancelAnimationFrame(frame);
      stopKeyboard?.();
      stopFieldScroll?.();
      rowsController.destroy();
      for(const [draft,off] of inlineCreations){
        off();
        if(draft.touched&&!draft.done)options.retainCreation?.(draft.title);
      }
      inlineCreations.clear();
      layout.destroy();
    },
  };
}
