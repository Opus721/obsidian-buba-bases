/* Block actions from Buba Obsidian 90d5703bc (MIT), adapted to portable records. */
import {EditorView} from '@codemirror/view';
import {Menu,Notice,Platform} from 'obsidian';
import {adjacentMove,blockRemoval} from '../model/released-markdown-blocks.mjs';

const labels = {
  en: {
    blockHandle: 'Click for actions or drag to move',
    open: 'Open',
    blockCut: 'Cut',
    blockCopy: 'Copy',
    blockRemove: 'Remove from page',
    blockUp: 'Move up',
    blockDown: 'Move down',
    insertPlaceChanged: 'The original insertion point has changed.',
    insertFailed: 'Not inserted: {error}',
    copyFailed: "Couldn't copy: {error}",
  },
  ru: {
    blockHandle: 'Нажмите для действий или перетащите, чтобы переставить',
    open: 'Открыть',
    blockCut: 'Вырезать',
    blockCopy: 'Копировать',
    blockRemove: 'Убрать со страницы',
    blockUp: 'Переместить выше',
    blockDown: 'Переместить ниже',
    insertPlaceChanged: 'Исходное место вставки изменилось.',
    insertFailed: 'Не вставлено: {error}',
    copyFailed: 'Не удалось скопировать: {error}',
  },
};

let language = 'en';

export function setBlockMenuLanguage(value) {
  language = value === 'ru' ? 'ru' : 'en';
}

export function blockMenuText(key, vars) {
  return (labels[language][key] ?? labels.en[key]).replace(/\{(\w+)\}/g,
    (whole, name) => vars?.[name] ?? whole);
}

function canEdit(view, host) {
  return view.dom.isConnected &&
    !view.composing &&
    !view.state.readOnly &&
    view.state.facet(EditorView.editable) &&
    host.writable();
}

async function writeClipboardText(text, targetWindow) {
  const clipboard = targetWindow ? targetWindow.navigator?.clipboard : globalThis.navigator?.clipboard;
  if (!clipboard || typeof clipboard.writeText !== 'function') {
    throw new Error('Clipboard is unavailable');
  }
  await clipboard.writeText(text);
}

/** Never write a stale range, in particular after awaiting the system clipboard. */
export function showBlockMenu(view, host, block, at) {
  if (!block || block.separator || !canEdit(view, host)) return;
  const doc = view.state.doc;
  if (!Number.isInteger(block.from) || !Number.isInteger(block.to) ||
      block.from < 0 || block.to < block.from || block.to > doc.length) return;
  const text = doc.toString();
  const source = doc.sliceString(block.from, block.to);
  const attachment = (block.kind === 'embed' || block.kind === 'image')
    ? host.attachment?.(source)
    : null;
  const removal = blockRemoval(text, block);
  const moves = [];
  if (Platform.isMobile) {
    for (const direction of [-1, 1]) {
      const change = adjacentMove(text, block, direction);
      if (change) moves.push({direction,change});
    }
  }
  if (!attachment && !source && !moves.length && !removal) return;

  const current = () => {
    if (view.state.doc === doc && canEdit(view, host)) return true;
    new Notice(blockMenuText('insertPlaceChanged'));
    return false;
  };

  const remove = () => {
    if (removal && current()) view.dispatch({changes:removal,userEvent:'delete'});
  };

  const copy = async (cut) => {
    if (!current()) return;
    try {
      await writeClipboardText(source, view.dom.ownerDocument.defaultView);
    } catch (error) {
      new Notice(blockMenuText('copyFailed',{error:String(error)}));
      return;
    }
    if (cut) remove();
  };

  const menu = new Menu();
  if (attachment) {
    menu.addItem((item) => item
      .setIcon('arrow-up-right')
      .setTitle(blockMenuText('open'))
      .onClick(() => {
        if (current()) return attachment.open();
      }));
    menu.addSeparator();
  }
  if (source && removal) {
    menu.addItem((item) => item
      .setIcon('scissors')
      .setTitle(blockMenuText('blockCut'))
      .onClick(() => copy(true)));
  }
  if (source) {
    menu.addItem((item) => item
      .setIcon('copy')
      .setTitle(blockMenuText('blockCopy'))
      .onClick(() => copy(false)));
  }
  for (const {direction,change} of moves) {
    menu.addItem((item) => item
      .setTitle(blockMenuText(direction === -1 ? 'blockUp' : 'blockDown'))
      .setIcon(direction === -1 ? 'arrow-up' : 'arrow-down')
      .onClick(() => {
        if (!current()) return;
        const {from,to,insert} = change;
        view.dispatch({changes:{from,to,insert},userEvent:'move.drop'});
      }));
  }
  if (removal) {
    if (source || moves.length) menu.addSeparator();
    menu.addItem((item) => item
      .setIcon('minus-circle')
      .setTitle(blockMenuText('blockRemove'))
      .setWarning(true)
      .onClick(() => {
        try {
          remove();
        } catch (error) {
          new Notice(blockMenuText('insertFailed',{error:String(error)}));
        }
      }));
  }
  menu.showAtPosition(at, view.dom.ownerDocument);
}
