import {parseExpression,ruleExpression,isOwnRule} from '../../vendor/buba-obsidian/src/core/bases/filter-tree.ts';
import {compileFormula} from '../model/formula.mjs';
import {portableFilterOps,validateFilterTree} from '../model/table-view.mjs';
import {fileIcons} from './native-host-values.mjs';

const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const groups=new Set(['and','or','not']);
const dateLike=new Set(['date','created','edited']);
const group=(conj,items)=>({kind:'group',conj,items});

function nativeGroup(value){
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  const keys=Object.keys(value);
  const key=keys[0];
  return keys.length===1&&groups.has(key)&&Array.isArray(value[key]) ? [key,value[key]] : null;
}

function booleanResult(node){
  if(node.type==='binary')return ['==','!=','>','>=','<','<=','&&','||'].includes(node.op);
  if(node.type==='unary')return node.op==='!';
  if(node.type==='literal')return typeof node.value==='boolean';
  if(node.type==='call'&&node.name==='if')return node.args.length===3&&node.args.slice(1).every(booleanResult);
  return node.type==='method'&&['contains','startsWith','endsWith','isEmpty','isTruthy'].includes(node.name);
}

export function nativeFilterDraft({table,view,properties}){
  const originalById=new Map([...properties].map(([key,field])=>[field.id,{key,field}]));
  const fieldOf=prop=>properties.get(prop)??{type:'text'};
  const originals=new Map();
  function remember(serialized,node){
    const key=JSON.stringify(serialized);
    const prev=originals.get(key);
    if(!prev)originals.set(key,{node});
    else if(!same(prev.node,node))prev.ambiguous=true;
    return serialized;
  }
  function encode(node){
    if(node.kind==='group'){
      if(!node.items.length)return null;
      const children=node.items.map(encode);
      if(children.some(child=>child===null))return null;
      return {[node.conj]:children};
    }
    if(node.kind==='raw'){
      if(typeof node.data!=='string')return null;
      try{rawRule(node.data,new Map(),false);}
      catch{return null;}
      return remember(node.data,node);
    }
    const found=originalById.get(node.prop);
    if(!found||found.field.type==='relation')return null;
    const rule={...node,prop:found.key};
    const info=found.field;
    if(isOwnRule(rule,{...info,computed:info.type==='file'&&dateLike.has(info.fileProperty)}))return null;
    const text=ruleExpression(rule,dateLike.has(info.type)?'date':info.type);
    return text ? remember(text,node) : null;
  }
  function project(tree){
    if(!tree)return {initial:null,retained:[]};
    const retained=[];
    if(tree.conj!=='and'){
      const initial=encode(tree);
      return initial ? {initial,retained} : {initial:null,retained:[{at:0,node:tree,whole:true}]};
    }
    const visible=[];
    tree.items.forEach((node,at)=>{
      const data=encode(node);
      if(data===null)retained.push({at,node});
      else visible.push(data);
    });
    return {initial:visible.length?{and:visible}:null,retained};
  }
  function materialize(prop,staged){
    const known=properties.get(prop)??staged.get(prop);
    if(known)return known;
    const name=prop.slice(5);
    if(!prop.startsWith('file.')||name!=='file'&&!Object.hasOwn(fileIcons,name))throw Error('Свойство отсутствует в этой таблице: '+prop);
    const id=crypto.randomUUID();
    const field={id,prop:'note.'+id,label:name,type:'file',fileProperty:name};
    staged.set(prop,field);
    return field;
  }
  function rawRule(source,staged,allowNew=true){
    const formula=compileFormula(source);
    if(!booleanResult(formula.tree))throw Error('Условие должно возвращать true или false: '+source);
    for(const {space,key} of formula.references){
      const prop=space+'.'+key;
      if(allowNew)materialize(prop,staged);
      else if(!properties.has(prop))throw Error('Неизвестное свойство: '+prop);
    }
    return {kind:'raw',data:source};
  }
  const base=project(table.filterTree);
  const currentView=project(view.filterTree);
  let baseDraft=base.initial,viewDraft=currentView.initial;
  const count=base.retained.length+currentView.retained.length+(view.filter?.length??0);
  function restore(data,staged,validate){
    if(typeof data==='string'){
      const old=originals.get(JSON.stringify(data));
      if(old?.ambiguous&&validate)throw Error('Одинаково записанные условия имеют разный смысл. Измените их в фильтре Buba.');
      if(old)return structuredClone(old.node);
      if(!validate)return {kind:'raw',data};
      const parsed=parseExpression(data,fieldOf);
      const field=parsed&&properties.get(parsed.prop);
      if(field&&!field.portableArchive&&portableFilterOps(field).includes(parsed.op)){
        const portable={kind:'rule',prop:field.id,op:parsed.op,...parsed.value!==undefined&&{value:parsed.value}};
        // Primitive number and explicit true comparisons share the portable operators' meaning.
        // Text expressions and other formulas retain their exact source instead of being recast.
        if(field.type==='number'&&typeof parsed.value==='number'||
          field.type==='checkbox'&&/(?:==|!=)\s*true\s*$/.test(data)||
          dateLike.has(field.type)&&/\.date\(\)/.test(data))return portable;
      }
      try{return rawRule(data,staged);}
      catch(error){throw Error('Выражение нельзя применить к переносимой базе: '+data+'. '+error.message,{cause:error});}
    }
    const parsed=nativeGroup(data);
    if(!parsed)throw Error('Obsidian передал неизвестный формат фильтра');
    return group(parsed[0],parsed[1].map(node=>restore(node,staged,validate)));
  }
  function merged(data,previous,staged,validate){
    let visible=data ? restore(data,staged,validate) : null;
    if(visible&&visible.kind!=='group')visible=group('and',[visible]);
    if(!previous.retained.length)return visible;
    if(!visible&&previous.retained[0].whole)return structuredClone(previous.retained[0].node);
    const parts=visible?.conj==='and' ? visible.items : visible ? [visible] : [];
    for(const {at,node} of previous.retained)parts.splice(Math.min(at,parts.length),0,structuredClone(node));
    return group('and',parts);
  }
  function pending({validate=true}={}){
    const baseChanged=!same(baseDraft,base.initial);
    const viewChanged=!same(viewDraft,currentView.initial);
    if(!baseChanged&&!viewChanged)return null;
    const staged=new Map();
    const scoped=baseChanged?merged(baseDraft,base,staged,validate):null;
    const filterTree=viewChanged?merged(viewDraft,currentView,staged,validate):null;
    const fields=[...table.fields,...staged.values()];
    if(validate){
      if(scoped)validateFilterTree(fields,scoped);
      if(filterTree)validateFilterTree(fields,filterTree);
    }
    const fieldChanges=[...staged.values()].map(field=>({op:'field.add',field}));
    return {op:'view.configure',tableId:table.id,viewId:view.id,settings:viewChanged?{filterTree}:{},
      ...baseChanged&&{baseFilterTree:scoped},...fieldChanges.length&&{fieldChanges}};
  }
  return {
    initial:[base.initial,currentView.initial],
    get hint(){return count ? 'Условия, доступные в фильтре Buba, сохраняются отдельно ('+count+').' : '';},
    update(baseFilter,viewFilter){baseDraft=baseFilter??null;viewDraft=viewFilter??null;},
    draftText:()=>JSON.stringify({allViews:baseDraft,currentView:viewDraft},null,2),
    pending
  };
}
