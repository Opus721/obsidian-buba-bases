import {firstMatch,hitColor,opsFor,isRuleColor,needsValue,RULES_MAX,optionColorCss} from './released-views.mjs';
const numericOps=new Set(['gt','gte','lt','lte']);
export function colorOps(field){
  return field.type==='formula'?[...opsFor(field.type),...numericOps]:opsFor(field.type);
}
export function validateColorRules(fields,rules){
  if(!Array.isArray(rules)||rules.length>RULES_MAX)throw Error('Invalid color rules');
  const seen=new Set();
  for(const rule of rules){
    const field=fields.find(f=>f.id===rule?.prop);
    if(!field||typeof rule.id!=='string'||!rule.id||seen.has(rule.id)||!colorOps(field).includes(rule.op)||!isRuleColor(rule.color)||!['background','accent'].includes(rule.target))throw Error('Invalid conditional color rule');
    if(needsValue(rule.op)&&!((typeof rule.value==='string'&&rule.value.trim())||Number.isFinite(rule.value)))throw Error('Missing color rule value');
    seen.add(rule.id);
  }
}
export function rowColor(fields,rules,row,value,today){
  if(!rules?.length)return null;
  const read=prop=>{
    const field=fields.find(f=>f.id===prop);
    if(!field)return {raw:null};
    const raw=value(row,prop);
    return {...field,raw};
  };
  const done=fields.find(f=>f.type==='status'),current=done&&value(row,done.id);
  const hit=firstMatch(rules,read,today,{rowDone:!!done?.options?.some(o=>o.name===current&&o.group==='done')});
  if(!hit)return null;
  const color=hitColor(hit,(prop,v)=>read(prop).options?.find(o=>o.name===v)?.color??'gray');
  const css=optionColorCss(color);
  return css?{color:css,target:hit.rule.target}:null;
}
