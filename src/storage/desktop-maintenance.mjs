import {extname,resolve} from 'node:path';
import {stat} from 'node:fs/promises';
import {DesktopFile,sameSnapshot} from './desktop-file.cjs';
import {copyCommitted} from './recover-file.mjs';
import {validateFormat,requireCompatibleV1} from '../model/maintenance.mjs';

export async function openDesktopSnapshot(path){
  const io=await DesktopFile.open(path);
  try{
    const initial=await io.stat();
    return {io,close:()=>io.close(),check:async()=>{
      if(!sameSnapshot(initial,await io.stat())||!sameSnapshot(initial,await stat(path,{bigint:true})))throw Error('Файл изменился во время проверки. Откройте файл заново.');
    }};
  }catch(error){await io.close();throw error;}
}
export async function runMaintenance(command,source,args){
  if(command==='upgrade-copy'&&args.length===1){
    const target=resolve(args[0]);
    if(extname(target).toLowerCase()!=='.bubabase')throw Error('Укажите новый файл .bubabase');
    const result=await copyCommitted(source,target,{backup:true,validateInput:requireCompatibleV1});
    return {...result,version:1,status:'compatible-copy',path:target};
  }
  const left=await openDesktopSnapshot(source);
  try{
    if(command==='validate-format'&&!args.length){
      const report=await validateFormat(left.io);await left.check();return report;
    }
    throw Error('Некорректные аргументы команды обслуживания');
  }finally{await left.close();}
}
