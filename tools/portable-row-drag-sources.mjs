function replaceOnce(source,before,after){
  const at=source.indexOf(before);
  if(at<0||source.includes(before,at+before.length))throw Error('Released row drag source changed at '+before);
  return source.slice(0,at)+after+source.slice(at+before.length);
}

function rowsController(source){
  const change=(before,after)=>{source=replaceOnce(source,before,after);};
  change('  sources?: {', `  portable?: {
    selection: RowSelection;
    signal: AbortSignal;
    navigation: () => CellNav | undefined;
    fileByPath: (path: string) => TFile | null;
    writable: (files: readonly TFile[]) => boolean;
    rank: (path: string) => string;
    archive: (files: readonly TFile[]) => void;
    cancelSorted: () => void;
    sortedDrop: (files: TFile[], carried: string, from: GroupData | null, at: Extract<RowDrop, { kind: 'row' }>) => Promise<void>;
    writeDrop: (files: readonly TFile[], plan: RowDropPlan, into: { g: GroupData; prop: string } | null, source: (path: string) => string) => Promise<{ head: string } | undefined>;
    undoMove?: (head: string) => Promise<void>;
  };
  sources?: {`);
  change(`    // Ctrl (Cmd) and Shift clicks choose rows and never open or edit: the new tab is the middle button.
    register(`,
    `    this.attachSelection(register);
  }

  attachSelection(register: (el: HTMLElement, type: string, fn: (e: Event) => void, capture?: boolean) => void): void {
    const root = this.#host.root;
    // Ctrl (Cmd) and Shift clicks choose rows and never open or edit: the new tab is the middle button.
    register(`);
  change('    this.#nav.placeRow(path, key);','    (this.#host.portable?.navigation() ?? this.#nav).placeRow(path, key);');
  change(`    trackDrag(down, {
      start: () => {
        this.#cancelPending();`, `    const marker = (cls: string) => host.portable ? cls + ' buba-portable-popover' : cls;
    trackDrag(down, {
      signal: host.portable?.signal,
      start: () => {
        this.#cancelPending();
        host.portable?.cancelSorted();`);
  for(const cls of ['row-ghost','row-drag-status','drop-group','drop-line']){
    change("cls: 'buba-base-"+cls+"'", "cls: marker('buba-base-"+cls+"')");
  }
  change(`    const own = this.#host.db.baseId;
    const tree = el.closest<HTMLElement>('.buba-section-row[data-kind="base"][data-id]');
    if (tree && tree.dataset.id !== own) return { kind: 'base', baseId: tree.dataset.id!, el: tree };
    const view = el.closest<HTMLElement>('.buba-base[data-buba-base]');
    if (view && view !== root) {
      const id = view.dataset.bubaBase!;
      return id && id !== own ? { kind: 'base', baseId: id, el: view } : null;
    }`, `    const view = el.closest<HTMLElement>('.buba-base[data-buba-base]');
    if (!this.#host.portable) {
      const own = this.#host.db.baseId;
      const tree = el.closest<HTMLElement>('.buba-section-row[data-kind="base"][data-id]');
      if (tree && tree.dataset.id !== own) return { kind: 'base', baseId: tree.dataset.id!, el: tree };
      if (view && view !== root) {
        const id = view.dataset.bubaBase!;
        return id && id !== own ? { kind: 'base', baseId: id, el: view } : null;
      }
    }`);
  change("    if (!row || !path) return null;\n    const g = this.#host.groupAt(row.dataset.vkey);",
    "    if (!row || !path || (this.#host.portable && !this.#file(path))) return null;\n    const g = this.#host.groupAt(row.dataset.vkey);");
  change("    if (!first) return;\n    if (this.#rowRefused() || this.#dropInProgress) return;",
    "    if (!first) return;\n    if (this.#rowRefused() || this.#dropInProgress || (host.portable && !this.writable(files))) return;");
  change("    groupOnly = false,\n  ): Promise<void> {","    groupOnly = false,\n  ): Promise<void | { head: string }> {");
  change("(f) => host.app.vault.getFileByPath(f.path) !== f || host.store.baseIdOf(f.path) !== host.db.baseId,",
    "(f) => this.#file(f.path) !== f || host.store.baseIdOf(f.path) !== host.db.baseId,");
  change('          await this.#sortedDrop(files, first, from, at);',
    '          if (host.portable) await host.portable.sortedDrop(files, first, from, at);\n          else await this.#sortedDrop(files, first, from, at);');
  change(`    const head = this.#nav.headKey();
    if (into && head)`, `    const nav = host.portable?.navigation() ?? this.#nav;
    const head = nav.headKey();
    if (into && head)`);
  change('          this.#nav.follow(head, rowKey(into.g.key, p));', '          nav.follow(head, rowKey(into.g.key, p));');
  change(`    try {
      await this.#write(files, plan, into, source);
    }`, `    if (host.portable) return this.#writePortable(files, plan, into, source);
    try {
      await this.#write(files, plan, into, source);
    }`);
  change(`    const file = host.app.vault.getFileByPath(path);
    if (!file || this.#rowRefused() || this.#dropInProgress) return;`, `    const file = this.#file(path);
    if (!file || this.#rowRefused() || this.#dropInProgress || (host.portable && !this.writable([file]))) return;`);
  change(`    if (!into && !plan.keys.length) return;
    let step: Change[];`, `    if (!into && !plan.keys.length) return;
    if (host.portable) {
      const result = await this.#writePortable([file], plan, into, () => from?.key ?? NO_VALUE);
      if (result?.head && into && host.portable.undoMove)
        undoNotice(tp(plan.notice === 'sortedGroupOnly' ? 'sortedGroupOnly' : 'rowMovedToGroup'), () =>
          host.portable!.undoMove!(result.head),
        );
      return;
    }
    let step: Change[];`);
  change("    const anchor = at.kind === 'row' && host.nested?.() ? host.app.vault.getFileByPath(at.path) : null;",
    "    const anchor = at.kind === 'row' && host.nested?.() ? this.#file(at.path) : null;");
  change("          const f = host.app.vault.getFileByPath(p);", "          const f = this.#file(p);");
  change("      const file = host.app.vault.getFileByPath(target.path);","      const file = this.#file(target.path);");
  change("    const file = this.#host.app.vault.getFileByPath(path);\n    return file && path !== anchor", 
    "    const file = this.#file(path);\n    return file && path !== anchor");
  change("    const file = host.app.vault.getFileByPath(anchor);", "    const file = this.#file(anchor);");
  change(`  /** A row's place in the manual order. */
  #key(path: string): string {
    const file = this.#host.app.vault.getFileByPath(path);`, `  async #writePortable(
    files: readonly TFile[],
    plan: RowDropPlan,
    into: { g: GroupData; prop: string } | null,
    source: (path: string) => string,
  ): Promise<{ head: string } | undefined> {
    this.#dropInProgress = true;
    try {
      return await this.#host.portable!.writeDrop(files, plan, into, source);
    } catch (error) {
      new Notice(error instanceof Error ? error.message : String(error));
      return undefined;
    } finally {
      this.#dropInProgress = false;
    }
  }

  #file(path: string): TFile | null {
    const host = this.#host;
    return host.portable ? host.portable.fileByPath(path) : host.app.vault.getFileByPath(path);
  }

  /** A row's place in the manual order. */
  #key(path: string): string {
    if (this.#host.portable) return this.#host.portable.rank(path);
    const file = this.#file(path);`);
  return source;
}

function boardLayout(source){
  const change=(before,after)=>{source=replaceOnce(source,before,after);};
  change(`    if (this.#ctx.db.baseLocked()) return;
    let drag: CardDrag | null = null;
    trackDrag(down, {`, `    if (this.#ctx.db.baseLocked()) return;
    const ctx = this.#ctx;
    if (ctx.dragSignal && ctx.canCarryRow && !ctx.canCarryRow(file.path)) return;
    let drag: CardDrag | null = null;
    trackDrag(down, {
      signal: ctx.dragSignal,`);
  change('      end: (e) => drag?.end(!!e),',
    '      end: (e) => drag?.end(!!e, e ? { x: e.clientX, y: e.clientY } : undefined),');
  change(`          return card && this.#board.contains(card) ? card : null;
        },
        lift: (card) => {`, `          return card && this.#board.contains(card) &&
            (!this.#ctx.dragSignal || !this.#ctx.canCarryRow || this.#ctx.canCarryRow(card.dataset.bubaOpen!)) ? card : null;
        },
        lift: (card) => {`);
  change('    if (!this.#data || !from.list) return null;\n    const list = from.list;',
    '    const data = this.#data;\n    if (!data || !from.list) return null;\n    const list = from.list;');
  change('    const aim = () => {\n      if (!last) return;',
    '    const aim = (reaffirm = false) => {\n      if (!last) return;');
  change(`      let next: HTMLElement | null = null;
      if (col && this.#board.contains(col) && y >= floor) next = col;`, `      let next: HTMLElement | null = null;
      const outside = x < view.left || x > view.right || y < view.top || y > view.bottom;
      if (reaffirm && !touch && outside) next = null;
      else if (col && this.#board.contains(col) && y >= floor) next = col;`);
  change('      if (next !== hovered) {','      if (reaffirm || next !== hovered) {');
  change(`      end: (drop) => {
        this.#dragFrom = null;`, `      end: (drop, point) => {
        const ctx = this.#ctx;
        if (ctx.dragSignal && drop) {
          const preview = target;
          const previewBefore = before;
          if (started && point && preview && card.isConnected && !ctx.dragSignal.aborted &&
              this.#data === data && this.#cells.includes(from) && ctx.canCarryRow?.(file.path)) {
            last = point;
            aim(true);
            drop = target === preview && before === previewBefore;
          } else drop = false;
        }
        this.#dragFrom = null;`);
  change('        if (to && acceptsMove(from, to)) {',
    `        if (to && acceptsMove(from, to) &&
            (!ctx.dragSignal || before === null || to.entries.some(({ file }) => file.path === before))) {`);
  return source;
}

export function patchPortableRowDrag(filename,source){
  if(filename==='row-select.ts')return rowsController(source);
  if(filename==='board-layout.ts')return boardLayout(source);
  const change=(before,after)=>{source=replaceOnce(source,before,after);};
  if(filename==='drag.ts'){
    change('export interface DragHandlers {','export interface DragHandlers {\n  signal?: AbortSignal;');
    change('  if (down.button !== 0) return;', '  if (down.button !== 0 || h.signal?.aborted) return;');
    change('  const finish = (e: PointerEvent | null) => {\n    win.removeEventListener',
      "  const abort = () => finish(null);\n  const finish = (e: PointerEvent | null) => {\n    h.signal?.removeEventListener('abort', abort);\n    win.removeEventListener");
    change("  win.addEventListener('pointermove', move, true);",
      "  h.signal?.addEventListener('abort', abort, { once: true });\n  win.addEventListener('pointermove', move, true);");
  }
  if(filename==='touch-drag.ts'){
    change('  end(drop: boolean): void;', '  end(drop: boolean, point?: { x: number; y: number }): void;');
    change('    this.#finish(end);','    this.#finish(end, { x: touch.clientX, y: touch.clientY });');
    change('  #finish(end: LiftEnd | null): void {','  #finish(end: LiftEnd | null, point?: { x: number; y: number }): void {');
    change("    session?.end(end === 'drop');","    session?.end(end === 'drop', point);");
  }
  if(filename==='rows-touch.ts'){
    change(`      end: (drop) => {
        host.list.unpin(key);`, `      end: (drop, point) => {
        if (ctx.fileByPath && drop && started && point) {
          // Verify the released position still names the same row edge or group as the preview.
          const preview = at;
          const wasContext = refusedContext;
          last = point;
          aim();
          const reached = at;
          const same = preview && reached && sameGroup(preview.g, reached.g) && (
            (preview.kind === 'group' && reached.kind === 'group') ||
            (preview.kind === 'row' && reached.kind === 'row' && preview.path === reached.path && preview.after === reached.after)
          );
          if (!same) at = null;
          refusedContext = wasContext && refusedContext;
        }
        host.list.unpin(key);`);
  }
  return source;
}
