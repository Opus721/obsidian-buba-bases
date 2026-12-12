import {Modal} from 'obsidian';
import {assertVaultDirectory,bindMobileHandle} from '../storage/mobile-session.mjs';
import {uiText} from './ui-language.mjs';

export function chooseStage(app,path,phase){
  const name=path.split('/').pop();
  return new Promise((resolve,reject)=>{
    const modal=new Modal(app);
    let completed=false;
    modal.titleEl.setText(phase==='base'?'Проверить исходную версию':'Проверить сохранённую версию');
    modal.contentEl.createEl('p',{text:'В приложении «Файлы» выберите '+name+' из той же папки. '+(phase==='base'?'Плагин сверит базу перед записью.':'Плагин повторно откроет записанный файл.')});
    const input=modal.contentEl.createEl('input',{attr:{type:'file','aria-label':'Выбрать '+name}});
    input.onchange=()=>{
      const file=input.files?.[0];if(!file)return;
      if(file.name!==name){input.value='';modal.contentEl.createEl('p',{text:'Выбран другой файл. Нужен '+name});return;}
      completed=true;modal.close();resolve(file);
    };
    modal.onClose=()=>{if(!completed)reject(Error('Запись отменена. Исходная база сохранена.'));};
    modal.open();
  });
}

export async function readStage(app,path,phase){
  const adapter=app.vault.adapter;
  const stat=await adapter.stat(path);
  if(!stat||stat.type!=='file')throw Error('Рабочая копия недоступна');
  // A fresh UUID-owned staging file below 64 KiB is safe to verify without another picker.
  if(stat.size<=65536){
    const bytes=await adapter.readBinary(path);
    if(bytes.byteLength!==stat.size)throw Error('Рабочая копия изменилась');
    return new File([bytes],path.split('/').pop());
  }
  return chooseStage(app,path,phase);
}

export async function chooseVaultFile(app,file){
  const name=file.name,path=file.path;
  const directory=await window.showDirectoryPicker({mode:'readwrite'});
  if(await directory.queryPermission({mode:'readwrite'})!=='granted')throw Error(uiText('Write access to this folder is required','Для этой папки требуется доступ на запись'));
  const adapter=app.vault.adapter;
  const proveDirectory=()=>assertVaultDirectory(directory,adapter,path);
  const handle=bindMobileHandle(directory,name,await directory.getFileHandle(name),proveDirectory);
  await handle.assertCurrent();
  return handle;
}
