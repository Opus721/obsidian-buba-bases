import assert from 'node:assert/strict';
import {registerHooks} from 'node:module';
import test from 'node:test';
import {setLanguage} from '../vendor/buba-obsidian/src/core/i18n/index.ts';

const obsidianUrl = `data:text/javascript,${encodeURIComponent(`
  let engine;
  export const Platform = {isMobile: false};
  export const configure = (load, mobile) => { engine = load; Platform.isMobile = mobile; };
  export const loadPdfJs = () => engine();
  export const setIcon = (button, icon) => { button.icon = icon; };
`)}`;
const hooks = registerHooks({
  resolve(specifier, context, next) {
    if (specifier === 'obsidian') return {url: obsidianUrl, shortCircuit: true};
    return next(specifier, context);
  }
});
const {renderAttachmentPdf, PDF_PREVIEW_LIMIT_BYTES} = await import('../src/ui/attachment-pdf.mjs');
hooks.deregister();
const {configure} = await import(obsidianUrl);

class Element extends EventTarget {
  constructor(ownerDocument, tag) {
    super();
    this.ownerDocument = ownerDocument;
    this.tag = tag;
    this.children = [];
    this.attrs = new Map();
    this.style = {};
    this.clientWidth = this.scrollWidth = 500;
    this.clientHeight = this.scrollHeight = 400;
    this.scrollTop = this.scrollLeft = 0;
  }
  append(child) { this.children.push(child); child.parent = this; }
  remove() {
    if (this.parent) this.parent.children = this.parent.children.filter(child => child !== this);
    this.parent = null;
  }
  replaceChildren(child) {
    for (const node of this.children) node.parent = null;
    this.children = [];
    this.append(child);
  }
  setAttribute(name, value) { this.attrs.set(name, value); }
  removeAttribute(name) { this.attrs.delete(name); }
  getContext(kind) { return kind === '2d' ? {} : null; }
  click() { if (!this.disabled) this.dispatchEvent(new Event('click')); }
}

const tick = () => new Promise(resolve => setImmediate(resolve));
const blob = new Blob(['%PDF-1.7\nsynthetic'], {type: 'application/pdf'});
const descendants = el => el.children.flatMap(child => [child, ...descendants(child)]);

function fixture(t, {mobile = false, pageWidth = 612, pageHeight = 792, render, load} = {}) {
  const controller = new AbortController();
  const data = Promise.withResolvers();
  const log = {pages: [], draws: [], cleaned: [], destroyed: 0, canceled: 0, errors: [], timers: new Map()};
  let timerId = 0;
  const win = {
    devicePixelRatio: mobile ? 3 : 1.5,
    setTimeout(callback, duration) {
      const id = ++timerId;
      log.timers.set(id, {callback, duration});
      return id;
    },
    clearTimeout(id) { log.timers.delete(id); },
    ResizeObserver: class {
      constructor(callback) { this.notify = callback; log.observer = this; }
      observe(el) { this.target = el; }
      disconnect() { this.target = null; }
    }
  };
  const document = {defaultView: win, createElement: kind => new Element(document, kind)};
  const container = document.createElement('div');
  const lib = {
    PDFDataRangeTransport: class {
      constructor(length, initial) { log.transport = {length, initial}; }
      onDataRange(begin, bytes) { data.resolve({begin, bytes: new TextDecoder().decode(bytes)}); }
    },
    AnnotationMode: {DISABLE: 0},
    getDocument(params) {
      log.params = params;
      params.range.requestDataRange(0, 4);
      return {
        promise: data.promise.then(chunk => {
          log.chunk = chunk;
          return {
            numPages: 3,
            async getPage(number) {
              log.pages.push(number);
              return {
                getViewport: ({scale}) => ({width: pageWidth * scale, height: pageHeight * scale}),
                render(options) {
                  log.draws.push(options);
                  return {
                    promise: render?.(number) ?? Promise.resolve(),
                    cancel: () => { log.canceled++; }
                  };
                },
                cleanup: () => log.cleaned.push(number)
              };
            }
          };
        }),
        destroy: () => { log.destroyed++; return Promise.reject(Error('already destroyed')); }
      };
    }
  };
  configure(() => load ? load(lib) : Promise.resolve(lib), mobile);
  t.after(() => controller.abort());
  return {
    controller, container, log,
    open: (source = blob) => renderAttachmentPdf(container, source, controller.signal, error => log.errors.push(error)),
    find: className => descendants(container).find(el => el.className === className),
    button: icon => descendants(container).find(el => el.tag === 'button' && el.icon === icon)
  };
}

test('requests only the first page and resolves after painting it from local bytes', async t => {
  const drawing = Promise.withResolvers();
  const f = fixture(t, {render: () => drawing.promise});
  const opening = f.open();
  await tick();
  assert.equal(f.find('buba-attachment-pdf-canvas'), undefined);
  assert.deepEqual(f.log.pages, [1]);
  assert.deepEqual(f.log.transport, {length: blob.size, initial: null});
  assert.deepEqual(f.log.chunk, {begin: 0, bytes: '%PDF'});
  const options = f.log.params;
  assert.equal(options.url, undefined);
  assert.equal(options.data, undefined);
  assert.equal(options.isEvalSupported, false);
  assert.equal(options.enableXfa, false);
  assert.equal(options.useWorkerFetch, false);
  assert.equal(options.disableAutoFetch, true);
  assert.equal(f.log.draws[0].annotationMode, 0);
  drawing.resolve();
  await opening;
  assert.equal(f.find('buba-attachment-pdf-canvas').style.width, '476px');
  assert.equal(f.find('buba-attachment-pdf-counter').textContent, '1 / 3');
  assert.deepEqual(f.log.cleaned, [1]);
  assert.equal(f.log.timers.size, 0);
  assert.equal(f.button('chevron-left').disabled, true);
  assert.equal(f.button('chevron-right').attrs.get('aria-label'), 'Next page');
});

test('navigates pages and redraws at zoom and fit width without retaining old canvases', async t => {
  const f = fixture(t);
  await f.open();
  const first = f.find('buba-attachment-pdf-canvas');

  f.button('chevron-right').click();
  await tick();
  assert.deepEqual(f.log.pages, [1, 2]);
  assert.equal(f.find('buba-attachment-pdf-counter').textContent, '2 / 3');
  assert.equal(first.width, 0);

  f.button('plus').click();
  await tick();
  assert.equal(f.find('buba-attachment-pdf-canvas').style.width, '595px');
  assert.equal(f.button('move-horizontal').attrs.get('aria-pressed'), 'false');

  const scroll = f.find('buba-attachment-pdf-scroll');
  assert.equal(scroll.tabIndex, 0);
  const key = Object.assign(new Event('keydown', {cancelable: true}), {key: 'PageDown'});
  scroll.dispatchEvent(key);
  await tick();
  assert.ok(key.defaultPrevented);
  assert.equal(f.find('buba-attachment-pdf-counter').textContent, '3 / 3');
  assert.equal(f.button('chevron-right').disabled, true);

  f.button('move-horizontal').click();
  await tick();
  scroll.clientWidth = 412;
  f.log.observer.notify();
  await tick();
  const last = f.find('buba-attachment-pdf-canvas');
  assert.equal(last.style.width, '388px');
  assert.equal(last.attrs.get('aria-label'), 'Page 3 of 3');

  f.controller.abort();
  assert.equal(f.container.children.length, 0);
  assert.equal(last.width, 0);
  assert.equal(f.log.destroyed, 1);
  assert.equal(f.log.observer.target, null);
  assert.deepEqual(f.log.errors, []);
});

test('bounds a phone canvas and localizes controls', async t => {
  setLanguage('ru');
  t.after(() => setLanguage('en'));
  const f = fixture(t, {mobile: true, pageWidth: 500, pageHeight: 1600});
  await f.open();
  for (let n = 0; n < 5; n++) f.button('plus').click();
  await tick();
  const canvas = f.find('buba-attachment-pdf-canvas');
  assert.ok(canvas.width <= 4096 && canvas.height <= 4096);
  assert.ok(canvas.width * canvas.height <= 4_000_000);
  assert.equal(canvas.attrs.get('aria-label'), 'Страница 1 из 3');
  assert.equal(f.button('chevron-right').title, 'Следующая страница');
  assert.equal(f.log.params.maxImageSize, 4096 * 4096);
});

test('a failed initial render rejects and a later render reports one error', async t => {
  const failure = Error('Synthetic PDF render failure');
  const first = fixture(t, {render: () => Promise.reject(failure)});
  await assert.rejects(first.open(), error => error === failure);
  assert.equal(first.container.children.length, 0);
  assert.equal(first.log.destroyed, 1);
  assert.deepEqual(first.log.errors, []);

  const later = fixture(t, {render: number => number === 2 ? Promise.reject(failure) : Promise.resolve()});
  await later.open();
  later.button('chevron-right').click();
  await tick();
  assert.deepEqual(later.log.errors, [failure]);
  assert.equal(later.container.children.length, 0);
  assert.equal(later.log.destroyed, 1);
});

test('closing or timing out cancels the current renderer and ignores late work', async t => {
  const drawing = Promise.withResolvers();
  const f = fixture(t, {render: () => drawing.promise});
  const opening = f.open();
  await tick();
  const timer = [...f.log.timers.values()][0];
  assert.equal(timer.duration, 15_000);
  timer.callback();
  await assert.rejects(opening, /timed out/);
  assert.equal(f.log.canceled, 1);
  assert.equal(f.log.destroyed, 1);
  assert.equal(f.log.draws[0].canvas.width, 0);
  drawing.resolve();
  await tick();
  assert.equal(f.container.children.length, 0);
  assert.equal(f.log.timers.size, 0);

  const loading = Promise.withResolvers();
  const g = fixture(t, {load: lib => loading.promise.then(() => lib)});
  const second = g.open();
  g.controller.abort();
  await assert.rejects(second, {name: 'AbortError'});
  loading.resolve();
  await tick();
  assert.equal(g.log.params, undefined);
  assert.equal(g.container.children.length, 0);
});

test('an oversized PDF never reaches the engine', async t => {
  const f = fixture(t);
  await assert.rejects(f.open({size: PDF_PREVIEW_LIMIT_BYTES + 1}), /64 MiB/);
  assert.equal(f.log.params, undefined);
  assert.equal(f.container.children.length, 0);
});
