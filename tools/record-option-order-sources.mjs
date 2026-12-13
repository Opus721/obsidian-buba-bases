// Apply only to the portable record picker/settings, after the pinned 600e1940 status sources.
const optionOrder = '../../../../../../src/ui/record-option-order.ts';

function replace(source, before, after) {
  const at = source.indexOf(before);
  if (at < 0 || source.includes(before, at + before.length)) throw Error('Buba record option source changed: ' + before);
  return source.slice(0, at) + after + source.slice(at + before.length);
}

export function applyRecordOptionOrder(name, source) {
  const change = (before, after) => { source = replace(source, before, after); };
  if (name === 'cells.ts') {
    const drag = "import { makeSortable } from './drag.ts';";
    change(drag, `${drag}\nimport { optionRuns } from '${optionOrder}';`);
    change("  const opened = db.schema(prop);\n  const multi = opened.type === 'multi';",
      `  const opened = db.schema(prop);
  const recordOrder = db.portable?.recordOptionPicker?.(anchor, file, prop);
  const multi = opened.type === 'multi';`);
    const oldRuns = "    const runs = multi && !people ? optionsBySet(field, found) : [{ set: null, options: found }];";
    change(oldRuns, `    if (recordOrder && !people) {
      optionRuns(list, db, opened, found, () =>
        !input.value.trim() && !pop.isClosed && recordOrder.current()?.db === db,
        (box, option, grip) => optionRow(option, box, grip), () => {
          if (pop.isClosed) return;
          const search = keys.searchState(input);
          pop.close();
          reopenRecord(search);
        });
      renderCreate();
      keys();
      return;
    }
${oldRuns}`);
    const edit = `  editPropertyRow(
    db,
    pop,
    anchor,
    prop,
    (next) => openSelectPicker(db, next, file, prop, done, keys.searchState(input), currentAnchor),
    currentAnchor,
  );`;
    change(edit, `  const reopenRecord = (search: PickerSearchState) => {
    const next = recordOrder?.current();
    if (next) openSelectPicker(next.db, next.anchor, next.file, next.prop, done, search);
  };
  if (recordOrder) editPropertyRow(db, pop, anchor, prop,
    () => reopenRecord(keys.searchState(input)), () => recordOrder.current()?.anchor ?? null);
  else ${edit.trimStart()}`);
    // renderList runs before the footer is drawn, but its drop callback uses this declaration later.
  }
  if (name === 'field-panel.ts') {
    const guard = "  if (db.view.gone?.()) return opts.rollupValueClosed?.();";
    change(guard, `${guard}
  if (db.portable?.openRecordOptionProperty?.(anchor, prop, opts)) return;`);
  }
  if (name === 'menus.ts') {
    const sets = "import { optionSetsRow } from './option-sets.ts';";
    change(sets, `${sets}\nimport { optionGrip, optionRuns } from '${optionOrder}';`);
    const old = `    for (const o of s.options ?? []) {
      const row = list.createDiv({ cls: 'buba-base-picker-row buba-base-option-control' });
      optionLabel(row, s, o.name, o.color);
      optionActions(row, o.name, (button) => openOptionEditor(db, button, prop, o, again));
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        row.querySelector<HTMLElement>('.buba-base-menu-action')?.click();
      });
    }`;
    change(old, `    const drawOption = (box: HTMLElement, o: NonNullable<FieldSchema['options']>[number], grip = false) => {
      const row = box.createDiv({ cls: 'buba-base-picker-row buba-base-option-control' });
      if (grip) optionGrip(row);
      optionLabel(row, s, o.name, o.color);
      optionActions(row, o.name, (button) => openOptionEditor(db, button, prop, o, again));
      row.addEventListener('click', (e) => {
        e.stopPropagation();
        row.querySelector<HTMLElement>('.buba-base-menu-action')?.click();
      });
    };
    if (db.portableSettings?.recordOptionOrder)
      optionRuns(list, db, s, s.options ?? [], () => sameField() && el.contains(header), drawOption, again);
    else
      for (const o of s.options ?? []) drawOption(list, o);`);
  }
  return source;
}
