const MIB=1024*1024;
export const DEFAULT_ATTACHMENT_LIMIT_BYTES=200*MIB;
export const ATTACHMENT_LIMIT_OPTIONS=Object.freeze([5*MIB,DEFAULT_ATTACHMENT_LIMIT_BYTES,512*MIB]);

export function validateAttachmentLimit(bytes){
  if(!ATTACHMENT_LIMIT_OPTIONS.includes(bytes))throw Error('Unsupported attachment limit');
  return bytes;
}

export function attachmentImportLimit(doc){
  return Object.hasOwn(doc,'attachmentLimitBytes')
    ?validateAttachmentLimit(doc.attachmentLimitBytes):DEFAULT_ATTACHMENT_LIMIT_BYTES;
}
