export const MAX_READ = 256 * 1024;
export function checkRange(offset, length, size) {
  if (![offset, length, size].every(Number.isSafeInteger) || offset < 0 || length < 1 ||
      length > MAX_READ || offset > size - length) throw Error('Invalid bounded read');
}
export async function proveRange(read, bytes) {
  for (const [offset,length] of [[7,19],[4101,31],[bytes.length-11,11]]) {
    const actual = await read(offset,length);
    if (actual.length !== length || !actual.every((value,i)=>value===bytes[offset+i])) throw Error('Range probe mismatch');
  }
}
export function nativeReader(filesystem, uri, size) {
  return async (offset,length) => {
    checkRange(offset,length,await size());
    const {data} = await filesystem.readFile({path:uri,offset,length});
    if (typeof data !== 'string' || data.length !== 4*Math.ceil(length/3)) throw Error('Native reader ignored offset or length');
    const decoded = atob(data);
    if (decoded.length !== length) throw Error('Invalid native range');
    return Uint8Array.from(decoded,c=>c.charCodeAt(0));
  };
}
export function blobReader(file) {
  return async (offset,length) => {
    checkRange(offset,length,file.size);
    const slice=file.slice(offset,offset+length);
    if(slice.size!==length) throw Error('Invalid file slice');
    const bytes=new Uint8Array(await slice.arrayBuffer());
    if(bytes.length!==length) throw Error('Incomplete file slice');
    return bytes;
  };
}
export function resourceReader(urlForRead, size, request=fetch, {stopAtEnd=false}={}) {
  return async (offset,length) => {
    const total = await size();
    checkRange(offset,length,total);
    const last=offset+length-1;
    const controller=new AbortController();
    try {
      const response=await request(urlForRead(),{headers:{Range:'bytes='+offset+'-'+last},cache:'no-store',signal:controller.signal});
      if (response.status!==206 || response.headers.get('Content-Range')!=='bytes '+offset+'-'+last+'/'+total ||
          Number(response.headers.get('Content-Length'))!==length) throw Error('Exact resource range unavailable');
      const reader=response.body?.getReader();
      if(!reader) throw Error('Bounded response stream unavailable');
      const data=new Uint8Array(length);
      let used=0;
      try {
        for (;;) {
          const {value,done}=await reader.read();
          if(done) break;
          // Android's local WebView bridge can send the rest of the file even
          // after declaring the exact range. Keep just the requested prefix.
          if(stopAtEnd && value.length>=length-used){
            data.set(value.subarray(0,length-used),used);
            used=length;
            controller.abort();
            break;
          }
          if(value.length>length-used) throw Error('Oversized resource response');
          data.set(value,used);used+=value.length;
        }
      } finally {reader.releaseLock();}
      if(used!==length)throw Error('Incomplete resource response');
      return data;
    } finally {controller.abort();}
  };
}
