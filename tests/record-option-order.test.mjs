import assert from 'node:assert/strict';
import test from 'node:test';
import { resolve } from 'node:path';
import { build, transform } from 'esbuild';
import { createDocument, openDocument, prepareChange, readRow } from '../src/model/document.mjs';
import { getTable } from '../src/model/graph.mjs';
import { frozenBubaSource, requireFrozenBubaSource } from '../tools/buba-source.mjs';
import { readBubaStatusSource, verifyBubaStatusSources } from '../tools/buba-status-source.mjs';
import { patchPortableRowData } from '../tools/portable-row-data-hooks.mjs';
import { applyRecordOptionOrder } from '../tools/record-option-order-sources.mjs';

const model = await build({
  entryPoints: ['src/ui/record-option-order.ts'], bundle: true, write: false, format: 'esm', platform: 'node',
  plugins: [{ name: 'option-order-gestures', setup(build) {
    const stubs = {
      obsidian: 'export const setIcon = (element, icon) => { element.icon = icon; };',
      'bases.ts': 'export const t = key => key; export const strings = { en: {}, ru: {} };',
      'drag.ts': 'export const makeSortable = (element, gesture) => { element.gesture = gesture; };',
    };
    build.onResolve({ filter: /^(?:obsidian|.*\/i18n\/dict\/bases\.ts|.*\/ui\/drag\.ts)$/ }, ({ path }) =>
      ({ path: path.split('/').at(-1), namespace: 'option-order-gestures' }));
    build.onLoad({ filter: /.*/, namespace: 'option-order-gestures' }, ({ path }) => ({ contents: stubs[path] }));
  } }],
});
const { optionGrip, optionRuns, recordOptionAnchor } = await import('data:text/javascript;base64,' + Buffer.from(model.outputFiles[0].text).toString('base64'));

class Element {
  constructor({ cls, text, attr } = {}, parent = null) {
    Object.assign(this, { cls, text, attr, parent });
    this.children = [];
    this.connected = true;
    this.closing = false;
    this.inert = false;
    this.bounds = { left: 0, right: 100, top: 0, bottom: 40 };
    this.dataset = {};
    this.events = new Map();
    this.ownerDocument = parent?.ownerDocument ?? {};
    this.classList = { contains: name => this.cls?.split(" ").includes(name) ?? false };
  }
  get isConnected() { return this.connected && (this.parent?.isConnected ?? true); }
  matches(selector) {
    return selector.split(',').some(value => {
      const key = value.trim();
      if (key === '.is-closing') return this.closing;
      if (key === '[inert]') return this.inert;
      return this.classList.contains(key.slice(1));
    });
  }
  closest(selector) { return this.matches(selector) ? this : (this.parent?.closest(selector) ?? null); }
  querySelectorAll(selector) {
    return this.children.flatMap(child => [...(child.matches(selector) ? [child] : []), ...child.querySelectorAll(selector)]);
  }
  createDiv(attrs) {
    const child = new Element(attrs, this);
    this.children.push(child);
    return child;
  }
  createSpan(attrs) { return this.createDiv(attrs); }
  getBoundingClientRect() { return this.bounds; }
  get childElementCount() { return this.children.length; }
  hasClass(name) { return this.classList.contains(name); }
  empty() {
    for (const child of this.children) child.connected = false;
    this.children = [];
  }
  createEl(tag, attrs) {
    const child = this.createDiv(attrs);
    child.tag = tag;
    return child;
  }
  addEventListener(event, listener) { this.events.set(event, listener); }
}

const option = (name, set, color = 'blue') => ({ name, color, ...(set ? { set } : {}), extra: { original: name } });
const original = { id: 'stable-field', prop: 'note.priority', type: 'multi', label: 'Priority', default: ['A'],
  optionSets: [{ name: 'First', one: true }, { name: 'Second' }],
  options: [option('A', 'First'), option('Loose'), option('C', 'Second'), option('B', 'First', 'red'), option('D', 'Second')] };
const turns = () => Promise.resolve();

function fixture(opened = original, save, initialStructureLock = false) {
  const root = new Element();
  const writes = [];
  const state = { current: opened, search: '', scope: 1, gone: false, locked: initialStructureLock, changes: 0 };
  const db = {
    baseId: 'database',
    view: { valuePickerScope: () => state.scope, gone: () => state.gone },
    schema: () => state.current,
    structureLocked: () => state.locked,
    structureRefused: () => state.locked,
    saveSchema(prop, field, guard) {
      if (!guard()) return false;
      writes.push({ prop, field });
      return save ? save() : true;
    },
  };
  optionRuns(root, db, opened, opened.options, () => !state.search.trim(), (box, option, grip) => {
    const item = box.createDiv({ cls: 'buba-base-picker-row', text: option.name });
    if (grip) optionGrip(item);
  }, () => state.changes++);
  const runs = root.children.filter(item => item.cls === 'buba-base-picker-run');
  const first = runs.find(item => item.children.some(row => row.text === 'A'));
  return { root, state, db, runs, first, writes };
}

test('picker and settings share headings and move only the original objects in one option group', async () => {
  const { root, state, runs, first, writes } = fixture();
  assert.deepEqual(root.children.filter(item => item.text).map(item => item.text), ['First · optionsetone', 'Second']);
  assert.deepEqual(runs.map(run => run.children.map(item => item.text)), [['Loose'], ['A', 'B'], ['C', 'D']]);
  assert.equal(runs[0].gesture, undefined);
  assert.equal(first.children[0].children[0].icon, 'grip-vertical');
  assert.equal(first.children[0].children[0].attr['aria-label'], 'dragToMove');
  assert.equal(first.gesture.canDrag(), true);
  assert.equal(first.gesture.acceptDrop({ clientX: 10, clientY: 21 }), true);
  assert.equal(first.gesture.acceptDrop({ clientX: 10, clientY: 70 }), false);
  first.gesture.onDrop(0, 1);
  await turns();
  assert.equal(writes.length, 1);
  const [call] = writes;
  assert.equal(call.prop, original.prop);
  assert.deepEqual(call.field, { ...original, options: [original.options[3], original.options[1], original.options[2], original.options[0], original.options[4]] });
  assert.equal(call.field.options[0], original.options[3]);
  assert.equal(call.field.options[2], original.options[2]);
  assert.equal(call.field.optionSets, original.optionSets);
  assert.deepEqual(original.options.map(option => option.name), ['A', 'Loose', 'C', 'B', 'D']);
  assert.equal(state.changes, 1);
});

test('select is one run, and people keep their directory ordering', () => {
  const single = fixture({ ...original, type: 'select', options: [option('A'), option('B')] });
  assert.equal(single.runs.length, 1);
  assert.equal(single.first.gesture.canDrag(), true);
  single.first.gesture.onDrop(1, 0);
  assert.deepEqual(single.writes[0].field.options.map(option => option.name), ['B', 'A']);
  const people = fixture({ ...original, people: true });
  assert.equal(people.runs.length, 1);
  assert.equal(people.first.gesture, undefined);
  assert.deepEqual(people.writes, []);
});

test('structure and field locks hide the option handles while keeping the selectable labels visible', () => {
  for (const input of [fixture(original, undefined, true), fixture({ ...original, locked: true })]) {
    assert.deepEqual(input.first.children.map(row => row.text), ['A', 'B']);
    assert.equal(input.first.gesture, undefined);
    assert.equal(input.first.children.some(row => row.children.length > 0), false);
  }
});

test('blocks search, unmounted or covered panels, view changes and stale run indices', () => {
  const invalidate = [
    ({ state }) => { state.search = 'Priority'; },
    ({ root }) => { root.connected = false; },
    ({ root }) => { root.closing = true; },
    ({ root }) => { root.inert = true; },
    ({ db }) => { db.baseId = 'different-base'; },
    ({ state }) => { state.scope++; },
    ({ state }) => { state.gone = true; },
    ({ state }) => { state.locked = true; },
    ({ state }) => { state.current = { ...original, id: 'different-field' }; },
    ({ state }) => { state.current = { ...original, type: 'select' }; },
    ({ state }) => { state.current = { ...original, people: true }; },
    ({ state }) => { state.current = { ...original, options: original.options.filter(value => value.name !== 'B') }; },
    ({ state }) => { state.current = { ...original, options: original.options.map(value => value.name === 'B' ? { ...value, set: 'Second' } : value) }; },
    ({ state }) => { state.current = { ...original, options: original.options.toReversed() }; },
  ];
  for (const change of invalidate) {
    const input = fixture();
    change(input);
    assert.equal(input.first.gesture.canDrag(), false);
    input.first.gesture.onDrop(0, 1);
    assert.deepEqual(input.writes, []);
  }
  for (const [from, to] of [[0, 0], [0, 2], [-1, 0], [0.5, 1]]) {
    const input = fixture();
    input.first.gesture.onDrop(from, to);
    assert.deepEqual(input.writes, []);
  }
});

test('redraw waits for the portable save and ignores a refused save or a closed picker', async () => {
  for (const [success, closed, expected] of [[true, false, 1], [false, false, 0], [true, true, 0]]) {
    let finish;
    const { root, state, first } = fixture(original, () => new Promise(resolve => { finish = resolve; }));
    first.gesture.onDrop(0, 1);
    assert.equal(state.changes, 0);
    root.closing = closed;
    finish(success);
    await turns();
    assert.equal(state.changes, expected);
  }
});

test('the frozen source and pinned status patch check still pass before the page-only option overlay', async () => {
  assert.equal(resolve(await requireFrozenBubaSource()), resolve(frozenBubaSource));
  await verifyBubaStatusSources(frozenBubaSource);
  const before = await readBubaStatusSource(frozenBubaSource, 'src/platform/bases/ui/cells.ts');
  const after = applyRecordOptionOrder('cells.ts', patchPortableRowData('cells.ts', before));
  assert.match(after, /const recordOrder = db\.portable\?\.recordOptionPicker/);
  assert.match(after, /if \(recordOrder && !people\)/);
  assert.match(after, /sortablePeople\(/);
  assert.match(after, /chooseStatusDefault\(/);
  const settings = await readBubaStatusSource(frozenBubaSource, 'src/platform/bases/ui/menus.ts');
  assert.match(applyRecordOptionOrder('menus.ts', settings), /if \(db\.portableSettings\?\.recordOptionOrder\)/);
  assert.equal(await readBubaStatusSource(frozenBubaSource, 'src/platform/bases/ui/cells.ts'), before);
});

function pageCell(page, kind) {
  const cell = page.createDiv({ cls: kind });
  cell.dataset.prop = original.id;
  return cell;
}

test('record and leading-value pickers follow the same stamped field after redraw, never an embedded row', () => {
  for (const kind of ['buba-base-page-value', 'buba-base-page-hvalue']) {
    const page = new Element({ cls: 'buba-base-page' });
    page.dataset = { rowPath: 'portable/record.md', mode: 'center' };
    const cell = pageCell(page, kind);
    const pill = cell.createSpan({ cls: 'buba-pinned-individual' });
    const locate = recordOptionAnchor(pill, page.ownerDocument, page.dataset.rowPath, original.id);
    assert.equal(locate(), cell);
    cell.connected = false;
    const replacement = pageCell(page, kind);
    const embedded = page.createDiv({ cls: 'buba-base' });
    const childCell = pageCell(embedded, kind);
    assert.equal(locate(), replacement);
    assert.equal(recordOptionAnchor(childCell, page.ownerDocument, page.dataset.rowPath, original.id), null);
    assert.equal(recordOptionAnchor(replacement, {}, page.dataset.rowPath, original.id), null);
    page.dataset.mode = 'side';
    assert.equal(locate(), null);
    page.dataset.mode = 'center';
    page.dataset.rowPath = 'other/record.md';
    assert.equal(locate(), null);
  }
});

test('the real portable operation saves only option ordering across reopening, including option IDs and group rules', async () => {
  let bytes = Buffer.from(createDocument('Record option order', 'option-order', 'en'));
  const reopen = async () => {
    const captured = bytes;
    const io = { size: () => captured.length, read: (start, length) => captured.subarray(start, start + length) };
    return { io, state: await openDocument(io) };
  };
  const commit = async request => {
    const { io, state } = await reopen();
    const change = await prepareChange(io, state, {
      ...request, operationId: crypto.randomUUID(), documentId: state.doc.id, expectedHead: state.doc.head,
    });
    bytes = Buffer.concat([bytes, change.bytes]);
  };
  const field = { ...original, options: original.options.map(({ extra, ...option }, index) => ({ ...option, id: `choice-${index}`, ...extra })) };
  await commit({ op: 'field.add', field });
  await commit({ op: 'row.add', rowId: 'first-row', title: 'First row', values: { [field.id]: ['A', 'D'] } });
  await commit({ op: 'row.add', rowId: 'second-row', title: 'Second row', values: { [field.id]: ['B', 'Loose', 'C'] } });
  const before = await reopen();
  const originalTable = getTable(before.state.doc, 'main');
  const savedField = originalTable.fields.find(item => item.id === field.id);
  const rows = await Promise.all(['first-row', 'second-row'].map(id => readRow(before.io, before.state, id)));
  const { first, writes } = fixture(savedField);
  first.gesture.onDrop(0, 1);
  assert.equal(writes.length, 1);
  await commit({ op: 'field.configure', fieldId: field.id, settings: { options: writes[0].field.options } });
  const after = await reopen();
  const updated = getTable(after.state.doc, 'main');
  assert.deepEqual(updated.fields, originalTable.fields.map(item => item.id === field.id
    ? { ...item, options: [savedField.options[3], savedField.options[1], savedField.options[2], savedField.options[0], savedField.options[4]] }
    : item));
  assert.deepEqual(await Promise.all(['first-row', 'second-row'].map(id => readRow(after.io, after.state, id))), rows);
  assert.deepEqual(updated.views, originalTable.views);
});


test('the built-in leading-value picker starts sortable and reopens on the new projection after saving', async () => {
  const before = await readBubaStatusSource(frozenBubaSource, 'src/platform/bases/ui/cells.ts');
  const source = applyRecordOptionOrder('cells.ts', patchPortableRowData('cells.ts', before));
  const start = source.indexOf('export function openSelectPicker(');
  const end = source.indexOf('/** Both status menus', start);
  assert.ok(start >= 0 && end > start);
  const unit = await transform(source.slice(start, end).replace('export function', 'function'), { loader: 'ts' });
  const popovers = [];
  class Popover {
    constructor() {
      this.el = new Element();
      popovers.push(this);
    }
    cover() {}
    close() {
      this.isClosed = true;
      this.el.connected = false;
      this.onClose?.();
    }
  }
  const noop = () => {};
  const host = {
    captureValueAnchor: () => () => null,
    textValues: () => [],
    PickerSelection: class { values = []; },
    Popover, t: key => key, optionRuns, optionLabel: (parent, _field, label) => { parent.text = label; },
    setIcon: (element, icon) => { element.icon = icon; },
    optionActions: noop, showTruncatedMenuText: noop, optionToCreate: () => false, editPropertyRow: noop, focusSearch: noop,
    pickerKeys: () => Object.assign(noop, { searchState: input => ({ query: input.value }) }),
  };
  const open = new Function(...Object.keys(host), `${unit.code}\nreturn openSelectPicker;`)(...Object.values(host));
  const page = new Element({ cls: 'buba-base-page' });
  page.dataset = { rowPath: 'portable/record.md', mode: 'center' };
  const cell = pageCell(page, 'buba-base-page-hvalue');
  const anchor = cell.createSpan({ cls: 'buba-pinned-individual' });
  const openAnchor = recordOptionAnchor(anchor, page.ownerDocument, page.dataset.rowPath, original.id);
  assert.ok(openAnchor);
  const file = {}, field = { ...original, type: 'select', options: [option('A'), option('B')] };
  let live;
  const writes = [];
  const projection = config => ({
    baseId: 'database', view: { valuePickerScope: () => 7 }, app: {}, schema: () => config, raw: () => null,
    personKind: () => 'person', structureLocked: () => false, structureRefused: () => false,
    portable: { recordOptionPicker: () => ({ current: () => ({ anchor: openAnchor(), file, prop: field.prop, db: live }) }) },
    saveSchema(prop, next, guard) {
      assert.equal(guard(), true);
      writes.push({ prop, next });
      live = projection(next);
      return Promise.resolve(true);
    },
  });
  live = projection(field);
  open(live, anchor, file, field.prop, noop);
  const [first] = popovers;
  const [run] = first.el.querySelectorAll('.buba-base-picker-run');
  assert.equal(run.gesture.canDrag(), true);
  assert.deepEqual(run.children.map(item => item.text), ['A', 'B']);
  run.gesture.onDrop(0, 1);
  await turns();
  assert.equal(writes.length, 1);
  assert.equal(first.isClosed, true);
  const [, next] = popovers;
  assert.ok(next);
  assert.deepEqual(next.el.querySelectorAll('.buba-base-picker-run')[0].children.map(item => item.text), ['B', 'A']);
  const [input] = next.el.querySelectorAll('.buba-base-picker-input');
  input.value = 'A';
  input.events.get('input')();
  const [filtered] = next.el.querySelectorAll('.buba-base-picker-run');
  assert.deepEqual(filtered.children.map(item => item.text), ['A']);
  assert.equal(filtered.gesture, undefined);
});
