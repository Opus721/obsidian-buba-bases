import {compileFormula} from './formula.mjs';
import {graphRowIds,graphRowName,listTables,readGraphRow,replaceTable} from './graph.mjs';
import {applyRecordOperation,recordSettings,templateList} from './record-operations.mjs';
import {validateFieldDefinition,writableFieldValue} from './field-values.mjs';
import {renamedField,renamedValue,removedField,removedValue} from './released-bulk.mjs';

const optionTypes=new Set(['select','multi','status']);
const valueOperators=new Set(['is','isNot','contains','notContains','startsWith','endsWith']);
const groupKeys=['order','hidden','collapsed','pinned'];
const keyFor=(table,field)=>table.id+'/'+field.id;
const folded=value=>typeof value==='string'?value.trim().toLocaleLowerCase():undefined;
const findField=(table,key)=>table?.fields.find(f=>f.id===key)??table?.fields.find(f=>f.prop===key);

function refuse(code,message,details={}){
  throw Object.assign(Error(message),{code,details});
}

function formulaSource(table,space,key){
  if(space==='file')return undefined;
  return table.fields.find(f=>f.prop===space+'.'+key)??table.fields.find(f=>f.id===key&&(space==='formula')===(f.type==='formula'));
}

function readsOption(tree,matches){
  if(!tree||typeof tree!=='object')return false;
  return tree.type==='literal'?matches(tree.value):Object.values(tree).some(child=>readsOption(child,matches));
}

function derivedFields(tables,table,field){
  const dependencies=new Map(),formulae=[],rollupSources=new Map();
  function remember(target,sourceTable,source){
    if(!source)return;
    const key=keyFor(sourceTable,source);
    if(!dependencies.has(key))dependencies.set(key,[]);
    dependencies.get(key).push(target);
  }
  for(const owner of tables.values())for(const candidate of owner.fields){
    const key=keyFor(owner,candidate);
    if(candidate.type==='formula'){
      const source=candidate.expression??candidate.extra?.expression;
      let parsed;
      try{parsed=compileFormula(source);}catch{}
      formulae.push({owner,key,field:candidate,source,parsed});
      for(const {space,key:prop} of parsed?.references??[])remember(key,owner,formulaSource(owner,space,prop));
    }else if(candidate.type==='rollup'&&candidate.rollup){
      const relation=findField(owner,candidate.rollup?.relation),target=tables.get(relation?.target);
      const source=findField(target,candidate.rollup?.prop);
      if(!source)continue;
      rollupSources.set(key,keyFor(target,source));
      if(candidate.rollup.fn!=='count')remember(key,target,source);
    }
  }
  const original=keyFor(table,field),affected=new Set([original]);
  for(const key of affected)for(const dependent of dependencies.get(key)??[])affected.add(dependent);
  return {original,affected,formulae,rollupSources};
}

function mapChanged(values,fn){
  if(!values)return values;
  const next=values.map(fn);
  return next.some((value,index)=>value!==values[index])?next:values;
}

export async function changeOption({io,state,request,next,table,edits,now}){
  const renaming=request.op==='field.optionRename';
  const from=renaming?request.from:request.name,to=renaming&&typeof request.to==='string'?request.to.trim():null;
  const field=findField(table,request.fieldId);
  if(!field||field.id!==request.fieldId||!optionTypes.has(field.type)||field.people||field.portableArchive||
    !field.options?.some(o=>o.name===from)||renaming&&!to)refuse('option-invalid','Вариант этого свойства недоступен.');
  if(table.locked||field.locked)refuse('option-locked','Таблица или свойство заблокированы.');
  if(from===to)return next;
  const staged=new Map();
  const updated=renaming?renamedField(field,from,to):removedField(field,from);
  validateFieldDefinition(updated,table.fields);
  const tables=new Map(listTables(state.doc).map(t=>[t.id,t]));
  const {original,affected,formulae,rollupSources}=derivedFields(tables,table,field);
  const matches=value=>folded(value)===folded(from);
  const details={tableId:table.id,fieldId:field.id,option:from};
  const failDependency=use=>refuse('option-dependency','Сначала измените условие или формулу, которое использует этот вариант.',{...details,...use});
  const failLock=use=>refuse('option-locked','Вариант используется в заблокированной записи или настройке.',{...details,...use});
  const moveValue=value=>renaming?renamedValue(value,from,to):removedValue(value,from);
  const rewriteList=(values,refers)=>{
    if(!values?.some(refers))return values;
    return [...new Set(values.flatMap(value=>refers(value)?renaming?[to]:[]:[value]))];
  };
  const unresolvedSource=(source,owner)=>{
    if(typeof source!=='string')return owner.fields.some(f=>affected.has(keyFor(owner,f)));
    return owner.fields.some(f=>affected.has(keyFor(owner,f))&&(source.includes(f.prop)||source.includes(f.id)));
  };
  for(const formula of formulae){
    const {parsed,source,owner,key,field:computed}=formula;
    const blocked=parsed?affected.has(key)&&readsOption(parsed.tree,matches):unresolvedSource(source,owner);
    if(blocked)failDependency({kind:'formula',dependentTableId:owner.id,dependentId:computed.id});
  }

  function rewriteRule(owner,rule,property,use,strict=false){
    if(!(strict?rule.value===from:valueOperators.has(rule.op)&&matches(rule.value)))return rule;
    const source=findField(owner,rule[property]);
    if(!source)return rule;
    const key=keyFor(owner,source);
    if(!affected.has(key))return rule;
    // Removing a predicate can invert a NOT or expand a view. Keep it until the user changes it.
    if(!renaming||key!==original)failDependency(use);
    return {...rule,value:to};
  }
  function rewriteTree(owner,node,use){
    if(node?.kind==='group'){
      const items=mapChanged(node.items,n=>rewriteTree(owner,n,use));
      return items===node.items?node:{...node,items};
    }
    if(node?.kind==='rule')return rewriteRule(owner,node,'prop',use);
    if(node?.kind!=='raw')return node;
    let parsed;
    try{parsed=compileFormula(node.data);}catch{}
    if(!parsed){if(unresolvedSource(node.data,owner))failDependency({...use,kind:'raw-filter'});return node;}
    if(readsOption(parsed.tree,matches)&&parsed.references.some(({space,key})=>{
      const f=formulaSource(owner,space,key);
      return f&&affected.has(keyFor(owner,f));
    }))failDependency({...use,kind:'raw-filter'});
    return node;
  }
  function rewriteView(owner,view,use){
    const changed={};
    const filter=mapChanged(view.filter,rule=>rewriteRule(owner,rule,'field',use,true));
    if(filter!==view.filter)changed.filter=filter;
    const filterTree=rewriteTree(owner,view.filterTree,use);
    if(filterTree!==view.filterTree)changed.filterTree=filterTree;
    const colorRules=mapChanged(view.colorRules,rule=>rewriteRule(owner,rule,'prop',use));
    if(colorRules!==view.colorRules)changed.colorRules=colorRules;
    if(owner.id===table.id){
      const prefs=view.groupPrefs?.[field.id];
      if(prefs&&!(field.type==='status'&&prefs.by==='group')){
        const patched={...prefs};
        for(const key of groupKeys)patched[key]=rewriteList(prefs[key],value=>value===from);
        if(groupKeys.some(key=>patched[key]!==prefs[key]))changed.groupPrefs={...view.groupPrefs,[field.id]:patched};
      }
    }
    if(!Object.keys(changed).length)return view;
    if(owner.locked||view.locked)failLock(use);
    return {...view,...changed};
  }
  function rewriteDependent(owner,candidate){
    const key=keyFor(owner,candidate);
    if(key===original)return updated;
    const use={kind:candidate.type,dependentTableId:owner.id,dependentId:candidate.id};
    if(candidate.type==='relation'&&candidate.pickerFilter){
      const target=tables.get(candidate.target);
      if(!target)return candidate;
      const pickerFilter=mapChanged(candidate.pickerFilter,rule=>rewriteRule(target,rule,'prop',{...use,kind:'picker-filter'}));
      if(pickerFilter===candidate.pickerFilter)return candidate;
      if(owner.locked||candidate.locked)failLock(use);
      return {...candidate,pickerFilter};
    }
    const source=rollupSources.get(key);
    if(!affected.has(source)||!candidate.rollup?.only?.some(matches))return candidate;
    if(!renaming||source!==original)failDependency(use);
    if(owner.locked||candidate.locked)failLock(use);
    return {...candidate,rollup:{...candidate.rollup,only:rewriteList(candidate.rollup.only,matches)}};
  }
  for(const owner of tables.values()){
    const fields=mapChanged(owner.fields,f=>rewriteDependent(owner,f));
    const filterTree=rewriteTree(owner,owner.filterTree,{kind:'table-filter',dependentTableId:owner.id});
    if(filterTree!==owner.filterTree&&owner.locked)failLock({kind:'table-filter',dependentTableId:owner.id});
    const views=mapChanged(owner.views,v=>rewriteView(owner,v,{kind:'view',dependentTableId:owner.id,viewId:v.id}));
    if(fields!==owner.fields||views!==owner.views||filterTree!==owner.filterTree)next=replaceTable(next,owner.id,{...owner,fields,views,filterTree});
    const {page}=await recordSettings(io,state,owner.id);
    const tabs=mapChanged(page?.tabs,tab=>{
      const target=tables.get(tab.base);
      if(!tab.view||!target)return tab;
      const view=rewriteView(target,tab.view,{kind:'record-tab',dependentTableId:owner.id,tabId:tab.id});
      return view===tab.view?tab:{...tab,view};
    });
    if(tabs!==page?.tabs){
      if(owner.locked)failLock({kind:'record-tabs',dependentTableId:owner.id});
      await applyRecordOperation({io,state,table:owner,tableId:owner.id,edits:staged,request:{op:'page.configure',settings:{tabs}}});
    }
  }

  function valueAfter(raw,use){
    const value=moveValue(raw);
    if(value!==undefined&&!writableFieldValue(updated,value))refuse('option-value-incompatible','Изменение нарушает ограничения вариантов свойства.',{...details,...use});
    return value;
  }
  if(updated.default!=null){
    const value=updated.type==='multi'&&!Array.isArray(updated.default)?[updated.default]:updated.default;
    if(!writableFieldValue(updated,value))refuse('option-value-incompatible','Изменение нарушает ограничения значения по умолчанию.',details);
  }
  for(const rowId of graphRowIds(state,table.id)){
    const row=await readGraphRow(io,state,table.id,rowId),value=valueAfter(row.values[field.id],{rowId});
    if(value===undefined)continue;
    if(row.locked)failLock({kind:'row',rowId});
    const timestamp=row.editedAt||table.fields.some(f=>f.type==='edited')?{editedAt:now}:{};
    staged.set(graphRowName(table.id,rowId),{...row,...timestamp,values:{...row.values,[field.id]:value}});
  }
  const tableAfter={...table,fields:table.fields.map(f=>f===field?updated:f)};
  for(const template of await templateList(io,state,table.id)){
    const value=valueAfter(template.values?.[field.id],{templateId:template.id});
    if(value===undefined)continue;
    await applyRecordOperation({io,state,table:tableAfter,tableId:table.id,edits:staged,writableValue:(f,raw)=>f.id!==field.id||writableFieldValue(f,raw),
      request:{op:'template.configure',templateId:template.id,
      settings:{values:{...template.values,[field.id]:value}}}});
  }
  for(const [key,value] of staged)edits.set(key,value);
  return next;
}
