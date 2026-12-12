import {EditorView} from '@codemirror/view';
import {Notice,Platform} from 'obsidian';
import {checkedAttachmentMember} from '../model/body-attachments.mjs';
import {markdownBlockAt} from '../model/released-markdown-blocks.mjs';
import {bodyStart,dropChange,externalText,insertAtTarget,insertionRanges,recordEditorText,spotAt,trackInsertion} from './released-record-editor.mjs';

const link=member=>'![['+checkedAttachmentMember(member)+']]';
const changedPlace=()=>Error(recordEditorText('insertPlaceChanged'));
const selectionPlacement=view=>({range:view.state.selection.main,kind:'selection'});

export function bindRecordAttachmentInput({view,element,writable,pickFile,appendFile}){
  const doc=element.ownerDocument,win=doc.defaultView;
  const canEdit=()=>writable()&&!view.composing&&!view.state.readOnly&&view.state.facet(EditorView.editable);
  let pending=null,marker=null,hideTimer,localDrag=false;
  const notify=(key,error)=>new Notice(recordEditorText(key,{error:error.message??String(error)}));

  function hideMarker(){
    win.clearTimeout(hideTimer);
    if(marker)marker.hidden=true;
  }

  function dropKind(event){
    const types=event.dataTransfer?.types;
    if(localDrag||!types||event.defaultPrevented)return null;
    if(types.includes('Files'))return appendFile?'files':null;
    if(event.target.closest?.('.cm-editor')===view.dom&&
      (types.includes('text/plain')||types.includes('text/uri-list')))return 'text';
    return null;
  }

  function dropPlacement(event,kind){
    if(!kind||!canEdit())return null;
    const spot=spotAt(element,event.clientX,event.clientY);
    if(spot?.view!==view)return null;
    if(kind==='text'&&spot.target?.side!=='inside'&&spot.target?.block.kind!=='blank')return null;
    const text=view.state.doc.toString();
    if(spot.target&&!insertAtTarget(text,spot.target,link('attachments/probe')))return null;
    return {spot,kind:'drop',range:spot.place==='end'
      ?{from:text.length,to:text.length}:{from:spot.line.from,to:spot.line.to}};
  }

  function changeAt(placement,range,text){
    const current=view.state.doc.toString();
    if(placement.kind==='selection'){
      if(range.from<bodyStart(current))return null;
      return {...range,insert:text};
    }
    const {spot}=placement;
    if(!spot.target)return dropChange(current,range,spot.place,text);
    const block=markdownBlockAt(current,range.from);
    if(!block||block.kind!==spot.target.block.kind||block.from!==range.from||block.to!==range.to)return null;
    return insertAtTarget(current,{...spot.target,block},text);
  }

  async function insert(placement,readLinks,userEvent){
    if(!canEdit()||!changeAt(placement,placement.range,link('attachments/probe')))return;
    if(pending)throw Error('Дождитесь завершения добавления вложения');
    const id=Symbol();
    const range=()=>view.state.field(insertionRanges).get(id);
    const checkedRange=()=>{
      const mapped=range();
      if(!canEdit()||!mapped||!changeAt(placement,mapped,link('attachments/probe')))throw changedPlace();
      return mapped;
    };
    view.dispatch({effects:trackInsertion.of({id,range:placement.range})});
    let archived=0;
    const putFile=async file=>{
      const member=await appendFile(file);
      archived++;
      return link(member);
    };
    pending=(async()=>{
      try{
        const text=await readLinks(checkedRange,putFile);
        if(!text)return;
        const mapped=checkedRange(),change=changeAt(placement,mapped,text);
        if(!change)throw changedPlace();
        const caret=view.state.selection.main;
        const select=placement.kind==='drop'||(caret.from===mapped.from&&caret.to===mapped.to);
        view.dispatch({changes:change,...(select?{selection:{anchor:change.from+change.insert.length}}:{}),userEvent});
      }catch(error){
        if(archived)throw Error(recordEditorText('portableFilesRemain',{error:error.message??String(error)}),{cause:error});
        throw error;
      }
    })();
    try{await pending;}
    finally{
      pending=null;
      if(view.dom.isConnected&&range())view.dispatch({effects:trackInsertion.of({id,range:null})});
    }
  }

  const filesToLinks=files=>async (check,putFile)=>{
    const links=[];
    for(const file of files){
      check();
      links.push(await putFile(file));
    }
    return links.join('\n');
  };

  function paste(event){
    const data=event.clipboardData;
    if(event.defaultPrevented||!view.contentDOM.contains(event.target)||!data?.files.length||
      data.getData('text/plain')||data.getData('text/html'))return;
    // The isolated native embed must never run its own attachment import.
    event.preventDefault();event.stopImmediatePropagation();
    if(appendFile)void insert(selectionPlacement(view),filesToLinks([...data.files]),'input.paste').catch(error=>
      notify('insertFailed',error));
  }

  function over(event){
    const placement=dropPlacement(event,dropKind(event));
    if(!placement)return hideMarker();
    event.preventDefault();event.stopPropagation();
    event.dataTransfer.dropEffect='copy';
    if(!marker){
      marker=doc.createElement('div');
      marker.className='buba-markdown-block-drop buba-portable-markdown-overlay';
      marker.setAttribute('aria-hidden','true');
      doc.body.append(marker);
    }
    const {spot}=placement;
    marker.style.left=spot.left+'px';marker.style.top=spot.y+'px';marker.style.width=spot.width+'px';
    marker.hidden=false;win.clearTimeout(hideTimer);hideTimer=win.setTimeout(hideMarker,300);
  }

  function drop(event){
    hideMarker();
    const transfer=event.dataTransfer;
    if(!transfer||event.defaultPrevented)return;
    const kind=dropKind(event),placement=dropPlacement(event,kind);
    if(!placement&&!transfer.files.length)return;
    event.preventDefault();event.stopImmediatePropagation();
    if(!placement)return;
    const value=kind==='files'?filesToLinks([...transfer.files]):()=>externalText(transfer);
    void insert(placement,value,'input.drop').catch(error=>notify(kind==='files'?'uploadFailed':'insertFailed',error));
  }

  const leave=event=>{if(!element.contains(event.relatedTarget))hideMarker();};
  const dragStart=()=>{localDrag=true;};
  const dragEnd=()=>{localDrag=false;hideMarker();};
  element.addEventListener('paste',paste,true);
  if(!Platform.isMobile){
    doc.addEventListener('dragstart',dragStart,true);
    doc.addEventListener('dragend',dragEnd,true);
    element.addEventListener('dragover',over,true);
    element.addEventListener('drop',drop,true);
    element.addEventListener('dragleave',leave);
  }
  function upload(){
    if(!canEdit())return;
    const placement=selectionPlacement(view);
    const before=view.state.doc;
    const input=doc.createElement('input');
    input.type='file';input.multiple=true;
    input.onchange=()=>{
      if(!input.files.length||!canEdit())return;
      if(view.state.doc!==before){notify('uploadFailed',changedPlace());return;}
      void insert(placement,filesToLinks([...input.files]),'input.paste').catch(error=>notify('uploadFailed',error));
    };
    input.click();
  }

  return {
    upload:appendFile?upload:undefined,
    pick:pickFile?()=>insert(selectionPlacement(view),async()=>{
      const member=await pickFile();
      return member?link(member):'';
    },'input.paste'):undefined,
    pending:()=>pending,
    destroy(){
      hideMarker();marker?.remove();
      doc.removeEventListener('dragstart',dragStart,true);
      doc.removeEventListener('dragend',dragEnd,true);
      element.removeEventListener('paste',paste,true);
      element.removeEventListener('dragover',over,true);
      element.removeEventListener('drop',drop,true);
      element.removeEventListener('dragleave',leave);
    }
  };
}
