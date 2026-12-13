/* Buba Obsidian (MIT), option-order.ts at 90d5703bcc54f56485a985e0b75e0186093f78d8, adapted to portable saves. */
import { setIcon } from 'obsidian';
import type { FieldSchema, SelectOption } from '../../vendor/buba-obsidian/src/core/bases/fields.ts';
import { optionsBySet, reorderedRun } from '../../vendor/buba-obsidian/src/core/bases/labels.ts';
import { moveItem } from '../../vendor/buba-obsidian/src/core/bases/order.ts';
import { t } from '../../vendor/buba-obsidian/src/core/i18n/dict/bases.ts';
import type { Db } from '../../vendor/buba-obsidian/src/platform/bases/ui/db.ts';
import { makeSortable } from '../../vendor/buba-obsidian/src/platform/bases/ui/drag.ts';

type OptionDb = Pick<Db, 'baseId' | 'view' | 'schema' | 'structureLocked' | 'structureRefused'> & {
  saveSchema(prop: string, field: FieldSchema, guard: () => boolean): void | boolean | Promise<boolean>;
};

const pageRoot = '.buba-base, .buba-base-page';
const valueCell = '.buba-base-page-value, .buba-base-page-hvalue';

/** Follow the same value when a successful portable save redraws the record. */
export function recordOptionAnchor(anchor: HTMLElement, document: Document, rowPath: string, fieldId: string) {
  const page = anchor.closest<HTMLElement>(pageRoot);
  const cell = anchor.closest<HTMLElement>(valueCell);
  if (!anchor.isConnected || anchor.ownerDocument !== document || !page?.classList.contains('buba-base-page') ||
      page.dataset.rowPath !== rowPath || !cell || cell.dataset.prop !== fieldId) return null;
  const mode = page.dataset.mode;
  const selector = cell.classList.contains('buba-base-page-hvalue') ? '.buba-base-page-hvalue' : '.buba-base-page-value';
  const same = (candidate: HTMLElement) => candidate.isConnected && candidate.dataset.prop === fieldId &&
    candidate.closest(pageRoot) === page;
  return () => {
    if (!page.isConnected || page.ownerDocument !== document || page.dataset.rowPath !== rowPath || page.dataset.mode !== mode)
      return null;
    if (same(cell)) return cell;
    const matches = [...page.querySelectorAll<HTMLElement>(selector)].filter(same);
    return matches.length === 1 ? matches[0] : null;
  };
}

export function optionGrip(row: HTMLElement): void {
  setIcon(row.createSpan({ cls: 'buba-base-drag', attr: { 'aria-label': t('dragToMove') } }), 'grip-vertical');
}

function openList(list: HTMLElement): boolean {
  return list.isConnected && !list.closest('.is-closing, [inert]');
}

function runs(field: FieldSchema, options: SelectOption[]) {
  return field.type === 'multi' && !field.people ? optionsBySet(field, options) : [{ set: null, options }];
}

export function optionRuns(
  parent: HTMLElement,
  db: OptionDb,
  opened: FieldSchema,
  options: SelectOption[],
  canSort: () => boolean,
  render: (box: HTMLElement, option: SelectOption, grip: boolean) => void,
  changed: () => void,
): void {
  const supported = opened.type === 'select' || opened.type === 'multi';
  const base = db.baseId;
  const view = db.view;
  const scope = view.valuePickerScope?.();
  for (const run of runs(opened, options)) {
    if (!run.options.length) continue;
    if (run.set)
      parent.createDiv({
        cls: 'buba-base-pop-section',
        text: run.set.one ? `${run.set.name} · ${t('optionSetOne').toLowerCase()}` : run.set.name,
      });
    const box = parent.createDiv({ cls: 'buba-base-picker-run' });
    const names = run.options.map(option => option.name);
    const sortable = supported && !opened.people && !opened.locked && !db.structureLocked() &&
      names.length > 1 && new Set(names).size === names.length && canSort();
    for (const option of run.options) render(box, option, sortable);
    if (!sortable) continue;

    // The indices belong to this exact field, panel and visible run.
    const current = () => {
      if (!openList(box) || !canSort() || db.baseId !== base || db.view !== view || view.gone?.() ||
          view.valuePickerScope?.() !== scope || db.structureLocked()) return null;
      const now = db.schema(opened.prop);
      if (now.id !== opened.id || now.type !== opened.type || now.people || now.locked || !now.options) return null;
      const live = runs(now, now.options).find(item => item.set?.name === run.set?.name);
      if (!live || live.options.length !== names.length || live.options.some((item, index) => item.name !== names[index])) return null;
      return now;
    };
    makeSortable(box, {
      item: '.buba-base-picker-row',
      handle: '.buba-base-drag',
      canDrag: () => current() !== null,
      acceptDrop: ({ clientX, clientY }) => {
        const { left, right, top, bottom } = box.getBoundingClientRect();
        return clientX >= left && clientX <= right && clientY >= top && clientY <= bottom;
      },
      onDrop: (from, to) => {
        if (!Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to < 0 ||
            from >= names.length || to >= names.length || from === to) return;
        const now = current();
        if (!now || db.structureRefused()) return;
        const next = reorderedRun(now.options!, moveItem(names, from, to));
        const saved = db.saveSchema(now.prop, { ...now, options: next }, () => current() !== null);
        void Promise.resolve(saved).then(ok => {
          if (ok !== false && openList(parent)) changed();
        });
      },
    });
  }
}
