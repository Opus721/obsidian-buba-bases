import {trackerPlan,trackerSet,setRecordLanguage} from './released-records.mjs';
import {encodeJsonCommit,emptyZip} from '../storage/zip-store.mjs';
import {validateGraphDocument} from './graph.mjs';
import {validateView} from './table-view.mjs';
import {normalizeLegacyCardsView,usesExtendedView} from './view-config.mjs';
import {VIEW_SETTINGS_FEATURE} from './features.mjs';

export const presetChoices=['empty','tasks','projects','areas'];
const clean=prop=>prop.startsWith('note.')?prop.slice(5):prop;
const id=value=>{if(typeof value!=='string'||!/^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(value))throw Error('Invalid preset ID');return value;};
function key(fields,prop){
  if(prop==='title'||prop==='note.title')return 'title';
  const field=fields.find(f=>clean(f.prop)===clean(prop));
  if(!field)throw Error('Unknown preset field '+prop);return field.id;
}
function convertView(fields,yaml,index){
  const ref=prop=>key(fields,prop);
  const rules=(yaml.bubaFilter??[]).map(r=>({kind:'rule',...r,prop:ref(r.prop)}));
  const constraints=(yaml.filters?.and??[]).map(expr=>{
    const parts=/^note\[("(?:[^"\\]|\\.)*")\] == ("(?:[^"\\]|\\.)*")$/.exec(expr);
    if(!parts)throw Error('Unknown preset filter');
    return {field:ref(JSON.parse(parts[1])),op:'eq',value:JSON.parse(parts[2])};
  });
  const view={id:'v'+(index+1),name:yaml.name,type:yaml.layout??(yaml.type==='cards'?'cards':'table'),columns:yaml.order.map(ref),
    ...(constraints.length?{filter:constraints}:{}),
    ...(rules.length?{filterTree:{kind:'group',conj:yaml.bubaFilterAny?'or':'and',items:rules}}:{}),
    ...(yaml.sort?{sort:yaml.sort.map(s=>({field:ref(s.property),direction:s.direction.toLowerCase()}))}:{}),
    ...(yaml.groupBy?{group:ref(yaml.groupBy.property)}:{}),...(yaml.subGroupBy?{subgroup:ref(yaml.subGroupBy)}:{}),
    ...(yaml.groupPrefs?{groupPrefs:Object.fromEntries(Object.entries(yaml.groupPrefs).map(([p,v])=>[ref(p),v]))}:{}),
    ...(yaml.colorRules?{colorRules:yaml.colorRules.map(r=>({...r,prop:ref(r.prop)}))}:{})};
  for(const key of ['cardSize','cardLayout','cardIcon','laneLines','colorColumns','alignColumns','groupLines','verticalLines',
    'phoneTwoLines','listHoverReveal','limit','imageFit','imageAspectRatio','locked','rowHeight','markers','indentProperties','separator',
    'boardSubItems','boardSubItemsInclude'])if(yaml[key]!==undefined)view[key]=yaml[key];
  if(view.imageFit==='')view.imageFit='cover';
  for(const [raw,key] of [['listDensity','density'],['wrapText','wrap'],['frozenColumns','frozen']])if(yaml[raw]!==undefined)view[key]=yaml[raw];
  if(yaml.openRowsIn)view.openRowsIn=yaml.openRowsIn==='side'?'center':yaml.openRowsIn;
  for(const [raw,key] of [['columnSize','widths'],['listWidths','listWidths'],['summaries','summaries']])
    if(yaml[raw])view[key]=Object.fromEntries(Object.entries(yaml[raw]).map(([prop,value])=>[ref(prop),value]));
  if(yaml.groupBy?.direction==='DESC')view.groupPrefs={...view.groupPrefs,[view.group]:{...view.groupPrefs?.[view.group],desc:true}};
  if(yaml.image)view.image=ref(yaml.image);
  if(yaml.cardCover!==undefined)view.cover=yaml.cardCover?ref(yaml.cardCover):null;
  if(yaml.listPin!==undefined)view.listPin=yaml.listPin?ref(yaml.listPin):yaml.listPin;
  if(yaml.phonePropertyOrder)view.phoneColumns=yaml.phonePropertyOrder.map(ref);
  if(yaml.relationCountProps)view.relationCountProps=yaml.relationCountProps.map(ref);
  return normalizeLegacyCardsView({fields},view);
}
export function createPresetDocument(title,choice,documentId=crypto.randomUUID(),language='ru'){
  if(typeof title!=='string'||!title.trim()||!presetChoices.includes(choice))throw Error('Unknown base template or empty title');
  setRecordLanguage(language.startsWith('ru')?'ru':'en');
  const titleField={id:'title',type:'title',prop:'note.title',label:language.startsWith('ru')?'Название':'Title'};
  const doc={format:'buba-bases',version:1,required:[],id:id(documentId),title,revision:0,head:crypto.randomUUID(),parent:null,
    fields:[titleField],views:[{id:'table',name:language.startsWith('ru')?'Таблица':'Table',type:'table',columns:['title']}],locked:false};
  const edits=new Map();
  if(choice!=='empty'){
    const next=()=>crypto.randomUUID().replaceAll('-','');
    const {bases}=trackerPlan({id:next,tabId:()=>next(),make:trackerSet(choice),parent:null,now:Date.now(),existing:{}});
    const source=original=>{const b=bases.find(b=>b.info.id===original);if(!b)throw Error('Unknown template table');return b;};
    const map=raw=>raw.kind===choice?'main':raw.kind;
    const tables=bases.map(base=>{
      const fields=[titleField,...base.fields.map(f=>{
        const portable={...f,label:clean(f.prop)};
        if(f.type==='status'&&f.showLabel===undefined)portable.showLabel=true;
        if(f.target){
          const target=source(f.target);portable.target=map(target);
          if(f.pickerProps)portable.pickerProps=f.pickerProps.map(p=>key(target.fields,p));
          if(f.pickerFilter)portable.pickerFilter=f.pickerFilter.map(r=>({...r,prop:key(target.fields,r.prop)}));
        }
        if(f.rollup){
          const relation=base.fields.find(r=>r.prop===f.rollup.relation),target=source(relation.target);
          portable.rollup={...f.rollup,relation:relation.id,prop:key(target.fields,f.rollup.prop)};
        }
        return portable;
      })];
      const views=base.yaml.views.map((yaml,i)=>convertView(fields,yaml,i));
      const table={id:map(base),title:base.info.name,fields,views,template:base.kind,icon:base.info.icon,
        ...(base.info.subitems?{subitems:base.info.subitems}:{}),...(base.info.rowIcons===false?{rowIcons:false}:{})};
      const raw=base.info.page??{},page={...raw};
      for(const name of ['heading','hidden','order'])if(raw[name])page[name]=raw[name].map(p=>key(fields,p));
      if(raw.tabs)page.tabs=raw.tabs.map(t=>{
        if(t.kind==='content')return {id:'content',kind:'content'};
        const owner=source(t.base);
        const local=base.tabs.find(f=>f.path.endsWith('/'+t.id+'.base'));
        return {...t,base:map(owner),key:key(owner.fields,t.key),view:convertView(owner.fields,local.yaml.views[0],0)};
      });
      edits.set('records/'+table.id+'/settings.json',{defaultTemplate:null,templateOrder:[],page});
      return table;
    });
    const {id:_primary,title:_templateTitle,...root}=tables.find(t=>t.id==='main');
    Object.assign(doc,root,{tables:tables.filter(t=>t.id!=='main'),required:['portable-graph-v1','portable-fields-v1','portable-views-v1','portable-records-v1']});
    if(tables.some(t=>t.views.some(usesExtendedView))||[...edits.values()].some(entry=>entry.page?.tabs?.some(tab=>usesExtendedView(tab.view))))
      doc.required.push(VIEW_SETTINGS_FEATURE);
    if(validateGraphDocument(doc).readOnly)throw Error('Invalid fields or links in template');
    for(const t of tables)for(const view of t.views)validateView(t,view);
  }
  edits.set('manifest.json',doc);
  return encodeJsonCommit(emptyZip(),edits);
}
