// Text box and generic choice list. Both are overlay scenes (drawn over the scene below).
import { textSpeed, getPrefs, speak, hush } from '../prefs.js';
import { T, CJK } from '../i18n.js';

// LARGE TEXT (cycle 61): bigger letters help readers with dyslexia and low
// vision more than any font change (Rello, Pielot & Marcos 2016, "Make it
// big!", CHI; Rello & Baeza-Yates 2013), and the BBC/Ubisoft game
// accessibility guidelines put text size first. Two bigger rows per page.
export const LOOK = () => (getPrefs().big ? { size: 10, rows: 2, lineH: 16, y: 102 } : { size: 8, rows: 3, lineH: 12, y: 101 });

// Split messages into pages of up to `rows` lines. Pages end at a sentence when
// possible (no sentence cut in half unless it is longer than a page), and short
// messages share a page, so the player presses A fewer times.
export function paginate(ui, msgs, width = 158, rows = 3, size = 8) {
  const pages = [];
  let cur = [];
  const add = (chunk) => {
    if (cur.length && cur.length + chunk.length <= rows) cur.push(...chunk);
    else { if (cur.length) pages.push(cur); cur = chunk.slice(); }
  };
  for (const m of [].concat(msgs)) {
    // translated first (i18n.js); Chinese sentences end in 。！？ without a space
    const sentences = String(T(m)).split(/(?<=[.!?:])\s+(?=[A-Z¿¡"'(])|(?<=[。！？])/);
    let para = '';
    for (const s of sentences) {
      const t = para ? `${para}${CJK.test(s) ? '' : ' '}${s}` : s;
      if (ui.wrap(t, width, size).length <= rows) { para = t; continue; }
      const w = ui.wrap(s, width, size);
      if (w.length <= rows) { if (para) add(ui.wrap(para, width, size)); para = s; continue; }
      // a sentence longer than a page is cut anyway: let it start right after
      // the text before it instead of leaving that text alone on a page
      // and its last, partial page stays open for the next sentence
      const all = ui.wrap(t, width, size);
      const tail = all.length % rows || rows;
      for (let i = 0; i < all.length - tail; i += rows) add(all.slice(i, i + rows));
      para = all.slice(all.length - tail).join(CJK.test(t) ? '' : ' ');
    }
    if (para) add(ui.wrap(para, width, size));
  }
  if (cur.length) pages.push(cur);
  return pages.length ? pages : [['']];
}

export class DialogScene {
  constructor(game, pages, onDone, speaker = null) {
    this.game = game;
    this.speaker = speaker; // who is talking (cycle 70), shown on a tab
    this.opaque = false;
    this.onDone = onDone;
    this.look = LOOK();
    this.pages = paginate(game.ui, pages, 158, this.look.rows, this.look.size);
    this.i = 0;
    this.chars = 0;
    this.t = 0;
    this.spoken = -1; // which page was last read aloud (cycle 84)
  }
  update(dt) {
    this.t += dt;
    const inp = this.game.input;
    const total = this.pages[this.i].join('').length;
    // who is talking is on a tab you see, so say it too, once (cycle 95)
    if (this.spoken !== this.i) { speak(`${this.i === 0 && this.speaker ? `${this.speaker.replace(' · ', ', ')}: ` : ''}${this.pages[this.i].join(' ')}`); this.spoken = this.i; }
    if (this.chars < total) {
      this.chars += dt * textSpeed(); // the player's text speed (prefs.js)
      if (inp.pressed('a') || inp.pressed('b')) this.chars = total;
    } else if (inp.pressed('a') || inp.pressed('b')) {
      this.i++;
      this.chars = 0;
      if (this.i >= this.pages.length) { hush(); this.game.pop(); this.onDone?.(); }
    }
  }
  drawUI(ui) {
    const page = this.pages[Math.min(this.i, this.pages.length - 1)];
    ui.box(0, 96, 176, 48);
    if (this.speaker) {
      const w = ui.measure(this.speaker, 5.5) + 10;
      ui.box(4, 86, w, 12);
      ui.text(this.speaker, 9, 89, { size: 5.5, color: '#1f5fa8' });
    }
    let rem = Math.floor(this.chars);
    // signaling only works when it is rare: a page that is mostly capitals
    // (a heading, a sign) is drawn plain
    const words = page.join(' ').split(/\s+/).filter(Boolean);
    const caps = words.filter((w) => /^[^\p{Ll}]*\p{Lu}{2,}[^\p{Ll}]*$/u.test(w)).length;
    const mark = caps <= Math.max(1, words.length * 0.3);
    page.forEach((line, k) => {
      const vis = line.slice(0, Math.max(0, rem));
      const { size, lineH, y } = this.look;
      if (mark) ui.textMarked(vis, 8, y + k * lineH, { size, raw: true }); else ui.text(vis, 8, y + k * lineH, { size, raw: true });
      rem -= line.length;
    });
    if (this.chars >= page.join('').length && (getPrefs().calm || Math.floor(this.t * 3) % 2 === 0)) {
      ui.rect(162, 134, 5, 1, '#1d2b26'); ui.rect(163, 135, 3, 1, '#1d2b26'); ui.rect(164, 136, 1, 1, '#1d2b26');
    }
  }
}

export class ChoiceScene {
  constructor(game, opts) {
    this.game = game;
    this.opaque = false;
    Object.assign(this, { x: 0, y: 0, w: 80, lineH: 14, size: 8, cancelable: true, cursor: 0 }, opts);
    this.h = this.options.length * this.lineH + 10;
  }
  update() {
    const inp = this.game.input, n = this.options.length;
    if (inp.pressed('up')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % n;
    // READ ALOUD (cycle 92): menus say the option under the cursor, and
    // how many there are the first time (Game Accessibility Guidelines:
    // menus usable with speech output; WCAG 4.1.2 name and position)
    if (this.spoken !== this.cursor) {
      speak(`${this.spoken === undefined ? `${n} choices. ` : ''}${this.options[this.cursor]}`);
      this.spoken = this.cursor;
    }
    if (inp.pressed('a')) { this.game.pop(); this.onSelect?.(this.cursor); }
    else if (inp.pressed('b') && this.cancelable) { this.game.pop(); this.onCancel?.(); }
  }
  drawUI(ui) {
    ui.box(this.x, this.y, this.w, this.h);
    // a translated option longer than the box is drawn a little smaller
    const room = this.w - 16;
    this.options.forEach((o, i) => {
      let size = this.size;
      while (size > 4.5 && ui.measure(o, size) > room) size -= 0.5;
      ui.text(o, this.x + 12, this.y + 6 + i * this.lineH + (this.size - size) / 2, { size });
    });
    ui.cursor(this.x + 5, this.y + 7 + this.cursor * this.lineH);
    this.drawExtra?.(ui, this.cursor);
  }
}
