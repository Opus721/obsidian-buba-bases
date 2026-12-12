const labels={
  'file.file':['file','файл'],
  'file.basename':['base name','имя базы данных'],
  'file.fullname':['full file name','полное имя файла'],
  'file.path':['path','расположение'],
  'file.folder':['folder','папка'],
  'file.ext':['extension','расширение'],
  'file.ctime':['creation time','дата создания'],
  'file.mtime':['modification time','дата изменения'],
  'file.size':['file size','размер файла'],
  'file.links':['file links','ссылки на файлы'],
  'file.backlinks':['file backlinks','обратные ссылки файла'],
  'file.embeds':['file embeds','встраивание файлов'],
  'file.tags':['file tags','теги файлов'],
};

export const LIST_FILE_PROPS=Object.freeze(Object.keys(labels));
export const isListFileProp=prop=>Object.hasOwn(labels,prop);
export const listFileLabel=(prop,language)=>isListFileProp(prop)?labels[prop][language==='ru'?1:0]:undefined;

// Persist a normal computed field when the owner first shows it. The reserved property key
// identifies its display alias while remaining readable by the existing archive schema.
const storedProp=(id,prop)=>'note.'+id+'.'+prop;
export function listFileAlias(field){
  if(field.type!=='file')return undefined;
  const prop='file.'+field.fileProperty;
  return isListFileProp(prop)&&field.prop===storedProp(field.id,prop)?prop:undefined;
}

export function createListFileField(prop){
  const id=crypto.randomUUID();
  return {id,prop:storedProp(id,prop),type:'file',fileProperty:prop.slice(5),locked:true};
}
