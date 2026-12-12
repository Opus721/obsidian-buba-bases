import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join,relative} from 'node:path';

export const bubaStatusCommit='600e194028e7835dd2c61aa8f1c08a623fc2ced5';
const patchSha='2b478b39196342cf1568b94d4c8ac3c81ca9e1db1f37c85b36af84e76238952a';
// SHA-256 of each UTF-8 source with LF endings, before and after the selected upstream hunks.
const sourceHashes={
  'src/core/i18n/dict/bases.ts': ['5fbbe0dcf4ae379019077aa3e6859a2df03f90abddc826fb8e42f3c7c70c273b', '468a0be2a640df080c8e4cb75f5c68b7228763cb8a3beb57c0a318e3b0977f4a'],
  'src/platform/bases/ui/cells.ts': ['8b23a3e6889ec004af97a0fc35f7e9eb48e949150f193b04e57f67f5f4165263', '8965124a8f8774b28d2da8472f93862bae9510c3cb3f93c3faf693a043602e1c'],
  'src/platform/bases/ui/field-extra.ts': ['8c59993e94641c081a346a5fcf8bebc533143f9de504e8229a40fb1c4be8d16c', '292811208bb219329f6abdb2072315fc3b002b6985866d1197b44d3035ecef4f'],
  'src/platform/bases/ui/mass-edit.ts': ['eae89b6742cc3ed20a1dacaf47fb58c5ec1147dd93c514a8c7d76a33fe82311b', 'aa3e4e92cffea5a6ea08cc960990706af4550ef4ca762a27c86d89d3120123e2'],
  'src/platform/bases/ui/menus.ts': ['f70fae402f5eb620a959d1e2ae8d1fd00b5914f80ea370c634c3b2c9467977a6', '82a98ecefd625d53cab7ee827fe2a76a684b1a86124fe128523d5d76c432a35f'],
  'src/platform/bases/ui/popover.css': ['cd821a4340b679ffc2842ae5b7eeb71f6d4edcaee88217581709f74cdfc15240', '94890c08faa10298bf94b531dc1b7b13adaa31c7d13c86078d5982d0a520a4c5'],
  'src/platform/bases/ui/status.css': ['ba03ed48e83e916e08a944108d802eb8b154fcfd2773eb0642071bfd7ce5a762', 'f7ad91242a36dbff0baa98c9e555bfd606b2076c5e4f326152c971f336185efb'],
};
const sha=value=>createHash('sha256').update(value).digest('hex');
const normalize=value=>value.replaceAll('\r\n','\n');
let patch;

async function loadPatch(){
  const text=normalize(await readFile(new URL('./buba-status-600e1940.patch',import.meta.url),'utf8'));
  if(sha(text)!==patchSha)throw Error('Pinned Buba status patch has changed');
  const files=new Map();
  for(const section of text.split(/^diff --git /m).slice(1)){
    const file=/^\+\+\+ b\/(\S+)$/m.exec(section)?.[1];
    if(!Object.hasOwn(sourceHashes,file)||files.has(file))throw Error('Unexpected Buba status patch target: '+file);
    files.set(file,section);
  }
  if(files.size!==Object.keys(sourceHashes).length)throw Error('Incomplete Buba status patch');
  return files;
}

function applyPatch(file,original,section){
  const source=original.split('\n');
  const output=[];
  let from=0;
  for(const [,first,count,body] of section.matchAll(/^@@ -(\d+),?(\d*) \+[^\n]*@@[^\n]*\n((?:[ +\-][^\n]*\n)*)/gm)){
    const at=Number(first)-1;
    const lines=body.slice(0,-1).split('\n');
    const before=lines.filter(line=>line[0]!=='+').map(line=>line.slice(1));
    if(at<from||before.length!==Number(count||1)||before.some((line,i)=>source[at+i]!==line))
      throw Error('Pinned Buba status patch does not match '+file);
    output.push(...source.slice(from,at),...lines.filter(line=>line[0]!=='-').map(line=>line.slice(1)));
    from=at+before.length;
  }
  return output.concat(source.slice(from)).join('\n');
}

export async function readBubaStatusSource(directory,file){
  const original=normalize(await readFile(join(directory,file),'utf8'));
  if(!Object.hasOwn(sourceHashes,file))return original;
  const [before,after]=sourceHashes[file];
  if(sha(original)!==before)throw Error('Frozen Buba status source has changed: '+file);
  const files=await(patch??=loadPatch());
  const updated=applyPatch(file,original,files.get(file));
  if(sha(updated)!==after)throw Error('Unexpected Buba status source after patching: '+file);
  return updated;
}

export function verifyBubaStatusSources(directory){
  return Promise.all(Object.keys(sourceHashes).map(file=>readBubaStatusSource(directory,file)));
}

// Register after portable adapters. Adapters for a patched file call readBubaStatusSource themselves.
export function bubaStatusSources(directory){
  return {name:'buba-status-sources',setup(build){
    build.onLoad({filter:/[\\/](?:bases|cells|field-extra|mass-edit|menus)\.ts$|[\\/](?:popover|status)\.css$/},async({path})=>{
      const file=relative(directory,path).replaceAll('\\','/');
      if(!Object.hasOwn(sourceHashes,file))return;
      const loader=file.endsWith('.css')?(build.initialOptions.loader?.['.css']??'css'):'ts';
      return {contents:await readBubaStatusSource(directory,file),loader};
    });
  }};
}
