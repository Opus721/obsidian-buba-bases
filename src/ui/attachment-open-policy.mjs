const types={
  png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',gif:'image/gif',webp:'image/webp',avif:'image/avif',bmp:'image/bmp',
  mp3:'audio/mpeg',wav:'audio/wav',m4a:'audio/mp4',ogg:'audio/ogg',flac:'audio/flac',
  mp4:'video/mp4',webm:'video/webm',mov:'video/quicktime',pdf:'application/pdf',txt:'text/plain'
};
export const binaryType='application/octet-stream';
export const ATTACHMENT_PREVIEW_LIMIT_BYTES=200*1024*1024;
export const TEXT_PREVIEW_LIMIT_BYTES=2*1024*1024;

export function attachmentType(name){
  const dot=name.lastIndexOf('.');
  if(dot<=0)return binaryType;
  const ext=name.slice(dot+1).toLowerCase();
  return Object.hasOwn(types,ext)?types[ext]:binaryType;
}

export function attachmentMediaKind(name){
  const kind=attachmentType(name).split('/')[0];
  return kind==='image'?'img':kind==='video'||kind==='audio'?kind:null;
}

export function decodeAttachmentText(bytes){
  const [first,second]=bytes;
  if(first===0xff&&second===0xfe)return new TextDecoder('utf-16le').decode(bytes);
  if(first===0xfe&&second===0xff)return new TextDecoder('utf-16be').decode(bytes);
  try{return new TextDecoder('utf-8',{fatal:true}).decode(bytes);}
  catch{return new TextDecoder('windows-1251').decode(bytes);}
}
