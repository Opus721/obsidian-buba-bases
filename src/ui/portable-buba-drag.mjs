import {Notice,Platform} from 'obsidian';
import {sameValue} from '../../vendor/buba-obsidian/src/core/bases/backup.ts';
import {t} from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import {ChoiceModal} from '../../vendor/buba-obsidian/src/platform/bases/ui/confirm.ts';
import {sameGroup} from '../../vendor/buba-obsidian/src/platform/bases/ui/drag.ts';
import {undoNotice} from '../../vendor/buba-obsidian/src/platform/bases/ui/history.ts';

function ask(app,signal,title,help,button,list=[]){
  if(signal.aborted)return Promise.resolve(false);
  return new Promise(resolve=>{
    const dialog=new ChoiceModal(app,title,help,[{text:button,value:true,main:'cta'}],choice=>{
      signal.removeEventListener('abort',close);
      resolve(choice===true&&!signal.aborted);
    },list);
    const close=()=>dialog.close();
    signal.addEventListener('abort',close,{once:true});
    dialog.open();
  });
}

function openSort(open,anchor,signal){
  return new Promise(resolve=>{
    if(signal.aborted)return resolve(null);
    const done=head=>{
      signal.removeEventListener('abort',stop);
      resolve(signal.aborted?null:head);
    };
    const stop=()=>{close?.();done(null);};
    const close=open(anchor,done);
    if(!close)return done(null);
    signal.addEventListener('abort',stop,{once:true});
  });
}

// Passing through the released Sort panel provides the exact, committed head from the explicit removal.
// The pending position can outlive that view's redraw, but no other revision or view may accept it.
export async function sortedPortableDrop({app,options,context,menus},files,carried,from,at){
  const scope=options.sortDropScope;
  if(!scope||!options.currentDropLayout||!options.sortDropAnchor||!menus.openDropSort){
    new Notice(t('sortedNoReorder'));
    return;
  }
  if(context.locked){
    new Notice(t('rowDropSortLocked'));
    return;
  }
  scope.pending?.abort();
  const pending=new AbortController(),{signal}=pending;
  scope.pending=pending;
  const changed=()=>Error(t('rowDropChanged'));
  try{
    const version=context.selection.version;
    const groupProp=at.g&&context.grouping(at.g)?.prop;
    const parentProp=context.parentProp();
    const paths=files.map(file=>file.path);
    const anchor=context.byPath(at.path);
    if(!anchor)return;
    const parent=context.parentOf(anchor);
    const rows=[...files,anchor].map(file=>({
      path:file.path,
      group:groupProp&&structuredClone(context.raw(file,groupProp)),
      parent:parentProp&&structuredClone(context.raw(file,parentProp)),
    }));
    function current(head,manual){
      const live=options.currentDropLayout();
      if(signal.aborted||live?.head!==head||!live.active()||live.config!==context.config||
          live.selection.version!==version||live.manual!==manual||live.parentProp()!==parentProp)throw changed();
      if(live.locked)throw Error(t('rowDropSortLocked'));
      const liveFiles=paths.map(live.byPath),liveAnchor=live.byPath(at.path);
      if(!liveAnchor||!live.writable(liveFiles)||live.parentOf(liveAnchor)!==parent)throw changed();
      for(const entry of rows){
        const file=live.byPath(entry.path);
        if(!file||live.indexOf(entry.path)<0||live.parentOf(file)!==parent||
            (groupProp&&!sameValue(live.raw(file,groupProp),entry.group))||
            (parentProp&&!sameValue(live.raw(file,parentProp),entry.parent)))throw changed();
      }
      function groupOf(path,previous){
        if(!previous)return null;
        const group=live.groupsOf(path).find(item=>sameGroup(item,previous)&&
          live.grouping(item)?.prop===context.grouping(previous)?.prop);
        if(!group)throw changed();
        return group;
      }
      return {live,liveFiles,liveAnchor,from:groupOf(carried,from),at:{...at,g:groupOf(at.path,at.g)}};
    }
    current(context.head,false);
    if(!await ask(app,signal,t('rowDropSortFirst'),[t('rowDropSortFirstBody')],t('rowDropSortOpen'),context.sortLabels))return;
    current(context.head,false);
    const anchorButton=options.sortDropAnchor();
    if(!anchorButton?.isConnected)throw changed();
    const head=await openSort(menus.openDropSort,anchorButton,signal);
    if(signal.aborted)return;
    if(!head){new Notice(t('rowDropSortStillOn'));return;}
    const saved=current(head,true);
    const title=saved.live.title(saved.liveAnchor)||t('untitled');
    if(!await ask(app,signal,paths.length===1?t('rowDropMoveTitle'):t('rowDropMoveTitleMany',{count:paths.length}),
      [t(at.after?'rowDropAfter':'rowDropBefore',{row:title}),t('rowDropMoveBody')],t('rowDropMoveApply')))return;
    const live=current(head,true);
    const moved=await live.live.dropChosen(live.liveFiles,carried,live.from,live.at);
    if(Platform.isPhone&&moved?.head&&options.undoMove)
      undoNotice(t('rowDropMoved'),async()=>{await options.undoMove(moved.head);});
  }catch(error){
    if(!signal.aborted)new Notice(error instanceof Error?error.message:String(error));
  }finally{
    if(scope.pending===pending)scope.pending=null;
  }
}
