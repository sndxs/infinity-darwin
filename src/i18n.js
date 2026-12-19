// LANGUAGES (2026-12-18, the creator's request): English, Spanish, Chinese.
//
// The game's text is written in English in the code. A translation is a
// dictionary from the English text to the other language (src/lang/*.js),
// applied where text reaches the screen or the voice (ui.js, dialog.js,
// prefs.js speak). So nothing else in the code has to change, and anything
// not yet translated simply stays in English.
//
// A dictionary key may contain {0}, {1}... for the parts that change
// ("Seen {0}x · {1} individuals"); the parts are carried over, and translated
// too when they are themselves in the dictionary ("ON" -> "SÍ").
import { getPrefs, setPref } from './prefs.js';
import es from './lang/es.js';
import zh from './lang/zh.js';

export const LANGS = [
  { code: 'en', name: 'ENGLISH', voice: 'en' },
  { code: 'es', name: 'ESPAÑOL', voice: 'es-ES' },
  { code: 'zh', name: '中文', voice: 'zh-CN' },
];

const guess = () => {
  try { const l = (navigator.language || 'en').toLowerCase(); return l.startsWith('es') ? 'es' : l.startsWith('zh') ? 'zh' : 'en'; } catch { return 'en'; }
};
export const lang = () => getPrefs().lang || guess();
export const langInfo = () => LANGS.find((l) => l.code === lang()) || LANGS[0];
export function setLang(code) { setPref('lang', code); cache.clear(); }
export function nextLang() { const i = LANGS.findIndex((l) => l.code === lang()); setLang(LANGS[(i + 1) % LANGS.length].code); }

// where one sentence ends and the next begins
const SENT = /(?<=[.!?…])\s+(?=[A-Z0-9"'(¿¡{])/; // { : a key whose next sentence is a placeholder
const esc = (s) => s.replace(/[.*+?^$()|[\]\\]/g, '\\$&');
function compile(dict) {
  const exact = new Map(), pats = [];
  for (const [k, v] of Object.entries(dict)) {
    if (/\{\d\}/.test(k)) {
      const order = [...k.matchAll(/\{(\d)\}/g)].map((m) => +m[1]);
      const re = new RegExp(`^${esc(k).replace(/\{\d\}/g, '([\\s\\S]+?)')}$`);
      const lit = k.replace(/\{\d\}/g, '');
      // loose: almost no fixed words ("{0} of {1}"), so it could match any English sentence
      pats.push({ re, order, v, fixed: lit.length, multi: k.split(SENT).length > 1, wrap: /^[^{]{3,}: \{\d\}[^{]*$/.test(k), loose: (lit.match(/[A-Za-z]/g) || []).length < 6 });
    } else exact.set(k, v);
  }
  pats.sort((a, b) => b.fixed - a.fixed); // the most specific pattern first
  return { exact, pats };
}
const DICTS = { es: compile(es), zh: compile(zh) };

const cache = new Map();
// a changing part may itself be a list ("1 new species, 3 new notes"):
// each item is translated on its own, and the list joined the local way
function piece(d, s, depth) {
  const whole = lookup(d, s, depth);
  if (whole !== s || !/, |; /.test(s)) return whole;
  const zh = d === DICTS.zh;
  return s.split(/(, |; )/).map((x, i) => (i % 2 ? (zh ? (x === ', ' ? '，' : '；') : x) : lookup(d, x, depth))).join('');
}
function lookup(d, s, depth) {
  const hit = d.exact.get(s);
  if (hit !== undefined) return hit;
  // a key without its final full stop, or with different outer spaces
  const trimmed = s.trim();
  if (trimmed !== s) { const t = lookup(d, trimmed, depth); return t === trimmed ? s : s.replace(trimmed, t); }
  // a message of several sentences only matches keys of several sentences
  // (a loose key like "{0} and {1}" must not swallow a whole paragraph)
  // (also inside a part: "But this morning I saw something new. {0}" holds two sentences of its own)
  const multi = depth <= 1 && s.split(SENT).length > 1;
  for (const p of d.pats) {
    // ...except a label around one whole part ("STILL OPEN: {0}"), whose part may hold sentences
    if (multi && !p.multi && !p.wrap) continue;
    const m = p.re.exec(s);
    if (!m) continue;
    const parts = [];
    p.order.forEach((n, k) => { parts[n] = depth < 2 ? piece(d, m[k + 1], depth + 1) : m[k + 1]; });
    // a loose key only counts when what it wraps is a name or number, or was itself
    // translated: otherwise "Mix essences and see" would become "Mix essences y see"
    if (p.loose && p.order.some((n, k) => (/ [a-z]{2,}\b/.test(m[k + 1]) && parts[n] === m[k + 1]) || /, |; /.test(m[k + 1]))) continue; // nor a whole list
    return p.v.replace(/\{(\d)\}/g, (_, n) => parts[+n] ?? '');
  }
  // a message of several sentences: each sentence on its own, so the
  // dictionary only needs sentences (Chinese joins them without spaces)
  if (depth <= 1) {
    const ss = s.split(SENT);
    if (ss.length > 1) {
      const zh = d === DICTS.zh;
      const out = ss.map((x) => lookup(d, x, depth));
      if (out.some((x, i) => x !== ss[i])) return out.reduce((a, x) => (a && !(zh && CJK.test(x) && CJK.test(a)) ? `${a} ${x}` : a + x), '');
    }
  }
  if (globalThis.__i18nMiss && depth === 0) globalThis.__i18nMiss.add(s); // dev: tools collect untranslated text
  return s;
}

// translate one piece of text into the player's language
export function T(s) {
  if (s == null || typeof s !== 'string' && typeof s !== 'number') return s;
  s = String(s);
  const code = lang();
  if (code === 'en' || !s.trim()) return s;
  const d = DICTS[code];
  if (!d) return s;
  const key = `${code}\u0000${s}`;
  let out = cache.get(key);
  if (out === undefined) {
    out = lookup(d, s, 0);
    if (cache.size > 20000) cache.clear();
    cache.set(key, out);
  }
  return out;
}

// only a dictionary entry for exactly this text (no patterns, no sentence
// splitting): for small pieces of a page whose whole block has no entry
export function Tx(s) {
  const d = DICTS[lang()];
  if (!d || typeof s !== 'string') return s;
  const t = s.trim();
  const hit = d.exact.get(t);
  return hit === undefined ? s : s.replace(t, hit);
}

// Chinese has no spaces: lines may break between any two characters
export const CJK = /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/;
