// Desktop transport shared by the Obsidian host and local tools. The caller serializes writers.
const {open,stat} = require('node:fs/promises');
const {O_RDWR,O_APPEND} = require('node:fs').constants;
const {isAbsolute,resolve} = require('node:path');
const BLOCK = 1024 * 1024;

function checkSpan(offset, length, size) {
  if (!Number.isSafeInteger(offset) || !Number.isSafeInteger(length) ||
      offset < 0 || length < 0 || offset > size - length) throw new RangeError('Range outside document');
}
async function readAll(handle, offset, target) {
  let done = 0;
  while (done < target.length) {
    const {bytesRead} = await handle.read(target, done, target.length - done, offset + done);
    if (!bytesRead) throw Error('Document changed during read');
    done += bytesRead;
  }
}
function resolveAbsolutePath(path) {
  return isAbsolute(path) ? resolve(path) : null;
}
class DesktopFile {
  constructor(handle, writable = false) { this.handle = handle; this.writable = writable; }
  static async open(path, writable = false) {
    return new DesktopFile(await open(path, writable ? O_RDWR | O_APPEND : 'r'), writable);
  }
  async stat() { return this.handle.stat({bigint:true}); }
  async size() { return (await this.handle.stat()).size; }
  async read(offset, length) {
    checkSpan(offset, length, await this.size());
    const data = new Uint8Array(length);
    await readAll(this.handle, offset, data);
    return data;
  }
  async visit(offset, length, consume) {
    checkSpan(offset, length, await this.size());
    const block = new Uint8Array(Math.min(BLOCK, length));
    while (length) {
      const part = block.subarray(0, Math.min(block.length, length));
      await readAll(this.handle, offset, part);
      await consume(part);
      offset += part.length;
      length -= part.length;
    }
  }
  // Precondition for a single locked writer. File length alone is insufficient to identify a revision.
  async appendAt(expected, data, {sync=true}={}) {
    if (!this.writable || !(data instanceof Uint8Array)) throw Error('Invalid append');
    let done = 0;
    while (done < data.length) {
      if (expected + done !== await this.size()) throw Error('Stale append offset');
      // The kernel chooses EOF, so an external append between the size check and
      // this write cannot overwrite bytes. Verification still detects interference.
      const {bytesWritten} = await this.handle.write(data, done, data.length - done, null);
      if (!bytesWritten) throw Error('Incomplete file write');
      done += bytesWritten;
    }
    if(sync)await this.handle.sync();
  }
  close() { return this.handle.close(); }
}
function sameFile(a,b) {
  return a.dev===b.dev && a.ino===b.ino && a.ino!==0n;
}
function sameSnapshot(a,b) {
  return sameFile(a,b) && a.size===b.size && a.mtimeNs===b.mtimeNs && a.ctimeNs===b.ctimeNs;
}
// A file tab can remain idle indefinitely. On Windows a persistent read handle can
// prevent Explorer from replacing its destination even when the plugin is doing no I/O.
async function openViewReader(path){
  const original=await stat(path,{bigint:true});
  let active=null,closed=false;
  async function use(read){
    if(closed)throw Error('Окно файла закрыто');
    if(!active){
      const reader=DesktopFile.open(path).then(async io=>{
        try{
          if(!sameFile(original,await io.stat()))throw Error('Файл по этому пути заменён. Откройте его заново.');
          return io;
        }catch(error){await io.close();throw error;}
      });
      active={reader,users:0};
    }
    const lease=active;
    lease.users++;
    try{return await read(await lease.reader);}
    finally{
      if(--lease.users===0){
        active=null;
        const io=await lease.reader.catch(()=>null);
        if(io)await io.close();
      }
    }
  }
  return {
    // Share one handle for a render pass, then release it before the tab is idle.
    duringRead:callback=>use(()=>callback()),
    stat:()=>use(io=>io.stat()),
    size:()=>use(io=>io.size()),
    read:(offset,length)=>use(io=>io.read(offset,length)),
    visit:(offset,length,consume)=>use(io=>io.visit(offset,length,consume)),
    close:()=>{closed=true;}
  };
}
module.exports = {DesktopFile,sameFile,sameSnapshot,openViewReader,resolveAbsolutePath};
