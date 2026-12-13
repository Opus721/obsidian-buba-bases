import {readFile} from 'node:fs/promises';
import {basename,dirname,resolve,sep} from 'node:path';
import {patchPortableRowDrag} from './portable-row-drag-sources.mjs';
import {applyOptionEditParity} from './option-edit-parity-sources.mjs';

import {renameTableKeyboardState} from './scope-released-styles.mjs';

import {frozenBubaSource} from './buba-source.mjs';

const platformPath=resolve(frozenBubaSource,'src/platform');
const releasePath=resolve(platformPath,'bases/ui');
const pieces=[
  '#baseHeading','#decorateHeader','#mobileLock','#openMobileViews','#openSettingsDoor','#openResults',
  '#wireOpenSearch','#wireResults','#shapeToolbar','#barState','#barAnchor','#watchBar','#unwatchBar',
  '#composeBar','#fitBar','#measureBar','#applyFit','#markDoor','#settingsButton','#checkTabsSoon','#checkTabs',
  '#tabEdges','#viewsMenu','#addViewMenu','#tabMenu','tabsRoom','revealTab',
];

function replaceOnce(source,before,after){
  const position=source.indexOf(before);
  if(position<0||source.indexOf(before,position+before.length)>=0)throw Error('Released Buba source changed at '+before);
  return source.slice(0,position)+after+source.slice(position+before.length);
}

function extract(source,name){
  const prefix=name.startsWith('#')?'  ':'function ';
  const from=source.indexOf('\n'+(['tabsRoom','addTemplatesButton'].includes(name)?'export ':'')+prefix+name+'(');
  const end=name.startsWith('#')?'\n  }':'\n}';
  const to=source.indexOf(end,from+1);
  if(from<0||to<0)throw Error('Missing released toolbar source '+name);
  return source.slice(from+1,to+end.length);
}

async function toolbar(source){
  const released=(await readFile(resolve(releasePath,'view.ts'),'utf8')).replace(/\r\n/g,'\n');
  const code=new Map(pieces.map(name=>[name,extract(released,name)]));
  const patch=(name,before,after)=>code.set(name,replaceOnce(code.get(name),before,after));
  patch('#baseHeading','renameBase(this.db.store, baseId, next)','this.renameBase(next)');
  patch('#decorateHeader',`if (file && name !== undefined && !this.locked())\n            void told(moveView(this.app, file, { index: from, name }, to), 'move view');`,`if (file && name !== undefined && !this.locked()) void this.options.moveView(from, to);`);
  patch('#decorateHeader','if (!newer)\n        lock.addEventListener(','if (!newer && this.options.setBaseLocked)\n        lock.addEventListener(');
  patch('#decorateHeader',`openViewSettings(this, this.#barAnchor('.bases-toolbar-sort-menu') ?? sortItem, 'sort');`,`this.options.menus.openView(this.#barAnchor('.bases-toolbar-sort-menu') ?? sortItem, 'sort');`);
  patch('#mobileLock',"toggle: () => void told(this.db.setBaseLocked(false), 'base lock'),","toggle: this.options.setBaseLocked ? () => void told(this.db.setBaseLocked(false), 'base lock') : undefined,");
  patch('#openSettingsDoor','openViewSettings(this, anchor, undefined, undefined, undefined, fit >= 1 ? actions : undefined)','this.options.menus.openView(anchor, undefined, fit >= 1 ? actions : undefined)');
  patch('#openSettingsDoor','if (!phone && folded.has(\'baseLock\'))',`if (!phone && folded.has('baseLock') && this.options.setBaseLocked)`);
  patch('#watchBar','      this.#fitBar(h, entry?.contentRect.width ?? 0);',
    '      this.#fitBar(h, entry?.contentRect.width ?? 0);\n      this.#checkTabsSoon();');
  patch('#checkTabsSoon','    if (this.#tabsFrame) return;\n    this.#tabsFrame = window.requestAnimationFrame(() => {',
    '    const header = this.headerEl();\n    if (!header || this.#tabsFrame) return;\n    this.#tabsFrame = header.win.requestAnimationFrame(() => {');
  patch('#tabMenu','await moveView(this.app, file, from, to);','await this.options.moveView(from.index, to);');
  for(const action of ['rename','duplicate','delete'])
    patch('#tabMenu',`this.#changeTab('${action}',`,`this.changeTab('${action}',`);
  patch('#tabMenu',`      () => {\n        pop.close();\n        void told(this.db.setBaseLocked(!baseLocked), 'base lock');\n      },`,`      () => {\n        pop.close();\n        if (this.options.setBaseLocked) void told(this.db.setBaseLocked(!baseLocked), 'base lock');\n      },`);
  patch('#tabMenu',`{ icon: baseLocked ? 'lock-open' : 'lock', label: baseLocked ? t('unlockBase') : t('lockBase') },`,`{ icon: baseLocked ? 'lock-open' : 'lock', label: baseLocked ? t('unlockBase') : t('lockBase'), disabled: !this.options.setBaseLocked },`);
  const templatesPath=resolve(releasePath,'../../../bases/row-templates-ui.ts');
  const templates=(await readFile(templatesPath,'utf8')).replace(/\r\n/g,'\n');
  const addTemplates=replaceOnce(extract(templates,'addTemplatesButton'),
    'openTemplatesMenu(host, arrow);','host.openTemplates(arrow);');
  const rendered=(isMethod)=>pieces.filter(name=>name.startsWith('#')===isMethod).map(name=>code.get(name)).join('\n\n');
  return replaceOnce(replaceOnce(source,'/* RELEASED_HEADER_METHODS */',rendered(true)),
    '/* RELEASED_HEADER_FUNCTIONS */',rendered(false)+'\n\n'+addTemplates);
}

export function portableShellSources(){
  return {name:'portable-buba-shell',setup(build){
    build.onLoad({filter:/[\\/]table-keyboard\.ts$/},async ({path})=>{
      if(path!==resolve(releasePath,'table-keyboard.ts'))return;
      return {contents:renameTableKeyboardState(await readFile(path,'utf8')),loader:'ts',resolveDir:dirname(path)};
    });
    build.onLoad({filter:/portable-buba-toolbar\.ts$/},async ({path})=>({
      contents:await toolbar(await readFile(path,'utf8')),loader:'ts',resolveDir:dirname(path),
      watchFiles:[resolve(releasePath,'view.ts'),resolve(releasePath,'../../../bases/row-templates-ui.ts')],
    }));
    build.onLoad({filter:/[\\/](?:rows-layout|board-layout|rows-touch|touch-drag|drag|scroll-axis|view-scroll-edges)\.ts$/},async ({path})=>{
      if(!path.startsWith(releasePath+sep))return;
      let contents=(await readFile(path,'utf8')).replace(/\r\n/g,'\n');
      if(path.endsWith(sep+'rows-layout.ts')||path.endsWith(sep+'board-layout.ts')||path.endsWith(sep+'rows-touch.ts')){
        for(const ctx of ['this.#ctx','ctx']){
          const prefix=ctx=== 'ctx'?'(?<![#.\\w])':'';
          const lookup=new RegExp(prefix+ctx.replaceAll('.','\\.')+'\\.app\\.vault\\.getFileByPath\\(', 'g');
          contents=contents.replace(lookup,`(${ctx}.fileByPath ?? ((path: string) => ${ctx}.app.vault.getFileByPath(path)))(`);
        }
      }
      if(path.endsWith(sep+'board-layout.ts')){
        contents=replaceOnce(contents,'rankOf(store.frontmatter(f)[RANK_KEY], f.basename)',
          'ctx.rowRank?.(f.path) ?? rankOf(store.frontmatter(f)[RANK_KEY], f.basename)');
        contents=replaceOnce(contents,'    // The new places of the cards are shown at once',
          '    if (ctx.moveCard) return ctx.moveCard(file, data, from, to, keys);\n    // The new places of the cards are shown at once');
        contents=contents.replaceAll('db.app.vault.getFileByPath(file.path)','(this.#ctx.fileByPath ?? ((path: string) => db.app.vault.getFileByPath(path)))(file.path)');
        contents=replaceOnce(contents,"renderThumb(ctx.app, card, img, 'buba-base-card-cover')","renderThumb(ctx.app, card, img, 'buba-base-card-cover', ctx.db)");
        contents=replaceOnce(contents,"ghost.addClass('buba-base-card-ghost');","ghost.addClass('buba-base-card-ghost', 'buba-portable-popover');");
      }
      if(path.endsWith(sep+'scroll-axis.ts'))contents=replaceOnce(contents,
        `root.closest('.workspace-leaf-content[data-type="bases"]')`,
        `root.closest('.workspace-leaf-content[data-type="bases"], .buba-portable-view')`);
      if(path.endsWith(sep+'view-scroll-edges.ts')){
        const verticalGeometry=`    const nativeX = scroller.offsetHeight - scroller.clientHeight;
    const blockEnd = strip && end > 0 ? Math.max(8, nativeX) : 0;
    const height = Math.max(0, viewport.clientHeight - blockEnd);
    const top = viewport.offsetTop;
`;
        contents=replaceOnce(contents,"    end = scroller.hasClass('is-search-empty') ? 0 : Math.max(0, scroller.scrollWidth - clientWidth);\n",'');
        contents=replaceOnce(contents,verticalGeometry,'');
        const left='    const left = scroller.offsetLeft + (emptyGutter ? borderLeft : scroller.clientLeft);';
        contents=replaceOnce(contents,left,`    // The visible width includes an unused stable gutter where Chromium also paints the last column.
    end = scroller.hasClass('is-search-empty') ? 0 : Math.max(0, scroller.scrollWidth - width);
${verticalGeometry}${left}`);
      }
      return {contents:patchPortableRowDrag(basename(path),contents),loader:'ts',resolveDir:dirname(path)};
    });
    build.onLoad({filter:/[\\/](?:cell-nav|popover|buba-modal|row-actions-menu|row-select)\.ts$/},async ({path})=>{
      if(!path.startsWith(platformPath+sep))return;
      let contents=(await readFile(path,'utf8')).replace(/\r\n/g,'\n');
      if(path.endsWith(sep+'popover.ts')){
        contents=replaceOnce(contents,"    this.el.toggleClass('mod-sheet', Platform.isPhone);",
          "    this.el.addClass('buba-portable-popover');\n    this.#dim?.addClass('buba-portable-popover');\n    this.el.toggleClass('mod-sheet', Platform.isPhone);");
        contents=applyOptionEditParity('popover.ts',contents);
      }else if(path.endsWith(sep+'buba-modal.ts')){
        contents=replaceOnce(contents,"  modal.modalEl?.addClass?.('buba-modal');",
          "  modal.modalEl?.addClass?.('buba-modal', 'buba-portable-popover');\n  modal.containerEl?.addClass?.('buba-portable-popover');");
      }else if(path.endsWith(sep+'row-actions-menu.ts')){
        contents=replaceOnce(contents,"      if (rows.commonDb(chosen))",
          "      if (!actions.archive && rows.commonDb(chosen))");
        contents=replaceOnce(contents,'copy(db.rowLink(file))','copy(actions.copyAddress ? actions.copyAddress(file) : db.rowLink(file))');
        contents=replaceOnce(contents,'copy(obsidianUrl(db.app.vault.getName(), file.path, db.rowNumber(file)))',
          'copy(actions.copyAddress ? actions.copyAddress(file) : obsidianUrl(db.app.vault.getName(), file.path, db.rowNumber(file)))');
        contents=replaceOnce(contents,"    m.addItem((i) =>\n      i\n        .setTitle(t('moveTo'))",
          "    if (!actions.archive) m.addItem((i) =>\n      i\n        .setTitle(t('moveTo'))");
        contents=replaceOnce(contents,"          if (!db.rowRefused()) deleteRows(db.app, db.store, [file], () => rows.refocus());",
          "          if (actions.archive) { if (rows.writable([file])) actions.archive(file); }\n          else if (!db.rowRefused()) deleteRows(db.app, db.store, [file], () => rows.refocus());");
        contents=replaceOnce(contents,"        .setTitle(t('deleteRow'))\n        .setIcon('trash-2')",
          "        .setTitle(actions.archive ? 'Архивировать запись' : t('deleteRow'))\n        .setIcon(actions.archive ? 'archive' : 'trash-2')");
      }else if(path.endsWith(sep+'row-select.ts')){
        contents=replaceOnce(contents,"  constructor(host: SelectHost) {\n    this.#host = host;",
          "  constructor(host: SelectHost) {\n    this.#host = host;\n    if (host.portable?.selection) this.selection = host.portable.selection;");
        contents=replaceOnce(contents,"      const b = bar.createEl('button', { cls: 'buba-base-select-btn' + (warning ? ' is-danger' : '') });",
          "      const b = bar.createEl('button', { cls: 'buba-base-select-btn' + (warning ? ' is-danger' : ''), attr: { 'aria-label': label, title: label } });");
        contents=replaceOnce(contents,"      b.createSpan({ text: label });",
          "      b.createSpan({ cls: 'buba-base-select-label', text: label });");
        contents=replaceOnce(contents,"    bar.createSpan({ cls: 'buba-base-select-count', text: t('rowsChosen', { count: n }) });",
          "    const countLabel = t('rowsChosen', { count: n });\n    const count = bar.createSpan({ cls: 'buba-base-select-count' });\n    count.createSpan({ cls: 'buba-base-select-count-label', text: countLabel });\n    count.createSpan({ cls: 'buba-base-select-count-short', text: String(n), attr: { 'aria-hidden': 'true', title: countLabel } });");
        contents=replaceOnce(contents,"      .map((p) => vault.getFileByPath(p))",
          "      .map((p) => this.#host.portable ? this.#host.db.portable.fileByPath(p) : vault.getFileByPath(p))");
        contents=replaceOnce(contents,"    const files = this.#host.sources ? this.chosenFiles() : [];",
          "    const files = this.#host.sources || this.#host.portable ? this.chosenFiles() : [];");
        contents=replaceOnce(contents,"    if (!locked && this.commonDb(files)) button('folder-input', t('moveTo'), () => this.moveChosen());",
          "    if (!this.#host.portable && !locked && this.commonDb(files)) button('folder-input', t('moveTo'), () => this.moveChosen());");
        contents=replaceOnce(contents,"    if (!locked) button('trash-2', t('deleteChosen'), () => this.deleteChosen(), true);",
          "    if (!locked) button(this.#host.portable ? 'archive' : 'trash-2', this.#host.portable ? 'Архивировать' : t('deleteChosen'), () => this.deleteChosen(), true);");
        contents=replaceOnce(contents,"        original.some(({ file, path }) => db.app.vault.getFileByPath(path) !== file) ||",
          "        original.some(({ file, path }) => (db.portable ? db.portable.fileByPath(path) : db.app.vault.getFileByPath(path)) !== file) ||");
        contents=replaceOnce(contents,"      if (p === TITLE_PROP || p.startsWith('file.') || NOT_EDITABLE.includes(type) || type === 'files')",
          "      if (p === TITLE_PROP || p.startsWith('file.') || NOT_EDITABLE.includes(type) || type === 'files' || (db.portable && !files.every((file) => db.portable.canWrite(file, p))))");
        contents=replaceOnce(contents,"          const live = current();\n          if (!live || db.rowRefused() || db.schema(p).type !== type || db.schema(p).id !== id) return;",
          "          const live = current();\n          if (!live || db.rowRefused() || db.schema(p).type !== type || db.schema(p).id !== id) return;\n          const edit = files.length > 1 ? allRows(db, files) : db;");
        contents=replaceOnce(contents,"            Platform.isPhone &&\n            live.hasClass('buba-base-card') &&",
          "            (db.portable || (Platform.isPhone && live.hasClass('buba-base-card'))) &&");
        contents=replaceOnce(contents,"            editValue(\n              db,\n              value,",
          "            editValue(\n              edit,\n              value,");
        contents=replaceOnce(contents,"                cls: 'buba-base-edit-at',",
          "                cls: db.portable ? 'buba-base-edit-at buba-portable-popover' : 'buba-base-edit-at',");
        contents=replaceOnce(contents,"          const edit = files.length > 1 ? allRows(db, files) : db;\n          const done = () => {",
          "          const done = () => {");
        contents=replaceOnce(contents,"    m.showAtPosition(at);","    m.showAtPosition(at, source.ownerDocument);");
        contents=replaceOnce(contents,"  writable(files: readonly TFile[]): boolean {\n    const { sources, db } = this.#host;",
          "  writable(files: readonly TFile[]): boolean {\n    if (this.#host.portable) return this.#host.portable.writable(files);\n    const { sources, db } = this.#host;");
        contents=replaceOnce(contents,"    if (!files.length || !this.writable(files)) return;\n    deleteRows",
          "    if (!files.length || !this.writable(files)) return;\n    if (this.#host.portable) { this.#host.portable.archive(files); return; }\n    deleteRows");
        contents=replaceOnce(contents,"  const writeNow = (_file: TFile, prop: string, value: unknown, outer?: ChangeRecorder) =>",
          "  const writeNow = (_file: TFile, prop: string, value: unknown, outer?: ChangeRecorder, newOptions?: Record<string, string[]>) =>");
        contents=replaceOnce(contents,"        if (!first || !isList(prop)) {\n          for (const f of files) await db.write(f, prop, value, step);",
          "        const changes: {file: TFile; prop: string; value: unknown}[] = [];\n        if (!first || !isList(prop)) {\n          if (db.portable) await db.portable.bulkWrite(files.map((file) => ({file, prop, value})), newOptions);\n          else for (const f of files) await db.write(f, prop, value, step);");
        contents=replaceOnce(contents,"          if (out.length !== own.values.length || out.some((v, i) => v !== own.values[i]))\n            await db.write(f, prop, out, step);\n        }",
          "          if (out.length !== own.values.length || out.some((v, i) => v !== own.values[i])) {\n            if (db.portable) changes.push({file: f, prop, value: out});\n            else await db.write(f, prop, out, step);\n          }\n        }\n        if (db.portable && changes.length) await db.portable.bulkWrite(changes, newOptions);");
        contents=replaceOnce(contents,"      const choices = { values: next, key: String };\n      const excludes = excludesIn(db.schema(prop));",
          "      if (db.portable) {\n        const value = opened.type === 'select' ? next[0] ?? null : next;\n        return writeNow(file, prop, value).then(() => next);\n      }\n      const choices = { values: next, key: String };\n      const excludes = excludesIn(db.schema(prop));");
        contents=replaceOnce(contents,"  return new Proxy(db, {\n    get(target, key) {",
          "  const portable = db.portable && {...db.portable, addOption: async (file: TFile, prop: string, name: string) => {\n    const field = db.schema(prop);\n    if (field.people || !['select', 'multi'].includes(field.type)) return false;\n    const next = field.type === 'select' ? name : [...asList(shared(prop)), name];\n    try { await writeNow(file, prop, next, undefined, {[field.id]: [name]}); return true; }\n    catch { return false; }\n  }};\n  return new Proxy(db, {\n    get(target, key) {\n      if (portable && key === 'portable') return portable;\n      if (portable && key === 'writeRow') return (_file, values) => portable.bulkWrite(files.flatMap(file => values.map(([prop, value]) => ({file, prop, value}))));\n      if (portable && key === 'ensureDateEnd') return async (prop) => {\n        if (!db.schema(prop).end) throw Error('Сначала задайте поле окончания диапазона в настройках.');\n        return db.ensureDateEnd(prop);\n      };");
        contents=replaceOnce(contents,"          void write(file, prop, value).catch(() => undefined);",
          "          (portable ? write(file, prop, value).then(() => true, () => false) : void write(file, prop, value).catch(() => undefined));");
      }else{
        contents=replaceOnce(contents,'    void clearCells(this.#host.db, cells);',
          '    if (this.#host.clearPortable) void this.#host.clearPortable(cells);\n    else void clearCells(this.#host.db, cells);');
        contents=replaceOnce(contents,'.map((p) => host.app.vault.getFileByPath(p))','.map((p) => host.fileByPath ? host.fileByPath(p) : host.app.vault.getFileByPath(p))');
        contents=replaceOnce(contents,'return path ? this.#host.app.vault.getFileByPath(path) : null;',
          'return path ? (this.#host.fileByPath ? this.#host.fileByPath(path) : this.#host.app.vault.getFileByPath(path)) : null;');
        contents=replaceOnce(contents,'    const scope = host.db.view.valuePickerScope?.();\n    void pasteText(',
          '    if (host.pastePortable) {\n      const files = Array.from({length: rows.length}, (_, i) => this.#file(layout, rows.at(i) ?? \'\'));\n      void host.root.win.navigator.clipboard.readText()\n        .then(text => host.pastePortable(text, files, cols, start, at.rect))\n        .catch((error: unknown) => new Notice(t(\'clipboardFailed\', {error: errorText(error)})));\n      return false;\n    }\n    const scope = host.db.view.valuePickerScope?.();\n    void pasteText(');
      }
      return {contents:patchPortableRowDrag(basename(path),contents),loader:'ts',resolveDir:dirname(path)};
    });
  }};
}
