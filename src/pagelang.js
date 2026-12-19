// LANGUAGES ON THE WEB PAGES (cycle 118, the creator's request: the wiki and
// the pages around the game in English, Español and 中文).
//
// The pages are written in English. Each "text block" (a heading, a
// paragraph, a table cell, a list item: an element holding only text and
// inline tags) is looked up whole, inline tags included, in the game's own
// dictionaries (src/lang/*.js, built from tools/lang/*.txt). So one
// dictionary serves the game and the pages, and the language chosen on the
// title screen is the language of the pages too. Pages that draw their
// content with JavaScript (atlas, catalogues) are translated again whenever
// that content changes.
import { T, Tx, lang, setLang } from './i18n.js';

const INLINE = new Set(['A', 'B', 'I', 'EM', 'STRONG', 'SPAN', 'CODE', 'SMALL', 'BR', 'SUP', 'SUB', 'KBD', 'ABBR', 'U', 'S', 'MARK', 'IMG', 'WBR']);
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'CANVAS', 'SVG', 'PRE']);
const norm = (s) => s.replace(/\s+/g, ' ').trim();
const inlineOnly = (el) => [...el.children].every((c) => INLINE.has(c.tagName) && inlineOnly(c));
const hasWords = (s) => /[A-Za-z]{2,}/.test(s);

// The key of a block is its HTML with the tags bare ('<a href="x">FAQ</a>'
// -> '<a>FAQ</a>'): the dictionary stays readable, and a link address can
// change without breaking a translation. The attributes go back in after,
// in order, tag by tag.
export const bare = (html) => html.replace(/<(\w+)\s[^>]*>/g, '<$1>');
function dress(out, html) {
  const open = {};
  for (const m of html.matchAll(/<(\w+)(\s[^>]*)?>/g)) (open[m[1]] ||= []).push(m[0]);
  const used = {};
  return out.replace(/<(\w+)>/g, (t, name) => { const list = open[name]; const k = used[name] = (used[name] ?? -1) + 1; return list?.[Math.min(k, list.length - 1)] ?? t; });
}

// one block: its whole inner HTML is the key; otherwise each sentence of it
function block(el) {
  if (el.dataset.i18n === lang()) return;
  const src = el.dataset.i18nSrc ?? norm(el.innerHTML);
  if (!hasWords(src.replace(/<[^>]*>/g, ''))) return;
  const key = bare(src);
  const out = T(key);
  el.dataset.i18nSrc = src;
  el.dataset.i18n = lang();
  if (out !== key) { el.innerHTML = dress(out, src); return; }
  // no key for the whole block: each piece of text in it on its own
  // ('<span>gas</span> <span>burns</span>', '<b>SODIUM</b> <small>Na</small>')
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()) {
    const v = norm(n.nodeValue);
    if (!hasWords(v)) continue;
    const t = Tx(v); // exact entries only: no half-English sentences
    if (t !== v) n.nodeValue = n.nodeValue.replace(n.nodeValue.trim(), t);
  }
}

function walk(el) {
  if (SKIP.has(el.tagName) || el.classList?.contains('site-bar') || el.hasAttribute?.('data-no-i18n')) return;
  if (el !== document.body && el.hasAttribute?.('lang')) return; // already written in a language (privacy.html's three sections)
  for (const a of ['title', 'aria-label', 'placeholder', 'alt']) {
    const v = el.getAttribute?.(a);
    if (v && hasWords(v)) { const k = `i18n${a.replace('-', '')}`; const src = el.dataset[k] ?? v; el.dataset[k] = src; el.setAttribute(a, T(src)); }
  }
  if (el.children.length === 0 || inlineOnly(el)) {
    if (el.tagName !== 'BODY' && el.tagName !== 'MAIN' && hasWords(el.textContent)) return block(el);
  }
  // mixed: text next to blocks (a <div> with text and a <table>): translate the loose text nodes
  for (const n of [...el.childNodes]) {
    if (n.nodeType === 3 && hasWords(n.nodeValue)) { const t = T(norm(n.nodeValue)); if (t !== norm(n.nodeValue)) n.nodeValue = ` ${t} `; }
    else if (n.nodeType === 1) walk(n);
  }
}

// A page written in several languages (privacy.html: <section lang="es">...)
// shows the player's own, and its language links switch the language.
function ownSections() {
  const secs = [...document.querySelectorAll('section[lang]')];
  if (!secs.length) return;
  document.querySelectorAll('a[href="#en"], a[href="#es"], a[href="#zh"]').forEach((a) => a.addEventListener('click', (e) => { e.preventDefault(); setLang(a.getAttribute('href').slice(1)); location.reload(); }));
  if (secs.some((s) => s.lang === lang())) secs.forEach((s) => { s.hidden = s.lang !== lang(); });
}

export function translatePage() {
  ownSections();
  if (lang() === 'en') return;
  document.documentElement.lang = lang() === 'zh' ? 'zh-CN' : 'es';
  document.title = T(document.title);
  let busy = false;
  const run = () => { if (busy) return; busy = true; try { walk(document.body); } finally { busy = false; } };
  run();
  // content drawn later by the page's own script (atlas, catalogues, paths)
  let pending = 0;
  new MutationObserver(() => { if (busy || pending) return; pending = setTimeout(() => { pending = 0; run(); }, 30); })
    .observe(document.body, { childList: true, subtree: true });
}
