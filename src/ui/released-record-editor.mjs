/* Buba Obsidian 1.7.1 34ff2046fb9f5aead99b8a97de643680f0b9a65b (MIT). See vendor/README.md. */
var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);

// <stdin>
import { StateEffect, StateField } from "@codemirror/state";
import { EditorView as EditorView2 } from "@codemirror/view";
import { insertMarkdownInBlank, insertMarkdownInItem, markdownBlockAt as markdownBlockAt4 } from "../model/released-markdown-blocks.mjs";

// Buba Obsidian record editor / src/bases/markdown-block-geometry.ts
import { markdownBlockAt, markdownItemInsertion } from "../model/released-markdown-blocks.mjs";
var markdownRailWidth = 72;
var isMarkdownItem = (block) => block.kind === "checklist" || block.kind === "list-item";
function ownsMarkdownSurface(view, hit) {
  return hit.closest(".cm-editor") === view.dom || hit.closest(".cm-table-widget")?.closest(".cm-editor") === view.dom;
}
function painted(el) {
  const rect = el?.getBoundingClientRect();
  return rect && rect.width > 0 && rect.height > 0 ? rect : null;
}
var textMetricsContexts = /* @__PURE__ */ new WeakMap();
function inkBounds(node, start, rect) {
  const el = node.parentElement;
  const doc = el?.ownerDocument;
  const win = doc?.defaultView;
  if (!el || !doc || !win?.getComputedStyle || !win.HTMLCanvasElement) return null;
  let ctx = textMetricsContexts.get(doc);
  if (!ctx) {
    ctx = doc.createElement("canvas").getContext("2d") ?? void 0;
    if (!ctx) return null;
    textMetricsContexts.set(doc, ctx);
  }
  const style = win.getComputedStyle(el);
  ctx.font = [style.fontStyle, style.fontWeight, style.fontSize, style.fontFamily].join(" ");
  const text = node.textContent ?? "";
  const range = doc.createRange();
  range.setStart(node, start);
  range.setEnd(node, text.length);
  let end = text.length;
  if (range.getClientRects().length > 1) {
    let lo = start + (text.codePointAt(start) > 65535 ? 2 : 1), hi = end;
    while (lo < hi) {
      const mid = Math.ceil((lo + hi) / 2);
      range.setEnd(node, mid);
      if (range.getClientRects().length === 1) lo = mid;
      else hi = mid - 1;
    }
    end = lo;
  }
  const m = ctx.measureText(text.slice(start, end));
  const baseline = rect.bottom - m.fontBoundingBoxDescent;
  const top = baseline - m.actualBoundingBoxAscent;
  const bottom = baseline + m.actualBoundingBoxDescent;
  return Number.isFinite(top) && Number.isFinite(bottom) && bottom > top ? { top, bottom } : null;
}
function firstTextLine(el) {
  if (!el) return null;
  const doc = el.ownerDocument;
  const walker = doc.createTreeWalker(
    el,
    4
    /* SHOW_TEXT */
  );
  let line = null;
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    if (node.parentElement?.closest(
      '.cm-formatting, .cm-indent, .cm-widgetBuffer, .cm-transparent, .cm-fold-indicator, .HyperMD-footnote .cm-hmd-footnote, .cm-list-bullet, .list-bullet, .list-number, [aria-hidden="true"]'
    ))
      continue;
    const text = node.nodeValue ?? "";
    const start = text.search(/\S/u);
    if (start < 0) continue;
    const range = doc.createRange();
    range.setStart(node, start);
    range.setEnd(node, start + (text.codePointAt(start) > 65535 ? 2 : 1));
    const rect = Array.from(range.getClientRects()).find((r) => r.width > 0 && r.height > 0);
    if (!rect) continue;
    if (line && rect.top >= line.rect.bottom) break;
    const ink = inkBounds(node, start, rect);
    if (!line) line = { rect, ink };
    else if (ink) {
      line.ink = line.ink ? { top: Math.min(line.ink.top, ink.top), bottom: Math.max(line.ink.bottom, ink.bottom) } : ink;
    }
  }
  return line;
}
var compactLinkSelector = ".buba-page-block-link";
var widgetSelector = compactLinkSelector + ", .cm-table-widget, .cm-embed-block, .internal-embed, .mermaid, .math-block";
function renderedLine(view, pos) {
  const at = view.domAtPos(pos);
  let node = at.node;
  if (node === view.contentDOM) node = node.childNodes?.[at.offset] ?? null;
  const el = node?.nodeType === 1 ? node : node?.parentElement;
  return el?.closest(".cm-line, " + widgetSelector) ?? null;
}
function renderedAt(view, block) {
  const line = renderedLine(view, block.from);
  const selector = block.kind === "table" ? ".cm-table-widget" : block.kind === "code" ? ".mermaid" : block.kind === "image" || block.kind === "embed" || block.kind === "math" || block.kind === "html" ? widgetSelector : compactLinkSelector;
  if (selector) {
    const owned = line?.matches(selector) ? line : line?.querySelector(selector);
    if (owned) return owned;
    for (const candidate of view.contentDOM.querySelectorAll(selector)) {
      if (!ownsMarkdownSurface(view, candidate)) continue;
      const pos = view.posAtDOM(candidate);
      if (pos >= block.from && pos <= block.to) return candidate;
    }
  }
  if (block.kind === "code") {
    const start = view.state.doc.lineAt(block.from);
    if (/^\s*(?:`{3,}|~{3,})/.test(start.text)) {
      for (let n = start.number + 1; n <= view.state.doc.lineAt(block.to).number; n++) {
        const next = view.state.doc.line(n);
        if (!next.text.trim()) continue;
        return renderedLine(view, Math.min(next.from + 1, next.to)) ?? line;
      }
    }
  }
  return line;
}
function selfOrChild(el, selector) {
  return el?.matches(selector) ? el : el?.querySelector(selector);
}
function blockGeometry(view, block) {
  const line = block.kind === "blank" ? null : renderedAt(view, block);
  const rail = (line ?? view.contentDOM).getBoundingClientRect();
  const cmTop = view.documentTop + view.lineBlockAt(block.from).top;
  const cmBottom = view.documentTop + view.lineBlockAt(Math.max(block.from, block.to - 1)).bottom;
  const table = block.kind === "table" || block.kind === "html" ? selfOrChild(line, "table") : null;
  // Portable Markdown attachment links can be paragraphs before their widget is mounted.
  let media = table ? null : selfOrChild(line, compactLinkSelector);
  if (!media && (block.kind === "image" || block.kind === "embed" || block.kind === "math" || block.kind === "rule")) {
    media = selfOrChild(line, ".pdf-embed,.canvas-embed,.bases-embed") ?? selfOrChild(line, "img:not(.cm-widgetBuffer),video,audio,iframe,hr,mjx-container") ?? selfOrChild(line, ".internal-embed,.math-block,.cm-embed-block");
  } else if (!media && block.kind === "code") {
    const diagram = selfOrChild(line, ".mermaid");
    if (diagram) media = diagram.closest(".cm-embed-block.cm-lang-mermaid") ?? diagram;
  }
  const object = painted(table) ?? painted(media);
  const markerRects = isMarkdownItem(block) && line ? Array.from(
    line.querySelectorAll("input.task-list-item-checkbox, .list-number, .list-bullet"),
    (el) => painted(el)
  ).filter((r) => !!r) : [];
  const itemMarker = markerRects.sort((a, b) => a.left - b.left)[0] ?? (isMarkdownItem(block) ? painted(line?.querySelector(".cm-formatting-list:not(.cm-indent)")) : null);
  const notePreview = media?.matches(".markdown-embed") ? media.querySelector(".markdown-preview-view") : null;
  const run = notePreview ? firstTextLine(notePreview) : object ? null : firstTextLine(line ?? null);
  const glyph = run?.rect;
  const footnoteMarker = line?.matches(".HyperMD-footnote") ? painted(line.querySelector(".cm-hmd-footnote")) : null;
  const header = media?.querySelector(
    ".buba-link-row-icon, .bases-header .bases-toolbar-item svg, .pdf-toolbar, .markdown-embed-title, .embed-title"
  );
  const first = painted(table?.querySelector("tr")) ?? object ?? glyph ?? itemMarker ?? footnoteMarker;
  const firstTop = first?.top ?? cmTop;
  const firstBottom = first?.bottom ?? (block.kind === "blank" ? cmBottom : Math.min(cmBottom, cmTop + view.defaultLineHeight));
  const grip = painted(header) ?? (notePreview && glyph) ?? first;
  const gripInk = grip === glyph ? run?.ink : null;
  const gripTop = gripInk?.top ?? grip?.top ?? firstTop;
  const gripBottom = object && grip === object && !media?.matches("audio") ? Math.min(object.bottom, gripTop + view.defaultLineHeight) : gripInk?.bottom ?? grip?.bottom ?? firstBottom;
  const left = itemMarker?.left ?? object?.left ?? footnoteMarker?.left ?? glyph?.left ?? rail.left;
  const childLeft = glyph && glyph.left > left ? glyph.left : (itemMarker?.right ?? left) + view.defaultCharacterWidth;
  return {
    anchor: table ?? media ?? line,
    // Indentation applies to insertion markers only. Every grip uses the same editor rail.
    railLeft: view.contentDOM.getBoundingClientRect().left,
    top: firstTop,
    bottom: Math.max(firstBottom, object?.bottom ?? cmBottom),
    firstTop,
    firstBottom,
    gripTop,
    gripBottom,
    gripInkHeight: gripInk ? gripInk.bottom - gripInk.top : null,
    handleY: (gripTop + gripBottom) / 2,
    left,
    childLeft,
    width: Math.max(1, view.contentDOM.getBoundingClientRect().right - left)
  };
}
function markdownPositionAt(view, x, y, inside) {
  const bounds = view.contentDOM.getBoundingClientRect();
  const probeX = inside ? x : Math.min(bounds.right - 1, Math.max(bounds.left + 1, x + markdownRailWidth));
  const hit = view.dom.ownerDocument.elementFromPoint(probeX, y);
  const widget = hit?.closest(widgetSelector);
  if (widget && view.dom.contains(widget) && ownsMarkdownSurface(view, widget)) return view.posAtDOM(widget);
  const line = hit?.closest(".cm-line");
  if (inside && line && line.parentElement === view.contentDOM) return view.posAtDOM(line, 0);
  return inside ? view.posAtCoords({ x, y }, false) : view.lineBlockAtHeight(y - view.documentTop).from;
}
function markdownDropAt(view, text, x, y, source) {
  const hit = view.dom.ownerDocument.elementFromPoint(x, y);
  if (!hit) return null;
  const inside = ownsMarkdownSurface(view, hit);
  const page = view.dom.closest(".buba-base-page");
  if (!inside && !(page && hit.closest(".buba-base-page") === page && hit.contains(view.dom))) return null;
  const box = view.dom.getBoundingClientRect();
  if (y < box.top || y >= box.bottom || x < box.left - markdownRailWidth || x > box.right) return null;
  const pos = markdownPositionAt(view, x, y, inside);
  let block = markdownBlockAt(text, pos);
  if (!block || block.separator) return null;
  let geometry = blockGeometry(view, block);
  if (block.kind === "blank") {
    if (!inside && (x < Math.min(geometry.railLeft, geometry.left) - markdownRailWidth || x > geometry.left + 2))
      return null;
    const movingBlank = source?.kind === "blank";
    const after = movingBlank && y >= geometry.handleY;
    const parent = block.parentFrom === void 0 ? null : markdownBlockAt(text, block.parentFrom);
    const left2 = parent ? blockGeometry(view, parent).childLeft : geometry.left;
    return {
      block,
      side: after ? "after" : "before",
      edge: movingBlank ? after ? geometry.bottom : geometry.top : geometry.handleY,
      left: left2,
      width: Math.max(1, geometry.left + geometry.width - left2),
      depth: block.depth ?? 0
    };
  }
  let side;
  if (isMarkdownItem(block)) {
    const quarter = (geometry.firstBottom - geometry.firstTop) / 4;
    if (x >= geometry.childLeft - 2 && y >= geometry.firstTop + quarter && y <= geometry.firstBottom - quarter)
      side = "inside";
    else side = y < (geometry.firstTop + geometry.firstBottom) / 2 ? "before" : "after";
  } else side = y < (geometry.top + geometry.bottom) / 2 ? "before" : "after";
  while (block.parentFrom !== void 0) {
    const parent = markdownBlockAt(text, block.parentFrom);
    if (!parent || parent.from === block.from) break;
    const outer = blockGeometry(view, parent);
    if (x >= (geometry.left + outer.left) / 2 || geometry.left <= outer.left) break;
    if (side === "inside") side = "after";
    block = parent;
    geometry = outer;
  }
  if (!inside && (x < Math.min(geometry.railLeft, geometry.left) - markdownRailWidth || x > geometry.left + 2))
    return null;
  const left = side === "inside" ? geometry.childLeft : geometry.left;
  let edge = side === "before" ? geometry.top : geometry.bottom;
  if (side === "inside") {
    const insertion = markdownItemInsertion(text, block);
    if (!insertion) return null;
    if (insertion.pos < block.to) {
      const next = markdownBlockAt(text, insertion.pos);
      if (next) edge = blockGeometry(view, next).top;
    }
  }
  return {
    block,
    side,
    left,
    width: Math.max(1, geometry.left + geometry.width - left),
    edge,
    depth: (block.depth ?? 0) + (side === "inside" ? 1 : 0)
  };
}

// Buba Obsidian record editor / src/bases/markdown-block-editing.ts
import { EditorSelection, Prec, Transaction } from "@codemirror/state";
import { EditorView, ViewPlugin as ViewPlugin2 } from "@codemirror/view";
import { Platform, Scope, setIcon } from "obsidian";
import { blockMenuText, setBlockMenuLanguage, showBlockMenu } from "./record-block-menu.mjs";
import { recordBlockObjects } from "./record-block-objects.mjs";
import {
  markdownBlockAt as markdownBlockAt3,
  markdownItemInsertion as markdownItemInsertion2,
  moveMarkdownBlock
} from "../model/released-markdown-blocks.mjs";

// Buba Obsidian record editor / src/core/i18n/index.ts
var LANGUAGES = {
  en: "source",
  ru: "complete"
};
var PSEUDO = "en-XA";
var current = "en";
function pickLanguage(tag) {
  if (!tag) return "en";
  const lower = tag.toLowerCase();
  const codes = Object.keys(LANGUAGES);
  for (const candidate of [lower, lower.split("-")[0]]) {
    const hit = codes.find((code) => code.toLowerCase() === candidate);
    if (hit) return hit;
  }
  return "en";
}
function setLanguage(language) {
  current = language;
  setBlockMenuLanguage(language);
}
function translate(dictionary, key, vars, languageOverride) {
  const selected = languageOverride ?? current;
  const pseudo = selected === PSEUDO;
  const language = pseudo ? "en" : selected;
  const own = language === "en" ? void 0 : dictionary[language]?.[key];
  const from = own === void 0 ? "en" : language;
  const entry = own ?? dictionary.en[key] ?? key;
  const count = vars?.count;
  const text = typeof entry === "string" ? entry : entry[pluralRules(from).select(typeof count === "number" ? count : Number.NaN)] ?? entry.other;
  const template = pseudo ? pseudoText(text) : text;
  return template.replace(/\{(\w+)\}/g, (whole, name) => {
    const value = vars?.[name];
    if (value === void 0) return whole;
    return typeof value === "number" ? numberFormat(from).format(value) : value;
  });
}
var plurals = /* @__PURE__ */ new Map();
var numbers = /* @__PURE__ */ new Map();
function pluralRules(language) {
  let rules = plurals.get(language);
  if (!rules) plurals.set(language, rules = new Intl.PluralRules(language));
  return rules;
}
function numberFormat(language) {
  let format = numbers.get(language);
  if (!format) numbers.set(language, format = new Intl.NumberFormat(language));
  return format;
}
function translator(dictionary, language) {
  return (key, ...args) => translate(dictionary, key, args[0], language);
}
var PLAIN = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ";
var ACCENTED = "\xE1\u0180\xE7\xF0\xE9\u0192\u011D\u0125\xEE\u0135\u0137\u013C\u0271\xF1\xF6\xFE\u01EB\u0155\u0161\u0163\xFB\u1E7D\u0175\u1E8B\xFD\u017E\xC1\u0181\xC7\xD0\xC9\u0191\u011C\u0124\xCE\u0134\u0136\u013B\u1E40\xD1\xD6\xDE\u01EA\u0154\u0160\u0162\xDB\u1E7C\u0174\u1E8A\xDD\u017D";
function pseudoText(text) {
  const accented = text.split(/(\{\w+\})/).map(
    (part, index) => index % 2 ? part : part.replace(/[A-Za-z]/g, (letter) => ACCENTED[PLAIN.indexOf(letter)] ?? letter)
  ).join("");
  return `[!! ${accented}${"~".repeat(Math.ceil(text.length * 0.4))} !!]`;
}

// Buba Obsidian record editor / src/core/i18n/dict/bases.ts
var t = translator({ en: {
  dragToMove: "Drag to move",
  insertPlaceChanged: "The original insertion point has changed.",
  insertFailed: "Not inserted: {error}",
  uploadFailed: "Couldn't upload: {error}",
  writeSomething: "Write something\u2026",
  pageContent: "Content",
  portableFilesRemain: "{error} Uploaded files are available in the database\u2019s attachment picker."
}, ru: {
  dragToMove: "\u041F\u0435\u0440\u0435\u0442\u0430\u0449\u0438\u0442\u0435, \u0447\u0442\u043E\u0431\u044B \u043F\u0435\u0440\u0435\u0441\u0442\u0430\u0432\u0438\u0442\u044C",
  insertPlaceChanged: "\u0418\u0441\u0445\u043E\u0434\u043D\u043E\u0435 \u043C\u0435\u0441\u0442\u043E \u0432\u0441\u0442\u0430\u0432\u043A\u0438 \u0438\u0437\u043C\u0435\u043D\u0438\u043B\u043E\u0441\u044C.",
  insertFailed: "\u041D\u0435 \u0432\u0441\u0442\u0430\u0432\u043B\u0435\u043D\u043E: {error}",
  uploadFailed: "\u041D\u0435 \u0443\u0434\u0430\u043B\u043E\u0441\u044C \u0437\u0430\u0433\u0440\u0443\u0437\u0438\u0442\u044C: {error}",
  writeSomething: "\u041D\u0430\u043F\u0438\u0448\u0438\u0442\u0435 \u0447\u0442\u043E-\u043D\u0438\u0431\u0443\u0434\u044C\u2026",
  pageContent: "\u0421\u043E\u0434\u0435\u0440\u0436\u0438\u043C\u043E\u0435",
  portableFilesRemain: "{error} \u0417\u0430\u0433\u0440\u0443\u0436\u0435\u043D\u043D\u044B\u0435 \u0444\u0430\u0439\u043B\u044B \u0434\u043E\u0441\u0442\u0443\u043F\u043D\u044B \u0447\u0435\u0440\u0435\u0437 \xAB\u0412\u0441\u0442\u0430\u0432\u0438\u0442\u044C \u0432\u043B\u043E\u0436\u0435\u043D\u0438\u0435 \u0438\u0437 \u0431\u0430\u0437\u044B\xBB."
} });

// Buba Obsidian record editor / src/bases/markdown-block-presentation.ts
import { foldable, foldEffect, foldedRanges, syntaxTree, unfoldEffect } from "@codemirror/language";
import { EditorState } from "@codemirror/state";
import {
  Decoration,
  ViewPlugin
} from "@codemirror/view";
import { isParagraphListFold, markdownBlockAt as markdownBlockAt2 } from "../model/released-markdown-blocks.mjs";
var separatorLine = Decoration.line({ class: "buba-list-separator" });
var orphanFoldLine = Decoration.line({ class: "buba-orphan-list-fold" });
function blockLineDecorations(state, visibleRanges) {
  const { doc, selection } = state;
  const text = doc.toString();
  const marks = [];
  let previous = 0;
  for (const { from, to } of visibleRanges) {
    const last = doc.lineAt(to).number;
    for (let n = Math.max(previous + 1, doc.lineAt(from).number); n <= last; n++) {
      const line = doc.line(n);
      const block = markdownBlockAt2(text, line.from);
      if (block?.separator && !selection.ranges.some(({ head }) => head >= line.from && head <= line.to))
        marks.push(separatorLine.range(line.from));
      if (block?.kind === "paragraph") {
        const fold = foldable(state, line.from, line.to);
        if (fold && isParagraphListFold(text, line.from, fold.to))
          marks.push(orphanFoldLine.range(line.from));
      }
    }
    previous = last;
  }
  return Decoration.set(marks);
}
function removeOrphanListFolds(state) {
  const ranges = foldedRanges(state);
  const effects = [];
  if (ranges.size) {
    const doc = state.doc.toString();
    ranges.between(0, doc.length, (from, to) => {
      if (isParagraphListFold(doc, from, to)) effects.push(unfoldEffect.of({ from, to }));
    });
  }
  return effects;
}
var _destroyed, _a;
var markdownBlockPresentation = [
  ViewPlugin.fromClass(
    (_a = class {
      constructor(view) {
        __publicField(this, "decorations");
        __privateAdd(this, _destroyed, false);
        this.decorations = blockLineDecorations(view.state, view.visibleRanges);
        if (foldedRanges(view.state).size)
          queueMicrotask(() => {
            if (__privateGet(this, _destroyed)) return;
            const effects = removeOrphanListFolds(view.state);
            if (effects.length) view.dispatch({ effects });
          });
      }
      update(u) {
        if (u.docChanged || u.viewportChanged || u.selectionSet || syntaxTree(u.startState) !== syntaxTree(u.state))
          this.decorations = blockLineDecorations(u.state, u.view.visibleRanges);
      }
      destroy() {
        __privateSet(this, _destroyed, true);
      }
    }, _destroyed = new WeakMap(), _a),
    { decorations: (plugin) => plugin.decorations }
  ),
  EditorState.transactionExtender.of((tr) => {
    if (!(tr.docChanged && foldedRanges(tr.startState).size) && !tr.effects.some((e) => e.is(foldEffect)))
      return null;
    const effects = removeOrphanListFolds(tr.state);
    return effects.length ? { effects } : null;
  })
];

// Buba Obsidian record editor / src/bases/markdown-block-editing.ts
var visibleHandle = /* @__PURE__ */ new WeakMap();
var _events, _drag, _current, _preview, _cachedDoc, _text, _frame, _hoverFrame, _hoverPoint, _hideTimer, _anchorObserver, _observed, _MarkdownBlockControls_instances, hoverAt_fn, refreshHover_fn, available_fn, document_fn, keep_fn, observe_fn, hide_fn, hideSoon_fn, show_fn, hoverBlock_fn, plan_fn, start_fn, over_fn, finish_fn, cancel_fn, apply_fn, moveWithKey_fn;
var MarkdownBlockControls = class {
  constructor(view, writable, host) {
    __privateAdd(this, _MarkdownBlockControls_instances);
    __publicField(this, "view");
    __publicField(this, "writable");
    __publicField(this, "handle");
    __publicField(this, "marker");
    __privateAdd(this, _events, new AbortController());
    __privateAdd(this, _drag, null);
    __privateAdd(this, _current, null);
    __privateAdd(this, _preview, null);
    __privateAdd(this, _cachedDoc, null);
    __privateAdd(this, _text, "");
    __privateAdd(this, _frame, null);
    __privateAdd(this, _hoverFrame, null);
    __privateAdd(this, _hoverPoint, null);
    __privateAdd(this, _hideTimer, null);
    __privateAdd(this, _anchorObserver);
    __privateAdd(this, _observed, null);
    this.view = view;
    this.writable = writable;
    this.host = host;
    this.focusFrame = null;
    this.gripScope = null;
    const doc = view.dom.ownerDocument;
    view.dom.classList.add("buba-block-editor");
    const Observer = doc.defaultView?.ResizeObserver;
    __privateSet(this, _anchorObserver, Observer ? new Observer(() => __privateMethod(this, _MarkdownBlockControls_instances, refreshHover_fn).call(this)) : null);
    const handle = this.handle = doc.createElement("button");
    handle.type = "button";
    handle.classList.add("clickable-icon", "buba-markdown-block-handle");
    const handleLabel = host ? blockMenuText("blockHandle") : t("dragToMove");
    handle.setAttribute("aria-label", handleLabel);
    handle.title = handleLabel;
    if (host) handle.setAttribute("aria-haspopup", "menu");
    handle.hidden = true;
    setIcon(handle, "grip-vertical");
    this.marker = doc.createElement("div");
    this.marker.classList.add("buba-markdown-block-drop");
    this.marker.hidden = true;
    this.marker.setAttribute("aria-hidden", "true");
    handle.classList.add("buba-portable-markdown-overlay");
    this.marker.classList.add("buba-portable-markdown-overlay");
    // Keep the focusable grip inside the active modal, above its scrolling content.
    const modal = view.dom.closest(".modal");
    this.gripParentScope = modal ? host?.keyScope : host?.app?.scope;
    (modal ?? doc.body).append(handle);
    doc.body.append(this.marker);
    const events = { signal: __privateGet(this, _events).signal };
    const hover = (event) => {
      if (__privateGet(this, _drag) || event.buttons || event.pointerType === "touch") return;
      const hit = event.target;
      if (!hit?.closest) return;
      if (this.handleHasFocus) return __privateMethod(this, _MarkdownBlockControls_instances, refreshHover_fn).call(this);
      if (this.handle.contains(hit)) {
        __privateSet(this, _hoverPoint, { x: event.clientX, y: event.clientY });
        return __privateMethod(this, _MarkdownBlockControls_instances, keep_fn).call(this);
      }
      __privateMethod(this, _MarkdownBlockControls_instances, hoverAt_fn).call(this, event.clientX, event.clientY, hit);
    };
    doc.addEventListener("pointerover", hover, { ...events, capture: true, passive: true });
    doc.addEventListener("pointermove", hover, { ...events, capture: true, passive: true });
    doc.addEventListener(
      "pointerout",
      (event) => {
        if (!event.relatedTarget && !__privateGet(this, _drag) && !this.handleHasFocus) {
          __privateSet(this, _hoverPoint, null);
          __privateMethod(this, _MarkdownBlockControls_instances, hide_fn).call(this);
        }
      },
      { ...events, capture: true }
    );
    view.dom.addEventListener("focusout", () => __privateMethod(this, _MarkdownBlockControls_instances, hideSoon_fn).call(this), events);
    handle.addEventListener("focus", () => {
      __privateSet(this, _hoverPoint, null);
      this.trackFocusedBlock();
      this.pushGripScope();
    }, events);
    handle.addEventListener("pointerenter", () => __privateMethod(this, _MarkdownBlockControls_instances, keep_fn).call(this), events);
    handle.addEventListener("pointerleave", () => __privateMethod(this, _MarkdownBlockControls_instances, hideSoon_fn).call(this), events);
    handle.addEventListener("blur", () => {
      this.popGripScope();
      this.stopFocusTracking();
      __privateMethod(this, _MarkdownBlockControls_instances, hideSoon_fn).call(this);
    }, events);
    handle.addEventListener("pointerdown", (e) => __privateMethod(this, _MarkdownBlockControls_instances, start_fn).call(this, e), events);
    handle.addEventListener("pointermove", (e) => __privateMethod(this, _MarkdownBlockControls_instances, over_fn).call(this, e), events);
    handle.addEventListener("pointerup", (e) => __privateMethod(this, _MarkdownBlockControls_instances, finish_fn).call(this, e), events);
    if (host) {
      handle.addEventListener("contextmenu", (e) => {
        const block = __privateGet(this, _current);
        if (!block || __privateGet(this, _drag)) return;
        e.preventDefault();
        e.stopPropagation();
        showBlockMenu(view, host, block, { x: e.clientX, y: e.clientY });
      }, events);
      handle.addEventListener("click", (e) => {
        if (e.detail === 0) this.openKeyboardMenu();
      }, events);
    }
    handle.addEventListener("lostpointercapture", () => __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this), events);
    handle.addEventListener("pointercancel", () => __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this), events);
    handle.addEventListener("dragstart", (e) => e.preventDefault(), events);
    handle.addEventListener("keydown", (e) => __privateMethod(this, _MarkdownBlockControls_instances, moveWithKey_fn).call(this, e), events);
    doc.addEventListener(
      "keydown",
      (e) => {
        __privateSet(this, _hoverPoint, null);
        if (e.key === "Escape" && __privateGet(this, _drag)) {
          __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this);
          e.preventDefault();
        }
      },
      { ...events, capture: true }
    );
    const relayout = () => {
      if (__privateGet(this, _drag) || (!this.handleHasFocus && !__privateGet(this, _hoverPoint)))
        __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this);
      else __privateMethod(this, _MarkdownBlockControls_instances, refreshHover_fn).call(this);
    };
    doc.addEventListener("scroll", relayout, { ...events, capture: true, passive: true });
    doc.defaultView?.addEventListener(
      "blur",
      () => {
        __privateSet(this, _hoverPoint, null);
        __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this);
      },
      events
    );
    doc.defaultView?.addEventListener("resize", relayout, events);
  }
  get handleHasFocus() {
    return this.handle.ownerDocument.activeElement === this.handle;
  }
  openKeyboardMenu() {
    const handle = this.handle;
    if (!handle.isConnected || handle.hidden || __privateGet(this, _drag)) return false;
    const block = this.handleHasFocus ? this.repositionFocusedBlock() : __privateGet(this, _current);
    if (!block) return false;
    const rect = handle.getBoundingClientRect();
    showBlockMenu(this.view, this.host, block, { x: rect.left, y: rect.bottom });
    return true;
  }
  pushGripScope() {
    const keymap = this.host?.app?.keymap;
    const handle = this.handle;
    if (!keymap || !this.gripParentScope || this.gripScope ||
        !this.handleHasFocus || !handle.isConnected || handle.hidden) return;
    const scope = new Scope(this.gripParentScope);
    // Obsidian may consume Enter in its window keymap before the native button sees it.
    scope.register([], "Enter", (event) => {
      if (this.gripScope !== scope || event.target !== handle || !this.handleHasFocus ||
          !handle.isConnected || handle.hidden || __privateGet(this, _drag) ||
          event.defaultPrevented || event.isComposing || event.keyCode === 229 ||
          event.key !== "Enter" || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (event.repeat || this.openKeyboardMenu()) return false;
    });
    this.gripScope = scope;
    keymap.pushScope(scope);
  }
  popGripScope() {
    const scope = this.gripScope;
    if (!scope) return;
    this.gripScope = null;
    this.host.app.keymap.popScope(scope);
  }
  repositionFocusedBlock() {
    const block = __privateGet(this, _current);
    if (!block || __privateGet(this, _cachedDoc) !== this.view.state.doc) {
      __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this);
      return null;
    }
    __privateMethod(this, _MarkdownBlockControls_instances, show_fn).call(this, block);
    return this.handle.hidden ? null : block;
  }
  trackFocusedBlock() {
    const win = this.handle.ownerDocument.defaultView;
    if (!win || this.focusFrame !== null) return;
    let previous;
    const check = () => {
      this.focusFrame = null;
      if (!this.handleHasFocus || !this.handle.isConnected || this.handle.hidden) {
        this.popGripScope();
        return;
      }
      if (!__privateGet(this, _current) || __privateGet(this, _drag)) return;
      // A preceding embed can shift the line without resizing it or scrolling the editor.
      const anchor = __privateGet(this, _observed) ?? this.view.contentDOM;
      const {left, top, right, bottom} = anchor.getBoundingClientRect();
      if (previous?.anchor !== anchor || previous.left !== left || previous.top !== top ||
          previous.right !== right || previous.bottom !== bottom) {
        previous = {anchor, left, top, right, bottom};
        if (!this.repositionFocusedBlock()) return;
      }
      this.focusFrame = win.requestAnimationFrame(check);
    };
    check();
  }
  stopFocusTracking() {
    if (this.focusFrame === null) return;
    this.handle.ownerDocument.defaultView?.cancelAnimationFrame(this.focusFrame);
    this.focusFrame = null;
  }
  update(update) {
    if (update.docChanged) __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this);
    if (update.geometryChanged || update.viewportChanged) __privateMethod(this, _MarkdownBlockControls_instances, refreshHover_fn).call(this);
    if (!(update.focusChanged || update.selectionSet) || __privateGet(this, _drag) || !this.view.hasFocus) return;
    const win = this.view.dom.ownerDocument.defaultView;
    if (!win || __privateGet(this, _frame) !== null) return;
    __privateSet(this, _frame, win.requestAnimationFrame(() => {
      __privateSet(this, _frame, null);
      if (!this.view.hasFocus || __privateGet(this, _drag)) return;
      const block = markdownBlockAt3(__privateMethod(this, _MarkdownBlockControls_instances, document_fn).call(this), this.view.state.selection.main.head);
      if (block) __privateMethod(this, _MarkdownBlockControls_instances, show_fn).call(this, block);
      else __privateMethod(this, _MarkdownBlockControls_instances, hide_fn).call(this);
    }));
  }
  destroy() {
    this.view.dom.removeClass("buba-block-editor", "has-wide-block-rail");
    __privateGet(this, _events).abort();
    __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this);
    if (__privateGet(this, _frame) !== null) this.view.dom.ownerDocument.defaultView?.cancelAnimationFrame(__privateGet(this, _frame));
    if (__privateGet(this, _hoverFrame) !== null)
      this.view.dom.ownerDocument.defaultView?.cancelAnimationFrame(__privateGet(this, _hoverFrame));
    this.handle.remove();
    this.marker.remove();
  }
};
_events = new WeakMap();
_drag = new WeakMap();
_current = new WeakMap();
_preview = new WeakMap();
_cachedDoc = new WeakMap();
_text = new WeakMap();
_frame = new WeakMap();
_hoverFrame = new WeakMap();
_hoverPoint = new WeakMap();
_hideTimer = new WeakMap();
_anchorObserver = new WeakMap();
_observed = new WeakMap();
_MarkdownBlockControls_instances = new WeakSet();
hoverAt_fn = function(x, y, hit) {
  const view = this.view;
  const inside = ownsMarkdownSurface(view, hit);
  const page = view.dom.closest(".buba-base-page");
  const ownMargin = hit.contains(view.dom) && !!page && hit.closest(".buba-base-page") === page;
  if (!inside && !ownMargin) {
    __privateSet(this, _hoverPoint, null);
    return __privateMethod(this, _MarkdownBlockControls_instances, hide_fn).call(this);
  }
  __privateSet(this, _hoverPoint, { x, y });
  const block = __privateMethod(this, _MarkdownBlockControls_instances, hoverBlock_fn).call(this, x, y, inside);
  if (block) __privateMethod(this, _MarkdownBlockControls_instances, show_fn).call(this, block);
  else __privateMethod(this, _MarkdownBlockControls_instances, hide_fn).call(this);
};
// PDF and other embeds finish layout after the pointer may already be motionless in the rail.
refreshHover_fn = function() {
  const win = this.view.dom.ownerDocument.defaultView;
  if (!win || (!this.handleHasFocus && !__privateGet(this, _hoverPoint)) ||
      __privateGet(this, _hoverFrame) !== null || __privateGet(this, _drag)) return;
  __privateSet(this, _hoverFrame, win.requestAnimationFrame(() => {
    __privateSet(this, _hoverFrame, null);
    if (__privateGet(this, _drag)) return;
    // Reposition the keyboard grip without selecting whatever moved under the pointer.
    if (this.handleHasFocus) return this.repositionFocusedBlock();
    const point = __privateGet(this, _hoverPoint);
    if (!point) return;
    const hit = this.handle.ownerDocument.elementFromPoint(point.x, point.y);
    if (hit && this.handle.contains(hit) && __privateGet(this, _current)) {
      __privateMethod(this, _MarkdownBlockControls_instances, show_fn).call(this, __privateGet(this, _current));
    } else if (hit) __privateMethod(this, _MarkdownBlockControls_instances, hoverAt_fn).call(this, point.x, point.y, hit);
  }));
};
available_fn = function() {
  return !this.view.composing && !this.view.state.readOnly && this.view.state.facet(EditorView.editable) && this.writable();
};
document_fn = function() {
  const doc = this.view.state.doc;
  if (__privateGet(this, _cachedDoc) !== doc) {
    __privateSet(this, _cachedDoc, doc);
    __privateSet(this, _text, doc.toString());
  }
  return __privateGet(this, _text);
};
keep_fn = function() {
  if (__privateGet(this, _hideTimer) !== null) this.view.dom.ownerDocument.defaultView?.clearTimeout(__privateGet(this, _hideTimer));
  __privateSet(this, _hideTimer, null);
};
observe_fn = function(anchor) {
  if (__privateGet(this, _observed) === anchor) return;
  __privateGet(this, _anchorObserver)?.disconnect();
  __privateSet(this, _observed, anchor);
  if (anchor) __privateGet(this, _anchorObserver)?.observe(anchor);
};
hide_fn = function() {
  this.popGripScope();
  this.stopFocusTracking();
  __privateMethod(this, _MarkdownBlockControls_instances, observe_fn).call(this, null);
  __privateMethod(this, _MarkdownBlockControls_instances, keep_fn).call(this);
  if (this.handle.hidden && this.marker.hidden && !__privateGet(this, _current)) return;
  this.handle.hidden = true;
  this.marker.hidden = true;
  __privateSet(this, _current, null);
  if (visibleHandle.get(this.handle.ownerDocument) === this)
    visibleHandle.delete(this.handle.ownerDocument);
};
hideSoon_fn = function() {
  __privateMethod(this, _MarkdownBlockControls_instances, keep_fn).call(this);
  const win = this.view.dom.ownerDocument.defaultView;
  if (!win || __privateGet(this, _drag)) return;
  __privateSet(this, _hideTimer, win.setTimeout(() => {
    if (!__privateGet(this, _drag) && !this.handleHasFocus && !this.handle.matches(":hover"))
      __privateMethod(this, _MarkdownBlockControls_instances, hide_fn).call(this);
  }, 140));
};
show_fn = function(block) {
  var _a2;
  __privateMethod(this, _MarkdownBlockControls_instances, keep_fn).call(this);
  if (block.separator || !__privateMethod(this, _MarkdownBlockControls_instances, available_fn).call(this)) return __privateMethod(this, _MarkdownBlockControls_instances, hide_fn).call(this);
  const { anchor, top, bottom, left, railLeft, gripTop, gripBottom, gripInkHeight } = blockGeometry(
    this.view,
    block
  );
  const doc = this.view.dom.ownerDocument;
  const page = this.view.dom.closest(".buba-base-page-main")?.getBoundingClientRect();
  const low = Math.max(top, page?.top ?? 0, 0);
  const high = Math.min(bottom, page?.bottom ?? Infinity, doc.defaultView?.innerHeight ?? Infinity);
  const half = Math.min(this.view.defaultLineHeight, Math.max(0, high - low)) / 2;
  const center = (gripTop + gripBottom) / 2;
  const y = center < low ? low + half : Math.min(center, high - Math.min(half, 1));
  const hit = doc.elementFromPoint(left + 2, y);
  if (low >= high || !hit || !this.view.dom.contains(hit)) return __privateMethod(this, _MarkdownBlockControls_instances, hide_fn).call(this);
  const compact = page !== void 0 && railLeft - page.left < 48;
  this.view.dom.toggleClass("has-wide-block-rail", !compact);
  this.handle.toggleClass("is-compact-rail", compact);
  this.handle.style.left = Math.max(compact ? 12 : 24, railLeft - (compact ? 15 : 4)) + "px";
  this.handle.style.top = y + "px";
  this.handle.setCssProps({
    "--buba-grip-art-limit": gripInkHeight ? `${gripInkHeight * 4 / 3}px` : "none"
  });
  const active = visibleHandle.get(this.handle.ownerDocument);
  if (active && active !== this) {
    if (__privateGet(active, _drag) || active.handleHasFocus) return;
    __privateMethod(_a2 = active, _MarkdownBlockControls_instances, hide_fn).call(_a2);
  }
  __privateMethod(this, _MarkdownBlockControls_instances, observe_fn).call(this, anchor);
  visibleHandle.set(this.handle.ownerDocument, this);
  this.handle.hidden = false;
  __privateSet(this, _current, block);
};
hoverBlock_fn = function(x, y, inside) {
  const view = this.view;
  const box = view.dom.getBoundingClientRect();
  if (y < box.top || y >= box.bottom) return null;
  const railWidth = markdownRailWidth;
  if (x < box.left - railWidth || x > box.right) return null;
  const pos = markdownPositionAt(view, x, y, inside);
  const block = markdownBlockAt3(__privateMethod(this, _MarkdownBlockControls_instances, document_fn).call(this), pos);
  if (!block || block.separator) return null;
  const bounds = blockGeometry(view, block);
  if (x < Math.min(bounds.railLeft, bounds.left) - railWidth || x > bounds.left + bounds.width) return null;
  if (!inside && x > bounds.left + 2) return null;
  const gap = Math.max(0, bounds.top - y, y - bounds.bottom);
  return gap <= view.defaultLineHeight ? block : null;
};
plan_fn = function(source, target) {
  if (__privateGet(this, _preview)?.from === target.block.from && __privateGet(this, _preview).side === target.side)
    return __privateGet(this, _preview).move;
  const move = moveMarkdownBlock(__privateMethod(this, _MarkdownBlockControls_instances, document_fn).call(this), source, target.block, target.side);
  __privateSet(this, _preview, { from: target.block.from, side: target.side, move });
  return move;
};
start_fn = function(e) {
  if (e.button !== 0 || !e.isPrimary || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey || !__privateGet(this, _current) || !__privateMethod(this, _MarkdownBlockControls_instances, available_fn).call(this))
    return;
  e.preventDefault();
  __privateSet(this, _hoverPoint, null);
  __privateMethod(this, _MarkdownBlockControls_instances, keep_fn).call(this);
  this.handle.setPointerCapture(e.pointerId);
  __privateSet(this, _drag, {
    source: __privateGet(this, _current),
    doc: this.view.state.doc,
    pointer: e.pointerId,
    x: e.clientX,
    y: e.clientY,
    active: false
  });
};
over_fn = function(e) {
  const drag = __privateGet(this, _drag);
  if (!drag || drag.pointer !== e.pointerId) return;
  if (!__privateMethod(this, _MarkdownBlockControls_instances, available_fn).call(this) || drag.doc !== this.view.state.doc) return __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this);
  if (!drag.active && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) return;
  drag.active = true;
  const target = markdownDropAt(this.view, __privateMethod(this, _MarkdownBlockControls_instances, document_fn).call(this), e.clientX, e.clientY, drag.source);
  this.marker.hidden = !target || !__privateMethod(this, _MarkdownBlockControls_instances, plan_fn).call(this, drag.source, target);
  if (target && !this.marker.hidden) {
    this.marker.dataset.side = target.side;
    this.marker.dataset.depth = String(target.depth);
    this.marker.style.left = target.left + "px";
    this.marker.style.top = target.edge + "px";
    this.marker.style.width = target.width + "px";
  }
};
finish_fn = function(e) {
  const drag = __privateGet(this, _drag);
  if (!drag || drag.pointer !== e.pointerId) return;
  const target = drag.active && __privateMethod(this, _MarkdownBlockControls_instances, available_fn).call(this) && drag.doc === this.view.state.doc ? markdownDropAt(this.view, __privateMethod(this, _MarkdownBlockControls_instances, document_fn).call(this), e.clientX, e.clientY, drag.source) : null;
  const move = target && __privateMethod(this, _MarkdownBlockControls_instances, plan_fn).call(this, drag.source, target);
  __privateMethod(this, _MarkdownBlockControls_instances, cancel_fn).call(this);
  if (!drag.active && this.host && drag.doc === this.view.state.doc &&
      Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 5) {
    return showBlockMenu(this.view, this.host, drag.source, { x: e.clientX, y: e.clientY });
  }
  __privateMethod(this, _MarkdownBlockControls_instances, apply_fn).call(this, move);
};
cancel_fn = function() {
  const drag = __privateGet(this, _drag);
  __privateSet(this, _drag, null);
  __privateSet(this, _preview, null);
  if (drag && this.handle.hasPointerCapture(drag.pointer)) this.handle.releasePointerCapture(drag.pointer);
  __privateMethod(this, _MarkdownBlockControls_instances, hide_fn).call(this);
};
apply_fn = function(move) {
  if (!move) return;
  const { from, to, insert } = move;
  const sel = this.view.state.selection;
  const selection = EditorSelection.create(
    sel.ranges.map((r) => EditorSelection.range(move.mapOffset(r.anchor), move.mapOffset(r.head))),
    sel.mainIndex
  );
  this.view.dispatch({ changes: { from, to, insert }, selection, userEvent: "move.drop" });
  this.view.focus();
};
moveWithKey_fn = function(e) {
  const source = __privateGet(this, _current);
  if (!source || !__privateMethod(this, _MarkdownBlockControls_instances, available_fn).call(this) || e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
  e.preventDefault();
  const dir = e.key === "ArrowUp" ? -1 : 1, doc = this.view.state.doc;
  let number = doc.lineAt(dir < 0 ? source.from : source.to).number + dir;
  while (number >= 1 && number <= doc.lines) {
    const line = doc.line(number);
    const block = markdownBlockAt3(__privateMethod(this, _MarkdownBlockControls_instances, document_fn).call(this), line.from);
    if (block && !block.separator) {
      __privateMethod(this, _MarkdownBlockControls_instances, apply_fn).call(this, moveMarkdownBlock(__privateMethod(this, _MarkdownBlockControls_instances, document_fn).call(this), source, block, dir < 0 ? "before" : "after"));
      return;
    }
    if (line.text.trim()) return;
    number += dir;
  }
};
function blockEnter(view, soft) {
  const state = view.state, sel = state.selection.main;
  if (view.composing || state.readOnly || !state.facet(EditorView.editable) || state.selection.ranges.length !== 1)
    return false;
  const doc = state.doc.toString();
  const block = markdownBlockAt3(doc, sel.from);
  if (!block || sel.to > block.to) return false;
  let insert;
  const line = state.doc.lineAt(sel.from);
  if (block.kind === "blank") {
    const parent = block.parentFrom === void 0 ? null : markdownBlockAt3(doc, block.parentFrom);
    const column = parent ? markdownItemInsertion2(doc, parent)?.column ?? 0 : 0;
    insert = "\n" + (line.text.slice(0, sel.from - line.from) || " ".repeat(column));
  } else {
    if (block.kind !== "paragraph" && !(block.kind === "heading" && !soft && sel.empty && sel.to === block.to))
      return false;
    const continuation = block.parentFrom === void 0 ? "" : /^[ \t]*/.exec(line.text)[0];
    insert = (soft ? "\n" : "\n\n") + continuation;
  }
  view.dispatch({
    ...state.replaceSelection(insert),
    scrollIntoView: true,
    annotations: Transaction.userEvent.of("input.type")
  });
  return true;
}
function markdownBlockEditing(writable, context) {
  const host = context ? { ...context, writable } : undefined;
  return [
    markdownBlockPresentation,
    host ? Prec.highest(recordBlockObjects(host, showBlockMenu, renderedAt)) : [],
    Platform.isMobile ? Prec.highest(EditorView.domEventHandlers({ dragstart: () => true, drop: () => true })) : ViewPlugin2.define((view) => new MarkdownBlockControls(view, writable, host)),
    Prec.highest(
      EditorView.domEventHandlers({
        keydown(event, view) {
          if (event.key !== "Enter" || event.defaultPrevented || event.isComposing || event.keyCode === 229 || event.ctrlKey || event.altKey || event.metaKey || !writable())
            return false;
          const doc = view.dom.ownerDocument;
          const popup = doc.querySelectorAll(".suggestion-container, .cm-tooltip-autocomplete");
          if ([...popup].some((el) => el.getClientRects().length)) return false;
          return blockEnter(view, event.shiftKey);
        }
      })
    )
  ];
}

// Buba Obsidian record editor / src/core/bases/page-drop.ts
function bodyStart(doc) {
  if (!/^---\r?\n/.test(doc)) return 0;
  const close = /\r?\n---[ \t]*(\r?\n|$)/g;
  close.lastIndex = 3;
  const m = close.exec(doc);
  return m ? m.index + m[0].length : 0;
}
function dropChange(doc, line, place, text) {
  const start = bodyStart(doc);
  const atEnd = () => {
    const lastEmpty = doc.length === start || doc.endsWith("\n");
    return { from: doc.length, insert: (lastEmpty ? "" : "\n") + text };
  };
  if (place === "end") return atEnd();
  if (line.from < start) {
    if (start >= doc.length) return atEnd();
    return { from: start, insert: `${text}
` };
  }
  if (doc.slice(line.from, line.to).trim() === "") return { from: line.from, insert: text };
  if (place === "before") return { from: line.from, insert: `${text}
` };
  return { from: line.to, insert: `
${text}` };
}

// <stdin>
function spotAt(area, x, y, movingImage = false) {
  const cm = area.querySelector(".cm-editor");
  const view = cm ? EditorView2.findFromDOM(cm) : null;
  const box = area.getBoundingClientRect();
  if (!view)
    return {
      view: null,
      place: "end",
      line: { from: 0, to: 0 },
      y: box.bottom,
      left: box.left,
      width: box.width
    };
  const content = view.contentDOM.getBoundingClientRect();
  const end = () => ({
    view,
    place: "end",
    line: { from: 0, to: 0 },
    y: content.bottom,
    left: content.left,
    width: content.width
  });
  const text = view.state.doc.toString();
  const target = markdownDropAt(view, text, x, y);
  if (target && (movingImage || isMarkdownItem(target.block) || target.block.kind === "blank")) {
    return {
      view,
      place: target.side === "before" ? "before" : "after",
      line: target.block,
      y: target.edge,
      left: target.left,
      width: target.width,
      target: { block: target.block, side: target.side }
    };
  }
  if (y >= content.bottom - 2) {
    if (!movingImage) return end();
    let block2 = markdownBlockAt4(text, text.trimEnd().length);
    while (block2?.parentFrom !== void 0) block2 = markdownBlockAt4(text, block2.parentFrom);
    return block2 && !block2.separator ? { ...end(), target: { block: block2, side: "after" } } : null;
  }
  if (movingImage) return null;
  const px = Math.min(Math.max(x, content.left + 1), content.right - 1);
  const pos = view.posAtCoords({ x: px, y: Math.max(y, content.top + 1) }, false);
  const blockAtPointer = markdownBlockAt4(text, pos);
  if (blockAtPointer && (isMarkdownItem(blockAtPointer) || blockAtPointer.kind === "blank")) return null;
  const block = view.lineBlockAt(pos);
  const top = view.documentTop + block.top;
  const bottom = view.documentTop + block.bottom;
  const before = y < (top + bottom) / 2;
  const line = view.state.doc.lineAt(pos);
  return {
    view,
    place: before ? "before" : "after",
    line: { from: line.from, to: line.to },
    y: before ? top : bottom,
    left: content.left,
    width: content.width
  };
}
function insertAtTarget(doc, target, text) {
  const { block, side } = target;
  if (block.kind === "blank") return insertMarkdownInBlank(doc, block, text);
  return insertMarkdownInItem(doc, block, text, side);
}
var trackInsertion = StateEffect.define();
var insertionRanges = StateField.define({
  create: () => /* @__PURE__ */ new Map(),
  update(previous, transaction) {
    if (!previous.size && !transaction.effects.length) return previous;
    const next = new Map(previous);
    const { changes } = transaction;
    if (!changes.empty)
      for (const [id, range] of previous) {
        let touched = false;
        changes.iterChangedRanges((from, to) => {
          if (from < range.to && to > range.from) touched = true;
        });
        if (touched) next.delete(id);
        else {
          const from = changes.mapPos(range.from, 1);
          next.set(id, { from, to: range.from === range.to ? from : changes.mapPos(range.to, -1) });
        }
      }
    for (const effect of transaction.effects)
      if (effect.is(trackInsertion)) {
        if (effect.value.range) next.set(effect.value.id, effect.value.range);
        else next.delete(effect.value.id);
      }
    return next;
  }
});
function externalText(dt) {
  const links = dt.getData("text/uri-list").split(/\r?\n/).filter((s) => s.trim() && !s.startsWith("#"));
  const text = links.length ? links.join("\n") : dt.getData("text/plain");
  return text.trim() ? text : "";
}
export {
  bodyStart,
  dropChange,
  externalText,
  insertAtTarget,
  insertionRanges,
  markdownBlockEditing,
  pickLanguage as pickRecordEditorLanguage,
  t as recordEditorText,
  setLanguage as setRecordEditorLanguage,
  spotAt,
  trackInsertion
};
