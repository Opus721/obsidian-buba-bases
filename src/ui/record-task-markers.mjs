import {syntaxTree} from '@codemirror/language';
import {Decoration,EditorView,ViewPlugin,WidgetType} from '@codemirror/view';
import {taskMarker} from '../model/body-tasks.mjs';

// The native task label and checkbox structure also work in Source Mode, where Obsidian's
// Live Preview widgets are intentionally absent. The released taskText extension marks the label.
class TaskCheckbox extends WidgetType{
  constructor(mark,writable){super();this.mark=mark;this.writable=writable;}
  eq(other){return this.mark===other.mark;}
  toDOM(view){
    const label=view.dom.ownerDocument.createElement('label');label.className='task-list-label';
    const field=label.createEl('input',{cls:'task-list-item-checkbox',type:'checkbox',attr:{'data-task':this.mark,'aria-label':'Задача'}});
    field.checked=this.mark!==' ';
    label.addEventListener('mousedown',event=>event.preventDefault());
    field.addEventListener('input',()=>{
      const line=view.state.doc.lineAt(view.posAtDOM(label));
      const current=taskMarker(line.text);
      if(!this.writable()||view.state.readOnly||!view.state.facet(EditorView.editable)||current?.mark!==this.mark){
        field.checked=Boolean(current&&current.mark!==' ');return;
      }
      const from=line.from+current.index;
      view.dispatch({changes:{from,to:from+1,insert:field.checked?'x':' '},userEvent:'input'});
    });
    return label;
  }
  ignoreEvent(){return true;}
}

function marks(view,writable){
  const decorations=[],seen=new Set();
  syntaxTree(view.state).iterate({enter(node){
    if(!node.name.split('_').includes('HyperMD-task-line'))return;
    const line=view.state.doc.lineAt(node.from);
    if(seen.has(line.from))return;
    const task=taskMarker(line.text);if(!task)return;
    seen.add(line.from);
    const marker=line.from+task.index;
    decorations.push(Decoration.replace({widget:new TaskCheckbox(task.mark,writable)}).range(marker-1,marker+2));
  }});
  return Decoration.set(decorations,true);
}

export function recordTaskMarkers(writable){
  return ViewPlugin.fromClass(class{
    constructor(view){this.decorations=marks(view,writable);}
    update(update){
      if(update.docChanged||syntaxTree(update.startState)!==syntaxTree(update.state))this.decorations=marks(update.view,writable);
    }
  },{decorations:value=>value.decorations});
}
