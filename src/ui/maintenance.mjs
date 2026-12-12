import {Modal,Notice,Platform} from 'obsidian';
import {validateFormat,requireCompatibleV1} from '../model/maintenance.mjs';
import {fileIO,mobileTarget} from '../storage/mobile-session.mjs';
import {readStage} from './mobile-files.mjs';
import {uiText} from './ui-language.mjs';

function desktop(app){return Platform.isDesktopApp&&!Platform.isMobile&&!app.isMobile&&!document.body.classList.contains('is-mobile');}
function localFile(file){return {io:fileIO(file),check:async()=>{},close:async()=>{}};}
async function vaultSnapshot(app,file){
  const {openDesktopSnapshot}=await import('../storage/desktop-maintenance.mjs');
  return openDesktopSnapshot(app.vault.adapter.getFullPath(file.path));
}
function chosenFile(app,expected){
  return new Promise((resolve,reject)=>{
    const modal=new Modal(app);
    modal.setTitle(uiText('Choose the source database','Выберите исходную базу'));
    modal.contentEl.createEl('p',{text:expected.path});
    const input=modal.contentEl.createEl('input',{attr:{type:'file','aria-label':uiText('Choose '+expected.name,'Выбрать '+expected.name)}});
    let completed=false;
    input.onchange=()=>{
      const file=input.files?.[0];
      if(!file)return;
      if(file.name!==expected.name){new Notice(uiText('Choose '+expected.name,'Выберите '+expected.name));input.value='';return;}
      completed=true;modal.close();resolve(localFile(file));
    };
    modal.onClose=()=>{if(!completed)reject(Error(uiText('File selection canceled','Выбор файла отменён')));};
    modal.open();
  });
}
async function activeSnapshot(app,file){
  if(desktop(app))return vaultSnapshot(app,file);
  const view=app.workspace.getMostRecentLeaf()?.view;
  if(view?.file?.path===file.path&&view.io?.blob)return localFile(view.io.blob);
  return chosenFile(app,file);
}
async function check(app,file){
  const reader=await activeSnapshot(app,file);
  try{
    const report=await validateFormat(reader.io);await reader.check();
    const modal=new Modal(app);modal.setTitle(uiText('Validate format','Проверка формата'));
    const status={
      'supported-v1':uiText('Format v1 validated','Формат v1 проверен'),
      'unknown-version':uiText('Unknown format version','Неизвестная версия формата'),
      'unknown-feature':uiText('Unknown required feature','Неизвестная обязательная возможность'),
      'unsupported-schema':uiText('Unsupported schema','Неподдерживаемая схема')
    };
    modal.contentEl.createEl('p',{text:status[report.status]+' · '+file.path});
    if(report.status==='supported-v1')modal.contentEl.createEl('p',{text:uiText(`Tables: ${report.tables} · Records: ${report.rows} · Views: ${report.views} · Revisions since creation: ${report.history}`,`Таблиц: ${report.tables} · Записей: ${report.rows} · Представлений: ${report.views} · Ревизий после создания: ${report.history}`)});
    else modal.contentEl.createEl('p',{text:uiText('Version ','Версия ')+report.version+' · '+(Array.isArray(report.required)?report.required:[]).join(', ')});
    modal.open();
  }finally{await reader.close();}
}
async function upgrade(app,file){
  let target;
  if(desktop(app)){
    const {runMaintenance}=await import('../storage/desktop-maintenance.mjs');
    const adapter=app.vault.adapter;target=mobileTarget(file.path,'копия');
    await runMaintenance('upgrade-copy',adapter.getFullPath(file.path),[adapter.getFullPath(target)]);
  }else{
    const {copyMobileCommitted}=await import('../storage/mobile-recovery.mjs');
    const result=await copyMobileCommitted({adapter:app.vault.adapter,sourcePath:file.path,backup:true,validateInput:requireCompatibleV1,
      selectSnapshot:(path,phase)=>readStage(app,path,phase)});
    target=result.path;
  }
  new Notice(uiText('Format v1 is compatible. Verified copy: '+target,'Формат v1 совместим. Проверенная копия: '+target),10000);
}
export function registerMaintenanceCommands(plugin){
  const app=plugin.app;
  const historyCommands=[
    ['undo-change','history.undo',uiText('Undo database change','Отменить изменение базы')],
    ['redo-change','history.redo',uiText('Redo database change','Повторить изменение базы')]
  ];
  for(const [id,op,name] of historyCommands){
    plugin.addCommand({id,name,checkCallback:checking=>{
      const view=app.workspace.getMostRecentLeaf()?.view;
      if(view?.getViewType()!=='buba-bases-portable'||!view.state||view.state.readOnly)return false;
      if(!checking)void (async()=>{
        const file=view.file;
        await view.change({op},view.state);
        if(view.file===file)await view.draw();
        new Notice(op==='history.undo'?uiText('Change undone','Изменение отменено'):uiText('Change redone','Изменение повторено'));
      })().catch(e=>new Notice(e.message));
      return true;
    }});
  }
  const formatCommands=[
    ['validate-format',uiText('Validate database format and integrity','Проверить формат и целостность базы'),check],
    ['upgrade-copy',uiText('Check compatibility and create a separate copy','Проверить совместимость и создать отдельную копию'),upgrade]
  ];
  for(const [id,name,fn] of formatCommands){
    plugin.addCommand({id,name,checkCallback:checking=>{
      const file=app.workspace.getActiveFile();
      if(file?.extension!=='bubabase')return false;
      if(!checking)Promise.resolve(fn(app,file)).catch(e=>new Notice(e.message));
      return true;
    }});
  }
}
