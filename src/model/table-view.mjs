import {matchFilter,filterOpsOf,FILTER_DEPTH,FILTER_MAX,groupRows,valueKeys,arrangeGroups,parseGroupPrefs,defaultGroupOrder,summarize,offers} from './released-views.mjs';

import {doneField,rowIsDone} from './released-rollup.mjs';
import {dateBucket,dateBucketLabel,bucketDate,DATE_BUCKETS,datePeriodKey,datePeriodStart,datePeriodLabel,weekStart} from './released-views.mjs';
import {relationIdentities,relationGroups,relationTargetLabel,relationFilterToken} from './graph-projection.mjs';
import {prepareRawFilters} from './raw-filter.mjs';
import {boardSubitems} from './hierarchy.mjs';
import {subitemsForView} from './subitems-settings.mjs';
import {STORED_VIEW_LAYOUTS,projectViewForDisplay} from './view-config.mjs';
import {letterKey,statusGroupKey,statusGroupSample,statusGroupOrder} from './released-views.mjs';
export function effectiveView(table,view){
  view=subitemsForView(table,projectViewForDisplay(table,view));
  if(!table.filterTree)return view;
  const filterTree=view?.filterTree?{kind:'group',conj:'and',items:[table.filterTree,view.filterTree]}:table.filterTree;
  return {...view,filterTree};
}
export function portableFilterOps(field){
  const native=filterOpsOf(field);
  return ['date','created','edited'].includes(field.type)?[...new Set([...native,'overdue','thisWeek','next7'])]:native;
}
export function summaryKind(field){
  return field.type==='number'?'number':['date','created','edited'].includes(field.type)?'date':field.type==='checkbox'?'checkbox':'other';
}
export function validateFilterTree(fields,tree){
  if(tree?.kind!=='group')throw Error('Expected filter group');
  const byId=new Map(fields.map(f=>[f.id,f]));
  let count=0;
  function validateNode(node,depth){
    if(!node||++count>FILTER_MAX)throw Error('Invalid filter tree');
    if(node.kind==='group'){
      if(depth>FILTER_DEPTH||!['and','or','not'].includes(node.conj)||!Array.isArray(node.items))throw Error('Invalid filter group');
      for(const item of node.items)validateNode(item,depth+1);
    }else if(node.kind==='raw'){
      if(!Object.hasOwn(node,'data')||node.data===undefined)throw Error('Missing raw filter source');
    }else{
      const f=byId.get(node.prop);
      if(node.kind!=='rule'||!f||!portableFilterOps(f).includes(node.op))throw Error('Invalid filter rule');
    }
  }
  validateNode(tree,0);
}
export function validateView(doc,view,{acceptBoardSize=false}={}){
  const fields=new Map(doc.fields.map(f=>[f.id,f]));
  const fieldIds=ids=>Array.isArray(ids)&&new Set(ids).size===ids.length&&ids.every(id=>fields.has(id));
  if(!view||!STORED_VIEW_LAYOUTS.includes(view.type)||typeof view.id!=='string'||typeof view.name!=='string'||!view.name.trim()||!fieldIds(view.columns))throw Error('Unsupported view definition');
  if(view.filter!==undefined&&(!Array.isArray(view.filter)||view.filter.some(rule=>!fields.has(rule?.field)||rule.op!=='eq'||
    (rule.value!==null&&!['number','string','boolean'].includes(typeof rule.value)))))throw Error('Unsupported filter');
  if(view.filterTree!=null)validateFilterTree(doc.fields,view.filterTree);
  if(view.sort!==undefined&&(!Array.isArray(view.sort)||view.sort.some(rule=>!fields.has(rule?.field)||!['asc','desc'].includes(rule.direction))))throw Error('Unsupported sort');
  if(view.sum!==undefined&&fields.get(view.sum)?.type!=='number')throw Error('Sum requires a number field');
  for(const id of [view.group,view.subgroup])if(id!=null&&!fields.has(id))throw Error('Unknown grouping field');
  if(view.subgroup&&(!view.group||view.group===view.subgroup))throw Error('Invalid subgroup');
  if(view.summaries!=null){
    if(typeof view.summaries!=='object'||Array.isArray(view.summaries))throw Error('Invalid summaries');
    for(const [id,key] of Object.entries(view.summaries))if(!fields.has(id)||!offers(summaryKind(fields.get(id)),key))throw Error('Unsupported calculation');
  }
  if(view.widths!=null){
    if(typeof view.widths!=='object'||Array.isArray(view.widths))throw Error('Invalid widths');
    for(const [id,px] of Object.entries(view.widths))if(!fields.has(id)||!Number.isInteger(px)||px<40||px>2000)throw Error('Invalid column width');
  }
  if(view.frozen!=null&&(!Number.isInteger(view.frozen)||view.frozen<0||view.frozen>view.columns.length))throw Error('Invalid frozen column count');
  if(view.density!=null&&!['compact','medium','spacious'].includes(view.density))throw Error('Unknown list density');
  if(view.cardSize!=null){
    const boardSize=['s','m','l'].includes(view.cardSize);
    const legacySize=Number.isFinite(view.cardSize)&&view.cardSize>=50&&view.cardSize<=800;
    if(!(view.type==='cards'?legacySize||acceptBoardSize&&boardSize:boardSize))throw Error('Unknown card size');
  }
  if(view.cardLayout!=null&&!['compact','linear'].includes(view.cardLayout))throw Error('Unknown card layout');
  if(view.boardSubItems!==undefined&&!['card','flat','off'].includes(view.boardSubItems))throw Error('Unknown board sub-items display mode');
  if(view.boardSubItemsInclude!==undefined&&!['parents','all','subs'].includes(view.boardSubItemsInclude))throw Error('Unknown board sub-items inclusion');
  if([view.phoneTwoLines,view.wrap].some(value=>value!=null&&typeof value!=='boolean'))throw Error('Invalid layout flag');
  validateExtendedSettings(view,fields,fieldIds);
  if(view.groupPrefs!=null){
    if(typeof view.groupPrefs!=='object'||Array.isArray(view.groupPrefs))throw Error('Invalid group settings');
    for(const [id,prefs] of Object.entries(view.groupPrefs)){
      if(!fields.has(id)||!prefs||typeof prefs!=='object'||Array.isArray(prefs))throw Error('Invalid group settings');
      for(const [k,v] of Object.entries(prefs)){
        if(['order','hidden','collapsed'].includes(k)&&Array.isArray(v)&&v.every(x=>typeof x==='string'))continue;
        if(['hideEmpty','desc'].includes(k)&&typeof v==='boolean')continue;
        if(k==='dates'&&['date','created','edited'].includes(fields.get(id)?.type)&&['day','week','month','year','relative'].includes(v))continue;
        if(k==='by'&&((v==='group'&&fields.get(id).type==='status')||(v==='letter'&&['text','title'].includes(fields.get(id).type))))continue;
        if(['order','hidden','collapsed','hideEmpty','desc','dates','by'].includes(k))throw Error('Unknown group setting');
      }
    }
  }
}
function validateExtendedSettings(view,fields,fieldIds){
  if(view.image!=null&&!fields.has(view.image))throw Error('Unknown image property');
  if(view.imageFit!=null&&!['cover','contain'].includes(view.imageFit))throw Error('Unknown image fit');
  if(view.imageAspectRatio!=null&&(!Number.isFinite(view.imageAspectRatio)||view.imageAspectRatio<.25||view.imageAspectRatio>2.5))throw Error('Invalid image aspect ratio');
  if(view.cover!=null&&fields.get(view.cover)?.type!=='files')throw Error('Cover requires a files field');
  if(view.limit!=null&&(!Number.isSafeInteger(view.limit)||view.limit<0))throw Error('Invalid result limit');
  if(view.propertyLabels!=null){
    if(typeof view.propertyLabels!=='object'||Array.isArray(view.propertyLabels)||Object.entries(view.propertyLabels).some(([id,label])=>
      !fields.has(id)||typeof label!=='string'||!label.trim()||label.length>250))throw Error('Invalid property display names');
  }
  if(view.rowHeight!=null&&!['','short','medium','tall','extra'].includes(view.rowHeight))throw Error('Unknown row height');
  if(view.markers!=null&&!['bullet','number','none'].includes(view.markers))throw Error('Unknown list marker');
  if(view.separator!=null&&(typeof view.separator!=='string'||view.separator.length>100||/[\r\n]/.test(view.separator)))throw Error('Invalid property separator');
  for(const key of ['indentProperties','cardIcon','colorColumns','laneLines','groupLines','verticalLines','alignColumns','listHoverReveal','locked'])
    if(view[key]!=null&&typeof view[key]!=='boolean')throw Error('Invalid layout flag: '+key);
  if(view.listPin!=null&&view.listPin!==false&&!fields.has(view.listPin))throw Error('Unknown pinned list field');
  if(view.listWidths!=null&&(typeof view.listWidths!=='object'||Array.isArray(view.listWidths)||Object.entries(view.listWidths).some(([id,value])=>
    !fields.has(id)||!Number.isInteger(value)||value<1||value>2000)))throw Error('Invalid list column width');
  if(view.phoneColumns!=null&&!fieldIds(view.phoneColumns))throw Error('Invalid phone columns');
  if(view.relationCountProps!=null&&(!fieldIds(view.relationCountProps)||view.relationCountProps.some(id=>fields.get(id).type!=='relation')))
    throw Error('Count display requires relation fields');
  if(view.openRowsIn!=null&&!['center','page'].includes(view.openRowsIn))throw Error('Unknown record open mode');
}
export function defaultsForView(view,fields=[]){
  const relations=new Set(fields.filter(f=>f.type==='relation').map(f=>f.id));
  const defaults=Object.create(null);
  function set(id,value){
    if(relations.has(id))return;
    if(Object.hasOwn(defaults,id)&&defaults[id]!==value)throw Error('Ambiguous filter defaults');
    defaults[id]=value;
  }
  for(const rule of view?.filter||[])set(rule.field,rule.value);
  function walk(n){
    if(n.kind==='group'){if(n.conj==='and')n.items.forEach(walk);}
    else if(n.op==='is'&&n.value!=null)set(n.prop,n.value);
    else if(n.op==='checked'||n.op==='unchecked')set(n.prop,n.op==='checked');
  }
  if(view?.filterTree)walk(view.filterTree);
  return defaults;
}
const collator=new Intl.Collator('ru',{numeric:true,sensitivity:'base'});
function compare(a,b){
  if(a===b)return 0;
  if(a==null)return b==null?0:1;
  if(b==null)return -1;
  if(typeof a==='number'&&typeof b==='number')return a-b;
  return collator.compare(String(a),String(b));
}
const stored=(row,id)=>row.values[id];
export function projectTable(view,rows,fields=[],read=stored,calendar={},activeRows=rows){
  const byId=new Map(fields.map(f=>[f.id,f]));
  const now=new Date(),today=calendar.today??{year:now.getFullYear(),month:now.getMonth()+1,day:now.getDate()};
  const status=doneField(fields);
  const isRelation=id=>byId.get(id)?.type==='relation';
  function portableFilter(node){
    if(node.kind==='group')return {...node,items:node.items.map(portableFilter)};
    return isRelation(node.prop)&&typeof node.value==='string'?{...node,value:relationFilterToken(node.value)}:node;
  }
  let rawFilters,diagnostic;
  try{rawFilters=prepareRawFilters(view.filterTree,fields);}
  catch(error){diagnostic='Исходный фильтр: '+error.message;}
  const tree=rawFilters?.tree?portableFilter(rawFilters.tree):null;
  function legacy(row,rule){
    const value=read(row,rule.field);
    if(!isRelation(rule.field))return (value??null)===rule.value;
    const keys=relationIdentities(value);
    return rule.value===null?keys.length===0:keys.includes(rule.value);
  }
  function filterValue(row,id){
    if(rawFilters.expressions.has(id)){
      try{return {type:'checkbox',raw:rawFilters.expressions.get(id)(fieldId=>read(row,fieldId))};}
      catch(error){diagnostic='Исходный фильтр: '+error.message;return {type:'checkbox',raw:false};}
    }
    const f=byId.get(id),raw=read(row,id);
    return isRelation(id)?{...f,type:'multi',raw:relationIdentities(raw).map(relationFilterToken)}:{...f,raw};
  }
  const filtered=diagnostic?[]:rows.filter(row=>(view.filter||[]).every(rule=>legacy(row,rule))&&
    (!tree||matchFilter(tree,id=>filterValue(row,id),today,{language:calendar.language??'ru',rowDone:!!status&&rowIsDone(status,{[status.prop.slice(5)]:read(row,status.id)??row.values[status.id]})})));
  if(diagnostic)filtered.length=0;
  const subitems=boardSubitems(view,filtered,activeRows);
  let selected=subitems?.rows??filtered;
  const flat=view.subitemsMode?.show==='flat'?view.subitemsMode.include:null;
  if(view.parentField&&flat&&flat!=='all'){
    const active=new Set(activeRows.map(row=>row.id));
    selected=selected.filter(row=>{
      const parent=row.values[view.parentField]?.[0];
      const child=parent?.kind==='internal'&&parent.rowId!==row.id&&active.has(parent.rowId);
      return child===(flat==='subs');
    });
  }
  if(view.sort?.length)selected.sort((a,b)=>{
    for(const rule of view.sort){
      const left=read(a,rule.field),right=read(b,rule.field);
      const diff=isRelation(rule.field)?compareRelationValues(left,right):compare(left,right);
      if(diff)return rule.direction==='asc'?diff:-diff;
    }
    return 0;
  });
  if(view.limit>0&&selected.length>view.limit)selected=selected.slice(0,view.limit);
  const sum=view.sum?selected.reduce((s,row)=>{const val=read(row,view.sum);return s+(typeof val==='number'?val:0);},0):null;
  const summaries=Object.fromEntries(Object.entries(view.summaries||{}).map(([id,key])=>
    [id,summarize(key,selected.map(row=>isRelation(id)?relationIdentities(read(row,id)):read(row,id)),summaryKind(byId.get(id)))]));
  return {rows:selected,sum,summaries,...(subitems?{subitems}:{}),...(diagnostic?{diagnostic}:{})};
}
function compareIdentity(a,b){return a===b?0:a<b?-1:1;}
function compareRelationValues(left,right){
  const a=relationGroups(left).filter(x=>x.key),b=relationGroups(right).filter(x=>x.key);
  const compareTargets=(x,y)=>collator.compare(relationTargetLabel(x.value),relationTargetLabel(y.value))||compareIdentity(x.key,y.key);
  a.sort(compareTargets);b.sort(compareTargets);
  for(let i=0;i<Math.min(a.length,b.length);i++){
    const cmp=compareTargets(a[i],b[i]);if(cmp)return cmp;
  }
  return a.length-b.length;
}
function dateGroups(rows,field,prefs,read,{today,language='ru'}){
  if(!today){
    const now=new Date();
    today={year:now.getFullYear(),month:now.getMonth()+1,day:now.getDate()};
  }
  const relative=prefs.dates==='relative',start=weekStart(language);
  const groups=groupRows(rows,row=>{
    const raw=read(row,field.id),key=relative?dateBucket(raw,today):datePeriodKey(raw,prefs.dates,start);
    return [{key,value:null}];
  });
  const defaults=relative?[...DATE_BUCKETS]:defaultGroupOrder('text',undefined,groups.keys(),prefs.desc);
  const {shown}=arrangeGroups(defaults,key=>groups.get(key)?.items.length||0,prefs);
  return shown.filter(key=>groups.has(key)).map(key=>({
    key,label:relative?dateBucketLabel(key):key?datePeriodLabel(key,prefs.dates,today.year,language):'Без значения',
    sample:relative?bucketDate(key,today):datePeriodStart(key),items:groups.get(key).items,collapsed:prefs.collapsed.includes(key)
  }));
}
export function groupsFor(rows,field,settings={},read=stored,calendar={}){
  if(!field)return [{key:'',label:'',sample:null,items:rows,collapsed:false}];
  const prefs=parseGroupPrefs(settings);
  if(prefs.dates&&prefs.dates!=='day'&&['date','created','edited'].includes(field.type))return dateGroups(rows,field,prefs,read,calendar);
  if(prefs.by==='group'&&field.type==='status'){
    const groups=groupRows(rows,row=>[{key:statusGroupKey(read(row,field.id),field.options),value:null}]);
    const {shown}=arrangeGroups(statusGroupOrder(groups.keys(),prefs.desc),key=>groups.get(key)?.items.length||0,prefs);
    const labels=(calendar.language??'ru').startsWith('ru')?{todo:'Не начато',progress:'В работе',done:'Готово'}:
      {todo:'Not started',progress:'In progress',done:'Done'};
    return shown.map(key=>({key,label:labels[key]??'Без значения',sample:statusGroupSample(key,field.options),items:groups.get(key)?.items??[],collapsed:prefs.collapsed.includes(key)}));
  }
  if(prefs.by==='letter'&&['text','title'].includes(field.type)){
    const groups=groupRows(rows,row=>[{key:letterKey(read(row,field.id)),value:null}]);
    const {shown}=arrangeGroups(defaultGroupOrder('text',undefined,groups.keys(),prefs.desc),key=>groups.get(key)?.items.length||0,prefs);
    return shown.map(key=>({key,label:key||'Без значения',sample:undefined,fixed:true,items:groups.get(key).items,collapsed:prefs.collapsed.includes(key)}));
  }
  const relation=field.type==='relation';
  const groups=groupRows(rows,row=>relation?relationGroups(read(row,field.id)):valueKeys(read(row,field.id),field.type));
  const labels=new Map(),counts=new Map();
  if(relation)for(const [key,group] of groups){
    const label=key?relationTargetLabel(group.sample):'Без значения';
    labels.set(key,label);counts.set(label,(counts.get(label)??0)+1);
  }
  const defaults=defaultGroupOrder(field.type,field.options,groups.keys(),prefs.desc);
  if(relation)defaults.sort((a,b)=>{
    if(!a||!b)return a===b?0:a?-1:1;
    const cmp=collator.compare(labels.get(a),labels.get(b))||compareIdentity(a,b);
    return prefs.desc?-cmp:cmp;
  });
  const {shown}=arrangeGroups(defaults,key=>groups.get(key)?.items.length||0,prefs);
  const groupLabel=key=>{
    if(!relation)return key||'Без значения';
    const label=labels.get(key)??key;
    return key&&counts.get(label)>1?label+' · '+key:label;
  };
  return shown.map(key=>({key,label:groupLabel(key),sample:groups.get(key)?.sample??(key||null),
    items:groups.get(key)?.items||[],collapsed:prefs.collapsed.includes(key)}));
}
