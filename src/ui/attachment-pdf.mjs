import {loadPdfJs, Platform, setIcon} from 'obsidian';
import {uiText} from './ui-language.mjs';

export const PDF_PREVIEW_LIMIT_BYTES = 64 * 1024 * 1024;
const RENDER_TIMEOUT_MS = 15_000;
const PAGE_PADDING = 12;
const ZOOM = [0.5, 0.67, 0.8, 1, 1.25, 1.5, 2, 3, 4];
const FIT_WIDTH = ZOOM.indexOf(1);

function ignoreCleanupError(cleanup) {
  try {
    Promise.resolve(cleanup()).catch(() => {});
  } catch {
    // A renderer that is already destroyed can throw synchronously.
  }
}

function releaseCanvas(canvas) {
  if (!canvas) return;
  canvas.width = canvas.height = 0;
}

function element(parent, tag, className) {
  const child = parent.ownerDocument.createElement(tag);
  child.className = className;
  parent.append(child);
  return child;
}

function control(parent, icon, label, action) {
  const button = element(parent, 'button', 'clickable-icon');
  button.type = 'button';
  button.title = label;
  button.setAttribute('aria-label', label);
  button.addEventListener('click', action);
  setIcon(button, icon);
  return button;
}

function canvasSize(page, width, zoom, pixelRatio, mobile) {
  const base = page.getViewport({scale: 1});
  if (!(Number.isFinite(base.width) && base.width > 0 && Number.isFinite(base.height) && base.height > 0)) {
    throw Error(uiText('Invalid PDF page dimensions.', 'Некорректный размер страницы PDF.'));
  }
  const longest = Math.max(base.width, base.height);
  const scale = Math.min(width * zoom / base.width, 32_768 / longest);
  const maxSide = mobile ? 4096 : 8192;
  const maxPixels = mobile ? 4_000_000 : 12_000_000;
  const renderScale = Math.min(scale * pixelRatio, maxSide / longest, Math.sqrt(maxPixels / base.width / base.height));
  return {width: base.width * scale, height: base.height * scale, viewport: page.getViewport({scale: renderScale}), scale};
}

/** Paints page one before resolving. The caller aborts the signal when the modal closes. */
export async function renderAttachmentPdf(container, blob, signal, onError) {
  signal.throwIfAborted();
  if (blob.size > PDF_PREVIEW_LIMIT_BYTES) {
    throw Error(uiText('This PDF exceeds the 64 MiB preview limit.', 'Этот PDF превышает лимит просмотра 64 МиБ.'));
  }
  const win = container.ownerDocument.defaultView;
  const mobile = Platform.isMobile;
  const viewer = container.ownerDocument.createElement('div');
  viewer.className = 'buba-attachment-pdf';
  const toolbar = element(viewer, 'div', 'buba-attachment-pdf-toolbar');
  const pages = element(toolbar, 'div', 'buba-attachment-pdf-group');
  const zooms = element(toolbar, 'div', 'buba-attachment-pdf-group');
  const scroll = element(viewer, 'div', 'buba-attachment-pdf-scroll');
  scroll.tabIndex = 0;
  scroll.setAttribute('role', 'region');
  scroll.setAttribute('aria-label', uiText('PDF preview', 'Просмотр PDF'));
  const paper = element(scroll, 'div', 'buba-attachment-pdf-paper');

  let pdfjs, task, pdf, drawing, pendingCanvas, displayedCanvas, observer, rejectActive;
  let closed = false;
  let ready = false;
  let painting = false;
  let dirty = false;
  let page = 1;
  let zoom = FIT_WIDTH;
  let shownPage, renderedWidth, renderedRatio;

  function dispose(error) {
    if (closed) return;
    closed = true;
    signal.removeEventListener('abort', abort);
    observer?.disconnect();
    rejectActive?.(error);
    ignoreCleanupError(() => drawing?.cancel());
    ignoreCleanupError(() => task?.destroy());
    releaseCanvas(pendingCanvas);
    releaseCanvas(displayedCanvas);
    viewer.remove();
  }

  const abort = () => dispose(signal.reason);

  function fail(error) {
    if (closed) return;
    dispose(error);
    if (ready) onError?.(error);
  }

  function ensureOpen() {
    signal.throwIfAborted();
    if (closed) throw Error('PDF viewer closed');
  }

  async function timed(work) {
    const stopped = new Promise((_, reject) => { rejectActive = reject; });
    const timer = win.setTimeout(() => fail(Error(uiText('PDF preview timed out.', 'Истекло время ожидания PDF.'))), RENDER_TIMEOUT_MS);
    try {
      return await Promise.race([work(), stopped]);
    } finally {
      win.clearTimeout(timer);
      rejectActive = null;
    }
  }

  const width = () => Math.max(1, (scroll.clientWidth || container.clientWidth || 320) - PAGE_PADDING * 2);
  const pixelRatio = () => Math.min(3, Math.max(1, win.devicePixelRatio || 1));

  const previous = control(pages, 'chevron-left', uiText('Previous page', 'Предыдущая страница'), () => move(-1));
  const pageLabel = element(pages, 'span', 'buba-attachment-pdf-counter');
  pageLabel.setAttribute('aria-live', 'polite');
  const next = control(pages, 'chevron-right', uiText('Next page', 'Следующая страница'), () => move(1));
  const zoomOut = control(zooms, 'minus', uiText('Zoom out', 'Уменьшить масштаб'), () => setZoom(zoom - 1));
  const zoomLabel = element(zooms, 'span', 'buba-attachment-pdf-counter');
  const zoomIn = control(zooms, 'plus', uiText('Zoom in', 'Увеличить масштаб'), () => setZoom(zoom + 1));
  const fit = control(zooms, 'move-horizontal', uiText('Fit width', 'По ширине'), () => setZoom(FIT_WIDTH));

  function updateControls() {
    previous.disabled = !ready || page === 1;
    next.disabled = !ready || page === pdf.numPages;
    zoomOut.disabled = !ready || zoom === 0;
    zoomIn.disabled = !ready || zoom === ZOOM.length - 1;
    fit.disabled = !ready;
    fit.setAttribute('aria-pressed', String(zoom === FIT_WIDTH));
  }

  function move(delta) {
    if (!ready || closed) return false;
    const target = page + delta;
    if (target < 1 || target > pdf.numPages) return false;
    page = target;
    updateControls();
    schedule();
    return true;
  }

  function setZoom(target) {
    if (!ready || closed || target === zoom || !ZOOM[target]) return;
    zoom = target;
    updateControls();
    schedule();
  }

  scroll.addEventListener('keydown', event => {
    if (event.target !== scroll || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    // Preserve native panning inside a page. At the ends, Page Up/Down moves to the adjacent page.
    const atBottom = scroll.scrollTop + scroll.clientHeight >= scroll.scrollHeight - 1;
    const atTop = scroll.scrollTop <= 0;
    if ((event.key === 'PageDown' && atBottom && move(1)) || (event.key === 'PageUp' && atTop && move(-1))) {
      event.preventDefault();
      event.stopPropagation();
    }
  });

  async function paint(number, zoomIndex) {
    const pdfPage = await pdf.getPage(number);
    let canvas;
    try {
      ensureOpen();
      const area = width(), ratio = pixelRatio();
      const size = canvasSize(pdfPage, area, ZOOM[zoomIndex], ratio, mobile);
      canvas = container.ownerDocument.createElement('canvas');
      pendingCanvas = canvas;
      canvas.className = 'buba-attachment-pdf-canvas';
      canvas.width = Math.max(1, Math.floor(size.viewport.width));
      canvas.height = Math.max(1, Math.floor(size.viewport.height));
      canvas.style.width = `${size.width}px`;
      canvas.style.height = `${size.height}px`;
      canvas.setAttribute('role', 'img');
      canvas.setAttribute('aria-label', uiText(`Page ${number} of ${pdf.numPages}`, `Страница ${number} из ${pdf.numPages}`));
      const context = canvas.getContext('2d');
      if (!context) throw Error(uiText('PDF preview requires a canvas.', 'Не удалось подготовить область просмотра PDF.'));
      drawing = pdfPage.render({canvas, canvasContext: context, viewport: size.viewport, annotationMode: pdfjs.AnnotationMode.DISABLE, background: '#fff'});
      await drawing.promise;
      ensureOpen();

      const samePage = shownPage === number;
      const x = (scroll.scrollLeft + scroll.clientWidth / 2) / Math.max(1, scroll.scrollWidth);
      const y = (scroll.scrollTop + scroll.clientHeight / 2) / Math.max(1, scroll.scrollHeight);
      paper.replaceChildren(canvas);
      releaseCanvas(displayedCanvas);
      displayedCanvas = canvas;
      scroll.scrollLeft = samePage ? x * scroll.scrollWidth - scroll.clientWidth / 2 : 0;
      scroll.scrollTop = samePage ? y * scroll.scrollHeight - scroll.clientHeight / 2 : 0;
      if (!samePage) pageLabel.textContent = `${number} / ${pdf.numPages}`;
      zoomLabel.textContent = `${Math.max(1, Math.round(size.scale * 100))}%`;
      shownPage = number;
      renderedWidth = area;
      renderedRatio = ratio;
    } finally {
      drawing = null;
      pendingCanvas = null;
      if (canvas !== displayedCanvas) releaseCanvas(canvas);
      ignoreCleanupError(() => pdfPage.cleanup());
    }
  }

  function schedule() {
    dirty = true;
    if (painting) return;
    painting = true;
    scroll.setAttribute('aria-busy', 'true');
    void (async () => {
      try {
        while (dirty && !closed) {
          dirty = false;
          await timed(() => paint(page, zoom));
        }
      } catch (error) {
        fail(error);
      } finally {
        painting = false;
        scroll.removeAttribute('aria-busy');
      }
    })();
  }

  signal.addEventListener('abort', abort, {once: true});
  try {
    updateControls();
    container.append(viewer);
    await timed(async () => {
      ensureOpen();
      pdfjs = await loadPdfJs();
      ensureOpen();
      // Feed verified Blob slices to Obsidian's worker without copying the whole attachment into the UI heap.
      const range = new (class extends pdfjs.PDFDataRangeTransport {
        requestDataRange(begin, end) {
          this.readSlice(begin, end).catch(fail);
        }
        async readSlice(begin, end) {
          if (closed) return;
          if (!Number.isSafeInteger(begin) || !Number.isSafeInteger(end) || begin < 0 || end <= begin || end > blob.size) {
            throw Error('Invalid PDF byte range');
          }
          const buffer = await blob.slice(begin, end).arrayBuffer();
          if (!closed) this.onDataRange(begin, new Uint8Array(buffer));
        }
      })(blob.size, null);
      task = pdfjs.getDocument({
        range, length: blob.size, disableStream: true, disableAutoFetch: true,
        isEvalSupported: false, enableXfa: false, useWorkerFetch: false,
        maxImageSize: mobile ? 4096 * 4096 : 40_000_000
      });
      pdf = await task.promise;
      ensureOpen();
      if (!Number.isSafeInteger(pdf.numPages) || pdf.numPages < 1) throw Error('PDF has no pages');
      await paint(1, FIT_WIDTH);
    });
    ensureOpen();
    if (win.ResizeObserver) {
      observer = new win.ResizeObserver(() => {
        if (!closed && (width() !== renderedWidth || pixelRatio() !== renderedRatio)) schedule();
      });
      observer.observe(scroll);
    }
    ready = true;
    updateControls();
  } catch (error) {
    dispose(error);
    throw error;
  }
}
