import {readBubaStatusSource} from './buba-status-source.mjs';
import {applyRecordOptionOrder} from './record-option-order-sources.mjs';
import {basename,join,relative} from 'node:path';
import {frozenBubaSource} from './buba-source.mjs';

// The release snapshot stays unmodified. Only its Obsidian note/storage entry points acquire a
// portable branch. Original views continue to call the released helpers.
export function patchPortableRowData(filename,source){
  let text=source.replace(/\r\n/g,'\n');
  const change=(before,after)=>{
    const at=text.indexOf(before);
    if(at<0||text.includes(before,at+before.length))throw Error('Released Buba source changed in '+filename+' at '+before);
    text=text.slice(0,at)+after+text.slice(at+before.length);
  };
  if(filename==='file-thumbnail.ts'){
    change(
      "export function renderThumb(app: App, parent: HTMLElement, f: TFile, cls = 'buba-base-thumb'): HTMLElement {",
      "export function renderThumb(app: App, parent: HTMLElement, f: TFile, cls = 'buba-base-thumb', db?: Db): HTMLElement {"
    );
    change(
      "  const ext = f.extension.toLowerCase();\n  if (previews && hasPreview(f)) {",
      `  const ext = f.extension.toLowerCase();
  if (f.portableAsset) {
    el.dataset.ext = ext;
    el.addClass('is-preview');
    const picture = el.createDiv({ cls: 'buba-base-thumb-picture' });
    setIcon(picture.createSpan({ cls: 'buba-base-thumb-icon' }), fileIcon(f));
    if (fileIcon(ext) === 'file-video')
      setIcon(el.createSpan({ cls: 'buba-base-thumb-badge mod-play' }), 'play');
    else if (hasPreview(f) && !isImage(f))
      el.createSpan({ cls: 'buba-base-thumb-badge', text: f.extension.toUpperCase() });
    const preview = db?.portable?.attachmentThumbnail(f, picture);
    if (preview === true) el.addClass('has-preview');
    else if (preview) void preview.then((loaded) => {
      if (!loaded || !el.isConnected) return;
      el.addClass('has-preview');
      el.dispatchEvent(new el.win.CustomEvent(PICTURE_EVENT, { bubbles: true }));
    });
    return el;
  }
  if (previews && hasPreview(f)) {`
    );
  }
  if(filename==='files.ts'){
    change(
      "export async function uploadFiles(db: Db, row: TFile, prop: string, files: File[]): Promise<void> {",
      "export async function uploadFiles(db: Db, row: TFile, prop: string, files: File[]): Promise<void> {\n  if (db.portable) return db.portable.uploadAttachments(row, prop, files);"
    );
    change(
      "export function pickAndUpload(db: Db, row: TFile, prop: string): void {",
      "export function pickAndUpload(db: Db, row: TFile, prop: string): void {\n  if (db.portable && !db.portable.canWrite(row, prop)) return;"
    );
    change(
      "export async function takeDrop(db: Db, row: TFile, prop: string, e: DragEvent): Promise<void> {",
      `export async function takeDrop(db: Db, row: TFile, prop: string, e: DragEvent): Promise<void> {
  if (db.portable) {
    const files = Array.from(e.dataTransfer?.files ?? []);
    if (!files.length) return db.portable.unsupported('Чтобы вложить файл, выберите его на устройстве.');
    return uploadFiles(db, row, prop, files).catch((error) => new Notice(errorText(error)));
  }`
    );
    change(
      "export async function removeFile(db: Db, row: TFile, prop: string, f: TFile): Promise<void> {",
      "export async function removeFile(db: Db, row: TFile, prop: string, f: TFile): Promise<void> {\n  if (db.portable) return db.portable.unlinkAttachment(row, prop, f);"
    );
  }
  if(filename==='cells.ts'){
    change("if (isImage(f) || hasPreview(f) || opts.card) renderThumb(db.app, box, f);",
      "if (isImage(f) || hasPreview(f) || opts.card) renderThumb(db.app, box, f, undefined, db);");
    change("  const raw = db.raw(file, prop);\n  el.empty();",
      `  const raw = db.raw(file, prop);
  el.empty();
  const failedRead = db.portable?.readFailure(file, prop);
  if (failedRead) {
    el.createSpan({ cls: 'mod-error', text: failedRead });
    return true;
  }`);
    change("cb.disabled = opts.previewAddresses === true || db.baseLocked();",
      "cb.disabled = opts.previewAddresses === true || (db.portable ? !db.portable.canWrite(file, prop) : db.baseLocked());");
    change("        db.put(file, prop, cb.checked);",
      "        const saved = db.put(file, prop, cb.checked);\n        if (db.portable) void saved.then((ok) => { if (!ok) cb.checked = db.raw(file, prop) === true; });");
    change("  if (s.type === 'rollup') return openRollupPanel(db, cell, prop, done);",
      `  if (db.portable) {
    if (s.type === 'rollup' || s.type === 'formula') return db.portable.editProperty(prop, cell, done);
    if (s.type === 'files') return openFilesPanel(db, cell, file, prop, done, !db.portable.canWrite(file, prop));
    if (s.type !== 'title' && s.type !== 'relation' && !db.portable.canWrite(file, prop)) return done();
  }
  if (s.type === 'rollup') return openRollupPanel(db, cell, prop, done);`);
    change("          s.type === 'url' && s.many && typeof out.value === 'string' ? splitLinks(out.value) : out.value,",
      `          s.type === 'url' && s.many && typeof out.value === 'string' ? splitLinks(out.value) : out.value,
          undefined, undefined, undefined, input.value,`);
    change("    if ('error' in out && !escape) {\n      const message = t(out.error);",
      "    if ('error' in out && !escape) {\n      const message = t(out.error);\n      void db.portable?.retainInput(file, prop, input.value, message)?.catch((error) => new Notice(error.message));");
    change("export function chooseStatusDefault(db: Db, opened: FieldSchema, name: string): void {",
      "export function chooseStatusDefault(db: Db, opened: FieldSchema, name: string): void | boolean | Promise<boolean> {");
    change(`  if (db.structureRefused()) return;
  const field = db.schema(opened.prop);
  if (field.id !== opened.id || field.type !== 'status' || !field.options?.some((o) => o.name === name))
    return;
  db.saveSchema(field.prop, { ...field, default: name });`,
      `  if (db.structureRefused()) return false;
  const field = db.schema(opened.prop);
  if (field.id !== opened.id || field.type !== 'status' || !field.options?.some((o) => o.name === name))
    return false;
  return db.saveSchema(field.prop, { ...field, default: name });`);
    change("  let currentName = o.name;\n  let renaming",
      `  const portable = initial.type === 'status' && !!(db.portableSettings || db.portable);
  const afterSave = (saved: void | boolean | Promise<boolean>, committed: () => void) => {
    if (portable) void Promise.resolve(saved).then((ok) => { if (ok !== false) committed(); });
    else committed();
  };
  let currentName = o.name;
  let renaming`);
    change("  const afterRename = (action: () => void) => {",
      `  const afterRename = (action: () => void) => {
    if (portable && !renaming && name.value.trim() !== currentName && !commitRename()) return;`);
    change("  const save = (mut: (option: SelectOption) => SelectOption) =>",
      "  const save = (mut: (option: SelectOption) => SelectOption, close = false) =>");
    change(`      if (next === current) return;
      db.saveSchema(prop, {
        ...schema,
        options: schema.options?.map((option) => (option === current ? next : option)),
      });
      changed();`,
      `      if (next === current) {
        if (close) pop.close();
        return;
      }
      afterSave(db.saveSchema(prop, {
        ...schema,
        options: schema.options?.map((option) => (option === current ? next : option)),
      }), () => {
        if (portable && close) pop.close();
        changed();
        if (!portable && close) pop.close();
      });`);
    change(`  name.addEventListener('change', () => {
    const next = name.value.trim();
    const state = currentOption();
    if (!state || !next || next === currentName || renaming) return;`,
      `  function commitRename(): boolean {
    const next = name.value.trim();
    if (next === currentName || renaming) return true;
    const state = currentOption();
    if (!state || !next) return false;`);
    change("    if (existing && existing !== state.option && existing.name !== next) {",
      "    if (existing && existing !== state.option && (portable || existing.name !== next)) {");
    change("      name.value = currentName;\n      return;\n    }\n    name.disabled = true;",
      "      if (!portable) name.value = currentName;\n      return false;\n    }\n    name.disabled = true;");
    change("    renaming = renameOption(db, prop, currentName, next)",
      `    renaming = (db.portable && !db.portableSettings
      ? db.portable.renameOption(prop, currentName, next)
      : renameOption(db, prop, currentName, next))`);
    change("      name.disabled = false;\n      name.value = currentName;\n      if (ok) changed();",
      "      name.disabled = false;\n      if (ok || !portable) name.value = currentName;\n      if (ok) changed();");
    change("    });\n  });\n  const deleteRow = () =>",
      "    });\n    return true;\n  }\n  name.addEventListener('change', commitRename);\n  const deleteRow = () =>");
    change(`      pop.close();
      afterRename(() => {
        if (currentOption()) void deleteOption(db, prop, currentName).then(changed);
      });`,
      `      if (!portable) pop.close();
      afterRename(() => {
        if (!currentOption()) return;
        const saved = db.portable && !db.portableSettings
          ? db.portable.removeOption(prop, currentName)
          : deleteOption(db, prop, currentName);
        void saved.then((ok) => {
          if (portable && !ok) return;
          if (portable) pop.close();
          changed();
        });
      });`);
    change(`          chooseStatusDefault(db, initial, currentName);
          pop.close();
          changed();`,
      `          afterSave(chooseStatusDefault(db, initial, currentName), () => {
            pop.close();
            changed();
          });`);
    change("          return next;\n        });\n        pop.close();", "          return next;\n        }, true);");
    change("      save((option) => (option.color === c ? option : { ...option, color: c }));\n      pop.close();",
      "      save((option) => (option.color === c ? option : { ...option, color: c }), true);");
    change("        if (!addOption(db, prop, typed)) return;",
      `        if (db.portable) {
          void db.portable.addOption(file, prop, typed).then((saved) => { if (saved) pop.close(); });
          return;
        }
        if (!addOption(db, prop, typed)) return;`);
    change("      if (isImage(f) || hasPreview(f)) renderThumb(db.app, row, f, 'buba-base-thumb is-small');",
      "      if (isImage(f) || hasPreview(f)) renderThumb(db.app, row, f, 'buba-base-thumb is-small', db);");
    change("        pop.close();\n        openFile(db.app, f, files);",
      "        pop.close();\n        if (db.portable) void db.portable.openAttachment(f, { editable: !readOnly });\n        else openFile(db.app, f, files);");
    change("          pop.close();\n          openFile(db.app, f, files);",
      "          pop.close();\n          if (db.portable) void db.portable.openAttachment(f, { editable: !readOnly });\n          else openFile(db.app, f, files);");
    change("        if (canDownload()) {\n          menuRow(m.el, { icon: 'download'",
      "        if (db.portable) menuRow(m.el, { icon: 'download', label: t('download') }, () => {\n          m.close();\n          pop.close();\n          void db.portable.openAttachment(f, { save: true });\n        });\n        if (!db.portable && canDownload()) {\n          menuRow(m.el, { icon: 'download'");
    change("          void removeFile(db, file, prop, f).then(() => window.setTimeout(render, 150));",
      `          void removeFile(db, file, prop, f).then(() => {
            if (db.portable) pop.close();
            else window.setTimeout(render, 150);
          }).catch((error) => new Notice(error.message));`);
    change("  if (canDownload())\n    all = menuRow(", "  if (!db.portable && canDownload())\n    all = menuRow(");
    change("  render();\n  const ref = db.app.metadataCache.on('changed', (f) => {",
      `  if (db.portable && !readOnly)
    menuRow(actions, { icon: 'link', label: 'Прикрепить из этой базы' }, () => {
      pop.close();
      void db.portable.linkAttachment(file, prop).catch((error) => new Notice(error.message));
    });
  render();
  if (db.portable) return;
  const ref = db.app.metadataCache.on('changed', (f) => {`);
  }
  if(filename==='relation-picker.ts'){
    change("    (!!viewLink && !viewLink.valid()) || db.baseLocked() || (!!s.reverseOf && other.baseLocked());",
      "    (!!viewLink && !viewLink.valid()) || (db.portable ? !db.portable.canWrite(file, prop) : db.baseLocked()) || (!!s.reverseOf && other.baseLocked());");
    change("    if (db.structureLocked()) localSettings = field;\n    else db.saveSchema(prop, field);",
      "    if (db.structureLocked()) localSettings = field;\n    else if (db.portable) {\n      localSettings = field;\n      void db.portable.savePickerSettings(prop, field).then(close).catch(() => { localSettings = undefined; refresh(); render(); });\n    } else db.saveSchema(prop, field);");
    change("const settings = () => (db.structureLocked() && localSettings) || db.schema(prop);",
      "const settings = () => ((db.structureLocked() || db.portable) && localSettings) || db.schema(prop);");
    change("  const render = () => {\n    stripResize?.disconnect();",
      "  let loading = Boolean(db.portable) && !browseOnly();\n  let loadError: string | undefined;\n  const render = () => {\n    stripResize?.disconnect();");
    change("    const all = browseOnly() ? [] : db.rowsOf(target);",
      "    if (loading || loadError) {\n      list.createDiv({ cls: 'buba-base-pop-hint', text: loadError ?? 'Загрузка записей…' });\n      keys();\n      return;\n    }\n    const all = browseOnly() ? [] : db.rowsOf(target);");
    change("        lastRead = JSON.stringify(asList(db.raw(file, prop)));\n      } catch {",
      "        lastRead = JSON.stringify(asList(db.raw(file, prop)));\n        if (db.portable && !pop.isClosed) close();\n      } catch {");
    change("      !viewLink &&\n      !browseOnly() &&\n      typed &&",
      "      !db.portable && !viewLink &&\n      !browseOnly() &&\n      typed &&");
    change("  const cache = db.app.metadataCache;\n  const ref = cache.on('changed', relevant);",
      "  const cache = db.portable ? null : db.app.metadataCache;\n  const ref = cache?.on('changed', relevant);");
    change("    cache.offref(ref);\n    if (frame)",
      "    if (ref) cache?.offref(ref);\n    if (frame)");
    change("  render();\n  if (revealPath) {",
      "  render();\n  if (loading) void db.portable.loadRelationRows(prop, () => pop.isClosed, chosen)\n    .catch((error: Error) => { loadError = error.message; })\n    .finally(() => { loading = false; if (!pop.isClosed) update(); });\n  if (revealPath) {");
  }
  if(filename==='db.ts'){
    change(
      "  const managed = isId(file.basename) && locateAny(file.path)?.kind === 'row';",
      "  const managed = file.portableRow || (isId(file.basename) && locateAny(file.path)?.kind === 'row');"
    );
  }
  if(filename==='status-cell.ts'){
    change("    disabled: () => db.baseLocked(db.store.baseIdOf(file.path) ?? db.baseId),",
      "    disabled: () => db.portable ? !db.portable.canWrite(file, prop) : db.baseLocked(db.store.baseIdOf(file.path) ?? db.baseId),");
    change("  let step: Change[];\n  try {\n    step = await asStep((s) => db.write(file, prop, next, s), historyOf(db.store));",
      `  if (db.portable) return (await db.put(file, prop, next)) ? 'done' : 'none';
  let step: Change[];
  try {
    step = await asStep((s) => db.write(file, prop, next, s), historyOf(db.store));`);
  }
  if(filename==='tags-cell.ts'){
    change("function vaultTags(db: Db): Record<string, number> {",
      "function vaultTags(db: Db): Record<string, number> {\n  if (db.portable) return Object.fromEntries(db.portable.tagNames().map((tag) => ['#' + tag.replace(/^#/, ''), 1]));");
  }
  if(filename==='date-cell.ts'){
    change("                !!db.app.vault.getFileByPath(file.path)",
      "                !!(db.portable ? db.portable.fileByPath(file.path) : db.app.vault.getFileByPath(file.path))");
    change("          endKey = await db.ensureDateEnd(prop, field);",
      `          try {
            endKey = await db.ensureDateEnd(prop, field);
          } catch (error) {
            if (db.portable) db.portable.unsupported(error.message);
            throw error;
          }`);
  }
  if(filename==='value-anchor.ts'){
    change("      db.app.vault.getFileByPath(path) !== file ||",
      "      (db.portable ? db.portable.fileByPath(path) : db.app.vault.getFileByPath(path)) !== file ||");
    change("  const stampedProp = place.dataset.prop;",
      `  const stampedProp = place.dataset.prop;
  const recordStatus = !linked && !commandAnchor
    ? db.portable?.recordStatusAddress?.(anchor, file, prop)
    : null;`);
    change("    if (value.dataset.prop !== prop && !(el === anchor && stampedProp === undefined)) return false;",
      `    if (value.dataset.prop !== (recordStatus?.fieldId ?? prop) && !(el === anchor && stampedProp === undefined))
      return false;
    if (recordStatus && !db.portable.recordStatusAddress(el, file, prop)) return false;`);
    change("    return !root?.classList.contains('buba-base-page') || root.dataset.rowPath === file.path;",
      "    return !root?.classList.contains('buba-base-page') || root.dataset.rowPath === (recordStatus?.rowPath ?? file.path);");
  }
  if(filename==='child-rows.ts'){
    change("  const cache = db.app.metadataCache;\n  const ref = cache.on('changed', relevant);",
      "  const cache = db.portable ? null : db.app.metadataCache;\n  const ref = cache?.on('changed', relevant);");
    change("    cache.offref(ref);","    if (ref) cache?.offref(ref);");
  }
  return text;
}

export function portableRowDataSources(source=frozenBubaSource){
  const platform=join(source,'src/platform');
  return {
    name:'buba-portable-row-data',
    setup(build){
      build.onLoad({filter:/(?:files|cells|db|relation-picker|status-cell|tags-cell|date-cell|value-anchor|child-rows|file-thumbnail)\.ts$/},async({path})=>{
        const filename=relative(platform,path).replaceAll('\\','/');
        if(!filename.startsWith('bases/ui/')&&filename!=='previews/file-thumbnail.ts')return;
        const name=basename(path);
        const frozen=await readBubaStatusSource(source,'src/platform/'+filename);
        return {contents:applyRecordOptionOrder(name,patchPortableRowData(name,frozen)),loader:'ts'};
      });
    }
  };
}
