import {BooleanValue,DateValue,FileValue,ListValue,NullValue,NumberValue,StringValue} from 'obsidian';

export const fileIcons = {
  name:'file', basename:'file', fullname:'file', path:'file', folder:'folder', ext:'file',
  ctime:'calendar', mtime:'calendar', size:'binary', tags:'tag', links:'link', embeds:'image', backlinks:'link'
};

export function hasNativeValues(){
  return [BooleanValue,DateValue,FileValue,ListValue,NumberValue,StringValue].every(type=>typeof type==='function')&&Boolean(NullValue?.value);
}

export function nativeValue(raw){
  if(typeof raw==='string')return new StringValue(raw);
  if(typeof raw==='number')return new NumberValue(raw);
  if(typeof raw==='boolean')return new BooleanValue(raw);
  if(Array.isArray(raw))return new ListValue(raw.map(nativeValue));
  return NullValue.value;
}
