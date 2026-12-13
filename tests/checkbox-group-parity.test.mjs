import assert from 'node:assert/strict';
import test from 'node:test';
import { compileFunction } from 'node:vm';
import { build } from 'esbuild';

const modules = {
  obsidian: 'export const Platform = {}, Notice = class {}, Scope = class { register() {} };',
  'rows-layout.ts': '' +
    'export class RowsLayout { scroller = { addEventListener() {} }; setData(groups) { this.groups = groups; } destroy() {} }' +
    'export const TITLE_COLUMN_MIN = 0, carryTitle = () => "", dropCarry = () => null;',
  'board-layout.ts': 'export class BoardLayout { scroller = { addEventListener() {} }; setData(data) { this.data = data; } destroy() {} }',
  'row-select.ts': 'export class RowsController { attachSelection() {} sync() {} destroy() {} } export const viewGrouping = () => null;',
  'cell-nav.ts': 'export class CellNav { attach() {} }',
  'selection.ts': 'export class RowSelection {}',
  'scroll-axis.ts': 'export const baseViewport = element => element;',
  'created-row.ts': 'export const scrollBox = element => element;',
  'row-actions-menu.ts': 'export const rowActionsMenu = () => null;',
  'drag.ts': 'export const sameGroup = () => false;',
  'cells.ts': 'export const editValue = () => {}, optionLabel = () => {}, pill = () => {}, showDate = () => "";',
  'status-cell.ts': 'export const priorityMark = () => {}, statusMark = () => {};',
  'status.ts': 'export const groupLabel = () => "", parsePriority = () => null, priorityLabel = () => "", statusLook = () => "", statusOption = () => null;',
  'row-creation.ts': 'export const initialRowTitle = () => "";',
  'bases.ts': 'export const t = key => ({checked:"Отмечено",unchecked:"Не отмечено"})[key] ?? key;',
  'fields.ts': 'export const newerField = () => false, TITLE_PROP = "note.title";',
  'order.ts': 'export const phoneListPropertyOrder = order => order;',
  'subitems.ts': 'export const arrange = () => [];',
  'values.ts': 'export const formatMaybeNumber = String, formatNumber = String;',
  'mobile-toolbar.ts': 'export const openMobileSelectionActions = () => {};',
  'keyboard.ts': 'export const keepFieldAboveKeyboard = () => null;',
  'table-keyboard.ts': 'export const watchPhoneTableKeyboard = () => null;',
  'portable-buba-toolbar.ts': 'export const mountEmptyBoard = () => {};',
  'portable-buba-drag.mjs': 'export const sortedPortableDrop = () => null;',
};
const bundle = await build({
  entryPoints: ['src/ui/portable-buba-layout.mjs'], bundle: true, write: false, format: 'cjs', platform: 'node',
  plugins: [{ name: 'synthetic-layout-surfaces', setup(build) {
    build.onResolve({ filter: /^(?:obsidian|.*vendor\/buba-obsidian\/.*|\.\/portable-buba-(?:toolbar\.ts|drag\.mjs))$/ },
      ({ path }) => ({ path: path.split('/').at(-1), namespace: 'synthetic-layout' }));
    build.onLoad({ filter: /.*/, namespace: 'synthetic-layout' }, ({ path }) => ({ contents: modules[path] }));
  } }],
});
const output = { exports: {} };
compileFunction(bundle.outputFiles[0].text, ['module'], { filename: 'checkbox-group-fixture.cjs' })(output);
const { mountReleasedLayout } = output.exports;

const checkbox = { id: 'approved', prop: 'note.approved', type: 'checkbox' };
const select = { id: 'state', prop: 'note.state', type: 'select', label: 'State', options: [{ name: 'Open', color: 'blue' }] };
const rows = [
  { id: 'checked', values: { approved: true, state: 'Open' } },
  { id: 'unchecked', values: { approved: false, state: 'Open' } },
  { id: 'unset', values: { state: 'Open' } },
];

function mount(type, label, lanes) {
  const field = { ...checkbox, label };
  const table = { id: 'main', fields: [field, select] };
  const view = { type, columns: [field.id, select.id], group: lanes ? select.id : field.id,
    ...(lanes && { subgroup: field.id }), groupPrefs: { [field.id]: { order: ['true', 'false'], collapsed: ['false'] } } };
  const root = { dataset: {}, toggleClass() {}, addEventListener() {}, ownerDocument: { defaultView: {
    ResizeObserver: class { observe() {} disconnect() {} }, requestAnimationFrame: () => 1, cancelAnimationFrame() {},
  } } };
  const displayNames = [];
  const projection = {
    props: { propFor: id => table.fields.find(item => item.id === id)?.prop,
      schema: prop => table.fields.find(item => item.prop === prop) },
    rowFor: file => file.row,
    entryOf: row => ({ file: { path: row.id, row } }),
    db: { optionColor: () => 'blue', rowIcons: () => false,
      displayName(prop) {
        displayNames.push(prop);
        return table.fields.find(item => item.prop === prop).label;
      } },
  };
  const mounted = mountReleasedLayout(root, projection, {
    app: {}, table, view, rows, state: { doc: { head: 'synthetic', revision: 1 } }, value: (row, id) => row.values[id],
  });
  const groups = type !== 'board' ? mounted.layout.groups : lanes ? mounted.layout.data.lanes : mounted.layout.data.columns;
  const headers = groups.map(group => {
    const spans = [];
    group.label({ createSpan: props => spans.push(props) });
    return { key: group.key, rows: group.entries.map(({ file }) => file.path), count: group.entries.length,
      collapsed: group.collapsed, values: group.values, spans };
  });
  mounted.destroy();
  assert.deepEqual(displayNames, [field.prop, field.prop]);
  return headers;
}

function groupHeader(key, label) {
  const checked = key === 'true';
  return { key, rows: checked ? ['checked'] : ['unchecked', 'unset'], count: checked ? 1 : 2,
    collapsed: !checked, values: { [checkbox.prop]: checked },
    spans: [
      { cls: checked ? 'buba-square-check is-checked' : 'buba-square-check',
        attr: { role: 'img', 'aria-label': checked ? 'Отмечено' : 'Не отмечено' } },
      { text: label },
    ] };
}

test('checkbox groups show the current property name in table, list, board columns and board lanes', () => {
  for (const [type, lanes] of [['table', false], ['list', false], ['board', false], ['board', true]]) {
    for (const name of ['Оплачено', 'Согласовано']) {
      assert.deepEqual(mount(type, name, lanes), ['true', 'false'].map(key => groupHeader(key, name)),
        type + (lanes ? ' lanes' : '') + ' after naming the field ' + name);
    }
  }
});
