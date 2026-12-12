import {compileFormula,evaluateFormula} from './formula.mjs';
import {portableFileProperty} from './row-file.mjs';

export const RAW_FILTER_FEATURE='portable-raw-filter-v1';
export function hasRawFilter(node){
  return node?.kind==='raw'||(node?.kind==='group'&&node.items.some(hasRawFilter));
}

export function prepareRawFilters(tree,fields){
  const expressions=new Map(),dependencies=new Set();
  function visit(node){
    if(node.kind==='group')return {...node,items:node.items.map(visit)};
    if(node.kind!=='raw')return node;
    if(typeof node.data!=='string')throw Error('Эта структура фильтра Bases пока не поддерживается');
    const expression=compileFormula(node.data),references=new Map();
    for(const {space,key} of expression.references){
      const prop=space+'.'+key;
      const field=fields.find(f=>f.prop===prop||(space==='file'&&f.type==='file'&&portableFileProperty(f)===key));
      if(!field)throw Error('Недоступно свойство '+prop);
      references.set(prop,field.id);
      dependencies.add(field.id);
    }
    const prop=Symbol();
    expressions.set(prop,read=>{
      const result=evaluateFormula(expression,(space,key)=>read(references.get(space+'.'+key))??null);
      if(typeof result!=='boolean')throw Error('Выражение должно возвращать флажок (true или false)');
      return result;
    });
    return {kind:'rule',prop,op:'checked'};
  }
  return {tree:tree?visit(tree):null,expressions,dependencies};
}
