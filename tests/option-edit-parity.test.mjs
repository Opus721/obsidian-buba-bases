import assert from 'node:assert/strict';
import { join } from 'node:path';
import { builtinModules } from 'node:module';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { build, transform } from 'esbuild';
import { addedSet, movedToSet, optionsBySet, pickValue, removedSet, renamedSet, setOne } from
  '../vendor/buba-obsidian/src/core/bases/labels.ts';
import { frozenBubaSource, requireFrozenBubaSource } from '../tools/buba-source.mjs';
import { bubaStatusSources, readBubaStatusSource, verifyBubaStatusSources } from '../tools/buba-status-source.mjs';
import { portableShellSources } from '../tools/portable-shell-sources.mjs';
import { portableRowDataSources } from '../tools/portable-row-data-hooks.mjs';
import { portableSettingsSources } from '../tools/portable-settings-sources.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const productionPlugins = () => [
  portableShellSources(), portableSettingsSources(frozenBubaSource),
  portableRowDataSources(frozenBubaSource), bubaStatusSources(frozenBubaSource),
];
const loaders = [];
for (const plugin of productionPlugins())
  plugin.setup({ onLoad: (spec, load) => loaders.push({ spec, load }) });
async function source(name) {
  const path = join(frozenBubaSource, 'src/platform/bases/ui', name + '.ts');
  for (const { spec, load } of loaders) {
    if (!spec.filter.test(path)) continue;
    const loaded = await load({ path });
    if (loaded) return loaded.contents;
  }
  assert.fail('No production loader for ' + name);
}

function slice(text, first, last) {
  const a = text.indexOf(first);
  const b = last ? text.indexOf(last, a + first.length) : text.length;
  assert.ok(a >= 0 && b > a, first);
  return text.slice(a, b);
}

const [cells, selection, fieldExtra, optionSets, panel, status, menus, popoverSource] = await Promise.all(
  ['cells', 'picker-selection', 'field-extra', 'option-sets', 'field-panel', 'status-cell', 'menus', 'popover'].map(source)
);
const chunks = [
  'class EscapeRoute {' + slice(popoverSource, '  escape(event?: KeyboardEvent): void {', '  /** The panel lies') + '}',
  slice(popoverSource, 'function onKey(', "/** The phone keyboard's candidate chooser"),
  slice(popoverSource, 'export function focusSearch(', '/** A selected value and its search'),
  'function bindOptionAdd(add, db, nav, name, fieldPageCurrent, draw, el) {' +
    slice(menus, '    let adding = false;', '  }\n  el.createDiv({ cls: \'buba-base-pop-sep\' });\n  // View settings') + '}',
  slice(cells, 'function addOption(', '/** Panel of a files field:'),
  slice(selection, 'export class PickerSelection'),
  slice(fieldExtra, 'export function optionSaveQueue(', '/** A row with an on/off switch'),
  slice(fieldExtra, 'export function defaultRow(', '/** "Label beside the mark":'),
  slice(optionSets, 'export function optionSetsRow('),
  slice(panel, 'export function editPropertyRow('),
  slice(status, 'export function openStatusPicker(', '/** The priority picker:'),
];
const globals = [
  'stack', 'isA', 'Node', 'activeDocument', 'hostOwnsEvent', 'composingInPhoneMetadata', 'Platform', 't', 'tr', 'Notice', 'Popover', 'window', 'menuRow', 'rule', 'setIcon',
  'setCrossIcon', 'popHeader', 'optionActions', 'optionLabel', 'pill', 'captureValueAnchor', 'textValues',
  'pickerKeys', 'showTruncatedMenuText', 'optionToCreate', 'canAddOption', 'statusOption', 'nextColor',
  'sortablePeople', 'peopleOrderRow', 'makeSortable', 'optionRuns', 'optionsBySet', 'pickValue',
  'statusDefault', 'statusMark', 'statusLook', 'groupOf', 'groupLabel', 'optionSetRows', 'movedToSet',
  'isHexColor', 'PICKER_COLORS', 'setOptionColor', 'optionColorName', 'optionColorCss', 'colorLabel',
  'colorPickerLabel', 'openBaseColorPicker', 'renameOption', 'deleteOption', 'addedSet', 'removedSet',
  'renamedSet', 'setOne', 'canOpenPropertyPanel', 'openPropertyPanel', 'subPage',
  'DEFAULT_TYPES', 'CHECKED', 'TODAY', 'STATUS_GROUPS', 'byGroup', 'valuePickerSearch',
];
const { code } = await transform([
  'export function controls(environment) { const {' + globals.join(',') + '} = environment;',
  chunks.join('\n').replaceAll('export ', '').replace(/^ *\{ addOption \};$/m, ''),
  'return { openSelectPicker, openOptionEditor, PickerSelection, optionSetsRow, defaultRow, editPropertyRow, openStatusPicker, focusSearch, EscapeRoute, onKey, bindOptionAdd }; }',
].join('\n'), { loader: 'ts' });
const { controls } = await import('data:text/javascript;base64,' + Buffer.from(code).toString('base64'));

class Element {
  constructor(attrs = {}, parent) {
    this.parentElement = parent;
    this.ownerDocument = parent?.ownerDocument ?? {};
    this.attrs = { ...attrs.attr };
    this.cls = attrs.cls ?? '';
    this.value = attrs.value ?? '';
    this.textContent = attrs.text ?? '';
    this.dataset = {};
    this.children = [];
    this.listeners = new Map();
    this.connected = true;
    this.readOnly = false;
  }
  get isConnected() { return this.connected && (this.parentElement?.isConnected ?? true); }
  get firstElementChild() { return this.children[0] ?? null; }
  get childElementCount() { return this.children.length; }
  hasClass(name) { return this.cls.split(' ').includes(name); }
  addClass(name) { this.cls += ' ' + name; }
  createDiv(attrs) {
    const child = new Element(attrs, this);
    this.children.push(child);
    return child;
  }
  createSpan(attrs) { return this.createDiv(attrs); }
  createEl(tag, attrs) { return Object.assign(this.createDiv(attrs), { tag }); }
  empty() {
    for (const child of this.children) child.connected = false;
    this.children = [];
  }
  remove() {
    this.connected = false;
    this.parentElement.children = this.parentElement.children.filter(node => node !== this);
  }
  contains(node) { return node === this || this.children.some(child => child.contains(node)); }
  closest(selector) {
    const matches = part => {
      if (part.startsWith('.')) return this.hasClass(part.slice(1));
      if (part === '[hidden]') return !!this.hidden;
      if (part === '[inert]') return !!this.inert;
      if (part === '[aria-hidden="true"]') return this.attrs['aria-hidden'] === 'true';
      return this.tag === part;
    };
    return selector.split(',').some(part => matches(part.trim())) ? this : this.parentElement?.closest(selector) ?? null;
  }
  querySelectorAll(selector) {
    const cls = selector.slice(1);
    return this.children.flatMap(child => [
      ...child.hasClass(cls) ? [child] : [], ...child.querySelectorAll(selector),
    ]);
  }
  querySelector(selector) { return this.querySelectorAll(selector)[0] ?? null; }
  addEventListener(type, handler) {
    this.listeners.set(type, [...this.listeners.get(type) ?? [], handler]);
  }
  fire(type, details = {}) {
    const event = { prevented: false, stopPropagation() {}, preventDefault() { this.prevented = true; }, ...details };
    for (const handler of this.listeners.get(type) ?? []) handler(event);
    return event;
  }
  focus() { this.focuses = (this.focuses ?? 0) + 1; this.ownerDocument.activeElement = this; }
  select() { this.selections = (this.selections ?? 0) + 1; }
  getClientRects() { return this.hidden ? [] : [this.getBoundingClientRect()]; }
  blur() { this.fire('change'); }
  setAttr(key, value) { this.attrs[key] = value; }
  getBoundingClientRect() { return { top: 5, left: 10, right: 40, bottom: 45 }; }
}

const ticks = () => new Promise(resolve => setImmediate(resolve));
function deferred() {
  let settle;
  const promise = new Promise(resolve => { settle = resolve; });
  return { promise, settle };
}
const find = (root, predicate) => root.children.flatMap(child => [child, ...find(child, predicate)]).filter(predicate);
const opt = (name, color = 'blue', set) => ({ name, color, ...(set && { set }) });

function fixture({ type = 'multi', group = false, record = false, phone = false, manualFocus = false } = {}) {
  const root = new Element();
  const timers = [];
  const win = {
    setTimeout(fn) { if (manualFocus) timers.push(fn); else queueMicrotask(fn); },
    getComputedStyle(element) { return { visibility: element.visibility ?? 'visible' }; },
  };
  Object.assign(root.ownerDocument, { body: root, defaultView: win, activeElement: root, hasFocus: () => true });
  const file = { path: 'bubabase://synthetic/main/one.md' };
  const original = {
    id: 'field-id', prop: 'note.Old', type, default: type === 'multi' ? ['Дополнительно'] : undefined,
    optionSets: group ? [{ name: 'Group' }] : [],
    options: [opt('Дополнительно'), opt('нет', 'red', group ? 'Group' : undefined), opt('Ещё')],
  };
  let state = {
    field: original, rows: { one: ['Дополнительно', 'нет'], two: ['Ещё'] },
  };
  const calls = [], notices = [], popovers = [], panels = [];
  let known, active = true, delay, color;
  const capture = () => ({ current: () => active ? known : null });
  function install(nextField, nextRows = state.rows) {
    state = { field: nextField, rows: nextRows };
    const snapshot = state;
    const db = {
      app: { workspace: {} }, baseId: 'main',
      view: { gone: () => known?.db !== db || !active, valuePickerScope: () => 55 },
      schema: prop => prop === snapshot.field.prop ? snapshot.field : { id: '', type: 'text' },
      raw: () => snapshot.rows.one,
      structureLocked: () => !active || known?.db !== db,
      structureRefused: () => !active || known?.db !== db,
      optionColor: (_, name) => snapshot.field.options.find(o => o.name === name)?.color,
      personKind: () => 'person',
      portable: record ? { recordOptionPicker: capture } : { tableOptionPicker: capture },
      portableSettings: {},
      saveSchema: (prop, field) => commit(db, prop, 'configure', () => [field, state.rows]),
      writePickerValues: (file, prop, opened, values) => commit(db, prop, 'select', () => [
        state.field, { ...state.rows, one: values },
      ]).then(saved => saved ? values : undefined),
      rename: (prop, before, after) => commit(db, prop, 'rename', () => [
        { ...state.field, options: state.field.options.map(o => o.name === before ? { ...o, name: after } : o) },
        Object.fromEntries(Object.entries(state.rows).map(([id, choices]) => [
          id, choices.map(name => name === before ? after : name),
        ])),
      ]),
      delete: (prop, name) => commit(db, prop, 'remove', () => [
        { ...state.field, options: state.field.options.filter(o => o.name !== name) },
        Object.fromEntries(Object.entries(state.rows).map(([id, choices]) => [
          id, choices.filter(value => value !== name),
        ])),
      ]),
    };
    known = { db, file, prop: nextField.prop, anchor: root.createDiv({ cls: 'cell' }) };
    return known;
  }
  async function commit(db, prop, kind, update) {
    if (db !== known.db || prop !== known.prop || !active) return false;
    calls.push({ kind, db, prop });
    const wait = delay;
    delay = undefined;
    if (wait && !(await wait.promise)) return false;
    const [field, rows] = update();
    install(field, rows);
    return true;
  }
  const helpers = controls({
    get stack() { return popovers; },
    isA: value => value instanceof Element, Node: Element, activeDocument: root.ownerDocument,
    hostOwnsEvent: () => false, composingInPhoneMetadata: () => false,
    Platform: { isPhone: phone }, t: key => key, tr: key => key,
    Notice: class { constructor(text) { notices.push(text); } },
    Popover: class {
      constructor(app, anchor, cls) {
        this.el = root.createDiv({cls});
        this.parent = popovers.findLast(parent => !parent.isClosed && parent.el.contains(anchor));
        this.isClosed = false;
        popovers.push(this);
      }
      close() {
        if (this.isClosed) return;
        this.isClosed = true;
        for (const child of popovers) if (child.parent === this) child.close();
        this.el.remove();
        this.onClose?.();
      }
      cover() {}
      escape(event) { helpers.EscapeRoute.prototype.escape.call(this, event); }
    },
    window: win,
    rule: () => {}, setCrossIcon: () => {},
    showTruncatedMenuText: () => {}, sortablePeople: () => {}, peopleOrderRow: () => {}, makeSortable: () => {},
    setIcon: (el, icon) => { el.icon = icon; },
    menuRow: (parent, attrs, callback) => {
      const row = parent.createDiv({ cls: 'menu-row', text: attrs.label, value: attrs.value });
      row.createSpan({cls:'buba-base-pop-label',text:attrs.label});
      if (attrs.value) row.createSpan({cls:'buba-base-pop-value',text:attrs.value});
      row.addEventListener('click', callback);
      return row;
    },
    popHeader: (parent, title, back) => {
      const heading = parent.createDiv({ text:title });
      if (back) heading.addEventListener('click', back);
      return heading;
    },
    optionActions: (row, name, action) => {
      const el = row.createEl('button', { cls: 'more' });
      el.addEventListener('click', () => action(el));
    },
    optionLabel: (parent, field, name, color, person, mode) =>
      Object.assign(parent.createSpan({ cls: mode ?? 'label', text: name }), { tone: color }),
    pill: (parent, name, color) => Object.assign(parent.createSpan({ text:name }), {tone:color}),
    captureValueAnchor: () => () => null,
    pickerKeys: input => Object.assign(() => {}, { searchState: () => ({ query: input.value }) }),
    textValues: raw => Array.isArray(raw) ? raw : raw == null ? [] : [raw],
    optionToCreate: () => false, canAddOption: () => true, nextColor: () => 'blue',
    statusOption: (options, name) => options?.find(o => o.name.toLowerCase() === String(name).toLowerCase()),
    statusDefault: field => field.default, statusLook: option => option.group ?? 'todo',
    statusMark: () => {}, groupOf: option => option.group ?? 'todo', groupLabel: group => group,
    optionRuns: (list, db, field, found, canSort, render) => {
      for (const option of found) render(list, option, false);
    },
    optionSetRows: () => {}, isHexColor: () => false, PICKER_COLORS: ['red','green'],
    setOptionColor: () => {}, optionColorName: color => color, optionColorCss: color => color,
    colorLabel: color => color, colorPickerLabel: color => color,
    openBaseColorPicker: (app, near, title, previous, pick, close) => { color = { pick, close }; },
    renameOption: (db, prop, before, after) => db.rename(prop, before, after),
    deleteOption: (db, prop, name) => db.delete(prop, name),
    canOpenPropertyPanel: () => true,
    openPropertyPanel: (db, anchor, prop, options) => { panels.push({ db, anchor, prop, options }); },
    subPage: (nav, title, fill) => {
      nav.el.empty();
      nav.el.createDiv({ text: title });
      fill(nav.el);
    },
    STATUS_GROUPS: ['todo','progress','done'],
    byGroup: options => options ?? [],
    valuePickerSearch: (parent, label, head) => {
      head(parent.createDiv());
      return parent.createEl('input');
    },
    DEFAULT_TYPES: ['select','multi','checkbox','date'], CHECKED: 'checked', TODAY:'today',
    optionsBySet, pickValue, movedToSet, addedSet, removedSet, renamedSet, setOne,
  });
  install(original);
  return {
    ...helpers, root, state: () => state, context: () => known, calls, notices, popovers, panels, install,
    runFocus: (index = 0) => { const [timer] = timers.splice(index, 1); assert.ok(timer); timer(); },
    delay: () => (delay = deferred()), detach: () => { active = false; }, color: () => color,
    openPicker() {
      helpers.openSelectPicker(known.db, known.anchor, known.file, known.prop, () => {});
      return popovers.at(-1);
    },
    openEditor(parent, changed = () => {}, resolve = () => known) {
      helpers.openOptionEditor(known.db, parent, known.prop, state.field.options[1], changed, resolve);
      return popovers.at(-1);
    },
    captureEscape(target, isComposing = false) {
      let prevented = false;
      helpers.onKey({ key:'Escape', target, isComposing, preventDefault: () => { prevented = true; }, stopPropagation() {} });
      return prevented;
    },
  };
}

function click(node) {
  assert.ok(node, 'expected a clickable menu row');
  node.fire('click');
}
const row = (el, label) => find(el, node => node.textContent === label && node.hasClass('menu-row'))[0];
const input = el => find(el, node => node.tag === 'input')[0];
const choice = (pop, name) => find(pop.el, node => node.hasClass('buba-base-picker-choice') && node.dataset.choice === name)[0];
const proposed = pop => find(pop.el, node => node.hasClass('selected')).map(node => [node.textContent, node.tone]);

test('frozen vendor remains unchanged while all five user-facing bridges load', async () => {
  await requireFrozenBubaSource();
  await verifyBubaStatusSources(frozenBubaSource);
  assert.match(selection, /refresh\(\): boolean/);
  assert.match(menus, /get prop\(\) \{ return prop; \}/);
  assert.match(fieldExtra, /optionSaveQueue/);
  assert.match(optionSets, /const enqueue = optionSaveQueue/);
  assert.match(status, /recordOptionPicker/);
  const original = await readBubaStatusSource(frozenBubaSource, 'src/platform/bases/ui/cells.ts');
  assert.doesNotMatch(original, /const resolvePicker =/);
});

test('the bundled table and status pickers call the production focus guard', async () => {
  const buildSource = await readFile(join(root, 'tools/build.mjs'), 'utf8');
  const order = buildSource.match(/plugins:\s*\[\s*(portableShellSources)\(\),\s*(portableSettingsSources)\(upstream\),\s*(portableRowDataSources)\(upstream\),\s*(bubaStatusSources)\(upstream\)/);
  assert.ok(order, 'Update this integration test when production loader order changes');
  const result = await build({
    absWorkingDir: root, entryPoints: { main: 'src/ui/main.mjs' }, bundle: true, write: false,
    format: 'cjs', platform: 'browser', target: 'es2020', outdir: 'dist/buba-portable-bases',
    external: ['obsidian', 'electron', 'node:*', '@codemirror/*', '@lezer/*', ...builtinModules],
    plugins: productionPlugins(), metafile: true,
  });
  assert.ok(Object.keys(result.metafile.inputs).some(file => file.endsWith('/platform/bases/ui/popover.ts')));
  const bundle = result.outputFiles.find(file => file.path.endsWith('main.js')).text;
  const functionSource = name => {
    const matched = bundle.match(new RegExp('\\nfunction ' + name + '\\([^]*?\\n\\}'));
    assert.ok(matched, name);
    return matched[0];
  };
  const selectPicker = functionSource('openSelectPicker');
  const guardName = selectPicker.match(/\b(focusSearch\d*)\(input\);/)?.[1];
  assert.ok(guardName);
  assert.ok(functionSource('openStatusPicker').includes(guardName + '(input);'));
  assert.match(functionSource('openOptionEditor'), new RegExp(guardName + '\\(name\\d*, o\\d*\\.name\\);'));
  const guard = functionSource(guardName);
  assert.match(guard, /pop\.el\.ownerDocument === doc/);
  assert.match(guard, /top && !top\.el\.contains\(input\)/);
  assert.match(guard, /name\d*\.value !== originalName/);
});

test('open table and record pickers refresh case-only renames and serialize immediate clicks', async () => {
  for (const record of [false, true]) {
    const f = fixture({ record });
    const picker = f.openPicker();
    assert.deepEqual(proposed(picker), [['Дополнительно','blue'],['нет','red']]);
    click(choice(picker, 'нет').querySelector('.more'));
    const editor = f.popovers.at(-1);
    const slow = f.delay();
    input(editor.el).value = 'Нет';
    input(editor.el).fire('change');
    assert.equal(input(editor.el).fire('keydown', { key: 'Enter' }).prevented, true);
    // A click on the old option must not re-add it. An independent click uses the committed projection.
    click(choice(picker, 'нет'));
    click(choice(picker, 'Ещё'));
    await ticks();
    assert.deepEqual(f.calls.map(x => x.kind), ['rename']);
    assert.deepEqual(proposed(picker), [['Дополнительно','blue'],['нет','red']]);
    slow.settle(true);
    await ticks();
    assert.deepEqual(f.calls.map(x => x.kind), ['rename', 'select']);
    assert.notEqual(f.calls[0].db, f.calls[1].db);
    assert.equal(picker.isClosed, false);
    assert.equal(editor.isClosed, true);
    assert.equal(choice(picker, 'нет'), undefined);
    assert.deepEqual(proposed(picker), [['Дополнительно','blue'],['Нет','red'],['Ещё','blue']]);
    assert.deepEqual(f.state().rows.two, ['Ещё']);
    assert.deepEqual(f.state().field.options.map(o => o.name), ['Дополнительно','Нет','Ещё']);

    click(choice(picker, 'Нет').querySelector('.more'));
    click(row(f.popovers.at(-1).el, 'deleteOption'));
    await ticks();
    assert.equal(choice(picker, 'Нет'), undefined);
    assert.deepEqual(proposed(picker), [['Дополнительно','blue'],['Ещё','blue']]);
    assert.deepEqual(f.state().rows.two, ['Ещё']);
  }
});

test('selection refresh after an older delayed write never restores stale chips', async () => {
  const f = fixture();
  let observed = ['Дополнительно', 'нет'];
  let writeStarted = false;
  const hold = deferred();
  const selection = new f.PickerSelection(observed, async () => {
    writeStarted = true;
    return hold.promise;
  }, () => observed);
  const saved = selection.change(values => [...values, 'Ещё']);
  await ticks();
  assert.equal(writeStarted, true);
  observed = ['Дополнительно', 'Нет', 'Ещё'];
  selection.refresh();
  hold.settle(['Дополнительно', 'нет', 'Ещё']);
  assert.equal(await saved, true);
  assert.deepEqual(selection.values, observed);
});

test('Enter honors composition, Escape discards drafts, outside dismissal commits at most once', async () => {
  const f = fixture();
  const editor = f.openEditor(f.context().anchor);
  const name = input(editor.el);
  name.value = 'Нет';
  name.fire('keydown', { key: 'Enter', isComposing: true });
  assert.deepEqual(f.calls, []);
  name.fire('keydown', { key: 'Escape' });
  name.fire('change');
  assert.equal(editor.isClosed, true);
  assert.deepEqual(f.calls, []);

  const next = f.openEditor(f.context().anchor);
  input(next.el).value = 'Нет';
  const renamed = f.delay();
  next.close();
  input(next.el).fire('change');
  assert.deepEqual(f.calls.map(x => x.kind), ['rename']);
  renamed.settle(true);
  await ticks();
  assert.deepEqual(f.state().rows.one, ['Дополнительно','Нет']);
});

test('picker and option autofocus preserve the current editor in either timer order', () => {
  for (const childFirst of [true, false]) {
    const f = fixture({manualFocus:true});
    const picker = f.openPicker();
    const search = input(picker.el);
    const button = choice(picker, 'нет').querySelector('.more');
    button.focus();
    click(button);
    const editor = f.popovers.at(-1);
    const name = input(editor.el);
    f.runFocus(childFirst ? 1 : 0);
    if (childFirst) {
      assert.ok(f.root.ownerDocument.activeElement === name, 'the option editor owns focus');
      assert.equal(name.selections, 1);
      name.value = 'Нет';
    }
    f.runFocus();
    assert.ok(f.root.ownerDocument.activeElement === name, 'the option editor owns focus');
    assert.equal(search.focuses, undefined);
    assert.equal(name.selections, 1);
  }
});

test('delayed focus respects another field, other documents, hidden panels and manual name edits', () => {
  for (const condition of ['foreign', 'hidden', 'closed', 'visibility', 'other document']) {
    const f = fixture({manualFocus:true});
    const picker = f.openPicker();
    const search = input(picker.el);
    if (condition === 'foreign') f.root.createEl('textarea').focus();
    if (condition === 'hidden') picker.el.inert = true;
    if (condition === 'visibility') search.visibility = 'hidden';
    if (condition === 'closed') picker.close();
    if (condition === 'other document') f.popovers.push({ el: new Element(), isClosed:false });
    f.runFocus();
    assert.equal(search.focuses, condition === 'other document' ? 1 : undefined, condition);
  }
  for (const condition of ['manually focused', 'changed text']) {
    const f = fixture({manualFocus:true});
    const editor = f.openEditor(f.context().anchor);
    const name = input(editor.el);
    if (condition === 'manually focused') name.focus();
    else name.value = 'Нет';
    f.runFocus();
    assert.equal(name.selections, undefined, condition);
    assert.equal(name.focuses, condition === 'manually focused' ? 1 : undefined, condition);
  }
});

test('native document capture cancels the draft before the input sees Escape', async () => {
  for (const phone of [false, true]) {
    const f = fixture({phone});
    const picker = f.openPicker();
    click(choice(picker, 'нет').querySelector('.more'));
    const editor = f.popovers.at(-1);
    const field = input(editor.el);
    field.value = 'Нет';
    assert.equal(f.captureEscape(field, true), false);
    assert.equal(editor.isClosed, false);
    assert.equal(f.captureEscape(field), true);
    assert.equal(editor.isClosed, true);
    assert.equal(picker.isClosed, false);
    // Even if detachment subsequently emits change the draft was discarded first.
    field.fire('change');
    await ticks();
    assert.deepEqual(f.calls, []);
    assert.deepEqual(proposed(picker), [['Дополнительно','blue'],['нет','red']]);
  }
});

test('the add input stays protected until its mounted field is replaced after save', async () => {
  for (const saved of [true,false]) {
    const f = fixture();
    const el = f.root.createDiv();
    const add = el.createEl('input');
    const title = el.createEl('input');
    const closed = () => !el.contains(add);
    let redraw;
    const context = f.context();
    f.bindOptionAdd(add, context.db, {prop:context.prop}, title, () => !closed(), (...args) => {
      redraw = args;
      assert.equal(add.readOnly,true);
      el.empty();
    }, el);
    const hold = f.delay();
    add.value='New option';
    add.fire('keydown',{key:'Enter'});
    assert.equal(add.readOnly, true);
    await ticks();
    assert.equal(redraw,undefined);
    hold.settle(saved);
    await ticks();
    if (saved) {
      assert.deepEqual(redraw,[context.prop,false,true]);
      assert.equal(add.readOnly,true);
      assert.equal(el.contains(add),false);
    } else {
      assert.equal(redraw,undefined);
      assert.equal(add.readOnly,false);
      assert.equal(add.value,'New option');
    }
  }
});

test('status field page stays mounted after blur rename, including a late palette save', async () => {
  const f = fixture({type:'status'});
  let redraws = 0;
  let mounted = true;
  const editor = f.openEditor(f.context().anchor, () => { redraws++; mounted = false; },
    () => mounted ? f.context() : null);
  input(editor.el).value = 'Нет';
  input(editor.el).fire('change');
  await ticks();
  assert.equal(editor.isClosed, false);
  assert.equal(redraws, 0);
  click(row(editor.el, 'customColor'));
  assert.equal(editor.isClosed, true);
  assert.equal(redraws, 0);
  const color = f.color();
  color.pick('#42abba');
  color.close();
  await ticks();
  assert.equal(redraws, 1);
  assert.deepEqual(f.calls.map(x => x.kind), ['rename','configure']);
  assert.equal(f.state().field.options.find(o => o.name === 'Нет').color, '#42abba');
});

test('rename waits before selecting a color or removing, and an obsolete or refused editor cannot act', async () => {
  for (const menu of ['green','deleteOption']) {
    for (const reason of ['success','refused','dismissed','switched']) {
      const f = fixture({type:'status'});
      const editor = f.openEditor(f.context().anchor, () => {}, () => reason === 'switched' && switched ? null : f.context());
      let switched = false;
      const gate = f.delay();
      input(editor.el).value = 'Нет';
      input(editor.el).fire('change');
      click(row(editor.el,menu));
      assert.equal(f.calls.length, 1);
      if (reason === 'dismissed') editor.close();
      if (reason === 'switched') switched = true;
      gate.settle(reason !== 'refused');
      await ticks();
      assert.deepEqual(f.calls.map(x => x.kind), reason === 'success'
        ? ['rename', menu === 'green' ? 'configure' : 'remove'] : ['rename']);
    }
  }
});

test('the first delete from a reopened select option menu uses the confirmed name', async () => {
  const f = fixture({type:'select'});
  const parent = f.root.createDiv({cls:'buba-base-settings'});
  let header;
  const redraw = () => {
    parent.empty();
    header = parent.createDiv();
  };
  const open = () => {
    const mounted = header;
    return f.openEditor(parent.createEl('button'), redraw, () => parent.contains(mounted) ? f.context() : null);
  };
  redraw();
  const first = open();
  input(first.el).value = 'Нет';
  input(first.el).fire('keydown', {key:'Enter'});
  await ticks();
  assert.equal(first.isClosed, true);
  assert.equal(parent.isConnected, true);
  assert.equal(f.state().field.options[1].name, 'Нет');

  const second = open();
  assert.equal(input(second.el).value, 'Нет');
  click(row(second.el,'deleteOption'));
  await ticks();
  assert.deepEqual(f.calls.map(call => call.kind), ['rename','remove']);
  assert.equal(second.isClosed,true);
  assert.deepEqual(f.state().rows.one,['Дополнительно']);
  assert.deepEqual(f.state().rows.two,['Ещё']);
});

function settings(f, type = 'multi') {
  const el = f.root.createDiv();
  el.createDiv({ text:'Field settings' });
  let draws = 0, prop = f.context().prop;
  const db = {
    baseId:'main', view: { gone: () => false, valuePickerScope: () => 55 }, portableSettings:{},
    schema: key => f.context().db.schema(key),
    structureRefused: () => false, structureLocked: () => false,
    saveSchema: (...args) => f.context().db.saveSchema(...args),
  };
  const nav = { db, el, current: () => true, get prop() { return prop; }, replace() {}, back() {},
    again() { draws++; el.empty(); el.createDiv({ text:'Redrawn' }); } };
  if (type === 'group') {
    f.optionSetsRow(nav,f.state().field);
    click(row(el,'optionSets'));
  } else {
    f.defaultRow(nav,f.state().field);
    click(row(el, 'fieldDefault'));
  }
  return { el, draws: () => draws, prop: newProp => { prop = newProp; } };
}

test('group rename queues a fast one/delete click against the newly committed name', async () => {
  for (const which of ['one','delete','refused','closed']) {
    const f = fixture({ group:true });
    const ui = settings(f,'group');
    const name = input(ui.el);
    const only = row(ui.el,'optionSetOne');
    const del = find(ui.el, node => node.attrs['aria-label'] === 'deleteOptionSet')[0];
    name.value='Renamed';
    name.fire('keydown',{key:'Enter',isComposing:true});
    assert.deepEqual(f.calls,[]);
    const slow = f.delay();
    name.fire('keydown',{key:'Enter'});
    assert.equal(name.readOnly,true);
    click(which==='delete' ? del : only);
    if (which==='closed') ui.el.empty();
    slow.settle(which!=='refused');
    await ticks();
    assert.deepEqual(f.calls.map(x => x.kind), which==='refused'||which==='closed' ? ['configure'] : ['configure','configure']);
    if (which==='one') assert.deepEqual(f.state().field.optionSets,[{name:'Renamed',one:true}]);
    if (which==='delete') {
      assert.equal(f.state().field.optionSets,undefined);
      assert.equal(f.state().field.options.find(o=>o.name==='нет').set,undefined);
    }
  }
});

test('after a refused group rename, later deletion reflects the restored confirmed name', async () => {
  for (const newer of [null, 'New unsaved draft']) {
    const f = fixture({ group: true });
    const { el } = settings(f, 'group');
    const name = input(el);
    const del = find(el, node => node.attrs['aria-label'] === 'deleteOptionSet')[0];
    const pending = f.delay();
    name.value = ' Rejected ';
    name.fire('keydown', { key: 'Enter' });
    if (newer) name.value = newer;
    pending.settle(false);
    await ticks();
    assert.equal(name.value, newer ?? 'Group');
    assert.deepEqual(f.state().field.optionSets, [{ name: 'Group' }]);
    assert.equal(f.state().field.options.find(option => option.name === 'нет').set, 'Group');
    if (!newer) {
      click(del);
      await ticks();
      assert.deepEqual(f.calls.map(call => call.kind), ['configure', 'configure']);
      assert.equal(f.state().field.optionSets, undefined);
      assert.equal(f.state().field.options.find(option => option.name === 'нет').set, undefined);
    }
  }
});

test('defaults wait for success and sequenced clicks toggle the current multi default', async () => {
  const f = fixture();
  const ui = settings(f);
  const gate = f.delay();
  click(row(ui.el,'нет'));
  click(row(ui.el,'Ещё'));
  assert.equal(ui.draws(),0);
  assert.equal(f.calls.length,1);
  gate.settle(true);
  await ticks();
  assert.deepEqual(f.state().field.default,['Дополнительно','нет','Ещё']);
  assert.equal(ui.draws(),1);

  for (const type of ['select','checkbox']) {
    const refused = fixture({type});
    const view = settings(refused,type);
    const held = refused.delay();
    click(row(view.el,type==='checkbox'?'defaultChecked':'Ещё'));
    held.settle(false);
    await ticks();
    assert.equal(view.draws(),0);
    assert.equal(refused.state().field.default,undefined);
  }
});

test('edit property from a status picker and back both resolve the current cell and key', async () => {
  for (const record of [true,false]) {
    const f = fixture({ type:'status', record });
    const { db, anchor, file, prop } = f.context();
    f.openStatusPicker(db,anchor,file,prop,() => f.install({...f.state().field,prop:'note.Current'}));
    const picker=f.popovers.at(-1);
    click(row(picker.el,'editProperty'));
    assert.equal(picker.isClosed,true);
    assert.equal(f.panels.length,1);
    assert.equal(f.panels[0].db,f.context().db);
    assert.equal(f.panels[0].prop,'note.Current');
    f.install({...f.state().field,prop:'note.After'});
    f.panels[0].options.back();
    assert.notEqual(f.popovers.at(-1),picker);
    f.detach();
    const count = f.popovers.length;
    f.panels[0].options.back();
    assert.equal(f.popovers.length,count);
  }
});
