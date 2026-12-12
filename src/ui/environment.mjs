import {DEFAULT_SETTINGS} from '../../vendor/buba-obsidian/src/core/settings/settings.ts';
import {TREE_LINES_COLOR,TREE_LINES_GREY} from '../../vendor/buba-obsidian/src/platform/tree-look.ts';

const host='.buba-portable-view,.buba-portable-record,.buba-portable-popover';
const classes=['is-mobile','is-phone','is-tablet','theme-dark','mod-windows','has-buba-table-keyboard-reduction'];
const guideClass={color:TREE_LINES_COLOR,grey:TREE_LINES_GREY};
const guideClasses=Object.values(guideClass);
export function watchAppearance(plugin){
  const attach=doc=>{
    if(!doc?.body)return;
    const update=el=>{
      for(const cls of classes)el.classList.toggle(cls,doc.body.classList.contains(cls));
      // A coinstalled Buba already applied its preference in this window. Standalone inherits the release default.
      const guide=plugin.app.plugins?.getPlugin?.('buba')
        ?guideClasses.find(cls=>doc.body.classList.contains(cls))
        :guideClass[DEFAULT_SETTINGS.treeLines];
      for(const cls of guideClasses)el.classList.toggle(cls,cls===guide);
    };
    const all=()=>doc.querySelectorAll(host).forEach(update);
    const observer=new MutationObserver(records=>{
      for(const rec of records){
        if(rec.type==='attributes'){
          if(rec.target===doc.body){all();continue;}
          if(rec.target.matches(host))update(rec.target);
        }else for(const el of rec.addedNodes){
          if(el.nodeType!==1)continue;
          if(el.matches(host))update(el);
          el.querySelectorAll(host).forEach(update);
        }
      }
    });
    // Hosts are tagged when their plugin view or modal opens.
    observer.observe(doc.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']});all();
    plugin.register(()=>observer.disconnect());
  };
  attach(document);
  plugin.registerEvent(plugin.app.workspace.on('window-open',(_leaf,win)=>attach(win.document)));
}
