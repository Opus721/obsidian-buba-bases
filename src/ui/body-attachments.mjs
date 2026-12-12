import {Notice} from 'obsidian';
import {planBodyMarkdown,checkedAttachmentMember} from '../model/body-attachments.mjs';
import {taskMarker} from '../model/body-tasks.mjs';
import {attachmentByMember} from '../storage/attachment-import.mjs';
import {PortableMarkdown} from '../model/released-markdown-blocks.mjs';
import {archiveAttachmentBlob,openArchiveAttachment} from './attachments.mjs';
import {attachmentSaveMenu,releaseMedia} from './attachment-open.mjs';
import {attachmentMediaKind,ATTACHMENT_PREVIEW_LIMIT_BYTES} from './attachment-open-policy.mjs';

// Render the fragment without involving vault Markdown post-processors. The only media nodes
// that ever get a source are added after a document-scoped archive member is verified below.
const renderer=new PortableMarkdown({html:false,linkify:true}).disable('image');
renderer.validateLink=url=>/^(?:https?:\/\/|mailto:|tel:|obsidian:\/\/buba-bases\?|#)/i.test(url);
renderer.renderer.rules.buba_task_box=(tokens,index)=>{
  const {line,mark}=tokens[index].meta;
  return '<input class="task-list-item-checkbox" type="checkbox" aria-label="Задача" data-line="'+line+
    '" data-task="'+mark+'"'+(mark!==' '?' checked':'')+'>';
};
renderer.core.ruler.after('inline','buba_portable_task_lists',state=>{
  const lines=state.src.split('\n'),tokens=state.tokens;
  for(let index=0;index<tokens.length;index++){
    const item=tokens[index],paragraph=tokens[index+1],inline=tokens[index+2];
    if(item.type!=='list_item_open'||paragraph?.type!=='paragraph_open'||inline?.type!=='inline')continue;
    const line=inline.map?.[0]??item.map?.[0],task=taskMarker(lines[line]??'');
    const prefix=/^\[([ xX])\](?:[ \t]+|$)/.exec(inline.content);
    if(!task||!prefix||task.mark!==prefix[1])continue;
    const children=[];
    state.md.inline.parse(inline.content.slice(prefix[0].length),state.md,state.env,children);
    const box=new state.Token('buba_task_box','input',0);
    box.meta={line,mark:task.mark};
    item.attrJoin('class','task-list-item'+(task.mark!==' '?' is-checked':''));
    item.attrSet('data-task',task.mark);
    if(task.mark!==' '){
      const start=new state.Token('buba_task_text','span',1),end=new state.Token('buba_task_text','span',-1);
      start.attrSet('class','buba-task-completed-text');
      inline.children=[box,start,...children,end];
    }else inline.children=[box,...children];
  }
});
renderer.core.ruler.after('buba_portable_task_lists','buba_portable_body_lines',state=>{
  for(const token of state.tokens){
    if(token.map&&token.nesting===1&&!token.hidden)token.attrSet('data-body-lines',token.map.join(':'));
  }
});

// Rendered headings and inline markup can change the position of a glyph relative to Source Mode.
// Use the preview's source block when the clicked text run identifies an unambiguous offset.
export function previewBodyOffset(preview,markdown,x,y){
  const doc=preview.ownerDocument;
  const caret=doc.caretPositionFromPoint?.(x,y),range=caret?null:doc.caretRangeFromPoint?.(x,y);
  const node=caret?.offsetNode??range?.startContainer,offset=caret?.offset??range?.startOffset;
  const block=node?.parentElement?.closest('[data-body-lines]');
  if(node?.nodeType!==3||!node.textContent.trim()||!block||!preview.contains(block))return null;
  const [first,last]=block.dataset.bodyLines.split(':').map(Number);
  const lines=markdown.split(/\r\n?|\n/),text=lines.slice(first,last).join('\n');
  const at=text.indexOf(node.textContent);
  if(at<0||text.indexOf(node.textContent,at+1)>=0)return null;
  return lines.slice(0,first).reduce((size,line)=>size+line.length+1,0)+at+offset;
}

export async function renderBodyMarkdown({app,container,component,markdown,context,toggleTask}){
  const {output,refs,pattern,originals}=planBodyMarkdown(markdown);
  const doc=container.ownerDocument,win=doc.defaultView,abort=new AbortController(),urls=new Set(),pending=new Map(),playback=new Set();
  let observer;
  if(refs.length)component.register(()=>{
    abort.abort();observer?.disconnect();for(const media of playback)releaseMedia(media);
    for(const url of urls)win.URL.revokeObjectURL(url);
  });
  const fragment=doc.createElement('template');
  fragment.innerHTML=renderer.render(output);
  for(const box of fragment.content.querySelectorAll('input.task-list-item-checkbox')){
    box.disabled=!toggleTask;
    if(!toggleTask)continue;
    box.onchange=async()=>{
      const mark=box.dataset.task;box.disabled=true;
      try{await toggleTask(Number(box.dataset.line),mark,box.checked);}
      catch(error){box.checked=mark!==' ';new Notice(error.message);}
      finally{box.disabled=false;}
    };
  }
  container.appendChild(fragment.content);
  if(!refs.length||abort.signal.aborted)return;
  const mediaByToken=new Map(refs.map(ref=>[ref.marker,ref]));
  const resources=new Map();
  async function load(ref,slot){
    try{
      const meta=await attachmentByMember(context.io,context.state,ref.member);
      if(abort.signal.aborted)return;
      const filename=meta.name;
      const button=doc.createElement('button');
      button.type='button';button.textContent=ref.label||filename;button.className='buba-base-file-chip';
      button.setAttribute('aria-label',filename);
      const open=options=>openArchiveAttachment({app,...context,signal:abort.signal},ref.member,options).catch(e=>new Notice(e.message));
      const save=event=>attachmentSaveMenu(event,()=>open({save:true}));
      button.onclick=()=>open();button.oncontextmenu=save;
      const kind=attachmentMediaKind(filename);
      if(!ref.embed||!kind||meta.bytes>ATTACHMENT_PREVIEW_LIMIT_BYTES){slot.replaceChildren(button);return;}
      if(!resources.has(ref.member))resources.set(ref.member,(async()=>{
        const blob=await archiveAttachmentBlob(context,ref.member,abort.signal);
        if(abort.signal.aborted)throw Error('Страница закрыта');
        const url=win.URL.createObjectURL(blob);urls.add(url);return url;
      })());
      const url=await resources.get(ref.member);
      if(abort.signal.aborted)return;
      const media=doc.createElement(kind);
      if(kind==='img'){
        const dimensions=/^(\d{1,4})(?:x(\d{1,4}))?$/.exec(ref.label);
        media.alt=dimensions||!ref.label?filename:ref.label;
        if(dimensions){media.width=Number(dimensions[1]);if(dimensions[2])media.height=Number(dimensions[2]);}
      }else{media.controls=true;playback.add(media);}
      media.addEventListener('error',()=>{
        if(abort.signal.aborted)return;
        slot.removeAttribute('role');slot.removeAttribute('tabindex');slot.removeAttribute('aria-label');
        slot.onclick=null;slot.onkeydown=null;slot.oncontextmenu=null;
        slot.replaceChildren(button);
      },{once:true});
      media.style.maxWidth='100%';slot.replaceChildren(media);media.src=url;
      if(kind==='img'){
        slot.setAttribute('role','button');slot.tabIndex=0;slot.setAttribute('aria-label',filename);
        slot.onclick=()=>open();slot.oncontextmenu=save;
        slot.onkeydown=event=>{if(['Enter',' '].includes(event.key)){event.preventDefault();open();}};
      }
    }catch(error){if(!abort.signal.aborted){slot.textContent='Вложение недоступно · '+ref.member;slot.title=error.message;}}
  }
  observer=typeof win.IntersectionObserver==='function'?new win.IntersectionObserver(entries=>{
    if(abort.signal.aborted)return;
    for(const {target:slot,isIntersecting} of entries){
      const ref=pending.get(slot);
      if(!isIntersecting||!ref)continue;
      observer.unobserve(slot);pending.delete(slot);void load(ref,slot);
    }
  }):null;
  const walker=doc.createTreeWalker(container,win.NodeFilter.SHOW_TEXT),nodes=[];
  while(walker.nextNode())nodes.push(walker.currentNode);
  for(const node of nodes){
    const matches=[...node.textContent.matchAll(pattern)];if(!matches.length)continue;
    if(node.parentElement?.closest('code, pre')){
      node.textContent=node.textContent.replace(pattern,marker=>originals.get(marker));
      continue;
    }
    const frag=doc.createDocumentFragment();let pos=0;
    for(const match of matches){
      frag.append(node.textContent.slice(pos,match.index));
      const ref=mediaByToken.get(match[0]),slot=doc.createElement('span');
      slot.dataset.archiveMember=ref.member;slot.textContent='…';frag.append(slot);
      pending.set(slot,ref);pos=match.index+match[0].length;
    }
    frag.append(node.textContent.slice(pos));node.replaceWith(frag);
  }
  for(const [slot,ref] of pending){if(observer)observer.observe(slot);else void load(ref,slot);}
}
export function bindBodyAttachmentInput({editor,element,appendFile,pickFile,addAction}){
  const notify=e=>new Notice(e.message||String(e));
  let active=true,importing=false;
  function insert(path){
    checkedAttachmentMember(path);
    if(!active)throw Error('Редактор закрыт. Файл сохранён в базе: '+path);
    editor.replaceSelection('![['+path+']]');editor.focus();
  }
  async function add(files){
    if(!active)return;
    if(importing)throw Error('Дождитесь завершения загрузки файла');
    importing=true;
    try{for(const file of files)insert(await appendFile(file));}
    finally{importing=false;}
  }
  function receive(event){
    const files=[...(event.clipboardData??event.dataTransfer)?.files??[]];
    if(!files.length||!appendFile)return;
    event.preventDefault();event.stopImmediatePropagation();void add(files).catch(notify);
  }
  if(appendFile){
    element.addEventListener('paste',receive,true);element.addEventListener('drop',receive,true);
    addAction?.('upload','Загрузить файл в текст записи',()=>{
      const input=element.ownerDocument.createElement('input');input.type='file';input.multiple=true;
      input.onchange=()=>void add([...input.files]).catch(notify);input.click();
    });
  }
  if(pickFile)addAction?.('paperclip','Вставить вложение из базы',()=>void Promise.resolve().then(pickFile).then(path=>{if(active&&path)insert(path);}).catch(notify));
  return ()=>{active=false;element.removeEventListener('paste',receive,true);element.removeEventListener('drop',receive,true);};
}
