import {readJson} from '../storage/zip-store.mjs';
import {getTable,graphRowName} from './graph.mjs';

const DAY=86400000,period={once:0,daily:DAY,weekly:7*DAY};
const id=value=>{if(typeof value!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(value))throw Error('Invalid reminder ID');return value;};
function utc(value){
  if(typeof value!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/.test(value))throw Error('Expected a UTC ISO timestamp with milliseconds');
  const t=Date.parse(value);if(!Number.isFinite(t)||new Date(t).toISOString()!==value)throw Error('Invalid UTC timestamp');return t;
}
function member(tableId,reminderId){return 'reminders/'+id(tableId)+'/'+id(reminderId)+'.json';}
export function reminderOccurrence(reminder,now){
  const current=utc(now),start=utc(reminder.at),interval=period[reminder.repeat];
  if(interval===undefined)throw Error('Invalid reminder rule');
  if(!reminder.enabled||current<start)return null;
  const last=interval?start+Math.floor((current-start)/interval)*interval:start;
  if(reminder.dismissedThrough&&utc(reminder.dismissedThrough)>=last)return null;
  return new Date(last).toISOString();
}
export async function listReminders(io,state,{includeDisabled=false}={}){
  const out=[];
  for(const name of state.archive.entries.keys()){
    if(!name.startsWith('reminders/')||!name.endsWith('.json'))continue;
    const r=await readJson(io,state.archive,name);
    if(name!==member(r.tableId,r.id)||typeof r.enabled!=='boolean')throw Error('Invalid reminder member');
    if(includeDisabled||r.enabled)out.push(r);
  }
  return out;
}
export async function dueReminders(io,state,now){
  const active=await listReminders(io,state),result=[];
  for(const r of active){
    if(!state.archive.entries.has(graphRowName(r.tableId,r.rowId))||state.doc.archivedRows?.includes(r.tableId+'/'+r.rowId))continue;
    const occurrence=reminderOccurrence(r,now);if(occurrence)result.push({...r,occurrence});
  }
  return result.sort((a,b)=>a.occurrence.localeCompare(b.occurrence)||a.id.localeCompare(b.id));
}
export async function changeReminder({io,state,tableId,readRow,request:r,edits,now}){
  const key=member(tableId,r.reminderId),row=await readRow(r.rowId);
  if(state.readOnly||getTable(state.doc,tableId).locked||row.locked)throw Error('Reminder is read-only');
  const prior=state.archive.entries.has(key)?await readJson(io,state.archive,key):null;
  if(prior&&prior.rowId!==row.id)throw Error('Reminder belongs to another row');
  if(r.op==='reminder.set'){
    utc(r.at);
    if(!Object.hasOwn(period,r.repeat)||typeof r.enabled!=='boolean')throw Error('Invalid reminder rule');
    const same=prior?.at===r.at&&prior?.repeat===r.repeat;
    edits.set(key,{id:r.reminderId,tableId,rowId:row.id,at:r.at,repeat:r.repeat,enabled:r.enabled,...(same&&prior.dismissedThrough?{dismissedThrough:prior.dismissedThrough}:{})});
  }else if(!prior)throw Error('Unknown reminder');
  else if(r.op==='reminder.disable')edits.set(key,{...prior,enabled:false});
  else if(r.op==='reminder.dismiss'){
    const stamp=utc(r.occurrence),start=utc(prior.at),step=period[prior.repeat];
    if(!prior.enabled||stamp<start||stamp>utc(now)||(step?(stamp-start)%step!==0:stamp!==start))throw Error('Invalid reminder occurrence');
    if(prior.dismissedThrough&&utc(prior.dismissedThrough)>=stamp)throw Error('Reminder occurrence already acknowledged');
    edits.set(key,{...prior,dismissedThrough:r.occurrence});
  }else throw Error('Unknown reminder operation');
}
