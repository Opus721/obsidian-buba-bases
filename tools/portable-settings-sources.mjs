import {frozenBubaSource} from './buba-source.mjs';
import {readBubaStatusSource} from './buba-status-source.mjs';
import {applyRecordOptionOrder} from './record-option-order-sources.mjs';
import {applyOptionEditParity} from './option-edit-parity-sources.mjs';
import path from 'node:path';

// Leave the frozen release intact. Splice its persistence entry points where they cross the file boundary.
function substitute(source, from, to, filename) {
  if (!source.includes(from)) throw Error('Buba 1.7 settings source changed: ' + filename + ' ' + from.slice(0, 80));
  return source.replace(from, to);
}

export function portableSettingsSources(release=frozenBubaSource) {
  return {
    name: 'portable-buba-settings',
    setup(build) {
      build.onLoad({filter: /[\\/](?:menus|filter-panel|mass-edit|field-panel|field-delete|field-extra|people-directory|person-rename|option-sets|csv-import|popover)\.ts$/}, async ({path: filename}) => {
        const file=path.relative(release,filename).replaceAll('\\','/');
        if (!file.startsWith('src/platform/bases/ui/')) return;
        let source = await readBubaStatusSource(release,file);
        const change = (from, to) => { source = substitute(source, from, to, filename); };
        const before = (needle, code) => change(needle, code + needle);
        const name = path.basename(filename);
        if (name === 'menus.ts') {
          change("type SettingsPage = 'sort' | 'fields';", "type SettingsPage = 'sort' | 'fields' | 'group';");
          change("else propsPage();\n  } else main();", "else if (start === 'group') groupPage('group');\n    else propsPage();\n  } else main();");
          change("const openedView = host.currentViewName();", "const viewKey = () => host.portableViewKey?.() ?? host.currentViewName();\n  const openedView = viewKey();");
          while (source.includes('openedView !== host.currentViewName()')) change('openedView !== host.currentViewName()', 'openedView !== viewKey()');
          while (source.includes('openedView === host.currentViewName()')) change('openedView === host.currentViewName()', 'openedView === viewKey()');
          change("const offHistory = bindHistoryKeys(pop.scope, undefined, historyOf(db.store));", "const offHistory = db.portableSettings?.bindHistoryKeys(pop.scope) ?? bindHistoryKeys(pop.scope, undefined, historyOf(db.store));");
          change("    window.setTimeout(() => {\n      if (!pop.isClosed && owner === pop.el.firstElementChild) show();\n    }, 80);", "    const refresh = () => { if (!pop.isClosed && owner === pop.el.firstElementChild) show(); };\n    if (db.portableSettings) void db.portableSettings.settled().then(refresh);\n    else window.setTimeout(refresh, 80);");
          change("    window.setTimeout(() => {\n      if (el.isConnected && !el.inert && page === el.firstElementChild) draw(prop, page !== header);\n    }, 60);", "    const refresh = () => { if (el.isConnected && !el.inert && page === el.firstElementChild) draw(prop, page !== header); };\n    if (db.portableSettings) void db.portableSettings.settled().then(refresh);\n    else window.setTimeout(refresh, 60);");
          before("    // «Created», «Last edited» (G22): a field over", "    if (db.portableSettings) {\n      const restart = () => { newPropertyPage(db, el, opts); el.querySelector('input').value = typed; };\n      db.portableSettings.beginCreate(type, typed, show, el, () => { made = false; }, (prop) => opts.made(prop)(), restart);\n      return;\n    }\n");
          change("    for (const type of group.types)\n      menuRow", "    for (const type of group.types)\n      if (!db.portableSettings || db.portableSettings.canCreate(type)) menuRow");
          before("      const service = milestonesFor(db);",
            `      for (const type of ['formula', 'file'] as const)
        if (db.portableSettings?.canCreate(type))
          menuRow(types, { icon: menuTypeIcon(type), label: menuTypeLabel(type) }, () => make(type));
`);
          change("      if (!db.subitemsField())", "      if ((!db.portableSettings || db.portableSettings.canSetSubitems) && !db.subitemsField())");
          change("      else\n        menuRow(\n          body,\n          {\n            icon: 'list-tree',\n            label: t('subItems'),", "      else if (!db.portableSettings || db.subitemsField())\n        menuRow(\n          body,\n          {\n            icon: 'list-tree',\n            label: t('subItems'),");
          change("      toggleRow(body, { icon: 'smile', label: t('rowIcons') }", "      if (!db.portableSettings || db.portableSettings.showRowIcons) toggleRow(body, { icon: 'smile', label: t('rowIcons') }");
          change("  if (db.structureLocked()) {\n    const row = el.createDiv({ cls: 'buba-base-field-name' });", "  if (db.structureLocked() || db.portableSettings?.fieldReadOnly(prop)) {\n    const row = el.createDiv({ cls: 'buba-base-field-name' });");
          before("  if (s.type === 'number' || s.type === 'formula') {",
            `  if (s.type === 'formula' && db.portableSettings?.formulaPage)
    menuRow(el, { icon: 'sigma', label: t('typeFormula'), arrow: true },
      () => db.portableSettings.formulaPage(el, prop, backToProperty, close));
`);
          before("    if (!sameField() || db.structureRefused()) return close();", "    if (db.portableSettings) { void db.portableSettings.rename(prop, name.value, s.id).then(drawIfRenamed); return; }\n");
          before("  const isNote = prop.startsWith('note.')", "  const drawIfRenamed = () => { if (el.contains(header)) again(); };\n");
          change("        (each) => each !== 'mark' && each !== 'uid',", "        (each) => each !== 'mark' && each !== 'uid' && (!db.portableSettings || db.portableSettings.canConvert(prop, each)),");
          before("        const reverse = db.reverseOf(cur);", "        if (db.portableSettings) {\n          void db.portableSettings.retarget(prop, b.id).then(() => { if (el.contains(head)) again(); });\n          return;\n        }\n");
          change("        await setLetters(db.store, db.baseId, letters);", "        if (db.portableSettings) { if (!(await db.portableSettings.setUidPrefix(prop, letters))) return; }\n        else await setLetters(db.store, db.baseId, letters);");
          change("  const made = db.createProp();\n  if (!made) return;", "  if (db.portableSettings) {\n    void db.portableSettings.insert(prop, side).then((made) => { if (made) host.editFieldLater(made); });\n    return;\n  }\n  const made = db.createProp();\n  if (!made) return;");
          change("            if (own) host.setGroupBy(prop, id === 'desc' ? 'DESC' : 'ASC');", "            if (own && db.portableSettings) next.desc = id === 'desc';\n            else if (own) host.setGroupBy(prop, id === 'desc' ? 'DESC' : 'ASC');");
          before("          host.setSort(next);\n          if (!next.length && !host.getSort().length) onSortRemoved?.();",
            `          if (db.portableSettings) {
            void Promise.resolve(host.setSort(next)).then((saved) => {
              if (saved === false || openedView !== viewKey()) return;
              if (!next.length && !host.getSort().length) onSortRemoved?.();
              if (!pop.isClosed) again();
            }).catch((error) => new Notice(error.message));
            return;
          }
`);
        }
        if (name === 'filter-panel.ts') {
          change("  app: App;\n  properties():", "  app: App;\n  baseScope?: boolean;\n  openNative?(): void;\n  describeRaw?(data: unknown): string | undefined;\n  properties():");
          change("  if (native)\n    segmented<FilterScope>(", "  if (native || host.baseScope)\n    segmented<FilterScope>(");
          change("    if (native) {\n      const button = foot.createEl", "    if (native || host.openNative) {\n      const button = foot.createEl");
          change("        window.setTimeout(() => native.open(), 60);", "        window.setTimeout(() => host.openNative ? host.openNative() : native?.open(), 60);");
          change("text: rawText(n.data)", "text: host.describeRaw?.(n.data) ?? rawText(n.data)");
          change("    const finish = (ok: boolean) => {", "    const finish = (ok: boolean) => {\n      body.inert = false;\n      foot.inert = false;");
          change("    else\n      void saved.then(finish,", "    else {\n      body.inert = true;\n      foot.inert = true;\n      void saved.then(finish,");
          change("        finish(false);\n      });\n  };", "        finish(false);\n      });\n    }\n  };");
          change("relations(field: FieldSchema): { path: string; title: string; icon?: unknown }[] | null;", "relations(field: FieldSchema): RelationChoices | Promise<RelationChoices>;");
          before("export interface FilterEditorHost {", "type RelationChoices = { path: string; title: string; icon?: unknown }[] | null;\n");
          before("    const render = () => {\n      list.empty();", "    let relationChoices: RelationChoices | undefined;\n    let loadingRelations = false;\n");
          change("        const rows = host.relations(field);", "        const rows = relationChoices === undefined ? host.relations(field) : relationChoices;\n        if (rows instanceof Promise) {\n          list.setAttr('aria-busy', 'true');\n          if (!loadingRelations) {\n            loadingRelations = true;\n            void rows.then((choices) => { relationChoices = choices; }, (error) => {\n              relationChoices = null;\n              new Notice(error.message);\n            }).then(() => {\n              list.removeAttribute('aria-busy');\n              if (!m.isClosed) render();\n            });\n          }\n          return;\n        }");
        }
        if (name === 'mass-edit.ts') {
          change("  const key = noteKey(prop);\n  if (!key || from === to)", "  if (db.portableSettings) return db.portableSettings.renameOption(prop, from, to);\n  const key = noteKey(prop);\n  if (!key || from === to)");
          change("export function deleteOption(db: Db, prop: string, name: string, requireComplete = false): Promise<boolean> {", "export function deleteOption(db: Db, prop: string, name: string, requireComplete = false): Promise<boolean> {\n  if (db.portableSettings) return db.portableSettings.removeOption(prop, name);");
          before("  const key = noteKey(prop);\n  if (!key) return Promise.resolve(false);\n  const before = fieldNow", "  if (db.portableSettings) return db.portableSettings.convert(prop, type, options, settings.people);\n");
          before("  if (db.structureRefused()) return false;\n  const cur = fieldNow(db, prop);\n  if (menuType(cur) === type) return false;", "  if (db.portableSettings) return db.portableSettings.retype(prop, type);\n");
          change("export function canDuplicateProperty(db: Db, prop: string): boolean {", "export function canDuplicateProperty(db: Db, prop: string): boolean {\n  if (db.portableSettings) return db.portableSettings.canDuplicate(prop);");
          change("export async function duplicateProperty(db: Db, prop: string): Promise<boolean> {", "export async function duplicateProperty(db: Db, prop: string): Promise<boolean> {\n  if (db.portableSettings) return db.portableSettings.duplicate(prop);");
          change("export async function stampInstead(db: Db, prop: string, type: StampType): Promise<string | null> {", "export async function stampInstead(db: Db, prop: string, type: StampType): Promise<string | null> {\n  if (db.portableSettings) return null;");
          change("export async function deleteProperty(db: Db, prop: string): Promise<boolean> {", "export async function deleteProperty(db: Db, prop: string): Promise<boolean> {\n  if (db.portableSettings) return db.portableSettings.remove(prop);");
          for (const outcome of ['renameOption(prop, from, to)','removeOption(prop, name)','convert(prop, type, options, settings.people)','retype(prop, type)','duplicate(prop)','remove(prop)'])
            before("  if (db.portableSettings) return db.portableSettings." + outcome, "  if (db.portable && !db.portableSettings) return " + (outcome.startsWith('renameOption')||outcome.startsWith('removeOption')||outcome.startsWith('convert') ? "Promise.resolve(false)" : "false") + ";\n");
        }
        if (name === 'field-delete.ts') {
          before("  if (prop === TITLE_PROP", "  if (db.portableSettings) return db.portableSettings.canRemove(prop);\n");
          before("  const refused = roleRefusal(db.store.base(db.baseId), db.schema(prop), null);", "  if (db.portableSettings) { void db.portableSettings.confirmRemove(prop, after); return; }\n");
        }
        if (name === 'field-panel.ts') {
          before("  const root = anchor.closest", "  if (db.portableSettings) return db.view.fieldHost?.();\n");
          change("  if (db.view.gone?.()) return opts.rollupValueClosed?.();",
            `  if (db.view.gone?.()) return opts.rollupValueClosed?.();
  if (db.portable?.openStatusProperty && db.schema(prop).type === 'status')
    return db.portable.openStatusProperty(anchor, prop, opts);`);
        }
        if (name === 'field-extra.ts') {
          change("    const twoWay = !!fdb.reverseOf(fs);\n    toggle(", "    const twoWay = !!fdb.reverseOf(fs);\n    if (!db.portableSettings || db.portableSettings.canSetTwoWay) toggle(");
          change("  const lines = [t('twoWayOffText', { field: name, base, links: db.displayName(prop) })];", "  const lines = db.portableSettings ? [db.portableSettings.reverseOffText(name)] : [t('twoWayOffText', { field: name, base, links: db.displayName(prop) })];");
          change(`          const row = menuRow(page, { label: o.name, checked: statusDefault(s) === o.name }, () => {
            chooseStatusDefault(db, s, o.name);
            nav.again();
          });`,
            `          const row = menuRow(page, { label: o.name, checked: statusDefault(s) === o.name }, () => {
            const saved = chooseStatusDefault(db, s, o.name);
            if (db.portableSettings || db.portable) {
              void Promise.resolve(saved).then((ok) => { if (ok !== false) nav.again(); });
            } else nav.again();
          });`);
          change(`      const name = input.value.trim();
      if (e.key === 'Escape') slot.hide();
      if (e.key !== 'Enter' || !name || db.structureRefused()) return;
      const field = db.schema(prop);`,
            `      const name = input.value.trim();
      if (e.isComposing) return;
      if (e.key === 'Escape' || e.key === 'Enter') {
        e.preventDefault();
        e.stopPropagation();
      }
      if (e.key === 'Escape') {
        slot.hide();
        list.querySelector<HTMLElement>('[data-head="' + g + '"] button')?.focus();
      }
      if (e.key !== 'Enter' || !name || db.structureRefused()) return;
      const field = db.schema(prop);
      if (field.id !== s.id || field.type !== 'status') return;`);
          change(`      db.saveSchema(prop, { ...field, options: [...opts, next] });
      nav.again();`,
            `      const saved = db.saveSchema(prop, { ...field, options: [...opts, next] });
      if (db.portableSettings || db.portable) {
        void Promise.resolve(saved).then((ok) => { if (ok !== false) nav.again(); });
      } else nav.again();`);
        }
        if (name === 'people-directory.ts') {
          change("  peopleOrderRow(body, app, people, refused, changed);", "  if (people.canOrder !== false) peopleOrderRow(body, app, people, refused, changed);");
          change("    if (visible.length > 1)\n", "    if (people.canOrder !== false && visible.length > 1)\n");
          change("  sortablePeople(\n    list,", "  if (people.canOrder !== false) sortablePeople(\n    list,");
          change("text: t('vaultPeople')", "text: db.portableSettings?.peopleLabel() ?? t('vaultPeople')");
          change("          await people.save({ ...live, kind });", "          if ((await people.save({ ...live, kind })) === false) return;");
          change("          await people.remove(live.id);", "          if ((await people.remove(live.id)) === false) return;");
        }
        if (name === 'person-rename.ts') {
          before("  if (massBusy()) {", "  if (store.portableSettings) return store.portableSettings.renamePerson(person.id, next);\n");
        }
        if (name === 'option-sets.ts') {
          change("    db.saveSchema(prop, next);\n    again();", "    db.saveSchema(prop, next);\n    if (db.portableSettings) void db.portableSettings.settled().then(() => again());\n    else again();");
          change("    db.saveSchema(prop, next);\n    again(true);", "    db.saveSchema(prop, next);\n    if (db.portableSettings) void db.portableSettings.settled().then(() => again(true));\n    else again(true);");
        }
        if (name === 'csv-import.ts') {
          before("  const table = parseCsv(csvText(new Uint8Array(await file.arrayBuffer())));", "  if (db.portableSettings) { await db.portableSettings.importCsv(file); return; }\n");
        }
        return {contents: applyOptionEditParity(name,applyRecordOptionOrder(name,source)), loader: 'ts'};
      });
    },
  };
}
