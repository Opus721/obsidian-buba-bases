import {markdownBlockAt} from './released-markdown-blocks.mjs';

// Archive references are replaced before rendering the Markdown preview.
// Fenced and inline code stays literal, including multiline CommonMark code spans.
const memberPattern=/^attachments\/[a-zA-Z0-9._/-]+$/;
export function checkedAttachmentMember(path){
  if(typeof path!=='string'||!memberPattern.test(path)||path.split('/').some(part=>!part||part==='..'||part==='.'))throw Error('Недопустимая ссылка вложения');
  return path;
}
const wiki=/^(!?)\[\[(attachments\/[a-zA-Z0-9._/-]+)(?:\|([^\]\n]*))?\]\]/;
const markdown=/^(!?)\[([^\]\n]*)\]\((?:<(attachments\/[a-zA-Z0-9._/-]+)>|(attachments\/[a-zA-Z0-9._/-]+))\)/;
const standaloneMarkdown=/^(!?)\[([^\[\]\r\n]*)\]\((?:<([^<>\s()]+)>|([^<>\s()]+))\)$/;

// Source-only parsing for the block controls. The caller still checks whether the
// line is a block in its document, where indentation may be list indentation.
export function standaloneAttachmentLink(source){
  if(typeof source!=='string'||/[\r\n]/.test(source))return null;
  const offset=/^[ \t]*/.exec(source)[0].length;
  const line=source.slice(offset).replace(/[ \t]+$/,'');
  const candidate=wiki.exec(line);
  const w=candidate?.[0]===line?candidate:null;
  const m=w?null:standaloneMarkdown.exec(line);
  if(!w&&!m)return null;
  let member;
  try{member=checkedAttachmentMember(w?w[2]:m[3]??m[4]);}catch{return null;}
  return {member,embed:(w??m)[1]==='!',label:w?w[3]??'':m[2],offset};
}
export function planBodyMarkdown(body,token=crypto.randomUUID().replaceAll('-','')){
  if(typeof body!=='string')throw Error('Expected Markdown body');
  const prefix='BubaMedia'+token+'X',refs=[],originals=new Map();
  const pattern=new RegExp(prefix+'[0-9]+Z','g');
  if(body.includes(prefix))throw Error('Archive placeholder collision');
  let output='',pos=0,lineStart=true,fence=null;
  while(pos<body.length){
    if(lineStart){
      const end=body.indexOf('\n',pos),next=end<0?body.length:end+1,line=body.slice(pos,next);
      const edge=/^ {0,3}(`{3,}|~{3,})([^\n]*)/.exec(line);
      // Indented list content can contain portable media. Use the Markdown block parser
      // to distinguish it from literal indented or nested fenced code.
      const literal=line.includes('attachments/')&&markdownBlockAt(body,pos)?.kind==='code';
      if(fence||edge||literal){
        if(fence){
          if(edge&&edge[1][0]===fence[0]&&edge[1].length>=fence.length&&!edge[2].trim())fence=null;
        }else if(edge)fence=edge[1];
        output+=line;pos=next;lineStart=true;continue;
      }
    }
    const char=body[pos];
    if(char==='\\'&&pos+1<body.length){output+=body.slice(pos,pos+2);lineStart=body[pos+1]==='\n';pos+=2;continue;}
    if(char==='`'){
      let n=1;while(body[pos+n]==='`')n++;
      const run='`'.repeat(n);
      let end=body.indexOf(run,pos+n);
      while(end!==-1&&(body[end-1]==='`'||body[end+n]==='`'))end=body.indexOf(run,end+n);
      const next=end===-1?pos+n:end+n;
      output+=body.slice(pos,next);pos=next;lineStart=false;continue;
    }
    if(char==='!'||char==='['){
      const slice=body.slice(pos),w=wiki.exec(slice),m=w?null:markdown.exec(slice),match=w??m;
      if(match){
        const member=w?w[2]:m[3]??m[4];
        try{checkedAttachmentMember(member);}catch{output+=match[0];pos+=match[0].length;lineStart=false;continue;}
        const marker=prefix+refs.length+'Z';
        refs.push({member,embed:match[1]==='!',label:w?w[3]??'':m[2],marker});
        originals.set(marker,match[0]);
        output+=marker;pos+=match[0].length;lineStart=false;continue;
      }
    }
    output+=char;pos++;lineStart=char==='\n';
  }
  return {output,refs,pattern,originals};
}
