// Property names are the released editor's keys. The container stores stable field IDs.
const freshTree = () => ({kind:'group',conj:'and',items:[]});
const legacyKind = 'buba-portable-legacy-equality';

export function portableMenuTree(view, propFor) {
  const tree = mapFilterProps(view?.filterTree ?? freshTree(), propFor);
  const legacy = (view?.filter ?? []).map(({field,value}) => ({kind:'raw',data:{kind:legacyKind,field,value}}));
  if (!legacy.length) return tree;
  if (tree.conj === 'and') return {...tree,items:[...legacy,...tree.items]};
  return {...freshTree(),items:[...legacy,tree],legacyWrapper:true};
}

export function portableMenuFilterSettings(tree, fieldFor, acceptsLegacy) {
  const legacy = [];
  function visit(node, topConjunction = false) {
    if (node.kind === 'raw' && node.data?.kind === legacyKind) {
      if (!acceptsLegacy || !topConjunction) throw Error('Условие старого формата можно удалить или оставить на верхнем уровне группы «Все»');
      const {field,value} = node.data;
      legacy.push({field,op:'eq',value});
      return null;
    }
    if (node.kind === 'group') return {...node,items:node.items.map(item=>visit(item)).filter(item=>item!==null)};
    return mapFilterProps(node, fieldFor);
  }
  const items=tree.items.map(node=>visit(node,tree.conj==='and')).filter(item=>item!==null);
  const {legacyWrapper,...root}=tree;
  const resolved=legacyWrapper&&tree.conj==='and'&&items.length===1&&items[0].kind==='group' ? items[0] : {...root,items};
  return {filterTree:items.length ? resolved : null,...(acceptsLegacy ? {filter:legacy} : {})};
}

export function portableLegacyLabel(data, nameFor) {
  if (data?.kind !== legacyKind) return undefined;
  return nameFor(data.field) + ' == ' + JSON.stringify(data.value);
}

export function mapFilterProps(node, translate) {
  if (node.kind === 'group') return {...node,items:node.items.map(item=>mapFilterProps(item,translate))};
  if (node.kind === 'raw') return structuredClone(node);
  return {...node,prop:translate(node.prop)};
}

export function currentMenuSession({initial, current, apply, retain, onError}) {
  let snapshot=initial;
  let pending=Promise.resolve(false);
  let busy=false;
  const listeners=new Set();
  const sameScope=(left,right)=>Boolean(left && right && (left===right ||
    left.instance!==undefined && left.instance===right.instance &&
    left.tableId===right.tableId && left.viewId===right.viewId));
  const same=(left,right)=>sameScope(left,right)&&left.state===right.state;
  function active() {return same(current(),snapshot);}
  async function commit(request, selected) {
    if (busy || !active()) {
      const error=Error(busy?'Дождитесь окончания сохранения':'Файл или выбранный вид изменился. Откройте настройки заново');
      await retain?.(request,snapshot.state,error);
      throw error;
    }
    const origin=snapshot;
    busy=true;
    try {
      const result=await apply(request,origin.state,selected);
      const live=current();
      const ownRevision=result?.head&&live?.state.doc.head===result.head;
      if (sameScope(live,origin) && (live.state===origin.state||ownRevision) && live.state.doc.id===origin.state.doc.id) {
        snapshot=live;
        for (const listener of [...listeners]) {
          try { listener(); } catch(error) { console.error('Buba Bases: settings refresh',error); }
        }
      }
      return true;
    } finally {
      busy=false;
    }
  }
  return {
    get snapshot(){return snapshot;},
    active,
    inScope:()=>sameScope(current(),snapshot),
    settled:()=>pending,
    subscribe(listener){listeners.add(listener);return ()=>listeners.delete(listener);},
    write(request,selected){
      const wasBusy=busy;
      const written=commit(request,selected).catch(error=>{onError(error);return false;});
      if(!wasBusy)pending=written;
      return written;
    },
  };
}
