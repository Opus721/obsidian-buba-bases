import {applyGraphRequest,getTable,replaceTable} from './graph.mjs';
import {validateParentField} from './hierarchy.mjs';

const modes=new Set(['nested','flat','off']), scopes=new Set(['parents','all','subs']);

export function managesSubitems(table){
  return Object.hasOwn(table,'subitemsShow')||Object.hasOwn(table,'subitemsParentHint');
}

function parentField(table,id){
  return table.fields.find(field=>field.id===id&&field.type==='relation'&&field.target===table.id&&
    !field.reverseOf&&!field.portableArchive&&field.limit==='one');
}

export function subitemsMetadataValid(table){
  if(!managesSubitems(table))return true;
  return modes.has(table.subitemsShow)&&scopes.has(table.subitemsInclude)&&
    (table.subitems==null||!!parentField(table,table.subitems))&&
    (table.subitemsParentHint==null||typeof table.subitemsParentHint==='string');
}

export function subitemsForView(table,view){
  if(!view||view.type==='cards'||!managesSubitems(table)||!subitemsMetadataValid(table))return view;
  if(!table.subitems){
    return table.subitemsParentHint&&view.parentField===table.subitemsParentHint
      ? {...view,parentField:undefined} : view;
  }
  return {
    ...view,parentField:table.subitems,
    ...(view.type==='board'?{boardSubItems:view.boardSubItems??'flat'}:{
      subitemsMode:{show:table.subitemsShow,include:table.subitemsInclude},
    }),
  };
}

function description(value,fallback){
  const label=value??fallback;
  if(typeof label!=='string'||!label.trim()||label.length>200||/[\u0000-\u001f\u007f]/.test(label))throw Error('Неверное название свойства');
  return label.trim();
}

export async function changeTableSubitems({io,state,request,next,table,edits}){
  if(!subitemsMetadataValid(table))throw Error('Настройки подэлементов недоступны');
  const {enabled,viewId,columnScope}=request;
  const view=viewId===undefined?null:table.views.find(view=>view.id===viewId);
  if(viewId!==undefined&&!view)throw Error('Неизвестный вид');
  const previousParent=table.subitems??(!managesSubitems(table)?view?.parentField:null);
  if(request.op==='table.subitems.mode'){
    const {show,include}=request.settings??{};
    if(!previousParent||!modes.has(show)||!scopes.has(include))throw Error('Неверный режим подэлементов');
    if(show===table.subitemsShow&&include===table.subitemsInclude)return null;
    if(!managesSubitems(table))await validateParentField(io,state,table,previousParent);
    return replaceTable(next,table.id,{...table,subitems:previousParent,subitemsShow:show,subitemsInclude:include});
  }
  if(typeof enabled!=='boolean')throw Error('Неверное состояние подэлементов');
  if(managesSubitems(table)&&Boolean(table.subitems)===enabled)return null;
  const patch={subitemsShow:table.subitemsShow??'nested',subitemsInclude:table.subitemsInclude??'all'};
  if(!enabled){
    if(!previousParent)return null;
    return replaceTable(next,table.id,{...table,...patch,subitems:null,subitemsParentHint:previousParent});
  }
  const hint=table.subitemsParentHint??previousParent;
  const remembered=typeof hint==='string'?parentField(table,hint):null;
  if(hint&&!remembered)throw Error('Сохранённое родительское свойство недоступно');
  let parent=remembered??table.fields.find(field=>parentField(table,field.id)&&
    table.fields.some(reverse=>reverse.type==='relation'&&reverse.target===table.id&&reverse.reverseOf===field.id&&!reverse.portableArchive));
  if(parent)await validateParentField(io,state,table,parent.id);
  else{
    const used=new Set(table.fields.map(field=>field.prop));
    const makeField=(label,key)=>{
      let name=label;
      for(let suffix=2;used.has('note.'+name);suffix++)name=label+' '+suffix;
      const prop='note.'+name;
      used.add(prop);
      return {id:key,prop,label:name};
    };
    parent={...makeField(description(request.labels?.parent,'Parent item'),request.parentId),
      type:'relation',limit:'one',target:table.id};
    const reverseField=makeField(description(request.labels?.children,'Sub-items'),request.reverseId);
    const placement=view&&!view.locked?{viewId,...(columnScope?{columnScope}:{}),reverseViewId:viewId,
      ...(columnScope?{reverseColumnScope:columnScope}:{})}:{};
    next=await applyGraphRequest(io,state,{...request,op:'relation.add',field:parent,reverseField,
      viewId:undefined,columnScope:undefined,...placement},next,edits);
    table=getTable(next,table.id);
  }
  return replaceTable(next,table.id,{...table,...patch,subitems:parent.id,subitemsParentHint:null});
}
