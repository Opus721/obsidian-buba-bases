import {fileIcons} from './native-host-values.mjs';

const widgetsFor = {
  number:'number', uid:'number', checkbox:'checkbox', date:'date', created:'datetime', edited:'datetime',
  multi:'multitext', files:'multitext', relation:'multitext', tags:'tags'
};
const suffix = property => property.slice(property.indexOf('.')+1);
const keyOf = field => {
  const fileProperty=field.fileProperty??field.extra?.fileProperty;
  return field.type==='file'&&(fileProperty==='file'||Object.hasOwn(fileIcons,fileProperty))?'file.'+fileProperty:field.prop;
};

export function scopedNativeConfig({table,view,widgets,propertyLabels}){
  const fields=new Map(table.fields.filter(field=>!field.portableArchive).map(field=>[keyOf(field),field]));
  const byId=new Map([...fields].map(([prop,field])=>[field.id,prop]));
  const formulas=Object.fromEntries([...fields].flatMap(([prop,field])=>field.type==='formula'
    ? [[suffix(prop),{toString:()=>field.expression??field.extra?.expression??''}]]:[]));
  const query={file:null,formulas,getViewConfig:()=>config,save:()=>{},views:[]};
  const config={
    name:view.name,
    type:'table',
    query,
    groupBy:null,
    getDisplayName:prop=>{
      const field=fields.get(prop);
      return view.propertyLabels?.[field?.id]??field?.label??propertyLabels[prop]??suffix(prop);
    },
    getOrder:()=>view.columns.map(id=>byId.get(id)).filter(Boolean),
    getSort:()=>[],
    getLimit:()=>view.limit??0,
    getShownCount:value=>view.limit?Math.min(view.limit,value):value,
    get:()=>undefined,
  };
  query.views.push(config);
  const getTypeInfo=name=>{
    const field=fields.get('note.'+name);
    const type=widgetsFor[field?.type]??'text';
    const widget=widgets[type];
    return {name,widget:type,expected:{icon:widget?.icon??'lucide-text'},inferred:{type,name:widget?.name}};
  };
  const metadata={
    registeredTypeWidgets:widgets,
    getTypeInfo,
    getPropertyInfo:getTypeInfo,
    getAllProperties:()=>Object.fromEntries([...fields].flatMap(([prop])=>prop.startsWith('note.')
      ? [[suffix(prop),getTypeInfo(suffix(prop))]]:[])),
  };
  const getProperties=()=>[
    'file.file',...Object.keys(fileIcons).map(key=>'file.'+key),...[...fields.keys()].filter(prop=>!prop.startsWith('file.'))
  ];
  return {config,query,metadata,fields,getProperties};
}
