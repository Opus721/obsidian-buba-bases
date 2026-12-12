import {optionColorCss} from './released-views.mjs';

const keys = new Set(['title','icon','color']);
export const baseIconId = value => typeof value === 'string' && /^[a-z0-9][a-z0-9_-]{0,79}$/.test(value);
export const baseColorCss = optionColorCss;
const validColor = value => value === 'default' || value === 'gray' || Boolean(baseColorCss(value));
export function recordIconValue(value){
  if(typeof value!=='string')return false;
  const [id,color,...extra]=value.split(':');
  return baseIconId(id)&&!extra.length&&(color===undefined||validColor(color));
}

export function configureBase(doc,settings){
  if(!settings || typeof settings !== 'object' || Array.isArray(settings) || Object.keys(settings).some(key => !keys.has(key)))
    throw Error('Invalid base settings');
  const updated = {...doc};
  if(Object.hasOwn(settings,'title')){
    const title = typeof settings.title === 'string' ? settings.title.trim() : '';
    if(!title || title.length > 250 || /[\u0000-\u001f\u007f]/.test(title))throw Error('Invalid base title');
    updated.title = title;
  }
  for(const [key,validate] of [['icon',baseIconId],['color',validColor]]){
    if(!Object.hasOwn(settings,key))continue;
    const value = settings[key];
    if(value === null)delete updated[key];
    else if(validate(value))updated[key] = value;
    else throw Error('Invalid base '+key);
  }
  return [...keys].some(key => updated[key] !== doc[key]) ? updated : null;
}
