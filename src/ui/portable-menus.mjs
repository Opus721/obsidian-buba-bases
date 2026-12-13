import {Notice,Platform} from 'obsidian';
import {TITLE_PROP,STAMP_PROPS,fullProp,menuTypeLabel,noteKey,parseField,newerField,typeLabel,isStampType} from '../../vendor/buba-obsidian/src/core/bases/fields.ts';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {currentLanguage} from '../../vendor/buba-obsidian/src/core/i18n/index.ts';
import {defaultStatusOptions,toStatusOptions} from '../../vendor/buba-obsidian/src/core/bases/status.ts';
import {groupPrefsData,parseGroupPrefs} from '../../vendor/buba-obsidian/src/core/bases/groups.ts';
import {phoneListPropertyOrder} from '../../vendor/buba-obsidian/src/core/bases/order.ts';
import {SERVICE_KEYS} from '../../vendor/buba-obsidian/src/core/bases/row.ts';
import {countRules} from '../../vendor/buba-obsidian/src/core/bases/filter-tree.ts';
import {openNewProperty,openFieldMenu,openViewSettings,fieldPage} from '../../vendor/buba-obsidian/src/platform/bases/ui/menus.ts';
import {openPropertyPanel} from '../../vendor/buba-obsidian/src/platform/bases/ui/field-panel.ts';
import {openFilterEditor} from '../../vendor/buba-obsidian/src/platform/bases/ui/filter-panel.ts';
import {baseItems,renderBaseList} from '../../vendor/buba-obsidian/src/platform/bases/ui/base-picker.ts';
import {freeViewName} from '../../vendor/buba-obsidian/src/platform/bases/yaml.ts';
import {optionLabel} from '../../vendor/buba-obsidian/src/platform/bases/ui/cells.ts';
import {confirm} from '../../vendor/buba-obsidian/src/platform/bases/ui/confirm.ts';
import {menuRow,popHeader,Popover} from '../../vendor/buba-obsidian/src/platform/bases/ui/popover.ts';
import '../../vendor/buba-obsidian/src/platform/bases/ui/formula-edit.css';
import './portable-filter.css';
import {getTable,listTables,graphRowIds,readGraphRow} from '../model/graph.mjs';
import {groupsFor} from '../model/table-view.mjs';
import {projectViewForDisplay} from '../model/view-config.mjs';
import {canDuplicateField,previewFieldLifecycle} from '../model/field-lifecycle.mjs';
import {baseStructureLocked,canChangeBaseLock} from '../model/base-lock.mjs';
import {managesSubitems,subitemsForView} from '../model/subitems-settings.mjs';
import {relationTargetKey,relationTargetLabel} from '../model/graph-projection.mjs';
import {listPeople,personForValue} from '../model/people.mjs';
import {CSV_BYTES_MAX,csvText,previewCsvImport} from '../storage/portable-exchange-csv.mjs';
import {currentMenuSession,mapFilterProps,portableLegacyLabel,portableMenuFilterSettings,portableMenuTree} from './portable-menu-state.mjs';
import {createPortableProperties} from './portable-buba-data.mjs';
import {openPortableTemplates} from './portable-buba-templates.mjs';
import {fileIcons} from './native-host-values.mjs';
import {createListFileField,isListFileProp,LIST_FILE_PROPS,listFileLabel} from './portable-file-properties.mjs';

const boardTypes = new Set(['select','multi','tags','checkbox','text','number','date','url','relation','status','priority']);
const directTypes = new Set(['text','number','checkbox','date','select','multi','status','priority','tags','url','email','phone','repeat']);
const creatableTypes = new Set([...directTypes,'people','relation','rollup','created','edited','uid','files','formula','file']);
const fileInfoLabels={
  name:['Name','Имя'],basename:['Base name','Имя без расширения'],fullname:['Full name','Полное имя'],
  path:['Path','Путь'],folder:['Folder','Папка'],ext:['Extension','Расширение'],ctime:['Created time','Создано'],
  mtime:['Modified time','Изменено'],size:['Size','Размер'],tags:['Tags','Теги'],links:['Links','Ссылки'],
  embeds:['Embeds','Встроенные материалы'],backlinks:['Backlinks','Обратные ссылки'],
};
const schemaSettings = [
  'icon','format','decimals','options','optionSets','default','many','showLabel','display','people',
  'dateFormat','timeFormat','highlightNearDates','end','dateField','relationDisplay','limit',
  'pickerProps','pickerFilter','pickerSort','pickerDescending','pickerGroup','percentStyle','openOnly',
];
const same = (a,b) => JSON.stringify(a)===JSON.stringify(b);
const removeTypes = new Set([...directTypes,'formula']);
const showError = error => new Notice(error?.message ?? String(error));
const pathParts = key => /^i\/([^/]+)\/([^/]+)$/.exec(key);
const rowKey = (tableId,rowId) => 'i/'+tableId+'/'+rowId;
const values = value => Array.isArray(value) ? value : value?.kind==='links' ? value.targets : value==null ? [] : [value];
function lockedField(field) {
  if(!field||field.portableArchive||field.locked)return true;
  const parsed=parseField(field);
  return !parsed||newerField(parsed);
}

export function createPortableMenus({
  app, initial, load, apply, retain, tableId, viewId, filterAnchor, columnAnchor, fitColumns,
  nativeFilter, capabilities = {}, standalone = false,
}) {
  const session=currentMenuSession({initial,current:load,apply,retain,onError:showError});
  const ctx=()=>session.snapshot;
  const doc=()=>ctx().state.doc;
  const table=id=>getTable(doc(),id??tableId);
  const currentView=()=>{
    const owner=table(), view=owner.views.find(item=>item.id===viewId);
    return view?projectViewForDisplay(owner,view):undefined;
  };
  const fields=id=>table(id).fields.filter(field=>!field.portableArchive);
  let propertiesDocument;
  const properties=new Map();
  function propertiesFor(id=tableId){
    if(propertiesDocument!==doc()){
      propertiesDocument=doc();
      properties.clear();
    }
    if(!properties.has(id))properties.set(id,createPortableProperties(table(id),propertiesFor));
    return properties.get(id);
  }
  const actual=(prop,id=tableId)=>{
    if(typeof prop!=='string')return undefined;
    return propertiesFor(id).fieldFor(fullProp(prop));
  };
  const requireField=(prop,id=tableId)=>{
    const field=actual(prop,id);
    if(!field)throw Error('Свойство больше недоступно');
    return field;
  };
  const propFor=(id,of=tableId)=>{
    const prop=propertiesFor(of).propFor(id);
    if(!prop)throw Error('Свойство больше недоступно: '+id);
    return prop;
  };
  const readOnly=(id=tableId)=>!ctx().editable||ctx().state.readOnly||Boolean(table(id).locked);
  const structureLocked=(id=tableId)=>readOnly(id)||baseStructureLocked(doc());
  const editable=(id=tableId)=>session.active()&&!structureLocked(id);
  const report=error=>{showError(error);return false;};
  function write(request,selected) {return session.write({tableId,...request},selected);}
  function configure(settings) {return write({op:'view.configure',viewId,settings});}
  function tableSettings(settings) {return write({op:'table.configure',settings});}
  function baseSettings(settings) {return write({op:'base.configure',settings});}
  function known(id=tableId){return fields(id).map(field=>propFor(field.id,id));}
  function display(prop,id=tableId) {
    const field=actual(prop,id);
    return field?.label??listFileLabel(prop,currentLanguage())??(field?.type==='title'?typeLabel('title'):noteKey(prop)??prop);
  }
  function transportField(field,id) {
    if(!field) return {id:'',prop:'',type:'text'};
    const released=parseField(field)??{...field};
    released.prop=propFor(field.id,id);
    const projected=propertiesFor(id).schema(released.prop);
    if(projected.end)released.end=projected.end;
    if(projected.dateField)released.dateField=projected.dateField;
    if(field.type==='rollup'&&field.rollup) {
      const relation=table(id).fields.find(f=>f.id===field.rollup.relation);
      if(relation) released.rollup={...field.rollup,relation:propFor(relation.id,id),prop:propFor(field.rollup.prop,relation.target)};
    }
    if(field.type==='relation'&&field.target) {
      if(field.reverseOf) released.reverseOf=propFor(field.reverseOf,field.target);
      if(field.pickerProps) released.pickerProps=field.pickerProps.map(prop=>relatedProp(field.target,prop));
      if(field.pickerFilter) released.pickerFilter=field.pickerFilter.map(c=>({...c,prop:relatedProp(field.target,c.prop)}));
      for(const name of ['pickerSort','pickerGroup']) if(field[name]) released[name]=relatedProp(field.target,field[name]);
    }
    return released;
  }
  function relatedProp(id,key) {
    return table(id).fields.some(f=>f.id===key) ? propFor(key,id) : key;
  }
  function storageFieldKey(id,key) {
    return requireField(key,id).id;
  }
  function schema(prop,id=tableId){
    const field=actual(prop,id);
    return !field&&isListFileProp(prop)?{id:'',prop,type:'file',locked:true}:transportField(field,id);
  }
  function relationSide(field,id,reverse) {
    if(!field?.target||field.type!=='relation')return null;
    const target=table(field.target);
    const other=reverse ? target.fields.find(f=>!f.portableArchive&&f.type==='relation'&&f.target===id&&f.reverseOf===field.id)
      : target.fields.find(f=>f.id===field.reverseOf);
    return other ? {baseId:target.id,field:transportField(other,target.id)} : null;
  }
  function layer(id) {
    const data=ctx();
    if(id===tableId)return data.allRows??data.rows??[];
    return data.supportRows?.get(id)??[];
  }
  function value(row,field,id) {
    if(id===tableId&&ctx().value)return ctx().value(row,field.id);
    return row.values[field.id];
  }
  const people=(archived=false)=>(ctx().people??[]).filter(person=>archived||!person.archived);
  const findPerson=name=>personForValue(people(true),name);
  const portablePeople={
    list:(archived=false)=>people(archived).map(person=>({...person,me:person.id===ctx().actorId})),
    find:findPerson,
    me:()=>people().find(person=>person.id===ctx().actorId),
    get orderMode(){return ctx().peopleOrder?.mode??'manual';},
    async ensure(entries){
      if(entries.length!==1)throw Error('Добавьте одного участника за раз');
      const {name,kind,color}=entries[0],id=crypto.randomUUID();
      const person={id,name,kind,...(color?{color}:{})};
      const saved=await write({op:'person.add',person});
      return saved?[people().find(item=>item.id===id)??person]:[];
    },
    async save(person){
      const existing=people(true).find(item=>item.id===person.id);
      if(!existing)return false;
      if(person.kind!==existing.kind)return write({op:'person.setKind',personId:person.id,kind:person.kind});
      const settings=Object.fromEntries(['color','glyph'].filter(key=>person[key]!==existing[key]).map(key=>[key,person[key]]));
      if(!Object.keys(settings).length)return true;
      return write({op:'person.configure',personId:person.id,settings});
    },
    remove:personId=>personId===ctx().actorId?report(Error('Сначала выберите другого автора')):write({op:'person.archive',personId}),
    get canOrder(){return !!ctx().peopleOrder;},
    setOrder:(mode,ids)=>write({op:'person.order',mode,...(ids?{ids}:{})}),
  };
  function bindMenuHistory(scope) {
    const key=op=>()=>{
      const element=(globalThis.activeDocument??globalThis.document)?.activeElement;
      if(element?.isContentEditable||element?.matches('input,textarea,[contenteditable]'))return true;
      void write({op});
      return false;
    };
    const handlers=[
      scope.register(['Mod'],'Z',key('history.undo')),
      scope.register(['Mod','Shift'],'Z',key('history.redo')),
      scope.register(['Mod'],'Y',key('history.redo')),
    ];
    return ()=>handlers.forEach(handler=>handler&&scope.unregister(handler));
  }
  const lists=()=>listTables(doc()).map(t=>({...t,name:t.title,version:2,icon:t.id==='main'?doc().icon:t.icon}));
  function viewColumns(){
    return (currentView()?.columns??[]).map(id=>propFor(id));
  }
  function setOrder(order, phone=false) {
    const view=currentView();
    if(!view||host.locked())return Promise.resolve(false);
    const key=phone?'phoneColumns':'columns';
    const fieldChanges=[];
    try{
      const columns=[...new Set(order)].map(prop=>{
        const saved=actual(prop);
        if(saved)return saved.id;
        if(view.type!=='list'||!isListFileProp(prop))return requireField(prop).id;
        const field=createListFileField(prop);
        fieldChanges.push({op:'field.add',field});
        return field.id;
      });
      const settings={[key]:columns,...(!phone?{frozen:Math.min(view.frozen??0,columns.length)}:{})};
      return write({op:'view.configure',viewId,settings,...(fieldChanges.length&&{fieldChanges})});
    }catch(error){return Promise.resolve(report(error));}
  }
  async function saveSchema(id,prop,next,guard) {
    try {
      if(structureLocked(id)||guard&&!guard())throw Error('Свойство изменилось или структура базы заблокирована');
      const field=requireField(prop,id);
      if(lockedField(field)||next.id!==field.id||next.type!==field.type)throw Error('Свойство изменилось или заблокировано');
      if(field.type==='relation'&&field.limit!==next.limit)
        return write({op:'relation.configure',tableId:id,fieldId:field.id,settings:{limit:next.limit??'many'}});
      if(field.type==='rollup'&&next.rollup) {
        const relation=requireField(next.rollup.relation,id);
        const rollup={...next.rollup,relation:relation.id,prop:storageFieldKey(relation.target,next.rollup.prop)};
        if(!same(rollup,field.rollup)||Boolean(next.openOnly)!==Boolean(field.openOnly))
          return write({op:'rollup.configure',tableId:id,fieldId:field.id,rollup,openOnly:Boolean(next.openOnly)});
      }
      const native=schema(prop,id), settings={}, clear=[];
      for(const key of schemaSettings) {
        if(same(native[key],next[key]))continue;
        if(next[key]===undefined) {clear.push(key);continue;}
        let v=next[key];
        if(field.type==='relation'&&field.target) {
          if(key==='pickerProps')v=v.map(item=>storageFieldKey(field.target,item));
          if(key==='pickerFilter')v=v.map(item=>({...item,prop:storageFieldKey(field.target,item.prop)}));
          if(key==='pickerSort'||key==='pickerGroup')v=storageFieldKey(field.target,v);
        }
        if((key==='options'||key==='optionSets')&&Array.isArray(v))
          v=v.map(({extra,...option})=>({...extra,...option}));
        settings[key]=v;
      }
      if(!Object.keys(settings).length&&!clear.length)return true;
      return write({op:'field.configure',tableId:id,fieldId:field.id,settings,...(clear.length?{clear}:{})});
    } catch(error){return report(error);}
  }
  function buildProp(label,id=tableId,type='text') {
    const key=label.replace(/[\\/:*?"<>|#^\[\]]/g,' ').replace(/\s+/g,' ').trim()||t('newProperty');
    let candidate=key;
    const space=type==='formula'?'formula':'note';
    if(isStampType(type)) return STAMP_PROPS[type];
    for(let index=2; SERVICE_KEYS.has(candidate)||fields(id).some(f=>f.prop===space+'.'+candidate);index++)
      candidate=key+' '+index;
    return space+'.'+candidate;
  }
  async function createProperty(type,label,show,placement={}) {
    try {
      const {target,rollup,expression,fileProperty,beforeFieldId,afterFieldId}=placement;
      if(structureLocked()||currentView()?.locked)throw Error('Таблица или вид заблокированы');
      const peopleField=type==='people';
      if(peopleField)type='multi';
      const name=label.trim()||menuTypeLabel(peopleField?'people':type);
      if(['uid','created','edited'].includes(type)&&fields().some(field=>field.type===type))throw Error(t('fieldsLimit',{count:1}));
      const field={id:crypto.randomUUID(),type,prop:buildProp(name,tableId,type),label:name};
      if(type==='status')Object.assign(field,{options:defaultStatusOptions(),showLabel:true});
      if(peopleField) {
        const {io,state}=ctx();
        const available=ctx().peopleOrder?people():await listPeople(io,state);
        Object.assign(field,{people:true,options:available.filter(person=>!person.archived).map(({name,color})=>({name,color}))});
      }
      if(type==='relation')Object.assign(field,{target});
      if(type==='rollup')Object.assign(field,{rollup});
      if(type==='formula')Object.assign(field,{expression});
      if(type==='file')Object.assign(field,{fileProperty});
      const op=type==='relation'?'relation.add':type==='rollup'?'rollup.add':'field.add';
      const devicePlacement=show&&viewId ? {viewId,...(Platform.isPhone&&currentView()?.type==='list'?{columnScope:'phone'}:{}),...beforeFieldId&&{beforeFieldId},...afterFieldId&&{afterFieldId}} : {};
      return await write({op,field,...devicePlacement}) ? field.prop : null;
    } catch(error) {report(error);return null;}
  }
  // The released formula editor's controls use the view session for the current field and the guarded write.
  function drawFormula(el,{label,value='',back,locked=false,submit}){
    el.empty();
    popHeader(el,label,back);
    const area=el.createEl('textarea',{cls:'buba-base-formula-input',attr:{spellcheck:'false',rows:'4','aria-label':t('typeFormula')}});
    area.value=value;
    area.disabled=locked;
    el.createDiv({cls:'buba-base-pop-hint',text:locked?db.lockedNotice():t('formulaHint')});
    const foot=el.createDiv({cls:'buba-base-formula-foot'});
    const button=foot.createEl('button',{cls:'mod-cta',type:'button',text:t('formulaSave')});
    button.disabled=locked;
    const commit=async()=>{
      if(button.disabled||!el.contains(area))return;
      button.disabled=true;
      try{await submit(area.value.trim());}
      catch(error){report(error);}
      finally{button.disabled=locked;}
    };
    button.addEventListener('click',()=>void commit());
    if(!locked){
      area.focus({preventScroll:true});
      area.setSelectionRange(area.value.length,area.value.length);
    }
    return {area,commit};
  }
  function formulaPage(el,prop,back,close){
    const field=requireField(prop);
    const value=field.expression??field.extra?.expression??'';
    return drawFormula(el,{label:display(prop),value,back,locked:host.locked()||lockedField(field),submit:async expression=>{
      if(expression===value||await write({op:'field.configure',fieldId:field.id,settings:{expression}}))close();
    }});
  }
  function openFormula(anchor,prop){
    const pop=new Popover(app,anchor,'buba-base-menu buba-base-formula-edit',360);
    pop.backTo=anchor;
    pop.cover(anchor);
    const {area,commit}=formulaPage(pop.el,prop,undefined,()=>pop.close());
    pop.scope.register(['Mod'],'Enter',event=>{
      if(event.target!==area||area.disabled||event.isComposing)return true;
      void commit();
      return false;
    });
    pop.place(anchor);
    return pop;
  }
  function beginCreate(type,label,show,el,recover,done,restart) {
    const save = async (input,name=label) => {
      const page=el.firstElementChild;
      const prop=await createProperty(type,name,show,input);
      if(!el.isConnected||el.inert||el.firstElementChild!==page)return;
      if(prop)done(prop);else recover();
    };
    if(type==='formula'){
      drawFormula(el,{label:label.trim()||t('typeFormula'),back:restart,submit:expression=>save({expression})});
    } else if(type==='file'){
      el.empty();
      popHeader(el,t('typeFile'),restart);
      const russian=currentLanguage()==='ru';
      for(const [fileProperty,icon] of Object.entries(fileIcons)){
        const propertyLabel=fileInfoLabels[fileProperty][russian?1:0];
        menuRow(el,{icon,label:propertyLabel},()=>void save({fileProperty},label.trim()||propertyLabel));
      }
    } else if(type==='relation') {
      el.empty();
      popHeader(el,t('relatedBase'),restart);
      renderBaseList(el,baseItems(store),{onPick:target=>save({target:target.id})});
    } else if(type==='rollup') {
      el.empty();
      popHeader(el,t('rollupRelation'),restart);
      for(const relation of fields().filter(field=>field.type==='relation'&&field.target)) {
        menuRow(el,{icon:'link-2',label:relation.label??relation.prop},()=>{
          const target=table(relation.target),title=target.fields.find(field=>field.type==='title');
          save({rollup:{relation:relation.id,prop:title.id,fn:'count'}});
        });
      }
    } else save();
  }
  async function optionChange(id,prop,from,to) {
    const field=requireField(prop,id);
    if(structureLocked(id)||lockedField(field))return report(Error('Свойство заблокировано'));
    if(!field.options?.some(option=>option.name===from)||from===to)return false;
    const intent=to===undefined?{op:'field.optionRemove',name:from}:{op:'field.optionRename',from,to};
    return write({...intent,tableId:id,fieldId:field.id});
  }
  function fieldConvert(id,prop,to,options,peopleField) {
    if(!directTypes.has(to))return Promise.resolve(false);
    const field=requireField(prop,id);
    if(to===field.type)return saveSchema(id,prop,{...schema(prop,id),people:peopleField});
    const settings={...options&&{options},...peopleField===true&&{people:true}};
    if(['select','status'].includes(field.type)&&['select','status'].includes(to)&&
      typeof field.default==='string'&&options?.some(option=>option.name===field.default))settings.default=field.default;
    return write({op:'field.convert',tableId:id,fieldId:field.id,type:to,settings,
      ...(['select','multi','status'].includes(to)?{inferOptions:true}:{})});
  }
  async function retype(id,prop,to) {
    const source=requireField(prop,id);
    if(to==='people') return fieldConvert(id,prop,['multi','select'].includes(source.type)?source.type:'multi',source.options,true);
    if(to===source.type&&source.people)return saveSchema(id,prop,{...schema(prop,id),people:undefined});
    const options=to==='status'?toStatusOptions(source.options):['select','multi'].includes(to)?source.options?.map(({name,color})=>({name,color})):undefined;
    return fieldConvert(id,prop,to,options,false);
  }
  async function prepareRemove(id,prop,after) {
    try {
      const {state,io}=ctx();
      const field=requireField(prop,id);
      const req={op:'field.remove',tableId:id,fieldId:field.id};
      const can=await previewFieldLifecycle(io,state,{...req,documentId:state.doc.id,expectedHead:state.doc.head});
      if(!editable(id)||ctx().state.doc.head!==state.doc.head)return;
      if(!can.allowed)throw Error([...can.blocked,...can.dependencies,...can.examples.map(row=>row.error)].join(' · '));
      confirm(app,t('deletePropTitle',{name:display(prop,id)}),[t('deletePropText',{count:can.stored})],t('deletePropButton'),()=>{
        if(ctx().state.doc.head!==state.doc.head) {
          showError(Error('Файл изменился. Откройте подтверждение заново'));
          return;
        }
        void write(req).then(saved=>{if(saved)after?.();});
      });
    } catch(error) {showError(error);}
  }
  function canRemove(id,prop){
    const field=actual(prop,id);
    return editable(id)&&!lockedField(field)&&removeTypes.has(field.type);
  }
  async function duplicate(id,prop){
    const source=requireField(prop,id),oldLabel=display(prop,id);
    const names=new Set(fields(id).map(field=>display(propFor(field.id,id),id)));
    let count=2,label=oldLabel+' '+count;
    while(names.has(label))label=oldLabel+' '+(++count);
    const phone=Platform.isPhone&&currentView()?.type==='list';
    const place=id===tableId&&viewId&&!currentView()?.locked&&(phone?host.phoneShown():viewColumns()).includes(prop);
    const columns=place?{viewId,afterFieldId:source.id,...(phone?{columnScope:'phone'}:{})}:{};
    return write({op:'field.duplicate',tableId:id,fieldId:source.id,newId:crypto.randomUUID(),prop:buildProp(label,id),label,
      ...(source.type==='date'&&source.end?{endLabel:t('dateEndProp',{name:label})}:{}),...columns});
  }
  async function importCsv(id,file){
    if(file.size>CSV_BYTES_MAX)throw Error('CSV превышает 512 КиБ');
    const origin=ctx();
    const csv=csvText(new Uint8Array(await file.arrayBuffer()));
    const operation={op:'csv.import',tableId:id,importId:crypto.randomUUID(),csvText:csv,language:currentLanguage()==='ru'?'ru':'en'};
    if(!session.active()||ctx().state.doc.head!==origin.state.doc.head)
      throw Error('Файл базы изменился. Откройте импорт заново');
    const {io,state}=origin;
    const result=await previewCsvImport(io,state,{...operation,operationId:operation.importId,documentId:state.doc.id,expectedHead:state.doc.head});
    if(!result.allowed){
      const columns=[...result.ignoredColumns,...result.lockedColumns];
      const issues=[
        columns.length?t('csvColumnsLeft',{names:columns.join(', ')}):'',
        result.skippedCells?t('csvSkipped',{count:result.skippedCells}):'',
        ...result.errors.slice(0,3).map(error=>error.row+' · '+error.error),
      ].filter(Boolean);
      throw Error(issues.join(' '));
    }
    if(ctx().state.doc.head!==origin.state.doc.head)throw Error('Файл базы изменился. Откройте импорт заново');
    if(await write(operation))new Notice(t('csvImported',{count:result.rows,name:file.name}));
  }
  const store={
    bases:lists,
    base:id=>lists().find(t=>t.id===id),
    baseName:id=>table(id).title,
    fields:id=>fields(id).map(field=>transportField(field,id)),
    refusal:(id,action)=>{
      if(action==='lock-change')return (ctx().changeLock??(ctx().editable&&canChangeBaseLock(ctx().state)))?null:'legacy-lock';
      if(ctx().state.hardReadOnly)return 'newer-format';
      if(readOnly(id))return 'legacy-lock';
      return action!=='row-write'&&structureLocked(id)?'structure-lock':null;
    },
    onChange:session.subscribe,
    people:portablePeople,
    portableSettings:{renamePerson:(personId,name)=>write({op:'person.configure',personId,settings:{name}})},
    saveField:(id,field,_proof,guard)=>saveSchema(id,field.prop,field,guard),
  };
  function dbFor(id) {
    const local={
      app,store,baseId:id,
      knownProps:()=>known(id),
      schema:prop=>schema(prop,id),
      displayName:prop=>display(prop,id),
      other:dbFor,
      relatedBase:field=>field?.type==='relation'&&field.target?field.target:null,
      raw:(file,prop)=>{const row=file.row??layer(id).find(row=>row.id===file.id);const field=actual(prop,id);return row&&field?value(row,field,id):null;},
      title:file=>file.title??'',
      rowIcon:file=>file.icon,
      baseName:()=>table(id).title,
      startOf:prop=>fields(id).filter(f=>f.type==='date').map(f=>transportField(f,id)).find(field=>field.end===noteKey(prop))??null,
      forwardOf:field=>relationSide(actual(field.prop,id),id,false),
      reverseOf:field=>relationSide(actual(field.prop,id),id,true),
      structureLocked:()=>structureLocked(id),
      structureRefused:()=>{
        if(!structureLocked(id))return false;
        new Notice(local.lockedNotice());return true;
      },
      rowRefused:()=>readOnly(id),
      lockedNotice:()=>t(ctx().state.hardReadOnly?'newerBaseNotice':doc().structureLocked?'structureLockedNotice':'baseLockedNotice'),
      baseLocked:()=>readOnly(id),
      setBaseLocked:locked=>write({op:'base.setLocked',tableId:'main',locked}),
      baseIcon:()=>doc().icon,
      setBaseIcon:icon=>baseSettings({icon}),
      rowIcons:()=>table(id).rowIcons!==false,
      setRowIcons:rowIcons=>tableSettings({rowIcons}),
      subitemsField:()=>{
        const view=currentView();
        const owner=table(id);
        const parent=managesSubitems(owner)?subitemsForView(owner,view)?.parentField:owner.subitems??view?.parentField;
        const f=owner.fields.find(field=>field.id===parent&&field.type==='relation'&&field.target===id&&
          field.limit==='one'&&!field.reverseOf&&!field.portableArchive);
        return f?transportField(f,id):null;
      },
      subitemsMode:()=>({show:table(id).subitemsShow??'nested',include:table(id).subitemsInclude??'all'}),
      setSubitems:enabled=>write({op:'table.subitems.set',tableId:id,viewId,enabled,
        ...(enabled?{parentId:crypto.randomUUID(),reverseId:crypto.randomUUID(),
          labels:{parent:t('parentItem'),children:t('subItems')},
          ...(Platform.isPhone&&currentView()?.type==='list'?{columnScope:'phone'}:{})}:{})}),
      setSubitemsMode:settings=>write({op:'table.subitems.mode',tableId:id,viewId,settings}),
      setTwoWay:(prop,twoWay)=>{
        const field=requireField(prop,id);
        const localReverse=twoWay&&id===tableId&&field.target===tableId&&viewId;
        const reversePlacement=localReverse?{reverseViewId:viewId,...(Platform.isPhone&&currentView()?.type==='list'?{reverseColumnScope:'phone'}:{})}:{};
        return write({op:'relation.configure',tableId:id,fieldId:field.id,settings:{twoWay},...reversePlacement});
      },
      rollupsOn:(target,prop)=>{
        const field=requireField(prop,target);
        return fields(target).filter(f=>f.type==='rollup'&&f.rollup?.relation===field.id).map(f=>transportField(f,target));
      },
      personKind:name=>findPerson(name)?.kind??'person',
      optionColor:(prop,name)=>schema(prop,id).options?.find(option=>option.name===name)?.color??findPerson(name)?.color??'gray',
      saveSchema:(prop,next,guard)=>saveSchema(id,prop,next,guard),
      view:{
        gone:()=>!session.inScope(),
        valuePickerScope:()=>viewId,
        showsNewProps:()=>currentView()?.type==='table',
        fieldHost:()=>standalone||id!==tableId?undefined:host,
        getOrder:viewColumns,
        setOrder:order=>setOrder(order),
      },
      portableSettings:{
        recordOptionOrder:standalone,
        settled:session.settled,
        bindHistoryKeys:bindMenuHistory,
        peopleLabel:()=>currentLanguage()==='ru'?'Исполнители базы':'Database people',
        canCreate:type=>creatableTypes.has(type)&&(type!=='rollup'||fields(id).some(f=>f.type==='relation'&&f.target)),
        beginCreate,
        formulaPage,
        fieldReadOnly:prop=>lockedField(actual(prop,id)),
        canConvert:(prop,type)=>directTypes.has(actual(prop,id)?.type)&&(directTypes.has(type)||type==='people'),
        convert:(prop,type,options,peopleField)=>fieldConvert(id,prop,type,options,peopleField),
        retype:(prop,type)=>retype(id,prop,type).catch(report),
        rename:(prop,label,fieldId)=>write({op:'field.rename',tableId:id,fieldId:fieldId??requireField(prop,id).id,label:label.trim()}),
        renameOption:(prop,from,to)=>optionChange(id,prop,from,to).catch(report),
        removeOption:(prop,name)=>optionChange(id,prop,name).catch(report),
        canRemove:prop=>canRemove(id,prop),
        remove:prop=>write({op:'field.remove',tableId:id,fieldId:requireField(prop,id).id}),
        confirmRemove:(prop,after)=>prepareRemove(id,prop,after),
        canDuplicate:prop=>!structureLocked(id)&&canDuplicateField(actual(prop,id),table(id)),
        duplicate:prop=>duplicate(id,prop).catch(report),
        importCsv:file=>importCsv(id,file),
        retarget:(prop,target)=>write({op:'relation.configure',tableId:id,fieldId:requireField(prop,id).id,settings:{target}}),
        canSetTwoWay:capabilities.twoWay!==false,
        reverseOffText:name=>currentLanguage()==='ru'
          ? 'Свойство «'+name+'» уйдёт в архив. Связи сохранятся, и свойство можно будет вернуть.'
          : '“'+name+'” will be archived. Links are retained and you can restore the property.',
        canSetSubitems:true,
        showRowIcons:capabilities.rowIcons!==false,
        insert:(prop,side)=>createProperty('text',t('newProperty'),true,{[side==='left'?'beforeFieldId':'afterFieldId']:requireField(prop,id).id}),
        setUidPrefix:(prop,prefix)=>write({op:'field.configure',tableId:id,fieldId:requireField(prop,id).id,settings:{prefix}}),
      },
    };
    if(Platform.isPhone&&currentView()?.type==='list')local.view.deviceOrder={getOrder:()=>host.phoneShown(),setOrder:order=>setOrder(order,true)};
    return local;
  }
  const db=dbFor(tableId);
  const relationRowsCache=new Map();
  const groupPrefs=prop=>parseGroupPrefs(currentView()?.groupPrefs?.[requireField(prop).id]);
  const ownGroup=()=>currentView()?.group??null;
  const defaultGroup=()=>fields().find(field=>field.type==='status')?.id??fields().find(field=>field.type==='select')?.id??null;
  const boardGroup=()=>ownGroup()??defaultGroup();
  const asProp=id=>id?propFor(id):null;
  function setGroup(prop, direction) {
    const group=prop?requireField(prop).id:null;
    const view=currentView();
    const groupPrefs={...view.groupPrefs};
    if(group&&direction)groupPrefs[group]={...groupPrefs[group],desc:direction==='DESC'};
    return configure({group,groupPrefs,...(!group||view.subgroup===group?{subgroup:null}:{})});
  }
  function setGroupPrefs(prop,prefs){
    const key=requireField(prop).id;
    const groupPrefs={...currentView().groupPrefs};
    const data=groupPrefsData(prefs);
    if(data)groupPrefs[key]=data;else delete groupPrefs[key];
    if(currentView().type==='board'&&!ownGroup()&&boardGroup()===key)
      return configure({group:key,groupPrefs});
    return configure({groupPrefs});
  }
  function groupList(prop){
    const field=requireField(prop), prefs=groupPrefs(prop);
    const list=groupsFor(ctx().allRows??ctx().rows??[],field,{...prefs,hidden:[],hideEmpty:false},(row,id)=>ctx().value?.(row,id)??row.values[id],ctx().calendar);
    return list.map(group=>({
      key:group.key,
      label:el=>{
        if(!group.key)el.createSpan({cls:'buba-base-group-empty',text:t('noValue')});
        else if(['select','multi','status'].includes(field.type)&&field.options?.some(o=>o.name===group.label))
          optionLabel(el,schema(prop),group.label,db.optionColor(prop,group.label),db.personKind(group.label));
        else el.setText(group.label);
      },
      count:group.items.length,
      hidden:prefs.hidden.includes(group.key),
      pinned:false,
    }));
  }
  const setView = (key,val)=>configure({[key]:val});
  const host={
    db,
    currentViewName:()=>currentView()?.name??'',
    portableViewKey:()=>viewId,
    viewNames:()=>table().views.map(view=>view.name),
    layout:()=>currentView()?.type??'table',
    setLayout:type=>configure({type,...(type==='board'&&!ownGroup()&&defaultGroup()?{group:defaultGroup()}:{})}),
    boardProp:()=>asProp(boardGroup()),
    boardProps:()=>fields().filter(field=>!field.locked&&boardTypes.has(field.type)).map(field=>propFor(field.id)),
    laneProp:()=>asProp(currentView()?.subgroup),
    groupBy:()=>asProp(ownGroup()),
    setGroupBy:setGroup,
    groupDirection:()=>ownGroup()&&currentView().groupPrefs?.[ownGroup()]?.desc?'DESC':'ASC',
    subGroupBy:()=>asProp(currentView()?.subgroup),
    setSubGroupBy:prop=>{
      const field=prop?requireField(prop):null;
      return configure({subgroup:field?.id??null,...(!ownGroup()&&boardGroup()?{group:boardGroup()}:{})});
    },
    groupPrefs,setGroupPrefs,groupList,
    getSort:()=> (currentView()?.sort??[]).map(({field,direction})=>({property:propFor(field),direction:direction.toUpperCase()})),
    setSort:sort=>configure({sort:sort.map(({property,direction})=>({field:requireField(property).id,direction:direction.toLowerCase()}))}),
    setSortProperty:(prop,direction)=>{
      const sort=host.getSort().filter(rule=>rule.property!==prop);
      return host.setSort([{property:prop,direction},...sort]);
    },
    shown:viewColumns,
    setShownOrder:setOrder,
    listAvailableProps:()=>[...known().filter(prop=>!isListFileProp(prop)),...LIST_FILE_PROPS],
    phoneShown:()=>phoneListPropertyOrder((currentView()?.phoneColumns??currentView()?.columns??[]).map(id=>propFor(id)),prop=>db.schema(prop).type),
    setPhonePropertyOrder:order=>setOrder(order,true),
    relationCountProps:()=> (currentView()?.relationCountProps??[]).map(id=>propFor(id)),
    setRelationCount:(prop,on)=>{
      const counts=new Set(host.relationCountProps());
      if(on)counts.add(prop);else counts.delete(prop);
      return setView('relationCountProps',[...counts].map(prop=>requireField(prop).id));
    },
    listPin:()=> typeof currentView()?.listPin==='string' ? propFor(currentView().listPin) : currentView()?.listPin??null,
    setListPin:prop=>setView('listPin',typeof prop==='string'?requireField(prop).id:prop),
    listDensity:()=>currentView()?.density??'medium',
    setListDensity:val=>setView('density',val),
    listHoverReveal:()=>currentView()?.listHoverReveal===true,
    setListHoverReveal:on=>setView('listHoverReveal',on),
    phoneTwoLines:()=>currentView()?.phoneTwoLines===true,
    setPhoneTwoLines:on=>setView('phoneTwoLines',on),
    frozenColumns:()=>currentView()?.frozen??0,
    setFrozenColumns:n=>setView('frozen',n),
    fitsFrozen:n=>fitColumns?.(n)??false,
    verticalLines:()=>currentView()?.verticalLines!==false,
    setVerticalLines:on=>setView('verticalLines',on),
    groupLines:()=>currentView()?.groupLines===true,
    setGroupLines:on=>setView('groupLines',on),
    alignColumns:()=>!Platform.isPhone||currentView()?.alignColumns===true,
    setAlignColumns:on=>setView('alignColumns',on),
    cover:()=>{
      const view=currentView();
      if(view&&Object.hasOwn(view,'cover')) return asProp(view.cover);
      return asProp((view?.columns??[]).find(id=>fields().some(field=>field.id===id&&field.type==='files'))??fields().find(field=>field.type==='files')?.id);
    },
    setCover:prop=>setView('cover',prop?requireField(prop).id:null),
    cardLayout:()=>currentView()?.cardLayout??'compact',
    setCardLayout:val=>setView('cardLayout',val),
    cardSize:()=>currentView()?.cardSize??'m',
    setCardSize:val=>setView('cardSize',val),
    cardIcon:()=>currentView()?.cardIcon!==false,
    setCardIcon:on=>setView('cardIcon',on),
    colorColumns:()=>currentView()?.colorColumns!==false,
    setColorColumns:on=>setView('colorColumns',on),
    laneLines:()=>currentView()?.laneLines===true,
    setLaneLines:on=>setView('laneLines',on),
    wrapText:()=>currentView()?.wrap===true,
    setWrapText:on=>setView('wrap',on),
    boardSubItems:()=>subitemsForView(table(),currentView())?.boardSubItems??'off',
    setBoardSubItems:val=>setView('boardSubItems',val),
    boardSubItemsInclude:()=>currentView()?.boardSubItemsInclude??'parents',
    setBoardSubItemsInclude:val=>setView('boardSubItemsInclude',val),
    colorRules:()=> (currentView()?.colorRules??[]).map(rule=>({...rule,prop:propFor(rule.prop)})),
    setColorRules:rules=>setView('colorRules',rules.map(rule=>({...rule,prop:requireField(rule.prop).id}))),
    filterCount:()=>countRules(portableMenuTree(currentView(),propFor))+countRules(portableMenuTree(table(),propFor)),
    openFilter,
    embedKind:()=>'own',
    openRowsIn:()=>currentView()?.openRowsIn??'center',
    setOpenRowsIn:mode=>setView('openRowsIn',mode),
    locked:()=>structureLocked()||currentView()?.locked===true,
    viewStructureLocked:()=>structureLocked(),
    setLocked:on=>setView('locked',on),
    renameView:name=>name&&name!==currentView()?.name?setView('name',name):Promise.resolve(false),
    duplicateView:()=>{
      const newId=crypto.randomUUID(), original=currentView().name;
      const name=freeViewName(host.viewNames(),t('viewCopy',{name:original}));
      return write({op:'view.duplicate',viewId,newId,name},newId);
    },
    deleteView:()=>write({op:'view.remove',viewId},table().views.find(view=>view.id!==viewId)?.id),
    onConfigChange:session.subscribe,
    editFieldLater:prop=>{
      const anchor=columnAnchor?.(prop,requireField(prop).id);
      if(anchor?.isConnected)openFieldMenu(host,anchor,prop,true);
    },
  };
  function filterChoice(target,row) {
    const title=fields(target).find(field=>field.type==='title');
    return {path:rowKey(target,row.id),title:String((title?row.values[title.id]:null)??t('untitled')),icon:row.icon};
  }
  function relationsForFilter(target) {
    const {io,state}=ctx();
    const cached=relationRowsCache.get(target);
    if(cached?.head===state.doc.head)return cached.rows??cached.work;
    const entry={head:state.doc.head};
    const knownRows=new Map(layer(target).map(row=>[row.id,row]));
    const ids=graphRowIds(state,target);
    async function readTargets() {
      const rows=[];
      for(let at=0;at<ids.length;at+=32) {
        if(!session.active()||ctx().state.doc.head!==state.doc.head)throw Error('Файл изменился. Откройте фильтр заново');
        const batch=await Promise.all(ids.slice(at,at+32).map(id=>knownRows.get(id)??readGraphRow(io,state,target,id)));
        rows.push(...batch.filter(row=>!row.archived).map(row=>filterChoice(target,row)));
      }
      return rows;
    }
    entry.work=readTargets().then(rows=>{entry.rows=rows;return rows;},error=>{
      if(relationRowsCache.get(target)===entry)relationRowsCache.delete(target);
      throw error;
    });
    relationRowsCache.set(target,entry);
    return entry.work;
  }
  function openFilter(anchor=filterAnchor?.(),prop,parent) {
    if(!anchor?.isConnected&&!parent)return;
    if(host.locked())return void new Notice(t('viewLockedNotice'));
    const pop=parent?.pop??new Popover(app,anchor,'buba-base-menu');
    pop.backTo=anchor;
    openFilterEditor({
      app,
      baseScope:capabilities.baseFilter!==false,
      openNative:nativeFilter?()=>{
        if(!session.active())return void showError(Error('Вид изменился. Откройте фильтр заново'));
        nativeFilter(filterAnchor?.()??anchor,ctx().state);
      }:undefined,
      properties:()=>known().filter(prop=>!prop.startsWith('file.')),
      schema:db.schema,
      label:db.displayName,
      me:()=>capabilities.filterMe?portablePeople.me():undefined,
      optionColor:db.optionColor,
      personKind:db.personKind,
      startOf:db.startOf,
      tags:prop=>[...new Set(layer(tableId).flatMap(row=>values(value(row,requireField(prop),tableId))).filter(v=>typeof v==='string'))],
      relations:field=>field.target?relationsForFilter(field.target):null,
      relationTitle:identity=>{
        const hit=pathParts(identity);
        if(hit) {
          const cached=relationRowsCache.get(hit[1])?.rows?.find(row=>row.path===identity)?.title;
          const row=layer(hit[1]).find(row=>row.id===hit[2]);
          const title=cached??(row?filterChoice(hit[1],row).title:null);
          if(title)return title;
        }
        for(const row of layer(tableId))for(const f of fields().filter(f=>f.type==='relation')){
          const reference=values(value(row,f,tableId)).find(ref=>relationTargetKey(ref)===identity);
          if(reference)return relationTargetLabel(reference);
        }
        return null;
      },
      describeRaw:data=>portableLegacyLabel(data,id=>display(propFor(id))),
      filterTree:scope=>portableMenuTree(scope==='base'?table():currentView(),propFor),
      setFilterTree:async(tree,scope)=>{
        try {
          const settings=portableMenuFilterSettings(tree,prop=>requireField(prop).id,scope!=='base');
          if(scope==='base') return await tableSettings(settings);
          return await configure(settings);
        } catch(error){return report(error);}
      },
      onConfigChange:session.subscribe,
    },anchor,pop,{back:parent?parent.back:undefined,addFor:prop,transition:!!parent,
      offHistory:parent?undefined:bindMenuHistory(pop.scope)});
    return pop;
  }
  return {
    host,db,filterCount:host.filterCount,
    openFilter,
    openTemplates:(anchor,newRow)=>openPortableTemplates({app,anchor,session,tableId,readOnly,structureLocked,write,retain,newRow}),
    openSort:anchor=>openViewSettings(host,anchor,'sort'),
    openDropSort:(anchor,done)=>{
      const mayEdit=()=>session.active()&&!host.locked();
      if(!anchor.isConnected||!mayEdit())return null;
      let removedHead;
      const pop=openViewSettings(host,anchor,'sort',undefined,()=>{
        if(mayEdit()&&!host.getSort().length)removedHead=ctx().state.doc.head;
      },undefined,mayEdit);
      const close=pop.onClose;
      pop.onClose=()=>{
        close?.();
        void session.settled().then(()=>done(mayEdit()&&ctx().state.doc.head===removedHead?removedHead:null));
      };
      return ()=>pop.close();
    },
    openGroup:anchor=>openViewSettings(host,anchor,'group'),
    openView:(anchor,page,actions)=>openViewSettings(host,anchor,page,undefined,undefined,actions),
    openProperty:(anchor,prop,{focusName=false,header=false,back,over}={})=>{
      if(!actual(prop))return;
      if(header)return openFieldMenu(host,anchor,prop,focusName);
      if(actual(prop).type==='formula'&&!focusName&&!back&&!over)return openFormula(anchor,prop);
      if(!standalone)return openPropertyPanel(db,anchor,prop,{focusName,back,over});
      const pop=new Popover(app,anchor,'buba-base-menu buba-base-settings',280);
      if(over)pop.cover(over);
      pop.backTo=anchor;
      const close=()=>pop.close();
      fieldPage({db},pop.el,prop,back&&(()=>{close();back();}),close,()=>pop.place(anchor,true),focusName);
      return pop;
    },
    openAddProperty:(anchor,place='view',onCreated)=>openNewProperty(onCreated
      ? {...host,editFieldLater:prop=>onCreated(prop,actual(prop))}
      : host,anchor,place),
    createProperty:({type,label,show=true,...placement})=>createProperty(type,label,show,placement),
  };
}
