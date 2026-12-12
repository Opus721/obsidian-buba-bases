import {duplicatedView,movedView,withoutView} from './released-views.mjs';
import {validateColorRules} from './color-rules.mjs';
import {validateView} from './table-view.mjs';
import {EXTENDED_VIEW_OPTIONS,normalizeLegacyCardsView,sameViewSettings} from './view-config.mjs';

export const VIEW_FEATURE='portable-views-v1';
const options=new Set(['parentField','collapsedRows','colorRules','type','name','columns','filter','filterTree','sort','sum','summaries','group','subgroup','groupPrefs','density','cardSize','cardLayout','boardSubItems','boardSubItemsInclude','wrap','widths','frozen','phoneTwoLines',...EXTENDED_VIEW_OPTIONS]);
const unsettable=new Set(['sum','filterTree','subgroup','group','parentField',...EXTENDED_VIEW_OPTIONS.filter(key=>key!=='cover'&&key!=='listPin')]);
const groupOptions=new Set(['order','hidden','collapsed','hideEmpty','desc','dates','by','pinned']);

function preserveGroupSettings(previous,next){
  if(!next||Array.isArray(next)||typeof next!=='object')return next;
  const merged=new Map(Object.entries(next));
  for(const [id,prefs] of Object.entries(previous??{})){
    const unknown=Object.entries(prefs??{}).filter(([key])=>!groupOptions.has(key));
    if(!unknown.length)continue;
    const patch=merged.get(id);
    if(patch!==undefined&&(!patch||Array.isArray(patch)||typeof patch!=='object'))continue;
    merged.set(id,{...patch,...Object.fromEntries(unknown)});
  }
  return Object.fromEntries(merged);
}

export function insertViewField(table,request,fieldId){
  const {viewId,showInView,beforeFieldId,afterFieldId,columnScope}=request;
  if(viewId===undefined){
    if([showInView,beforeFieldId,afterFieldId,columnScope].some(value=>value!==undefined))throw Error('View placement requires a view ID');
    return table;
  }
  const view=table.views.find(v=>v.id===viewId);
  if(!view)throw Error('Unknown view');
  if(showInView!==undefined&&typeof showInView!=='boolean')throw Error('Invalid field visibility');
  if(showInView===false)return table;
  if(columnScope!==undefined&&!['desktop','phone'].includes(columnScope))throw Error('Unknown view column scope');
  const key=columnScope==='phone'?'phoneColumns':'columns';
  if(beforeFieldId!==undefined&&afterFieldId!==undefined)throw Error('Choose one insertion location');
  const columns=[...(view[key]??view.columns)],near=beforeFieldId??afterFieldId;
  let at=near===undefined?columns.length:columns.indexOf(near);
  if(at<0)throw Error('Unknown insertion anchor');
  if(afterFieldId!==undefined)at++;
  columns.splice(at,0,fieldId);
  return {...table,views:changeViews(table,{op:'view.configure',viewId,settings:{[key]:columns}})};
}
export function changeViews(table,request){
  const views=table.views;
  const index=views.findIndex(view=>view.id===request.viewId);
  const at={index,name:views[index]?.name};
  const newId=id=>{
    if(typeof id!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id)||views.some(v=>v.id===id))throw Error('Invalid or duplicate view ID');
    return id;
  };
  const title=name=>{
    if(typeof name!=='string'||!name.trim())throw Error('A view name is required');
    return name;
  };
  if(request.op==='view.add'){
    const v={...request.view,id:newId(request.view?.id)};
    title(v.name);
    if(Object.keys(v).some(k=>k!=='id'&&!options.has(k)))throw Error('Unsupported view setting');
    if(v.colorRules!==undefined)validateColorRules(table.fields,v.colorRules);
    validateView(table,v);
    return [...views,normalizeLegacyCardsView(table,v)];
  }
  if(index<0)throw Error('Unknown view');
  const oldView=views[index];
  if(oldView.locked===true&&request.op!=='view.duplicate'&&
    !(request.op==='view.configure'&&request.settings?.locked===false&&Object.keys(request.settings).length===1&&!request.fieldChanges?.length))
    throw Error('View locked');
  switch(request.op){
    case 'view.duplicate':{
      const id=newId(request.newId),name=title(request.name);
      const sourceName=request.sourceName===undefined?oldView.name:title(request.sourceName);
      let source=views;
      if(sourceName!==oldView.name){
        if(oldView.locked===true)throw Error('View locked');
        if(name===sourceName||views.some(view=>view.name===name||view.name===sourceName))
          throw Error('A view name is already in use');
        source=changeViews(table,{op:'view.configure',viewId:oldView.id,settings:{name:sourceName}});
      }
      const result=duplicatedView(source,{index,name:sourceName},name);
      result[index+1]=normalizeLegacyCardsView(table,{...result[index+1],id});
      return result;
    }
    case 'view.remove':
      if(views.length===1)throw Error('The last view must remain');
      return withoutView(views,at);
    case 'view.move':
      if(!Number.isInteger(request.index)||request.index<0||request.index>=views.length)throw Error('Invalid view position');
      return movedView(views,at,request.index);
    case 'view.configure':{
      const settings=request.settings;
      if(!settings||Array.isArray(settings)||typeof settings!=='object')throw Error('Unsupported view setting');
      const keys=Object.keys(settings);
      if(keys.some(k=>!options.has(k)))throw Error('Unsupported view setting');
      let view={...oldView,...settings};
      title(view.name);
      if(view.collapsedRows!==undefined&&(!Array.isArray(view.collapsedRows)||view.collapsedRows.some(v=>typeof v!=='string')))throw Error('Invalid collapsed row IDs');
      for(const key of keys)if(settings[key]===null&&unsettable.has(key))delete view[key];
      if(Array.isArray(settings.columns)&&Number.isInteger(oldView.frozen)&&!Object.hasOwn(settings,'frozen'))view.frozen=Math.min(oldView.frozen,settings.columns.length);
      if(Object.hasOwn(settings,'groupPrefs'))view.groupPrefs=preserveGroupSettings(oldView.groupPrefs,settings.groupPrefs);
      if(view.type==='cards'&&(keys.length||request.fieldChanges?.length)){
        validateView(table,view,{acceptBoardSize:true});
        view=!request.fieldChanges?.length&&sameViewSettings(table,oldView,view)?oldView:normalizeLegacyCardsView(table,view);
      }else if(oldView.type==='cards'&&view.type!=='cards'){
        const {type,cardSize}=view;
        if(Object.hasOwn(settings,'cardSize')&&typeof cardSize==='number')throw Error('Unknown card size');
        view={...normalizeLegacyCardsView(table,{...view,type:'cards'}),type};
      }
      if(view.colorRules!==undefined)validateColorRules(table.fields,view.colorRules);
      validateView(table,view);
      return views.map((old,i)=>i===index?view:old);
    }
    default:throw Error('Unknown view operation');
  }
}
