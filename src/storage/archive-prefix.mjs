export function prefix(io,end){
  const range=(start,length)=>{
    if(!Number.isSafeInteger(start)||!Number.isSafeInteger(length)||length<0||start<0||start>end-length)throw Error('Range outside recovery prefix');
  };
  return {
    size:async()=>end,
    read:async(start,length)=>{range(start,length);return io.read(start,length);},
    visit:async(start,length,consume)=>{
      range(start,length);
      for(let p=0;p<length;p+=65536)await consume(await io.read(start+p,Math.min(65536,length-p)));
    }
  };
}
