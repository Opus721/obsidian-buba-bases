const identifier=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
function refs(raw){
  if(raw?.kind==='links')return raw.targets;
  return Array.isArray(raw)?raw:raw==null?[]:[raw];
}
// A table/row pair identifies an internal row in this file. External addresses include the owning document.
// The locator and human-readable name can change independently of that identity.
export function relationTargetKey(ref){
  if(!ref||!identifier.test(ref.tableId??'')||!identifier.test(ref.rowId??''))return null;
  if(ref.kind==='internal')return 'i/'+ref.tableId+'/'+ref.rowId;
  if(ref.kind==='external'&&identifier.test(ref.documentId??''))return 'e/'+ref.documentId+'/'+ref.tableId+'/'+ref.rowId;
  return null;
}
export function relationTargetLabel(ref){
  const text=ref?.label||ref?.rowId||'Связь без адреса';
  if(!relationTargetKey(ref))return String(text)+' · неполный адрес';
  return String(text)+(ref.kind==='external'||ref.resolved===false?' · недоступна':'');
}
export function relationGroups(raw){
  const found=new Map();
  for(const ref of refs(raw)){
    const key=relationTargetKey(ref)??'?';
    if(!found.has(key))found.set(key,{key,value:ref});
  }
  return found.size?[...found.values()]:[{key:'',value:null}];
}
export function relationIdentities(raw){
  return relationGroups(raw).map(item=>item.key).filter(Boolean);
}
// The shared filter engine folds text case. Canonical target IDs are case-sensitive, so supply an
// ASCII token whose folded form is still injective and can never be mistaken for a vault path.
export function relationFilterToken(key){
  if(typeof key!=='string'||!key)return key;
  return [...key].map(char=>char.codePointAt(0).toString(16).padStart(6,'0')).join('');
}
export function movedRelationTargets(raw,from,to){
  if(!from||!to)throw Error('Expected source and target group');
  const retained=refs(raw).filter(ref=>relationTargetKey(ref)!==from.key);
  if(to.key==='?'||from.key==='?'||retained.some(ref=>!relationTargetKey(ref)))throw Error('Исправьте неполный адрес связи перед перемещением');
  if(to.key&&to.key!==relationTargetKey(to.sample))throw Error('Целевая группа связи не имеет полного адреса');
  if(to.key&&!retained.some(ref=>relationTargetKey(ref)===to.key))retained.push(to.sample);
  return retained.map(ref=>{
    if(ref.kind==='internal')return {kind:'internal',tableId:ref.tableId,rowId:ref.rowId};
    const {kind,documentId,tableId,rowId,label,locator}=ref;
    if(!label||!locator)throw Error('Ссылка на внешний документ требует подписи и исходного адреса');
    return {kind,documentId,tableId,rowId,label,locator};
  });
}
