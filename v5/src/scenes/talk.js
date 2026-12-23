// Speaking and choosing: the two overlays every conversation is made of.
import { WIDTH, HEIGHT, MUTED, INK } from '../view/brush.js';

const LINE = 11, ROWS = 3;

export class Say {
  constructor(message, speaker = null) { Object.assign(this, { message, speaker, page: 0, shown: 0, lines: null }); }
  update(dt, input) {
    if (!this.lines) return;
    this.shown += dt * 70;
    if (!input.pressed('a') && !input.pressed('b')) return;
    if (this.shown < this.length) this.shown = Infinity;
    else if ((this.page + 1) * ROWS < this.lines.length) { this.page++; this.shown = 0; } else this.leave();
  }
  get visible() { return this.lines.slice(this.page * ROWS, (this.page + 1) * ROWS); }
  get length() { return this.visible.reduce((n, l) => n + l.string.length, 0); }
  draw(brush) {
    if (this.language !== brush.language) { this.language = brush.language; this.lines = brush.lines(this.message, WIDTH - 22); this.page = 0; }
    const y = HEIGHT - 46;
    brush.box(0, y, WIDTH, 46);
    if (this.speaker) { const w = brush.width(this.speaker, 7) + 12; brush.box(4, y - 11, w, 14); brush.text(this.speaker, 10, y - 8, { size: 7 }); }
    let left = this.shown;
    this.visible.forEach((l, i) => { brush.line(l, 10, y + 7 + i * LINE, { shown: left }); left -= l.string.length; });
    if (this.shown >= this.length) brush.cursor(WIDTH - 12, HEIGHT - 12);
  }
}

// A list to choose from. Long options take several lines, and long lists scroll.
export class Choose {
  constructor(options, { title = null, body = [], x = 0, y = null, width = WIDTH, height = null, size = 8, start = 0, cancel = true } = {}) {
    Object.assign(this, { options, title, body, x, y, width, height, size, at: start, cancel, scroll: 0 });
  }
  update(_, input) {
    const n = this.options.length;
    if (input.pressed('up')) this.at = (this.at + n - 1) % n;
    if (input.pressed('down')) this.at = (this.at + 1) % n;
    if (input.pressed('a')) this.leave(this.options[this.at].value);
    if (input.pressed('b') && this.cancel) this.leave(null);
  }
  layout(brush, size) {
    const inner = this.width - 24;
    const head = [this.title && brush.lines(this.title, inner + 8, size), ...this.body.map((m) => brush.lines(m, inner + 8, size))].filter(Boolean);
    const items = this.options.map((o) => brush.lines(o.label, inner, size));
    const step = size + 3, rows = head.flat().length;
    return { head, items, step, size, headHeight: rows ? rows * step + 4 : 0, total: items.reduce((h, l) => h + l.length * step + 1, 0) };
  }
  draw(brush) {
    let L = this.layout(brush, this.size);
    while (L.headHeight + L.total + 12 > (this.height ?? HEIGHT) && L.size > 6) L = this.layout(brush, L.size - 0.5);
    const height = this.height ?? Math.min(HEIGHT, L.headHeight + L.total + 12), y = this.y ?? HEIGHT - height;
    brush.box(this.x, y, this.width, height);
    let at = y + 7;
    L.head.forEach((lines, i) => lines.forEach((l) => { brush.line(l, this.x + 8, at, { colour: i && this.title ? MUTED : INK }); at += L.step; }));
    at = y + 7 + L.headHeight;
    const tops = L.items.reduce((t, l) => [...t, t[t.length - 1] + l.length * L.step + 1], [0]), room = y + height - 5 - at;
    if (tops[this.at + 1] - this.scroll > room) this.scroll = tops[this.at + 1] - room;
    if (tops[this.at] < this.scroll) this.scroll = tops[this.at];
    L.items.forEach((lines, i) => {
      const top = at + tops[i] - this.scroll;
      if (top < at - 1 || top + lines.length * L.step > y + height) return;
      if (i === this.at) brush.cursor(this.x + 7, top);
      lines.forEach((l, k) => brush.line(l, this.x + 14, top + k * L.step, { colour: this.options[i].faded ? MUTED : INK, mark: false }));
    });
  }
}
