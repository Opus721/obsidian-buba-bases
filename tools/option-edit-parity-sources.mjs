// Buba Obsidian 1.7.6 (11d2f73cd, MIT), adapted to the portable projection's save lifecycle.
function checkedChange(source, before, after, name) {
  const at = source.indexOf(before);
  if (at < 0 || source.includes(before, at + before.length))
    throw Error('Buba option editor source changed: ' + name + ' ' + before.slice(0, 100));
  return source.slice(0, at) + after + source.slice(at + before.length);
}

const optionEditor = String.raw`
type OptionEditTarget = { db: Db; prop: string; anchor?: HTMLElement };

/** Menu of an option: rename, color, delete. */
export function openOptionEditor(
  db: Db,
  anchor: HTMLElement,
  prop: string,
  o: Readonly<SelectOption>,
  changed: () => void,
  target: () => OptionEditTarget | null = () => ({ db, prop }),
  track?: (write: Promise<unknown>) => void,
): void {
  const base = db.baseId;
  const scope = db.view?.valuePickerScope?.();
  const initial = db.schema(prop);
  if (!initial.id || initial.people || initial.locked || db.structureRefused() ||
      !initial.options?.some((option) => option.name === o.name)) return;
  const pop = new Popover(db.app, anchor, 'buba-base-menu buba-base-option-editor', 248);
  popHeader(pop.el, t('option'), () => pop.close());
  const name = pop.el.createEl('input', { cls: 'buba-base-picker-input', value: o.name });
  focusSearch(name, o.name);

  let currentName = o.name;
  let renaming: Promise<boolean> | null = null;
  let saving = false;
  let cancelled = false;
  let paletteOpen = false;
  let needsRedraw = false;
  const currentField = () => {
    const live = target();
    if (!live || live.db.baseId !== base || live.db.view?.gone?.() ||
        live.db.view?.valuePickerScope?.() !== scope || live.db.structureLocked()) return null;
    const schema = live.db.schema(live.prop);
    return schema.id === initial.id && schema.type === initial.type && !schema.people && !schema.locked
      ? { ...live, schema } : null;
  };
  const currentOption = () => {
    const field = currentField();
    const option = field?.schema.options?.find((entry) => entry.name === currentName);
    return field && option ? { ...field, option } : null;
  };
  const redraw = () => {
    // A field settings page replaces its whole contents. Keep the editor's parent
    // in place until its edit and any palette close. A value picker redraws in place.
    if (!needsRedraw || (!track && (!pop.isClosed || paletteOpen || saving || renaming))) return;
    needsRedraw = false;
    if (currentField()) changed();
  };
  const didSave = () => { needsRedraw = true; redraw(); };
  const failed = (error: unknown) => {
    console.error('Buba: option edit failed', error);
    new Notice(t('saveFailed'));
    return false;
  };
  function commitName(): boolean {
    const next = name.value.trim();
    if (renaming || next === currentName) return true;
    if (saving || !next) return false;
    const live = currentOption();
    if (!live || live.db.structureRefused()) return false;
    const existing = statusOption(live.schema.options, next);
    if (existing && existing !== live.option && (live.db.portable || live.db.portableSettings || existing.name !== next)) {
      new Notice(t('optionNameTaken', { name: existing.name }));
      return false;
    }
    name.readOnly = true;
    const write = async () => live.db.portable && !live.db.portableSettings
      ? live.db.portable.renameOption(live.prop, currentName, next)
      : renameOption(live.db, live.prop, currentName, next);
    renaming = write().catch(failed).then((ok) => {
      renaming = null;
      if (ok) currentName = next;
      name.readOnly = false;
      if (ok) {
        name.value = currentName;
        didSave();
      }
      return ok;
    });
    track?.(renaming);
    return true;
  }
  const afterRename = (action: () => void) => {
    if (pop.isClosed || saving || !commitName()) return;
    const run = () => { if (!pop.isClosed && !saving && currentOption()) action(); };
    if (renaming) void renaming.then((ok) => { if (ok) run(); });
    else run();
  };
  name.addEventListener('change', () => {
    if (!pop.isClosed) commitName();
  });
  name.addEventListener('keydown', (event) => {
    if (event.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.key === 'Escape') pop.cancelDraft?.();
    else afterRename(() => pop.close());
  });
  pop.cancelDraft = () => {
    cancelled = true;
    name.value = currentName;
    pop.close();
  };
  // A dismiss can detach the input before it emits change.
  pop.onClose = () => { if (!cancelled) commitName(); redraw(); };

  const saveAction = (write: () => void | boolean | Promise<boolean>, close = true) => {
    if (saving) return;
    saving = true;
    const commit = async () => write();
    const settled = commit().catch(failed).then((ok) => {
      if (ok === false) return;
      if (close && !pop.isClosed) pop.close();
      didSave();
    }).finally(() => { saving = false; redraw(); });
    track?.(settled);
    return settled;
  };
  const saveCurrent = (mut: (option: SelectOption) => SelectOption, close = true) => {
    const live = currentOption();
    if (!live || live.db.structureRefused()) return;
    const next = mut(live.option);
    if (next === live.option) {
      if (close && !pop.isClosed) pop.close();
      return;
    }
    return saveAction(() => live.db.saveSchema(live.prop, {
      ...live.schema,
      options: live.schema.options?.map((option) => (option === live.option ? next : option)),
    }), close);
  };
  const save = (mut: (option: SelectOption) => SelectOption) => afterRename(() => saveCurrent(mut));
  const deleteRow = () =>
    menuRow(pop.el, { icon: 'trash-2', label: t('deleteOption'), danger: true }, () =>
      afterRename(() => {
        const live = currentOption();
        if (!live || live.db.structureRefused()) return;
        saveAction(() => live.db.portable && !live.db.portableSettings
          ? live.db.portable.removeOption(live.prop, currentName)
          : deleteOption(live.db, live.prop, currentName));
      }),
    );
`.trimStart();

function patchPickerSelection(change) {
  change('  readonly #read?: () => string[];', String.raw`  readonly #read?: () => string[] | undefined;
  readonly #beforeChange?: () => Promise<unknown> | undefined;
  #readRevision = 0;`);
  change('    read?: () => string[],', String.raw`    read?: () => string[] | undefined,
    beforeChange?: () => Promise<unknown> | undefined,`);
  change('    this.#read = read;', '    this.#read = read;\n    this.#beforeChange = beforeChange;');
  change(String.raw`  change(edit: (current: string[]) => string[]): Promise<boolean> {
    const update = this.#pending.then(async () => {
      const observed = this.#read?.();
      if (observed && JSON.stringify(observed) !== this.#lastRead) {
        this.values = observed;
        this.#lastRead = JSON.stringify(observed);
      }
      const next = edit(this.values);`, String.raw`  /** Shape changes can refresh an open picker without issuing a row write. */
  refresh(): boolean {
    if (!this.#read) return true;
    const observed = this.#read();
    if (!observed) return false;
    const stamp = JSON.stringify(observed);
    if (stamp !== this.#lastRead) {
      this.values = observed;
      this.#lastRead = stamp;
      this.#readRevision++;
    }
    return true;
  }

  change(edit: (current: string[]) => string[] | undefined): Promise<boolean> {
    const update = this.#pending.then(async () => {
      await this.#beforeChange?.();
      if (!this.refresh()) return false;
      const next = edit(this.values);
      if (!next) return false;`);
  change(String.raw`        const saved = await this.#write(next, edit);
        if (!saved) return false;
        this.values = saved;
        if (this.#read) this.#lastRead = JSON.stringify(this.#read());`, String.raw`        const revision = this.#readRevision;
        const saved = await this.#write(next, (current) => edit(current) ?? current);
        if (!saved || !this.refresh()) return false;
        if (revision === this.#readRevision) this.values = saved;`);
}

function patchCells(change, section) {
  change(String.raw`function addOption(db: Db, prop: string, name: string): boolean {`,
    String.raw`function addOption(db: Db, prop: string, name: string): boolean | Promise<boolean> {`);
  change(String.raw`  db.saveSchema(prop, { ...field, options: [...options, { name, color: nextColor(options, name) }] });
  return true;`, String.raw`  const saved = db.saveSchema(prop, { ...field, options: [...options, { name, color: nextColor(options, name) }] });
  return db.portableSettings || db.portable ? Promise.resolve(saved).then((ok) => ok !== false) : true;`);
  change(String.raw`  const read = () => textValues(db.raw(file, prop));
  const selection = new PickerSelection(
    read(),
    (values, edit) => db.writePickerValues(file, prop, opened, values, edit),
    read,
  );
  const pop = new Popover(db.app, anchor, 'buba-base-picker', 280);
  pop.onClose = done;`, String.raw`  const pop = new Popover(db.app, anchor, 'buba-base-picker', 280);
  pop.onClose = done;
  const binding = recordOrder ?? db.portable?.tableOptionPicker?.(anchor, file, prop);
  const origin = { db, file, prop };
  const base = db.baseId;
  const scope = db.view?.valuePickerScope?.();
  const resolvePicker = () => {
    const live = binding ? binding.current() : origin;
    if (!live || live.db.baseId !== base || live.db.view?.gone?.() ||
        live.db.view?.valuePickerScope?.() !== scope) return null;
    const field = live.db.schema(live.prop);
    return field.id === opened.id && field.type === opened.type && !!field.people === !!opened.people ? live : null;
  };
  const current = () => pop.isClosed ? null : resolvePicker();
  const bind = () => {
    const live = current();
    if (!live) return false;
    ({ db, file, prop } = live);
    return true;
  };
  let optionWrite: Promise<unknown> | undefined;
  const track = (write: Promise<unknown>) => {
    optionWrite = write;
    const clear = () => { if (optionWrite === write) optionWrite = undefined; };
    void write.then(clear, clear);
  };
  const read = () => {
    const live = current();
    return live ? textValues(live.db.raw(live.file, live.prop)) : undefined;
  };
  const selection = new PickerSelection(
    read() ?? [],
    (values, edit) => {
      const live = current();
      if (!live) return Promise.resolve(undefined);
      const next = binding ? edit(textValues(live.db.raw(live.file, live.prop))) : values;
      return live.db.writePickerValues(live.file, live.prop, opened, next, edit);
    },
    read,
    () => optionWrite,
  );`);
  change('  const renderChosen = () => {\n    chosen.empty();',
    '  const renderChosen = () => {\n    if (!bind() || !selection.refresh()) return;\n    chosen.empty();');
  // Scope this occurrence to the option picker. Other menus in cells.ts use their own lifecycle.
  section('export function openSelectPicker(', '/** Menu of an option:', (source) =>
    checkedChange(source, '  const renderList = () => {\n    list.empty();',
      '  const renderList = () => {\n    if (!bind() || !selection.refresh()) return;\n    list.empty();', 'select picker'));
  change(String.raw`        openOptionEditor(db, button, prop, o, () => {
          renderChosen();
          renderList();
        }),`, String.raw`        openOptionEditor(db, button, prop, o, () => {
          if (!selection.refresh()) return;
          renderChosen();
          renderList();
        }, current, track),`);
  change(String.raw`        if (multi) {
          if (!(await selection.change((values) => pickValue(db.schema(prop), values, o.name)))) return;
          input.value = '';
        } else {
          if (!(await selection.change((values) => (values.includes(o.name) ? [] : [o.name])))) return;
          pop.close();
          return;
        }
        renderChosen();`, String.raw`        const saved = await selection.change((values) => {
          const live = current();
          if (!live) return;
          const field = live.db.schema(live.prop);
          if (!people && !field.options?.some((option) => option.name === o.name)) return;
          return multi ? pickValue(field, values, o.name) : values.includes(o.name) ? [] : [o.name];
        });
        if (!saved || pop.isClosed) return;
        if (!multi) return pop.close();
        input.value = '';
        renderChosen();`);
  change('        if (db.portable) {\n          void db.portable.addOption(file, prop, typed)',
    '        if (!bind()) return;\n        if (db.portable) {\n          void db.portable.addOption(file, prop, typed)');
  change('        if (!addOption(db, prop, typed)) return;',
    '        if (addOption(db, prop, typed) === false) return;');
  change(String.raw`  if (recordOrder) editPropertyRow(db, pop, anchor, prop,
    () => reopenRecord(keys.searchState(input)), () => recordOrder.current()?.anchor ?? null);`, String.raw`  if (binding) editPropertyRow(db, pop, anchor, prop,
    () => {
      const next = binding.current();
      if (next) openSelectPicker(next.db, next.anchor, next.file, next.prop, done, keys.searchState(input));
    }, () => binding.current()?.anchor ?? null, binding.current);`);

  section('/** Menu of an option:', '  // A status option belongs to a group;', () => optionEditor);
  change(String.raw`          chooseStatusDefault(db, initial, currentName);
          pop.close();
          changed();`, String.raw`          const live = currentOption();
          if (live) saveAction(() => chooseStatusDefault(live.db, live.schema, currentName));`);
  change('          return next;\n        });\n        pop.close();', '          return next;\n        });');
  change(String.raw`      const state = currentOption();
      if (!state || (set && !state.schema.optionSets?.some((s) => s.name === set))) return;
      db.saveSchema(prop, movedToSet(state.schema, currentName, set));
      changed();
      pop.close();`, String.raw`      const live = currentOption();
      if (!live || (set && !live.schema.optionSets?.some((s) => s.name === set))) return;
      saveAction(() => live.db.saveSchema(live.prop, movedToSet(live.schema, currentName, set)));`);
  change("      save((option) => (option.color === c ? option : { ...option, color: c }));\n      pop.close();",
    "      save((option) => (option.color === c ? option : { ...option, color: c }));");
  change("      openBaseColorPicker(db.app, anchor, t('color'), state.option.color, (value) => {",
    "      paletteOpen = true;\n      let paletteSave = Promise.resolve();\n" +
    "      openBaseColorPicker(state.db.app, anchor.isConnected ? anchor : state.anchor ?? anchor, t('color'), state.option.color, (value) => {");
  change(String.raw`        save((option) =>
          option.color === color || (value !== null && optionColorCss(option.color) === value)
            ? option
            : { ...option, color },
        );
      });`, String.raw`        paletteSave = paletteSave.then(() => saveCurrent((option) =>
          option.color === color || (value !== null && optionColorCss(option.color) === value)
            ? option
            : { ...option, color },
          false,
        ));
      }, () => {
        void paletteSave.finally(() => { paletteOpen = false; redraw(); });
      });`);
}

function patchStatusPicker(change) {
  change(String.raw`  editPropertyRow(
    db,
    pop,
    anchor,
    prop,
    (next) => openStatusPicker(db, next, file, prop, done, keys.searchState(input), currentAnchor),
    currentAnchor,
  );`, String.raw`  const binding = db.portable?.recordOptionPicker?.(anchor, file, prop) ??
    db.portable?.tableOptionPicker?.(anchor, file, prop);
  if (binding) editPropertyRow(db, pop, anchor, prop, () => {
    const next = binding.current();
    if (next) openStatusPicker(next.db, next.anchor, next.file, next.prop, done, keys.searchState(input));
  }, () => binding.current()?.anchor ?? null, binding.current);
  else editPropertyRow(
    db,
    pop,
    anchor,
    prop,
    (next) => openStatusPicker(db, next, file, prop, done, keys.searchState(input), currentAnchor),
    currentAnchor,
  );`);
}

function patchOptionPopover(change) {
  change(String.raw`export function focusSearch(input: HTMLElement): void {
  if (Platform.isPhone) return;
  window.setTimeout(() => input.focus({ preventScroll: true }), 30);
}`, String.raw`export function focusSearch(input: HTMLElement, originalName?: string): void {
  if (Platform.isPhone && originalName === undefined) return;
  const doc = input.ownerDocument;
  const win = doc.defaultView ?? window;
  const opener = doc.activeElement;
  const name = originalName === undefined ? null : input as HTMLInputElement;
  win.setTimeout(() => {
    if (input.ownerDocument !== doc || !doc.hasFocus() || !input.isConnected ||
        input.closest('[hidden], [inert], [aria-hidden="true"], .is-closing') ||
        !input.getClientRects().length || win.getComputedStyle(input).visibility === 'hidden') return;
    const top = [...stack].reverse().find((pop) => !pop.isClosed && pop.el.ownerDocument === doc);
    if (top && !top.el.contains(input)) return;
    const active = doc.activeElement;
    if (active === input || (active && active !== doc.body && active !== doc.documentElement &&
        (active !== opener || active.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])')))) return;
    if (name && (name.readOnly || name.value !== originalName)) return;
    input.focus({ preventScroll: true });
    if (name && doc.activeElement === name && name.value === originalName) name.select();
  }, 30);
}`);
  change("  if (e.key !== 'Escape') return;",
    "  if (e.key !== 'Escape' || (e.isComposing && top.el.hasClass('buba-base-option-editor'))) return;");
  change("      if (composingInPhoneMetadata(event)) return;",
    "      if (composingInPhoneMetadata(event) || (event?.isComposing && this.el.hasClass('buba-base-option-editor'))) return;");
  change('  top.escape();', '  top.escape(e);');
  change('      this.escape();', '      this.escape(event);');
  change(String.raw`  escape(): void {
    if (this.cancelDraft && !Platform.isPhone) this.cancelDraft();
    else this.close();
  }`, String.raw`  escape(event?: KeyboardEvent): void {
    // The document capture and Obsidian scope run before the input can receive Escape.
    if (this.el.hasClass('buba-base-option-editor')) {
      if (!event?.isComposing) this.cancelDraft?.();
      return;
    }
    if (this.cancelDraft && !Platform.isPhone) this.cancelDraft();
    else this.close();
  }`);
}

function patchPropertyPickerFooter(change) {
  change("  currentAnchor: () => HTMLElement | null = () => (anchor.isConnected ? anchor : null),",
    "  currentAnchor: () => HTMLElement | null = () => (anchor.isConnected ? anchor : null),\n" +
    "  currentTarget?: () => { db: Db; anchor: HTMLElement; prop: string } | null,");
  change(String.raw`    const at = pop.el.getBoundingClientRect();
    pop.close();
    const current = currentAnchor();
    if (!current) return;
    openPropertyPanel(db, current, prop, {`, String.raw`    if (pop.isClosed || (currentTarget && !currentTarget())) return;
    const at = pop.el.getBoundingClientRect();
    pop.close();
    const live = currentTarget?.();
    const current = currentTarget ? live?.anchor : currentAnchor();
    if (!current) return;
    openPropertyPanel(live?.db ?? db, current, live?.prop ?? prop, {`);
  change("          const target = currentAnchor();", "          const target = currentTarget ? currentTarget()?.anchor : currentAnchor();");
}

function patchFieldMenu(change) {
  change("let refocusAddOption = false;\n\n", "");
  change("  current = fieldViewContext(host),\n): void {", "  current = fieldViewContext(host),\n  focusOption = false,\n): void {");
  change("  const draw = (field = prop, transition = false) => {",
    "  const draw = (field = prop, transition = false, refocusOption = false) => {");
  change("    fieldPage(host, el, field, back, close, replace, false, current);",
    "    fieldPage(host, el, field, back, close, replace, false, current, refocusOption);");
  change(String.raw`    if (refocusAddOption) {
      refocusAddOption = false;
      window.setTimeout(() => add.focus(), 30);
    }`, String.raw`    if (focusOption) window.setTimeout(() => {
      if (fieldPageCurrent() && !el.inert && el.contains(add)) add.focus();
    }, 30);`);
  change(String.raw`  const s = db.schema(prop);
  const sameField = () => current() && db.schema(prop).id === s.id && db.schema(prop).type === s.type;
  const nav: FieldNav = {
    db,
    el,
    prop,`, String.raw`  const s = { ...db.schema(prop) };
  const sameField = () => current() && db.schema(prop).id === s.id && db.schema(prop).type === s.type;
  const fieldPageCurrent = () => sameField() && el.isConnected && el.contains(header) && !panel.hasClass('is-closing');
  const nav: FieldNav = {
    db,
    el,
    get prop() { return prop; },
    current: sameField,`);
  change("  const drawIfRenamed = () => { if (el.contains(header)) again(); };\n", "");
  change(String.raw`    if (db.portableSettings) { void db.portableSettings.rename(prop, name.value, s.id).then(drawIfRenamed); return; }
    if (!sameField() || db.structureRefused()) return close();
    prop = db.renameProp(prop, name.value);`, String.raw`    if (!fieldPageCurrent() || db.structureRefused() || name.readOnly) return;
    if (db.portableSettings) {
      name.readOnly = true;
      void db.portableSettings.rename(prop, name.value, s.id).then((ok) => {
        name.readOnly = false;
        if (ok && fieldPageCurrent()) again();
      });
      return;
    }
    prop = db.renameProp(prop, name.value);
    s.prop = prop;`);
  change("  name.addEventListener('keydown', (e) => {\n    if (e.key === 'Enter') name.blur();",
    "  name.addEventListener('keydown', (e) => {\n    if (e.key === 'Enter' && !e.isComposing) name.blur();");
  change("      optionActions(row, o.name, (button) => openOptionEditor(db, button, prop, o, again));",
    "      optionActions(row, o.name, (button) => {\n        if (fieldPageCurrent()) openOptionEditor(db, button, nav.prop, o,\n          () => { if (fieldPageCurrent()) again(); }, () => fieldPageCurrent() ? { db, prop: nav.prop } : null);\n      });");
  change(String.raw`    add.addEventListener('keydown', (e) => {
      const value = add.value.trim();
      if (e.key !== 'Enter' || !value) return;
      if (!addOption(db, prop, value)) return;
      refocusAddOption = true;
      again();
    });`, String.raw`    let adding = false;
    add.addEventListener('keydown', (e) => {
      const value = add.value.trim();
      if (e.key !== 'Enter' || e.isComposing || !value || adding || name.readOnly || !fieldPageCurrent()) return;
      e.preventDefault();
      e.stopPropagation();
      adding = true;
      add.readOnly = true;
      void Promise.resolve(addOption(db, nav.prop, value)).then((saved) => {
        // The commit has settled. Replace only this mounted field immediately so
        // the old input cannot accept a new draft shortly before being detached.
        if (saved && fieldPageCurrent()) draw(nav.prop, false, true);
      }).finally(() => {
        if (fieldPageCurrent() && el.contains(add)) {
          adding = false;
          add.readOnly = false;
        }
      });
    });`);
}

function patchFieldExtra(change, section) {
  change('/** A row with an on/off switch', String.raw`/** Apply consecutive gestures to committed settings before replacing the page. */
export function optionSaveQueue(current: () => boolean, redraw: (focus: boolean) => void) {
  let pending: Promise<boolean> | null = null;
  let changed = false;
  let refocus = false;
  return (write: () => Promise<boolean>, focus = false) => {
    const previous = pending;
    const apply = async () => {
      if ((previous && !(await previous)) || !current() || !(await write())) return false;
      changed = true;
      refocus = focus;
      return true;
    };
    const run = apply().catch(() => {
      new Notice(t('saveFailed'));
      return false;
    });
    pending = run;
    void run.then(() => {
      if (pending !== run) return;
      pending = null;
      if (changed && current()) redraw(refocus);
      changed = refocus = false;
    });
    return run;
  };
}

/** A row with an on/off switch`);
  change('  prop: string;\n  /** Back to the field panel. */', '  prop: string;\n  current?: () => boolean;\n  /** Back to the field panel. */');
  section('export function statusRows(', 'export function defaultRow(', (source) => {
    let text = source.replace('const { db, el, prop } = nav;', 'const { db, el } = nav;');
    const apply = (before, after) => { text = checkedChange(text, before, after, 'statusRows'); };
    apply("  const list = el.createDiv({ cls: 'buba-base-status-list' });", String.raw`  const list = el.createDiv({ cls: 'buba-base-status-list' });
  const scope = db.view?.valuePickerScope?.();
  const mounted = () => list.isConnected && el.contains(list) && nav.current?.() !== false &&
    !db.view?.gone?.() && db.view?.valuePickerScope?.() === scope;
  const current = () => {
    if (!mounted() || db.structureLocked()) return null;
    const field = db.schema(nav.prop);
    return field.id === s.id && field.type === 'status' && !field.locked ? field : null;
  };
  const redraw = () => { if (mounted()) nav.again(); };
  const save = (next: FieldSchema) => {
    const saved = db.saveSchema(nav.prop, next);
    if (db.portableSettings || db.portable) void Promise.resolve(saved).then((ok) => { if (ok !== false) redraw(); });
    else redraw();
  };`);
    apply('      optionActions(row, o.name, (button) => openOptionEditor(db, button, prop, o, nav.again));',
      '      optionActions(row, o.name, (button) => {\n        if (current()) openOptionEditor(db, button, nav.prop, o, redraw,\n          () => current() ? { db, prop: nav.prop } : null);\n      });');
    apply('      if (db.structureRefused()) return;\n      const items: StatusItem[]',
      "      const field = current();\n      if (!field?.options || field.options.length !== options.length ||\n          field.options.some((o, i) => o.name !== options[i].name || groupOf(o) !== groupOf(options[i]))) return;\n      const items: StatusItem[]");
    apply(String.raw`      const field = db.schema(prop);
      db.saveSchema(prop, {
        ...field,
        options: regroupStatus(field.options ?? [], moveItem(items, from, to)),
      });
      nav.again();`, String.raw`      save({ ...field, options: regroupStatus(field.options, moveItem(items, from, to)) });`);
    apply(String.raw`      if (e.key !== 'Enter' || !name || db.structureRefused()) return;
      const field = db.schema(prop);
      if (field.id !== s.id || field.type !== 'status') return;`, String.raw`      if (e.key !== 'Enter' || !name || !slot.contains(input)) return;
      const field = current();
      if (!field) return;`);
    apply(String.raw`      const saved = db.saveSchema(prop, { ...field, options: [...opts, next] });
      if (db.portableSettings || db.portable) {
        void Promise.resolve(saved).then((ok) => { if (ok !== false) nav.again(); });
      } else nav.again();`, String.raw`      save({ ...field, options: [...opts, next] });`);
    apply("      subPage(nav, t('statusDefault'), (page) => {",
      "      subPage(nav, t('statusDefault'), (page) => {\n        const pageHeader = page.firstElementChild;");
    apply(String.raw`            const saved = chooseStatusDefault(db, s, o.name);
            if (db.portableSettings || db.portable) {
              void Promise.resolve(saved).then((ok) => { if (ok !== false) nav.again(); });
            } else nav.again();`, String.raw`            if (!page.isConnected || page.firstElementChild !== pageHeader || nav.current?.() === false || db.view?.gone?.()) return;
            const field = db.schema(nav.prop);
            if (field.id !== s.id || field.type !== 'status') return;
            const saved = chooseStatusDefault(db, field, o.name);
            const refresh = () => { if (page.isConnected && page.firstElementChild === pageHeader && nav.current?.() !== false) nav.again(); };
            if (db.portableSettings || db.portable) void Promise.resolve(saved).then((ok) => { if (ok !== false) refresh(); });
            else refresh();`);
    apply(String.raw`      const next = { ...db.schema(prop) };
      if (l.id === 'checkbox') next.display = 'checkbox';
      else delete next.display;
      db.saveSchema(prop, next);
      nav.again();`, String.raw`      const field = current();
      if (!field) return;
      const next = { ...field };
      if (l.id === 'checkbox') next.display = 'checkbox';
      else delete next.display;
      save(next);`);
    return text;
  });
  section('export function defaultRow(', '/** "Label beside the mark":', (source) => {
    let text = source;
    const apply = (before, after) => { text = checkedChange(text, before, after, 'defaultRow'); };
    apply('  const { db, prop } = nav;', '  const { db } = nav;');
    apply(String.raw`  const save = (value: string | string[] | null) => {
    const next = { ...db.schema(prop) };
    if (value === null || (Array.isArray(value) && !value.length)) delete next.default;
    else next.default = value;
    db.saveSchema(prop, next);
  };`, String.raw`  const fieldPage = nav.el.firstElementChild;
  const fieldCurrent = () => {
    if (nav.current?.() === false || db.view?.gone?.() || db.structureLocked()) return null;
    const field = db.schema(nav.prop);
    return field.id === s.id && field.type === s.type && !field.locked && !!field.people === !!s.people ? field : null;
  };`);
    apply(String.raw`    () =>
      subPage(nav, t('fieldDefault'), (page) => {
        const pick = (value: string | string[] | null) => {
          save(value);
          nav.again();
        };`, String.raw`    () => {
      if (!nav.el.isConnected || nav.el.firstElementChild !== fieldPage || !fieldCurrent()) return;
      subPage(nav, t('fieldDefault'), (page) => {
        const header = page.firstElementChild;
        const mounted = () => page.isConnected && page.firstElementChild === header &&
          !page.closest('.is-closing') && !!fieldCurrent();
        const enqueue = optionSaveQueue(mounted, () => nav.again());
        const pick = (value: string | string[] | null | ((field: FieldSchema) => string | string[] | undefined)) => {
          enqueue(async () => {
            const field = fieldCurrent();
            if (!field) return false;
            const selected = typeof value === 'function' ? value(field) : value;
            if (selected === undefined) return false;
            const next = { ...field };
            if (selected === null || (Array.isArray(selected) && !selected.length)) delete next.default;
            else next.default = selected;
            return (await db.saveSchema(nav.prop, next)) !== false;
          });
        };`);
    apply(String.raw`        const choose = (name: string, on: boolean) =>
          // A multi-select takes several: a click adds or takes away one.
          pick(s.type === 'select' ? name : on ? list.filter((x) => x !== name) : [...list, name]);`, String.raw`        const choose = (name: string) => pick((field) => {
          const live = Array.isArray(field.default) ? field.default : field.default ? [field.default] : [];
          if (!live.includes(name) && !(people ? db.store?.people?.list() : field.options)?.some((o) => o.name === name))
            return;
          if (field.type === 'select') return name;
          return live.includes(name) ? live.filter((value) => value !== name) : [...live, name];
        });`);
    apply('() => choose(o.name, on)', '() => choose(o.name)');
    apply('() => choose(name, true)', '() => choose(name)');
    apply(String.raw`      }),
  );
  //`, String.raw`      });
    },
  );
  //`);
    return text;
  });
  change(String.raw`  const { db, el, prop } = nav;
  toggle(el, t('showLabel'), 'type', !!s.showLabel, (on) => {
    const next = { ...db.schema(prop) };
    if (on) next.showLabel = true;
    else delete next.showLabel;
    db.saveSchema(prop, next);
    nav.again();`, String.raw`  const { db, el } = nav;
  const page = el.firstElementChild;
  toggle(el, t('showLabel'), 'type', !!s.showLabel, (on) => {
    if (!el.isConnected || el.firstElementChild !== page || nav.current?.() === false || db.structureLocked()) return;
    const field = db.schema(nav.prop);
    if (field.id !== s.id || field.type !== s.type || field.locked) return;
    const next = { ...field };
    if (on) next.showLabel = true;
    else delete next.showLabel;
    const saved = db.saveSchema(nav.prop, next);
    const redraw = () => { if (el.firstElementChild === page && nav.current?.() !== false) nav.again(); };
    if (db.portableSettings || db.portable) void Promise.resolve(saved).then((ok) => { if (ok !== false) redraw(); });
    else redraw();`);
}

function patchOptionSets(change, section) {
  change("import type { FieldNav } from './field-extra.ts';", "import { optionSaveQueue, type FieldNav } from './field-extra.ts';");
  change("  const count = s.optionSets?.length ?? 0;",
    "  const page = nav.el.firstElementChild;\n  const count = s.optionSets?.length ?? 0;");
  change("    () => optionSetsPage(nav),", String.raw`    () => {
      if (nav.el.isConnected && nav.el.firstElementChild === page && nav.current?.() !== false) optionSetsPage(nav);
    },`);
  section('function optionSetsPage(', null, (source) => {
    let text=source;
    const apply=(before,after)=>{text=checkedChange(text,before,after,'optionSetsPage');};
    apply(String.raw`  const { db, el, prop } = nav;
  const again = (focus = false) => optionSetsPage(nav, focus);
  const save = (next: FieldSchema | null, taken?: string) => {
    if (!next) {
      if (taken) new Notice(t('optionSetTaken', { name: taken }));
      return again();
    }
    db.saveSchema(prop, next);
    if (db.portableSettings) void db.portableSettings.settled().then(() => again());
    else again();
  };
  el.empty();
  popHeader(el, t('optionSets'), nav.back);
  const s = db.schema(prop);`, String.raw`  const { db, el } = nav;
  const s = db.schema(nav.prop);
  const base = db.baseId;
  const scope = db.view?.valuePickerScope?.();
  el.empty();
  popHeader(el, t('optionSets'), nav.back);
  const page = el.firstElementChild;
  const mounted = () => el.isConnected && el.firstElementChild === page && nav.current?.() !== false &&
    db.baseId === base && !db.view?.gone?.() && db.view?.valuePickerScope?.() === scope &&
    !el.closest('.is-closing');
  const enqueue = optionSaveQueue(mounted, (focus) => optionSetsPage(nav, focus));
  const inputs: HTMLInputElement[] = [];
  let writes = 0;
  const save = (edit: (field: FieldSchema) => FieldSchema | null, taken?: string, focus = false, committed?: () => void) => {
    if (!mounted()) return Promise.resolve(false);
    writes++;
    for (const input of inputs) input.readOnly = true;
    return enqueue(async () => {
      if (db.structureRefused()) return false;
      const now = db.schema(nav.prop);
      if (now.id !== s.id || now.type !== s.type || now.people || now.locked) return false;
      const next = edit(now);
      if (!next) {
        if (taken) new Notice(t('optionSetTaken', { name: taken }));
        return false;
      }
      if ((await db.saveSchema(nav.prop, next)) === false) return false;
      committed?.();
      return true;
    }, focus).finally(() => {
      if (--writes === 0) for (const input of inputs) input.readOnly = false;
    });
  };`);
    apply("    name.addEventListener('change', () => {", String.raw`    inputs.push(name);
    let currentName = set.name;
    let draft = currentName;
    name.addEventListener('keydown', (event) => {
      if (event.isComposing || (event.key !== 'Enter' && event.key !== 'Escape')) return;
      event.preventDefault();
      event.stopPropagation();
      if (event.key === 'Escape') name.value = currentName;
      name.blur();
    });
    name.addEventListener('change', () => {`);
    apply(String.raw`      if (next === set.name) return;
      save(renamedSet(db.schema(prop), set.name, next), next || undefined);`, String.raw`      if (next === draft) return;
      draft = next;
      const submitted = name.value;
      void save((field) => field.optionSets?.some((item) => item.name === currentName) ? renamedSet(field, currentName, next) : null,
        next || undefined, false, () => { currentName = next; }).then((saved) => {
        if (draft !== next) return;
        draft = currentName;
        if (!saved && mounted() && name.value === submitted) name.value = currentName;
      });
`);
    apply('      save(removedSet(db.schema(prop), set.name));',
      '      save((field) => field.optionSets?.some((item) => item.name === currentName) ? removedSet(field, currentName) : null);');
    apply('      save(setOne(db.schema(prop), set.name, !set.one)),',
      '      save((field) => field.optionSets?.some((item) => item.name === currentName && !!item.one === !!set.one) ? setOne(field, currentName, !set.one) : null),');
    apply(String.raw`    if (e.key !== 'Enter' || !value) return;
    const next = addedSet(db.schema(prop), value);
    if (!next) return void new Notice(t('optionSetTaken', { name: value }));
    db.saveSchema(prop, next);
    if (db.portableSettings) void db.portableSettings.settled().then(() => again(true));
    else again(true);`, String.raw`    if (e.key !== 'Enter' || e.isComposing || !value) return;
    e.preventDefault();
    e.stopPropagation();
    save((field) => addedSet(field, value), value, true);`);
    apply("  add.addEventListener('keydown', (e) => {", "  inputs.push(add);\n  add.addEventListener('keydown', (e) => {");
    apply('  if (focusNew) window.setTimeout(() => add.focus(), 30);',
      '  if (focusNew) window.setTimeout(() => { if (mounted()) add.focus(); }, 30);');
    return text;
  });
}

export function applyOptionEditParity(name, source) {
  const change = (before, after) => { source = checkedChange(source, before, after, name); };
  const section = (first, last, transform) => {
    const start = source.indexOf(first);
    const end = last ? source.indexOf(last, start + first.length) : source.length;
    if (start < 0 || end < 0 || source.includes(first, start + first.length))
      throw Error('Buba option editor section changed: ' + name + ' ' + first);
    source = source.slice(0, start) + transform(source.slice(start, end)) + source.slice(end);
  };
  if (name === 'picker-selection.ts') patchPickerSelection(change);
  if (name === 'cells.ts') patchCells(change, section);
  if (name === 'status-cell.ts') patchStatusPicker(change);
  if (name === 'field-panel.ts') patchPropertyPickerFooter(change);
  if (name === 'popover.ts') patchOptionPopover(change);
  if (name === 'menus.ts') patchFieldMenu(change);
  if (name === 'field-extra.ts') patchFieldExtra(change, section);
  if (name === 'option-sets.ts') patchOptionSets(change, section);
  return source;
}
