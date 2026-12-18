// A paged reader for long texts (validity arguments, about pages).
// LEFT/RIGHT change section, UP/DOWN scroll, B closes.
import { INK, MUTED } from '../ui.js';
import { audio } from '../audio.js';
import { speak, hush, getPrefs } from '../prefs.js';
// LARGE TEXT (cycles 61, 98) for books too (cycle 99)
const K = () => (getPrefs().big ? 1.3 : 1);

const STYLE = {
  '#': { color: '#3a6ec8', size: 5.5, bullet: '' },
  '+': { color: '#2a7d43', size: 5, bullet: '+ ' },
  '?': { color: '#97640f', size: 5, bullet: '? ' },
  '!': { color: '#c83a3a', size: 5, bullet: '! ' },
};

export class ReaderScene {
  constructor(game, doc, onClose) {
    this.game = game;
    this.doc = doc;
    this.onClose = onClose;
    this.opaque = true;
    this.sec = 0;
    this.scroll = 0;
    this.rows = null;
  }
  update() {
    const inp = this.game.input, n = this.doc.sections.length;
    // READ ALOUD (cycle 84) reads each section as it opens (cycle 89)
    if (this.said !== this.sec) {
      this.said = this.sec;
      const s = this.doc.sections[this.sec];
      speak([s.name + '.', ...s.lines.map((l) => (STYLE[l[0]] ? l.slice(l[1] === ' ' ? 2 : 1) : l))].join(' '));
    }
    if (inp.pressed('left')) { this.sec = (this.sec + n - 1) % n; this.scroll = 0; this.rows = null; audio.sfx('blip'); }
    if (inp.pressed('right') || inp.pressed('a')) { this.sec = (this.sec + 1) % n; this.scroll = 0; this.rows = null; audio.sfx('blip'); }
    if (inp.pressed('up')) this.scroll = Math.max(0, this.scroll - 2);
    if (inp.pressed('down')) this.scroll += 2;
    if (inp.pressed('b') || inp.pressed('start')) { hush(); this.game.pop(); this.onClose?.(); }
  }
  layout(ui) {
    const rows = [];
    for (const raw of this.doc.sections[this.sec].lines) {
      const st = STYLE[raw[0]];
      const text = st ? raw.slice(raw[1] === ' ' ? 2 : 1) : raw;
      const size = (st ? st.size : 5) * K();
      if (raw[0] === '#' && rows.length) rows.push({ t: '', size: 3 });
      const prefix = st ? st.bullet : '';
      ui.wrap(prefix + text, 158, size).forEach((l, k) => rows.push({ t: k && prefix ? '  ' + l : l, size, color: st ? st.color : INK }));
    }
    return rows;
  }
  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    ui.text(this.doc.title, 88, 5, { size: 5.5, align: 'center' });
    // tabs
    const n = this.doc.sections.length, w = 168 / n;
    this.doc.sections.forEach((s, i) => {
      const x = 4 + i * w;
      if (i === this.sec) ui.rect(x + 1, 13, w - 2, 9, '#e8e0c8');
      ui.text(s.name, x + w / 2, 15, { size: 3.6, align: 'center', color: i === this.sec ? INK : MUTED });
    });
    ui.rect(4, 22, 168, 0.5, MUTED);
    this.rows ||= this.layout(ui);
    const lh = Math.round(7 * K()), top = 26, fit = Math.floor(105 / lh);
    this.scroll = Math.min(this.scroll, Math.max(0, this.rows.length - fit));
    let y = top;
    // body text signals its key terms in CAPITALS (cycle 54 signaling, cycle 73 glossary)
    for (const r of this.rows.slice(this.scroll, this.scroll + fit)) { if (r.color === INK) ui.textMarked(r.t, 8, y, { size: r.size }); else ui.text(r.t, 8, y, { size: r.size, color: r.color }); y += r.size < 4 ? 3 : lh; }
    if (this.rows.length > fit) ui.text(`${this.scroll + fit < this.rows.length ? 'v more' : ''}`, 170, 128, { size: 4, align: 'right', color: MUTED });
    ui.text('<- -> sections   up/down scroll   B close', 88, 135, { size: 4.5, align: 'center', color: MUTED });
  }
}
