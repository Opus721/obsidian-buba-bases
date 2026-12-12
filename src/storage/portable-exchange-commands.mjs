import {createHash,randomUUID} from 'node:crypto';
import {open,unlink,link,readFile} from 'node:fs/promises';
import {dirname,join,resolve} from 'node:path';
import {DesktopFile} from './desktop-file.cjs';
import {applyRequest} from './desktop-session.mjs';
import {withDesktopWriter} from './desktop-transaction.mjs';
import {openDocument,requireInterpretableDocument} from '../model/document.mjs';
import {CSV_BYTES_MAX,csvText,exportViewCsv,previewCsvImport} from './portable-exchange-csv.mjs';
import {exportExchange,importExchange} from './portable-exchange-directory.mjs';

export async function publishNewFile(target,bytes,document=false){
  const temp=join(dirname(target),'.buba-export-'+randomUUID()+'.tmp');
  const handle=await open(temp,'wx+',0o600);
  try{
    await handle.writeFile(bytes);await handle.sync();
    if(document)await openDocument(new DesktopFile(handle));
    await link(temp,target);
  }finally{try{await handle.close();}finally{await unlink(temp);}}
}
export async function runExchange(cmd,path,args){
  if(cmd==='export-exchange'&&args.length===1)return exportExchange(path,resolve(args[0]));
  if(['plan-exchange','import-exchange'].includes(cmd)&&args.length===1)return importExchange(resolve(args[0]),path,{dryRun:cmd==='plan-exchange'});
  if(cmd==='export-csv'&&args.length>=1&&args.length<=3)return withDesktopWriter(path,{dryRun:true},async tx=>{
    const state=requireInterpretableDocument(await openDocument(tx.io)),csv=await exportViewCsv(tx.io,state,args[1]??'main',args[2]??'table');
    await tx.assertCurrent();await publishNewFile(resolve(args[0]),csv);
    return {bytes:Buffer.byteLength(csv),documentId:state.doc.id,head:state.doc.head};
  });
  if(['plan-csv','import-csv'].includes(cmd)&&args.length===2){
    const req=JSON.parse(await readFile(args[0],'utf8'));
    if(req.op!=='csv.import')throw Error('Expected csv.import');
    const file=await DesktopFile.open(args[1]);let bytes;
    try{const size=await file.size();if(size>CSV_BYTES_MAX)throw Error('CSV exceeds 512 KiB');bytes=await file.read(0,size);}
    finally{await file.close();}
    const hash=createHash('sha256').update(bytes).digest('hex');
    if(req.sha256!==undefined&&req.sha256!==hash||cmd==='import-csv'&&req.sha256!==hash)throw Error('CSV hash mismatch or missing sha256; run plan-csv first');
    const request={...req,sha256:hash,csvText:csvText(bytes)};
    if(cmd==='plan-csv')return withDesktopWriter(path,{dryRun:true},async tx=>{
      const report=await previewCsvImport(tx.io,requireInterpretableDocument(await openDocument(tx.io)),request);
      await tx.assertCurrent();return {dryRun:true,sha256:hash,report};
    });
    return applyRequest(path,request);
  }
  throw Error('Invalid exchange command arguments');
}
