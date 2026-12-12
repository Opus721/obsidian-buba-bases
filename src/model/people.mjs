import {readJson} from '../storage/zip-store.mjs';
import {freeGlyph,freeTone,seededRandom,GLYPH_CHOICES,PERSON_TONES,sameName,personId,withPersonName,readPeopleOrder,orderPeople} from './released-people.mjs';

export const PEOPLE_FEATURE='portable-people-v1';
export const personColors=['gray',...PERSON_TONES];
export {GLYPH_CHOICES};
const idPattern=/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,79}$/;
const has=(o,k)=>Object.prototype.hasOwnProperty.call(o,k);
function id(value){if(typeof value!=='string'||!idPattern.test(value))throw Error('Invalid person or device ID');return value;}
function name(raw){if(typeof raw!=='string'||!raw.trim()||raw.trim().length>200)throw Error('Invalid participant name');return raw.trim();}
function kind(raw){if(raw!=='person'&&raw!=='agent')throw Error('Unknown participant kind');return raw;}
function key(personId){return 'people/'+id(personId)+'.json';}
const orderMember='people-order.json';
function checked(person,personId){
  if(!person||person.id!==personId)throw Error('Participant identity mismatch');
  name(person.name);kind(person.kind);
  if(person.aliases!=null&&(!Array.isArray(person.aliases)||!person.aliases.every(v=>typeof v==='string'&&v.trim())))throw Error('Invalid participant aliases');
  return person;
}
export async function readPerson(io,state,personId,edits){
  const path=key(personId);
  if(edits?.has(path))return checked(edits.get(path),personId);
  if(!state.archive.entries.has(path))return null;
  return checked(await readJson(io,state.archive,path),personId);
}
async function readOrderMember(io,state,edits){
  if(edits?.has(orderMember))return edits.get(orderMember);
  return state.archive.entries.has(orderMember)?readJson(io,state.archive,orderMember):{mode:'manual',ids:[]};
}
export async function getPeopleOrder(io,state,edits){
  const order=readPeopleOrder(await readOrderMember(io,state,edits));
  if(!order)throw Error('Неверные настройки порядка участников');
  return order;
}
export async function listPeople(io,state,{archived=false,edits,order}={}){
  const keys=new Set();
  for(const path of state.archive.entries.keys())if(path.startsWith('people/'))keys.add(path);
  if(edits)for(const path of edits.keys())if(path.startsWith('people/'))keys.add(path);
  const people=[];
  for(const path of keys){
    if(!/^people\/[A-Za-z0-9][A-Za-z0-9_-]{0,79}\.json$/.test(path))throw Error('Invalid participant member');
    const p=await readPerson(io,state,path.slice(7,-5),edits);
    if(archived||!p.archived)people.push(p);
  }
  people.sort((a,b)=>(a.kind===b.kind?0:a.kind==='person'?-1:1)||a.name.localeCompare(b.name)||a.id.localeCompare(b.id));
  return orderPeople(people,order??await getPeopleOrder(io,state,edits));
}
export function personForValue(people,value){
  return typeof value==='string'?people.find(p=>sameName(p.name,value)||p.aliases?.some(a=>sameName(a,value)))??null:null;
}
function assertFree(people,personId,display){
  if(people.some(p=>p.id!==personId&&personForValue([p],display)))throw Error('Participant name or alias already in use');
}
function presentation(person,changes){
  let updated={...person};
  if(has(changes,'color')){
    if(!personColors.includes(changes.color))throw Error('Invalid participant color');
    updated.color=changes.color;
  }
  if(has(changes,'glyph')){
    if(!GLYPH_CHOICES.includes(changes.glyph))throw Error('Invalid participant glyph');
    updated.glyph=changes.glyph;
  }
  return updated;
}
async function add(io,state,edits,raw){
  const display=name(raw.name),participantId=id(raw.id??personId(display)),type=kind(raw.kind);
  if(await readPerson(io,state,participantId,edits))throw Error('Participant ID exists');
  const people=await listPeople(io,state,{archived:true,edits});
  assertFree(people,participantId,display);
  const random=seededRandom(participantId);
  const participant=presentation({id:participantId,kind:type,name:display,color:freeTone(people,random),glyph:freeGlyph(people,random)},raw);
  edits.set(key(participantId),participant);return participant;
}
export async function applyPeopleOperation(io,state,request,edits){
  if(!['person.add','person.configure','person.setKind','person.order','person.archive','person.restore'].includes(request.op))return false;
  if(state.readOnly||state.doc.locked)throw Error('Document is read-only');
  if(request.op==='person.order'){
    const mode=request.mode;
    if(!['manual','asc','desc'].includes(mode))throw Error('Неизвестный порядок участников');
    const raw=await readOrderMember(io,state,edits);
    const prior=readPeopleOrder(raw);
    if(!prior)throw Error('Неверные настройки порядка участников');
    let ids=prior.ids;
    if(request.ids!==undefined){
      if(mode!=='manual'||!Array.isArray(request.ids))throw Error('Нужен ручной порядок участников');
      const all=await listPeople(io,state,{archived:true,order:prior});
      const visible=new Set(all.filter(person=>!person.archived).map(person=>person.id));
      const moved=[...new Set(request.ids)];
      if(moved.length!==request.ids.length||moved.length!==visible.size||moved.some(id=>!visible.has(id)))
        throw Error('Список участников изменился');
      const allIds=all.map(person=>person.id);
      const slots=new Set(prior.mode==='manual'?[...prior.ids,...allIds]:[...allIds,...prior.ids]);
      let position=0;
      ids=[...slots].map(id=>visible.has(id)?moved[position++]:id);
    }
    edits.set(orderMember,{...raw,mode,ids});
    return true;
  }
  if(request.op==='person.add'){
    const raw=request.person;
    if(!raw||Array.isArray(raw)||Object.keys(raw).some(k=>!['id','kind','name','glyph','color'].includes(k)))throw Error('Invalid new participant');
    await add(io,state,edits,raw);return true;
  }
  const p=await readPerson(io,state,request.personId,edits);
  if(!p)throw Error('Unknown participant');
  let updated;
  if(request.op==='person.configure'){
    const changes=request.settings;
    if(!changes||typeof changes!=='object'||Array.isArray(changes)||!Object.keys(changes).length||Object.keys(changes).some(k=>!['name','glyph','color'].includes(k)))throw Error('Invalid participant settings');
    updated=presentation(p,changes);
    if(has(changes,'name')){
      const display=name(changes.name);
      assertFree(await listPeople(io,state,{archived:true,edits}),p.id,display);
      const renamed=withPersonName({...p,extra:{aliases:p.aliases??[]}},display);
      updated.name=display;updated.aliases=renamed.extra.aliases;
    }
  }else if(request.op==='person.setKind'){
    const nextKind=kind(request.kind);
    if(nextKind!==p.kind&&p.id===request.actor?.id)throw Error('Choose another actor before changing the active participant kind');
    updated={...p,kind:nextKind};
  }else{
    updated={...p};
    if(request.op==='person.archive')updated.archived=true;else delete updated.archived;
  }
  edits.set(key(p.id),updated);return true;
}
// Mark only row members that already participate in this commit. Legacy rows retain an unknown creator.
export function attributeChangedRows(state,edits,actor){
  if(!actor)return;
  const {id,kind,name}=actor,author={id,kind,name};
  for(const [path,row] of edits){
    if(!/^(?:tables\/[A-Za-z0-9_-]+\/)?rows\/[A-Za-z0-9_-]+\.json$/.test(path))continue;
    const added=!state.archive.entries.has(path);
    edits.set(path,{...row,...(added?{createdBy:author}:{}),editedBy:author});
  }
}
// The caller's raw request remains the idempotency key. A separate actor snapshot is written into the receipt.
export async function stageActor(io,state,request,edits){
  if(request.actor===undefined)return null;
  const a=request.actor;
  if(!a||typeof a!=='object'||Array.isArray(a)||Object.keys(a).some(k=>!['id','kind','name','device'].includes(k)))throw Error('Invalid actor');
  const actorId=id(a.id),actorKind=kind(a.kind);
  if(a.device!==undefined)id(a.device);
  if(a.name!==undefined)name(a.name);
  let p=await readPerson(io,state,actorId,edits);
  if(!p){
    if(!a.name)throw Error('Unknown actor: provide a display name for first use');
    p=await add(io,state,edits,{id:actorId,kind:actorKind,name:a.name});
  }
  if(p.kind!==actorKind||p.archived)throw Error('Actor archived or kind mismatch');
  if(request.op!=='comment.import'&&request.op?.startsWith('comment.')&&request.author&&(request.author.id!==actorId||request.author.kind!==actorKind))throw Error('Comment author does not match transaction actor');
  return {id:p.id,kind:p.kind,name:p.name,...(a.device?{device:a.device}:{})};
}
