// Portable full locks from older files stay in force until an explicit, checked unlock.
export const STRUCTURE_LOCK_FEATURE='portable-structure-lock-v1';

export function baseStructureLocked(doc){
  return doc.locked===true||doc.structureLocked===true;
}

export function canChangeBaseLock(state){
  return !state.opaque&&state.hardReadOnly!==true&&(!state.readOnly||
    (state.hardReadOnly===false&&state.doc.locked===true));
}

const rowWrites=new Set([
  'row.add','row.duplicate','row.archive','row.restore','row.configure','row.move',
  'cell.set','row.patch','body.set','bulk.set','rows.patch','relation.set',
  'attachment.link','attachment.unlink','template.materialize','csv.import',
]);

export function requireBaseWrite(state,request){
  if(request.op==='base.setLocked'){
    if(!canChangeBaseLock(state))throw Error('Формат доступен только для чтения');
    return;
  }
  if(state.readOnly)throw Error('Document is read-only');
  if(!baseStructureLocked(state.doc))return;
  const op=request.op;
  const rowOperation=typeof op==='string'&&(rowWrites.has(op)||op.startsWith('comment.')||op.startsWith('reminder.'));
  if(!rowOperation||request.newOptions!==undefined)throw Error('Структура базы заблокирована');
}

export function changeBaseLock(doc,locked){
  if(typeof locked!=='boolean')throw Error('Неверное состояние блокировки базы');
  if(baseStructureLocked(doc)===locked)return null;
  const next={...doc};
  if(locked)next.structureLocked=true;
  else{
    delete next.structureLocked;
    if(doc.locked===true)next.locked=false;
  }
  return next;
}
