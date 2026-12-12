import {SuggestModal,Notice,Platform,normalizePath} from 'obsidian';
import {openDocument,readRow,rowIds,requireInterpretableDocument} from '../model/document.mjs';
import {getTable} from '../model/graph.mjs';
import {fileIO} from '../storage/mobile-session.mjs';
import {uiText} from './ui-language.mjs';

function localPath(value){
  if(typeof value!=='string'||!value||/^[a-z]:|^[\\/]|[\u0000-\u001f]/i.test(value)||value.split(/[\\/]/).some(p=>p==='..')||!value.toLowerCase().endsWith('.bubabase'))throw Error(uiText('Enter the path to a .bubabase file in this vault','Укажите путь к .bubabase в этом хранилище'));
  return normalizePath(value);
}
async function navigate(app,opts){
  const path=localPath(opts.file),file=app.vault.getFileByPath(path);
  if(!file)throw Error(uiText('Portable database not found','Переносимая база не найдена'));
  const leaf=app.workspace.getLeaf('tab');await leaf.openFile(file);
  const view=leaf.view;
  if(typeof view.followRoute!=='function')throw Error(uiText('Could not open the Buba Bases view','Не удалось открыть окно Buba Bases'));
  await view.followRoute(opts);
}
export function registerLibrary(plugin){
  const app=plugin.app;
  plugin.registerObsidianProtocolHandler('buba-bases',opts=>navigate(app,opts).catch(e=>new Notice(e.message)));
  plugin.addCommand({id:'library',name:uiText('Databases and pages','Базы и страницы'),callback:()=>{
    const files=app.vault.getFiles().filter(f=>f.extension==='bubabase');
    class Library extends SuggestModal{
      getSuggestions(query){return files.filter(f=>f.path.toLocaleLowerCase().includes(query.toLocaleLowerCase())).sort((a,b)=>a.path.localeCompare(b.path));}
      renderSuggestion(file,el){el.createDiv({text:file.basename});el.createEl('small',{text:file.path});}
      onChooseSuggestion(file){void navigate(app,{file:file.path}).catch(e=>new Notice(e.message));}
    }
    const picker=new Library(app);picker.setPlaceholder(uiText('Find a portable database','Найти переносимую базу'));picker.open();
  }});
  plugin.registerMarkdownCodeBlockProcessor('buba-bases',async(source,el,ctx)=>{
    let opts;
    try{opts=JSON.parse(source);}catch{opts={file:source.trim()};}
    try{
      const path=localPath(opts.file);
      const target=app.metadataCache.getFirstLinkpathDest(path,ctx.sourcePath)??app.vault.getFileByPath(path);
      if(!target||target.extension!=='bubabase')throw Error(uiText('Database not found','База не найдена'));
      opts={...opts,file:target.path};
      const link=el.createEl('button',{text:target.basename,attr:{'aria-label':uiText('Open '+target.basename,'Открыть '+target.basename)}});
      link.onclick=()=>void navigate(app,opts).catch(e=>new Notice(e.message));
      const preview=el.createDiv({cls:'buba-portable-embed'});
      const render=async io=>{
        preview.empty();
        const state=requireInterpretableDocument(await openDocument(io));
        if(opts.document&&opts.document!==state.doc.id)throw Error(uiText('The linked document has changed','Документ по ссылке изменился'));
        const table=getTable(state.doc,opts.table??'main'),title=table.fields.find(f=>f.type==='title');
        const ids=opts.row?[opts.row]:rowIds(state,table.id).filter(id=>!state.doc.archivedRows?.includes(table.id+'/'+id)).slice(0,10);
        for(const id of ids){
          const row=await readRow(io,state,id,table.id);
          const b=preview.createEl('button',{text:String(row.values[title.id]??id)});
          b.onclick=()=>void navigate(app,{...opts,document:state.doc.id,table:table.id,row:id}).catch(e=>new Notice(e.message));
        }
      };
      if(Platform.isDesktopApp&&!app.isMobile&&!document.body.classList.contains('is-mobile')){
        const {DesktopFile}=await import('../storage/desktop-file.cjs');
        const reader=await DesktopFile.open(app.vault.adapter.getFullPath(target.path));
        try{await render(reader);}finally{await reader.close();}
      }else{
        const picker=preview.createEl('input',{type:'file',attr:{'aria-label':uiText(`Choose ${target.name} to preview records`,`Выбрать ${target.name} для просмотра записей`)}});
        picker.onchange=async()=>{const file=picker.files[0];if(!file||file.name!==target.name)return;try{await render(fileIO(file));}catch(e){preview.setText(e.message);}};
      }
    }catch(e){el.createEl('p',{text:e.message});}
  });
}
