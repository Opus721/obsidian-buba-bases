import {currentLanguage} from '../../vendor/buba-obsidian/src/core/i18n/index.ts';

export function uiText(english,russian){
  return currentLanguage()==='ru'?russian:english;
}
