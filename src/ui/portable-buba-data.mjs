import {graphRowIds,graphRowName,listTables,readGraphRow} from '../model/graph.mjs';
import {fieldValue,writableFieldValue} from '../model/field-values.mjs';
import {relationTargetKey} from '../model/graph-projection.mjs';
import {doneField} from '../model/released-rollup.mjs';
import {newerField} from '../model/buba-fields.mjs';
import {portableRowFile} from '../model/row-file.mjs';
import {readCellValue} from '../model/read-cell.mjs';
import {TITLE_LIMIT} from '../model/released-values.mjs';
import {baseStructureLocked} from '../model/base-lock.mjs';
import {listFileAlias,listFileLabel} from './portable-file-properties.mjs';

export const PORTABLE_TITLE_PROP='note.title';

const staleMessage='Откройте актуальную версию базы перед записью.';
const rowsFolder=(root,tableId)=>root+'/'+tableId+'/rows';
const list=value=>Array.isArray(value)?value:value==null?[]:[value];
const labelOf=field=>field.label??field.prop.slice(field.prop.indexOf('.')+1);
const linkLabel=text=>String(text??'').replace(/[[\]|\r\n]+/g,' ').trim();
const wikiLink=(path,label)=>'[['+path+'|'+linkLabel(label)+']]';
const linkPath=value=>typeof value==='string'?/^\[\[([^\]|#]+)(?:\|[^\]]*)?\]\]$/.exec(value)?.[1]:undefined;
const textOf=value=>Array.isArray(value)?value.map(textOf).join(', '):value==null?'':typeof value==='object'?String(value.label??value.rowId??''):String(value);
const collator=new Intl.Collator(undefined,{numeric:true,sensitivity:'base'});

// The owner keeps this cache for the lifetime of the view. No vault identity is inferred from the document ID.
let projectionSequence=0;
export function createPortableProjectionCache(){
  return new Map();
}

const TABLE_OPTION_CELL = '[data-prop]';
const TABLE_OPTION_ROW = '[data-buba-open]';
const PICKER_ROOT = '.buba-base, .buba-base-page';
const TABLE_OPTION_TYPES = new Set(['select', 'multi', 'status']);
const VALUE_CELL_CLASSES = ['buba-base-cell', 'buba-base-list-prop', 'buba-base-card-prop'];

/** Resolve the same portable value after a successful redraw without making the old DB writable. */
export function capturePortableTableOptionPicker({anchor, file, prop, root, projection, currentProjection}) {
  const field = projection.props.fieldFor(prop);
  const row = projection.rowFor(file);
  if (!row || !field || field.people || !TABLE_OPTION_TYPES.has(field.type) ||
      projection.fileFor(row.id) !== file || !projection.db.portable.canWrite(file, prop)) return null;

  const cell = anchor.closest(TABLE_OPTION_CELL);
  const rowElement = cell?.closest(TABLE_OPTION_ROW);
  const cellClass = VALUE_CELL_CLASSES.find(name => cell?.classList.contains(name));
  if (!cellClass || !anchor.isConnected || cell.dataset.prop !== prop || cell.closest(PICKER_ROOT) !== root ||
      rowElement?.dataset.bubaOpen !== file.path || anchor.ownerDocument !== root.ownerDocument) return null;

  const {id: rowId} = row;
  const {id: fieldId, type} = field;
  const rowPath = file.path;
  const visualRow = rowElement.dataset.vkey;
  return {
    current() {
      const current = currentProjection();
      if (!current || !root.isConnected) return null;
      const liveFile = current.fileFor(rowId);
      const liveProp = current.props.propFor(fieldId);
      const liveField = current.props.fieldFor(liveProp);
      if (liveFile !== file || liveFile.path !== rowPath || liveField?.id !== fieldId ||
          liveField.type !== type || liveField.people || !current.db.portable.canWrite(liveFile, liveProp)) return null;

      const matches = candidate => candidate.isConnected && candidate.ownerDocument === root.ownerDocument &&
        candidate.classList.contains(cellClass) && candidate.dataset.prop === liveProp &&
        candidate.closest(PICKER_ROOT) === root && candidate.closest(TABLE_OPTION_ROW)?.dataset.bubaOpen === rowPath;
      let liveAnchor = matches(cell) ? cell : null;
      if (!liveAnchor) {
        const visible = Array.from(root.querySelectorAll(TABLE_OPTION_CELL)).filter(matches);
        if (visible.length === 1) liveAnchor = visible[0];
        else if (visualRow !== undefined) {
          const samePlacement = visible.filter(item => item.closest(TABLE_OPTION_ROW).dataset.vkey === visualRow);
          if (samePlacement.length === 1) liveAnchor = samePlacement[0];
        }
      }
      return liveAnchor ? {db: current.db, file: liveFile, prop: liveProp, anchor: liveAnchor} : null;
    },
  };
}


export function createPortableProperties(table,getPropertiesFor){
  const byId=new Map(),byProp=new Map(),schemas=new Map();
  const reserved=new Set(table.fields.map(field=>field.prop));
  for(const field of table.fields){
    // A legacy non-title field may already have used note.title.
    let prop=field.type==='title'?PORTABLE_TITLE_PROP:listFileAlias(field)??field.prop;
    if(field.type!=='title'&&prop===PORTABLE_TITLE_PROP){
      prop='note.'+field.id+'.title';
      while(reserved.has(prop))prop+='.';
      reserved.add(prop);
    }
    byId.set(field.id,prop);
    byProp.set(prop,field);
  }
  function schema(prop){
    if(schemas.has(prop))return schemas.get(prop);
    const field=byProp.get(prop);
    if(!field)return {id:'',prop,type:prop===PORTABLE_TITLE_PROP?'title':prop.startsWith('formula.')?'formula':prop.startsWith('file.')?'file':'text'};
    const target=()=>getPropertiesFor?.(field.target);
    const of=(key,props)=>props?.propFor(key)??key;
    const projected={...field,prop};
    if(field.type==='relation'){
      if(field.reverseOf)projected.reverseOf=of(field.reverseOf,target());
      if(field.pickerProps)projected.pickerProps=field.pickerProps.map(key=>of(key,target()));
      if(field.pickerFilter)projected.pickerFilter=field.pickerFilter.map(rule=>({...rule,prop:of(rule.prop,target())}));
      if(field.pickerSort)projected.pickerSort=of(field.pickerSort,target());
      if(field.pickerGroup)projected.pickerGroup=of(field.pickerGroup,target());
    }
    if(field.rollup){
      const relation=table.fields.find(f=>f.id===field.rollup.relation||f.prop===field.rollup.relation);
      projected.rollup={...field.rollup,relation:of(field.rollup.relation,props),prop:of(field.rollup.prop,getPropertiesFor?.(relation?.target))};
    }
    if(field.end)projected.end=of(field.end,props).replace(/^note\./,'');
    if(field.dateField)projected.dateField=of(field.dateField,props);
    schemas.set(prop,projected);
    return projected;
  }
  const props={propFor:id=>byId.get(id),fieldFor:prop=>byProp.get(prop),schema};
  return props;
}

/**
 * Synchronous read projection of one archive snapshot and its view. The synthetic identities carry no vault
 * operations. The host owns async reads and performs writes with the captured path and expected archive head.
 */
export function createPortableProjection({
  app,io,state,table,view,rows=[],supportRows=[],value,editable=false,active=()=>true,mutate,write,
  openRow,attachment,editProperty,people=[],cache=createPortableProjectionCache(),path,notify=()=>{},retain,language='en'
}){
  const key=JSON.stringify([path??null,state.doc.id]);
  if(!cache.has(key)){
    const sequence=++projectionSequence;
    cache.set(key,{root:'bubabase://'+sequence,sequence,rows:new Map(),assets:new Map(),reads:new Map()});
  }
  const identity=cache.get(key);
  const {root}=identity;
  const tables=new Map(listTables(state.doc).map(item=>[item.id,item]));
  tables.set(table.id,table);
  const propertySets=new Map();
  function propertiesFor(tableId){
    const definition=tables.get(tableId);
    if(!definition)return undefined;
    if(!propertySets.has(tableId))propertySets.set(tableId,createPortableProperties(definition,propertiesFor));
    return propertySets.get(tableId);
  }
  const props=propertiesFor(table.id);
  const dateEnds=new Map();
  const schema=prop=>{
    const saved=props.schema(prop),pending=dateEnds.get(prop);
    return pending?{...saved,end:pending.id}:saved;
  };
  const indexed=new Map(),loaded=new Map(),references=new Map(),knownAssets=new Map(),pickerValues=new WeakMap(),pickerRows=new Map();
  const sourceRows=supportRows instanceof Map?supportRows:new Map([[table.id,supportRows]]);
  for(const [tableId,items] of sourceRows){
    if(tables.has(tableId))indexed.set(tableId,new Map(items.map(row=>[row.id,row])));
  }
  if(!indexed.has(table.id))indexed.set(table.id,new Map());
  for(const row of rows)indexed.get(table.id).set(row.id,row);

  function fileFor(rowId,tableId=table.id){
    const row=indexed.get(tableId)?.get(rowId);
    if(!row)return null;
    return registerRow(tableId,rowId,row);
  }
  function registerRow(tableId,rowId,row){
    const folder=rowsFolder(root,tableId);
    const path=folder+'/'+rowId+'.md';
    if(!identity.rows.has(path)){
      const file=Object.freeze({path,name:rowId+'.md',basename:rowId,extension:'md',parent:Object.freeze({path:folder}),portableRow:true});
      const record={file,entry:Object.freeze({file,text:prop=>identity.reads.get(tableId)?.(file,prop)??''})};
      identity.rows.set(path,record);
    }
    const {file}=identity.rows.get(path);
    if(row)loaded.set(path,{file,tableId,row});
    return file;
  }
  function entryOf(row){
    const file=fileFor(row.id);
    if(!file)return null;
    return identity.rows.get(file.path).entry;
  }
  function fileByPath(path){
    if(typeof path!=='string'||!path.startsWith(root+'/'))return null;
    const existing=loaded.get(path)?.file??references.get(path)?.file??knownAssets.get(path)?.file;
    if(existing)return existing;
    const match=/^([^/]+)\/rows\/([^/]+)\.md$/.exec(path.slice(root.length+1));
    return match?fileFor(match[2],match[1]):null;
  }
  function rowData(file){
    if(!file||fileByPath(file.path)!==file)return undefined;
    return loaded.get(file.path);
  }
  const rowFor=file=>rowData(file)?.row??null;
  const titleFor=tableId=>tables.get(tableId)?.fields.find(field=>field.type==='title');
  function title(file){
    const data=rowData(file);
    if(data)return textOf(data.row.values[titleFor(data.tableId)?.id]);
    const reference=references.get(file?.path);
    return reference&&reference.file===file?reference.label:'';
  }

  function attachmentFile(id){
    const path=root+'/attachments/'+encodeURIComponent(id);
    const meta=attachment?.meta?.get(id);
    const name=typeof meta?.name==='string'?meta.name:'Недоступное вложение';
    const dot=name.lastIndexOf('.');
    const prior=identity.assets.get(path);
    if(!prior||prior.name!==name){
      identity.assets.set(path,Object.freeze({
        path,name,basename:dot>0?name.slice(0,dot):name,extension:dot>0?name.slice(dot+1):'',
        portableAsset:true
      }));
    }
    const file=identity.assets.get(path);
    knownAssets.set(path,{id,file,meta});
    return file;
  }
  const assetData=file=>{
    const asset=knownAssets.get(file?.path);
    return asset?.file===file?asset:undefined;
  };
  const assetFor=file=>assetData(file)?.meta??null;
  function refLink(ref){
    const key=relationTargetKey(ref);
    const label=ref?.label||ref?.rowId||'Связь без адреса';
    if(key&&ref.kind==='internal'&&ref.resolved!==false&&tables.has(ref.tableId)){
      const stored=state.archive?.entries.has(graphRowName(ref.tableId,ref.rowId));
      const file=fileFor(ref.rowId,ref.tableId)??(stored?registerRow(ref.tableId,ref.rowId):null);
      if(file){
        if(!loaded.has(file.path))references.set(file.path,{file,tableId:ref.tableId,rowId:ref.rowId,label});
        return wikiLink(file.path,title(file)||label);
      }
    }
    const path=root+'/unavailable/'+(key??'unknown');
    return wikiLink(path,label);
  }

  let readCache;
  const failures=new WeakMap();
  function withRowReads(read){
    const previous=readCache;
    readCache=previous??new Map();
    try{return read();}
    finally{readCache=previous;}
  }
  function stored(data,field){
    if(!field)return undefined;
    const {row,tableId}=data;
    if(tableId===table.id&&value){
      const projected=value(row,field.id,tableId);
      if(projected!==undefined)return projected;
    }
    const available=pickerValues.get(row);
    if(available?.has(field.id))return available.get(field.id);
    if(field.type==='relation'||field.type==='files')return row.values[field.id];
    const source=tables.get(tableId);
    return fieldValue(source.fields,row,field,{file:portableRowFile(source,row)});
  }
  async function loadRelationRows(prop,closed,chosen=[]){
    const field=props.fieldFor(prop),target=tables.get(field?.target);
    if(!target||!io||!active())return;
    const archived=new Set(state.doc.archivedRows??[]);
    const ids=graphRowIds(state,target.id).filter(id=>!archived.has(target.id+'/'+id));
    const saved=indexed.get(target.id)??new Map();
    const candidates=new Map();
    const targetProps=propertiesFor(target.id);
    const relatedIds=new Set([
      ...(field.pickerProps??[]),...(field.pickerFilter??[]).map(rule=>rule.prop),field.pickerSort,field.pickerGroup,
    ].map(key=>targetProps.fieldFor(key)?.id??key).filter(Boolean));
    for(const value of chosen){
      const ref=rowData(value)??references.get(value?.path);
      const id=ref?.row?.id??ref?.rowId;
      if(ref?.tableId===target.id&&!ids.includes(id))ids.push(id);
    }
    const read=async()=>{
      for(let i=0;i<ids.length;i+=32){
        if(closed()||!active())return;
        await Promise.all(ids.slice(i,i+32).map(async id=>{
          const existing=saved.get(id);
          const row=existing&&!existing.portablePending?existing:await readGraphRow(io,state,target.id,id);
          if(!row)return;
          const values=pickerValues.get(row)??new Map();
          for(const fieldId of relatedIds){
            try{values.set(fieldId,await readCellValue(io,state,target.id,row,fieldId));}
            catch{values.set(fieldId,null);}
          }
          pickerValues.set(row,values);
          candidates.set(id,row);
        }));
      }
    };
    if(io.duringRead)await io.duringRead(read);else await read();
    if(closed()||!active())return;
    const visible=[];
    for(const id of ids){
      const row=candidates.get(id);
      if(!row)continue;
      const file=registerRow(target.id,id,row);
      // An archived selection can still be displayed and unlinked, but must not be offered as a new target.
      if(!archived.has(target.id+'/'+id)){saved.set(id,row);visible.push(file);}
    }
    indexed.set(target.id,saved);
    pickerRows.set(target.id,visible);
  }
  function raw(file,prop){
    const data=rowData(file);
    if(!data)return prop===PORTABLE_TITLE_PROP?title(file):undefined;
    if(data.row.portablePending)return undefined;
    let reads=readCache?.get(file);
    if(!reads&&readCache)readCache.set(file,reads=new Map());
    if(reads?.has(prop))return reads.get(prop);
    const field=propertiesFor(data.tableId).fieldFor(prop);
    let result;
    try{
      result=stored(data,field);
      if(field?.type==='relation')result=list(result?.kind==='links'?result.targets:result).map(refLink);
      if(field?.type==='files')result=list(result).filter(id=>typeof id==='string').map(id=>{
        const target=attachmentFile(id);
        return wikiLink(target.path,target.name);
      });
      failures.get(file)?.delete(prop);
    }catch(error){
      if(!failures.has(file))failures.set(file,new Map());
      failures.get(file).set(prop,error);
      result=undefined;
    }
    reads?.set(prop,result);
    return result;
  }
  function frontmatter(file){
    const data=rowData(file);
    if(!data)return {};
    const props=propertiesFor(data.tableId);
    return Object.fromEntries(tables.get(data.tableId).fields.flatMap(field=>{
      const prop=props.propFor(field.id);
      if(!prop?.startsWith('note.'))return [];
      return [[prop.slice(5),raw(file,prop)]];
    }));
  }

  const displayName=prop=>{
    const field=props.fieldFor(prop);
    return field?.label??listFileLabel(prop,language)??labelOf(field??{prop});
  };
  const fields=tableId=>(tables.get(tableId)?.fields??[]).filter(field=>!field.portableArchive)
    .map(field=>propertiesFor(tableId).schema(propertiesFor(tableId).propFor(field.id)));
  const locked=(id=table.id)=>!editable||!active()||state.readOnly||!tables.has(id)||!!tables.get(id).locked;
  const structureLocked=()=>locked()||baseStructureLocked(state.doc);
  const reportError=error=>notify(error.message||String(error));
  function refuse(){
    if(!active()){notify(staleMessage);return true;}
    if(locked()){notify('База доступна только для чтения.');return true;}
    return false;
  }
  function structureRefused(){
    if(refuse())return true;
    if(!structureLocked())return false;
    notify('Структура базы заблокирована.');
    return true;
  }
  async function stale(operation,text){
    const error=Error(staleMessage);
    await retain?.(operation,error,text);
    throw error;
  }
  async function commit(operation,apply,text){
    if(!active())return stale(operation,text);
    if(!apply||locked(operation.tableId))throw Error('База доступна только для чтения.');
    const result=await apply();
    if(result===false)throw Error('Правка не сохранена.');
    return result;
  }
  function mutateOperation(operation,text){
    return commit(operation,mutate&&(()=>mutate(operation,undefined,text)),text);
  }
  async function changeOption(prop,op,edit){
    const field=props.fieldFor(prop);
    if(!field||field.locked||field.portableArchive||newerField(field)||baseStructureLocked(state.doc)){
      notify('Это свойство недоступно для редактирования.');
      return false;
    }
    try{
      await mutateOperation({op,tableId:table.id,fieldId:field.id,...edit});
      return true;
    }catch(error){
      reportError(error);
      return false;
    }
  }
  function writable(file,prop){
    const data=rowData(file);
    const field=data&&propertiesFor(data.tableId).fieldFor(prop);
    return data&&field&&data.tableId===table.id&&!data.row.portablePending&&!data.row.locked&&!field.locked&&!field.portableArchive&&!newerField(field)?{...data,field}:null;
  }
  function referenceTargets(file,prop,next){
    const data=rowData(file);
    const field=props.fieldFor(prop);
    const storedValue=stored(data,field);
    const refs=list(storedValue?.kind==='links'?storedValue.targets:storedValue);
    const old=new Map(refs.flatMap(ref=>{
      const key=linkPath(refLink(ref));
      if(!key)return [];
      const {kind,documentId,tableId,rowId,label,locator}=ref;
      return [[key,kind==='internal'?{kind,tableId,rowId}:{kind,documentId,tableId,rowId,label,locator}]];
    }));
    return list(next).map(item=>{
      const path=linkPath(item);
      if(old.has(path))return old.get(path);
      const target=fileByPath(path);
      const data=rowData(target)??references.get(target?.path);
      if(!data||data.tableId!==field.target)throw Error('Выберите запись в этой базе.');
      return {kind:'internal',tableId:data.tableId,rowId:data.row?.id??data.rowId};
    });
  }
  async function bulkWrite(changes,newOptions,text){
    const rows=new Map();
    for(const {file,prop,value} of changes){
      const {row,field}=writable(file,prop)??{};
      if(!row||field.type==='files')throw Error('Выбранная запись недоступна для редактирования.');
      if(!rows.has(row.id))rows.set(row.id,{rowId:row.id,values:{},relations:{}});
      const patch=rows.get(row.id);
      if(field.type==='relation')patch.relations[field.id]=referenceTargets(file,prop,value);
      else patch.values[field.id]=value;
    }
    if(rows.size)return tellFailure(mutateOperation({op:'rows.patch',tableId:table.id,rows:[...rows.values()],...(newOptions&&{newOptions})},text));
  }
  function savePickerSettings(prop,next){
    const field=props.fieldFor(prop),target=propertiesFor(field?.target);
    if(field?.type!=='relation'||field.locked||!target)throw Error('Настройки связи недоступны.');
    const id=prop=>{
      if(!prop)return undefined;
      const field=target.fieldFor(prop);
      if(!field)throw Error('Свойство связанной таблицы недоступно.');
      return field.id;
    };
    const settings={
      pickerProps:(next.pickerProps??[]).map(id),pickerFilter:(next.pickerFilter??[]).map(rule=>({...rule,prop:id(rule.prop)})),
      pickerSort:id(next.pickerSort),pickerDescending:Boolean(next.pickerDescending),pickerGroup:id(next.pickerGroup),
    };
    return tellFailure(mutateOperation({op:'field.configure',tableId:table.id,fieldId:field.id,settings}));
  }
  async function writeValue(file,prop,next,_step,expected,_receipt,inputText){
    const data=writable(file,prop);
    if(!data)throw Error('Это свойство недоступно для редактирования.');
    const {row,tableId,field}=data;
    if(field.type==='files')throw Error('Используйте команды прикрепления файлов в этой базе.');
    const address={tableId,rowId:row.id,fieldId:field.id};
    const operation=field.type==='relation'?
      {op:'relation.set',...address,targets:referenceTargets(file,prop,next)}:{op:'cell.set',...address,value:next};
    const text=inputText??(typeof next==='string'?next:undefined);
    if(expected&&Object.hasOwn(expected,prop)&&JSON.stringify(expected[prop])!==JSON.stringify(raw(file,prop)))return stale(operation,text);
    if(field.type==='relation')return mutateOperation(operation,text);
    return commit(operation,write?()=>write(row,field,next,text):mutate&&(()=>mutate(operation,undefined,text)),text);
  }
  async function writeRow(file,values,_step,expected,_receipt,scope){
    const {row,tableId}=rowData(file)??{};
    if(!row||tableId!==table.id||row.portablePending||row.locked)throw Error('Запись недоступна для редактирования.');
    if(scope&&typeof scope!=='function')throw Error('Вставка нескольких свойств недоступна здесь.');
    const changed=expected&&values.some(([prop])=>Object.hasOwn(expected,prop)&&JSON.stringify(expected[prop])!==JSON.stringify(raw(file,prop)));
    const commitRow=operation=>changed||(scope&&!scope(false,frontmatter(file)))?stale(operation):mutateOperation(operation);
    const binding=values.find(([prop])=>dateEnds.has(prop));
    if(binding){
      const [prop,start]=binding;
      const field=writable(file,prop)?.field;
      const end=dateEnds.get(prop);
      const boundEnd=values.find(([key])=>key==='note.'+end.id);
      if(!field||!boundEnd||values.length!==2)throw Error('Диапазон даты изменился. Откройте его заново.');
      return commitRow({
        op:'row.bindDateEnd',tableId,rowId:row.id,fieldId:field.id,endFieldId:end.id,endLabel:end.label,start,end:boundEnd[1]
      });
    }
    const storedValues={},relations={};
    for(const [prop,next] of values){
      const {field}=writable(file,prop)??{};
      if(!field||field.type==='files')throw Error('Это свойство недоступно для редактирования.');
      if(field.type==='relation')relations[field.id]=referenceTargets(file,prop,next);
      else storedValues[field.id]=next;
    }
    return commitRow({op:'row.patch',tableId,rowId:row.id,values:storedValues,relations});
  }
  const tellFailure=operation=>operation.catch(error=>{reportError(error);throw error;});
  const peopleByName=new Map();
  for(const person of people){
    for(const alias of person.aliases??[])peopleByName.set(alias,person);
    peopleByName.set(person.name,person);
  }
  const computed=(file,prop)=>{
    const value=raw(file,prop);
    return prop==='file.file'&&value?title(file)||value:textOf(value);
  };
  const viewAccess={
    displayName,gone:()=>!active(),valuePickerScope:()=>identity.sequence,
    computed,
    getOrder:()=>view.columns.map(props.propFor).filter(prop=>prop&&!props.fieldFor(prop).portableArchive)
  };
  identity.reads.set(table.id,viewAccess.computed);
  const store={
    app,root,fields,
    baseName:id=>tables.get(id)?.title??'',
    base:id=>tables.has(id)?{id,...tables.get(id)}:null,
    baseFile:()=>null,
    baseIdOf:path=>{
      const file=fileByPath(path);
      return rowData(file)?.tableId??references.get(file?.path)?.tableId??null;
    },
    field:(id,prop)=>propertiesFor(id)?.fieldFor(prop)&&propertiesFor(id).schema(prop),
    fieldById:(id,fieldId)=>{
      const props=propertiesFor(id),prop=props?.propFor(fieldId);
      return prop?props.schema(prop):undefined;
    },
    frontmatter,rows:id=>[...(indexed.get(id)?.keys()??[])].map(rowId=>fileFor(rowId,id)),
    // The host replaces its snapshot after a write. Native picker subscriptions belong to that snapshot.
    onChange:()=>()=>{},onRowWrite:()=>()=>{},onGone:()=>()=>{},
    people:null
  };
  const otherDbs=new Map();
  const parent=()=>store.fieldById(table.id,view.parentField)??null;
  function related(file,prop){
    return list(raw(file,prop)).map(item=>fileByPath(linkPath(item))).filter(Boolean);
  }
  let childrenByParent;
  function childRows(file){
    if(!childrenByParent){
      childrenByParent=new Map();
      const field=parent();
      if(field)for(const row of indexed.get(table.id).values()){
        const ref=row.values[field.id]?.[0];
        if(ref?.kind!=='internal'||ref.tableId!==table.id||ref.rowId===row.id)continue;
        const children=childrenByParent.get(ref.rowId)??[];
        children.push(fileFor(row.id));
        childrenByParent.set(ref.rowId,children);
      }
      for(const children of childrenByParent.values())children.sort((a,b)=>collator.compare(title(a),title(b)));
    }
    return childrenByParent.get(rowFor(file)?.id)??[];
  }
  const doneByTable=new Map([...tables].map(([id,item])=>[id,doneField(item.fields)]));
  const db={
    app,baseId:table.id,store,view:viewAccess,hooks:{},
    schema,displayName,withRowReads,raw,frontmatter,title,related,
    knownProps:()=>fields(table.id).map(field=>field.prop),
    rowsOf:id=>pickerRows.get(id)??store.rows(id),
    baseName:()=>store.baseName(table.id),
    baseIcon:()=>table.id==='main'?state.doc.icon:table.icon,
    baseLocked:locked,structureLocked,rowRefused:refuse,structureRefused,
    resolve:link=>fileByPath(link)??fileByPath(link+'.md'),
    linkKey:path=>fileByPath(path)?.path??(path.startsWith(root+'/unavailable/')?path:null),
    rowLink:(file,label)=>fileByPath(file?.path)===file?wikiLink(file.path,label||title(file)):null,
    rowIcon:file=>rowFor(file)?.icon,
    rowIcons:()=>table.rowIcons!==false&&(table.id!=='main'||state.doc.rowIcons!==false),
    rowNumber:file=>{
      const data=rowData(file);
      const field=tables.get(data?.tableId)?.fields.find(field=>field.type==='uid'&&!field.portableArchive);
      const projected=field&&raw(file,propertiesFor(data.tableId).propFor(field.id));
      return typeof projected==='number'?(field.prefix?field.prefix+'-'+projected:String(projected)):null;
    },
    blockers:()=>[],
    rowDone:file=>{
      const data=rowData(file);
      const field=doneByTable.get(data?.tableId);
      if(!field)return null;
      return field.options?.find(option=>option.name===data.row.values[field.id])?.group==='done';
    },
    optionColor:(prop,label)=>props.schema(prop).options?.find(option=>option.name===label)?.color??'gray',
    personKind:name=>peopleByName.get(name)?.kind??'person',
    relatedBase:field=>field.type==='relation'&&tables.has(field.target)?field.target:null,
    other:id=>{
      if(id===table.id)return db;
      const other=propertiesFor(id);
      if(!other)return null;
      if(!otherDbs.has(id)){
        const schema=other.schema;
        otherDbs.set(id,{...db,baseId:id,schema,displayName:prop=>other.fieldFor(prop)?.label??listFileLabel(prop,language)??labelOf(other.fieldFor(prop)??{prop}),
          knownProps:()=>fields(id).map(field=>field.prop),optionColor:(prop,label)=>schema(prop).options?.find(option=>option.name===label)?.color??'gray',
          baseName:()=>store.baseName(id),baseLocked:()=>locked(id),rowRefused:()=>locked(id),
        });
      }
      return otherDbs.get(id);
    },
    forwardOf:field=>{
      const forward=field.reverseOf&&store.field(field.target,field.reverseOf);
      return forward?{baseId:field.target,field:forward}:null;
    },
    lockedNotice:()=>active()?'База доступна только для чтения.':staleMessage,
    schemaOf:(file,prop)=>(propertiesFor(rowData(file)?.tableId)??props).schema(prop),
    rollupTarget:(field,id=table.id)=>{
      const source=field.rollup&&store.field(id,field.rollup.relation);
      return source&&store.field(source.target,field.rollup.prop);
    },
    rollup:(file,field)=>{
      const value=raw(file,field.prop);
      if(Array.isArray(value)){
        const source=db.rollupTarget(field);
        return {kind:'list',values:source?.type==='relation'?value.map(refLink):value};
      }
      if(typeof value==='number')return {kind:'number',value,percent:['percentGroup','percentChecked'].includes(field.rollup?.fn)};
      if(typeof value==='string')return {kind:'date',value};
      return {kind:'none'};
    },
    subitemsField:parent,taskSubitemsProp:()=>null,
    subitemsMode:()=>({show:!parent()?'off':view.type==='board'?view.boardSubItems??'card':'nested',include:view.boardSubItemsInclude??'all'}),
    parentRow:file=>{
      const field=parent();
      return field?related(file,field.prop)[0]??null:null;
    },
    childRows,
    reverseOf:field=>{
      const opposite=fields(field.target).find(other=>other.type==='relation'&&other.reverseOf===field.prop&&other.target===table.id);
      return opposite?{baseId:field.target,field:opposite}:null;
    },
    openRow:file=>{
      if(!active())return notify(staleMessage);
      const data=rowData(file);
      if(data&&openRow)return openRow(data.tableId,data.row.id);
      const ref=references.get(file?.path);
      if(ref&&ref.file===file&&openRow)return openRow(ref.tableId,ref.rowId);
      notify('Запись недоступна в этой базе.');
    },
    editedWith:file=>rowData(file)?[file]:[],
    async setRowIcon(file,icon){
      const data=rowData(file);
      if(!data||data.tableId!==table.id||data.row.portablePending||data.row.locked)throw Error('Запись недоступна для редактирования.');
      return mutateOperation({op:'row.configure',tableId:data.tableId,rowId:data.row.id,settings:{icon}});
    },
    async ensureDateEnd(prop,expected){
      if(!editable||state.readOnly||table.locked)throw Error('База доступна только для чтения.');
      const field=schema(prop);
      if(field.type!=='date'||field.locked||field.portableArchive||expected&&(field.id!==expected.id||field.type!==expected.type))
        throw Error('Свойство даты изменилось. Откройте его заново.');
      if(field.end&&props.fieldFor('note.'+field.end)?.type==='date')return field.end;
      if(dateEnds.has(prop))return dateEnds.get(prop).id;
      if(field.end)throw Error('Поле окончания диапазона недоступно. Проверьте его в настройках свойства.');
      const suffix=' · окончание';
      const binding={id:crypto.randomUUID(),label:labelOf(field).slice(0,TITLE_LIMIT-suffix.length)+suffix};
      dateEnds.set(prop,binding);
      return binding.id;
    },
    async saveSchema(prop,next,guard){
      const field=props.fieldFor(prop);
      if(!field||next.id!==field.id||next.type!==field.type||field.portableArchive||field.locked||newerField(field)||guard&&!guard()){
        notify(staleMessage);
        return false;
      }
      if(baseStructureLocked(state.doc)){
        notify('Структура базы заблокирована.');
        return false;
      }
      const settings={},clear=[];
      const current=props.schema(prop);
      for(const key of ['options','optionSets','default','showLabel','display','format','decimals','dateFormat','timeFormat','highlightNearDates','people']){
        if(JSON.stringify(next[key])===JSON.stringify(current[key]))continue;
        if(next[key]===undefined)clear.push(key);
        else settings[key]=next[key];
      }
      if(next.end!==current.end&&next.end)settings.end=next.end;
      if(!Object.keys(settings).length&&!clear.length)return true;
      try{
        await mutateOperation({op:'field.configure',tableId:table.id,fieldId:field.id,settings,...(clear.length&&{clear})});
        return true;
      }catch(error){
        reportError(error);
        return false;
      }
    },
    write:(...args)=>tellFailure(writeValue(...args)),
    writeRow:(...args)=>tellFailure(writeRow(...args)),
    put:(file,prop,next)=>writeValue(file,prop,next).then(()=>true,error=>{reportError(error);return false;}),
    async writePickerValues(file,prop,opened,values){
      const schema=db.schemaOf(file,prop);
      const next=opened.type==='select'?values[0]??null:values.length?values:null;
      if(schema.id!==opened.id||schema.type!==opened.type||!!schema.people!==!!opened.people){
        const data=rowData(file);
        if(!data)throw Error(staleMessage);
        return stale({op:'cell.set',tableId:data.tableId,rowId:data.row.id,fieldId:opened.id,value:next});
      }
      await db.write(file,prop,next);
      return values;
    },
    portable:{
      loadRelationRows,savePickerSettings,bulkWrite,
      canWrite:(file,prop)=>{
        if(locked())return false;
        const data=writable(file,prop);
        return !!data&&(writableFieldValue(data.field,null)||['files','relation'].includes(data.field.type));
      },
      fileByPath,
      readFailure:(file,prop)=>failures.get(file)?.get(prop)?.message,
      renameOption:(prop,from,to)=>changeOption(prop,'field.optionRename',{from,to}),
      removeOption:(prop,name)=>changeOption(prop,'field.optionRemove',{name}),
      async retainInput(file,prop,text,message){
        const data=writable(file,prop);
        if(!data||!retain)return;
        const {row,field,tableId}=data;
        await retain({op:'cell.set',tableId,rowId:row.id,fieldId:field.id,value:text},Error(message),text);
      },
      async addOption(file,prop,name){
        const data=writable(file,prop);
        if(!data||data.field.people||!['select','multi'].includes(data.field.type)){
          notify('Добавьте вариант в настройках свойства.');
          return false;
        }
        const {field,row,tableId}=data;
        const value=field.type==='multi'?[...list(row.values[field.id]),name]:name;
        try{
          await mutateOperation({
            op:'bulk.set',tableId,rowIds:[row.id],fieldId:field.id,value,newOptions:{[field.id]:[name]}
          },name);
          return true;
        }catch(error){
          reportError(error);
          return false;
        }
      },
      tagNames:()=>[...new Set([...indexed.get(table.id).values()].flatMap(row=>
        table.fields.filter(field=>field.type==='tags').flatMap(field=>list(row.values[field.id]).filter(value=>typeof value==='string'))
      ))],
      attachmentThumbnail:(file,slot)=>attachment?.thumbnail?.(file,slot,assetData(file)),
      openAttachment:(file,options)=>{
        if(!active())return notify(staleMessage);
        return attachment?.open&&assetFor(file)?attachment.open(file,assetData(file),options):notify('Вложение недоступно.');
      },
      editProperty:(prop,anchor,done)=>{
        if(active()&&editProperty)return editProperty(anchor,prop,done);
        notify(active()?'Откройте настройки этого свойства.':staleMessage);
        done?.();
      },
      uploadAttachments:(file,prop,files)=>{
        const data=writable(file,prop);
        if(!data||data.field.type!=='files'||!editable||state.readOnly||table.locked)
          return notify('Это свойство недоступно для редактирования.');
        if(attachment?.upload)return attachment.upload(data.row,data.field,files);
        notify('Откройте запись, чтобы добавить вложение.');
      },
      unlinkAttachment:(file,prop,asset)=>{
        if(!db.portable.canWrite(file,prop))return notify(active()?'Это свойство недоступно для редактирования.':staleMessage);
        const record=assetData(asset);
        if(record&&attachment?.unlink)return attachment.unlink(rowFor(file),props.fieldFor(prop),record.id);
        notify('Вложение недоступно.');
      },
      async linkAttachment(file,prop){
        if(!db.portable.canWrite(file,prop))return notify(active()?'Это свойство недоступно для редактирования.':staleMessage);
        if(attachment?.link)return attachment.link(rowFor(file),props.fieldFor(prop));
        notify('Прикрепление файла из базы недоступно.');
      },
      unsupported:message=>notify(message)
    }
  };
  return {entryOf,fileFor,rowFor,fileByPath,props,db,assetFor};
}
