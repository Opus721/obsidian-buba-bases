import {RAW_FILTER_FEATURE} from './raw-filter.mjs';
import {BOARD_SUBITEMS_FEATURE} from './hierarchy.mjs';
import {STRUCTURE_LOCK_FEATURE} from './base-lock.mjs';
export const VIEW_SETTINGS_FEATURE='portable-view-settings-v1';
export const RELATION_ARCHIVE_FEATURE='portable-relation-archive-v1';
export const ROW_BACKLINKS_FEATURE='portable-row-backlinks-v1';
export const TABLE_SUBITEMS_FEATURE='portable-table-subitems-v1';
const supported=new Set(['portable-graph-v1','portable-views-v1','embedded-files-v1','portable-records-v1','portable-fields-v1','portable-field-lifecycle-v1','portable-undo-v1','portable-people-v1','portable-exchange-v1',VIEW_SETTINGS_FEATURE,RELATION_ARCHIVE_FEATURE,ROW_BACKLINKS_FEATURE,STRUCTURE_LOCK_FEATURE,TABLE_SUBITEMS_FEATURE]);
const supports=key=>supported.has(key)||key===RAW_FILTER_FEATURE||key===BOARD_SUBITEMS_FEATURE;
export function unsupported(required){return !Array.isArray(required)||required.some(key=>!supports(key));}
export function requireFeature(doc,key){
  if(!supports(key))throw Error('Unknown feature');
  return doc.required.includes(key)?doc:{...doc,required:[...doc.required,key]};
}
