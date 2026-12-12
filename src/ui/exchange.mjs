import {Modal,Notice,Platform,Setting} from 'obsidian';
import {CSV_BYTES_MAX,csvText,exportViewCsv,previewCsvImport} from '../storage/portable-exchange-csv.mjs';
import {uiText} from './ui-language.mjs';

export function importCsv(app,view){
  const state=view.state,io=view.io,tableId=view.tableId??'main',importId=crypto.randomUUID();
  const modal=new Modal(app);modal.setTitle(uiText('Import records from CSV','Импорт записей из CSV'));
  const file=modal.contentEl.createEl('input',{type:'file',attr:{accept:'.csv,.tsv,text/csv,text/tab-separated-values','aria-label':uiText('Choose CSV or TSV','Выбрать CSV или TSV')}});
  const text=modal.contentEl.createEl('textarea',{attr:{'aria-label':uiText('Table to import','Таблица для импорта'),placeholder:uiText('Paste the rows with their headers','Вставьте строки вместе с заголовками')}});
  const result=modal.contentEl.createDiv({attr:{'aria-live':'polite'}});
  let request,version=0,apply;
  const clear=()=>{version++;request=null;result.empty();apply?.setDisabled(true);};
  text.oninput=clear;
  file.onchange=async()=>{
    clear();const picked=file.files?.[0],token=version;if(!picked)return;
    try{
      if(picked.size>CSV_BYTES_MAX)throw Error(uiText('CSV exceeds 512 KiB','CSV превышает 512 КиБ'));
      const data=csvText(new Uint8Array(await picked.arrayBuffer()));
      if(token===version)text.value=data;
    }catch(e){new Notice(e.message);}
  };
  new Setting(modal.contentEl).addButton(b=>b.setButtonText(uiText('Preview','Предпросмотр')).onClick(async()=>{
    clear();const token=version;
    const operation={op:'csv.import',tableId,importId,csvText:text.value,language:'ru'};
    try{
      const report=await previewCsvImport(io,state,{...operation,documentId:state.doc.id,expectedHead:state.doc.head,operationId:importId});
      if(token!==version)return;
      result.createEl('p',{text:uiText(`Rows: ${report.rows} · New properties: ${report.newFields.length} · Skipped cells: ${report.skippedCells}`,`Строк: ${report.rows} · Новых свойств: ${report.newFields.length} · Пропусков: ${report.skippedCells}`)});
      for(const name of report.newFields)result.createDiv({text:uiText('New property · '+name,'Новое свойство · '+name)});
      for(const [name,labels] of Object.entries(report.newOptions))result.createDiv({text:name+' · '+labels.join(', ')});
      for(const name of [...report.ignoredColumns,...report.lockedColumns])result.createDiv({text:uiText('Unavailable column · '+name,'Недоступный столбец · '+name)});
      for(const error of report.errors.slice(0,20))result.createDiv({text:uiText(`Row ${error.row} · ${error.error}`,`Строка ${error.row} · ${error.error}`)});
      if(report.allowed){request=operation;apply.setDisabled(false);}
    }catch(e){if(token===version)new Notice(e.message);}
  })).addButton(b=>{
    apply=b.setButtonText(uiText('Add records','Добавить записи')).setCta().setDisabled(true);
    b.onClick(async()=>{
      if(!request)return;
      b.setDisabled(true);
      try{await view.change(request,state);modal.close();await view.draw();}
      catch(e){clear();new Notice(e.message);}
    });
  });
  modal.onClose=clear;modal.open();
}
export async function exportCsv(app,view){
  const state=view.state;
  const csv=await exportViewCsv(view.io,state,view.tableId??'main',view.viewId??'table');
  if(view.state!==state)throw Error(uiText('The view has changed','Версия вида изменилась'));
  const modal=new Modal(app);modal.setTitle(uiText('Export view to CSV','Экспорт вида в CSV'));
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
  const link=modal.contentEl.createEl('a',{text:uiText('Save CSV','Сохранить CSV'),href:url,cls:'mod-cta'});
  link.download=(view.file?.basename??'Buba Bases')+'-'+(view.viewId??'table')+'.csv';
  modal.onClose=()=>URL.revokeObjectURL(url);
  modal.open();
}
function folderDialog(app,view){
  const modal=new Modal(app);modal.setTitle(uiText('Export JSON, Markdown, and attachments','Экспорт JSON, Markdown и вложений'));
  const src=app.vault.adapter.getFullPath(view.file.path),state=view.state;
  let target='';
  new Setting(modal.contentEl).setName(uiText('Absolute path to the new folder','Абсолютный путь нового каталога')).addText(b=>b.onChange(v=>target=v.trim()));
  new Setting(modal.contentEl).addButton(b=>b.setCta().setButtonText(uiText('Export','Экспортировать')).onClick(async()=>{
    b.setDisabled(true);
    try{
      const {resolveAbsolutePath}=await import('../storage/desktop-file.cjs');
      const path=resolveAbsolutePath(target);
      if(!path)throw Error(uiText('Enter the absolute path to a new folder','Укажите абсолютный путь нового каталога'));
      if(view.state!==state)throw Error(uiText('The view has changed','Версия вида изменилась'));
      const {exportExchange}=await import('../storage/portable-exchange-directory.mjs');
      await exportExchange(src,path);new Notice(uiText('Export folder saved','Каталог обмена сохранён'));modal.close();
    }catch(e){new Notice(e.message);b.setDisabled(false);}
  }));
  modal.open();
}
export function registerExchangeCommands(plugin){
  const app=plugin.app;
  const commands=[
    ['export-view-csv',uiText('Export current view to CSV','Экспорт текущего вида в CSV'),exportCsv],
    ['import-rows-csv',uiText('Import rows from CSV or TSV','Импортировать строки CSV или TSV'),importCsv],
    ['export-exchange-folder',uiText('Export JSON, Markdown, and attachments','Экспортировать JSON, Markdown и вложения'),folderDialog]
  ];
  for(const [id,name,fn] of commands){
    plugin.addCommand({id,name,checkCallback:checking=>{
      const view=app.workspace.getMostRecentLeaf()?.view;
      if(view?.getViewType()!=='buba-bases-portable'||!view.state||!view.io)return false;
      if(id==='import-rows-csv'&&view.state.readOnly)return false;
      if(id==='export-exchange-folder'&&(!Platform.isDesktopApp||Platform.isMobile||app.isMobile||typeof app.vault.adapter.getFullPath!=='function'))return false;
      if(!checking)Promise.resolve(fn(app,view)).catch(error=>new Notice(error.message));
      return true;
    }});
  }
}
