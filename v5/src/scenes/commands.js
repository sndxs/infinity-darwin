// COMMANDS: what you can do in an encounter, each with a button of its own.
import { WIDTH, INK, PAPER, MUTED, GOLD } from '../view/brush.js';

const C = { k: INK, w: '#ffffff', b: '#5aa8e8', r: '#e0523c', y: '#ffc040', g: '#4ca458', p: '#b070d0', o: '#b0743c' };
const ICONS = {
  observe: ['.kkkkk.', 'kwwbwwk', 'kwbkbwk', 'kwwbwwk', '.kkkkk.'],
  examine: ['.kkkk..', 'kwbbwk.', 'kbwbbk.', 'kbbbbk.', '.kkkkk.', '.....kk'],
  experiment: ['..kk...', '..kk...', '..ww...', '.kwwk..', '.kggk..', 'kggggk.', 'kkkkkk.'],
  swab: ['p...b..', '.p.b...', '..k....', '.b.p...', 'b...p..', '.b.p...', '..k....'],
  idea: ['.yyy...', 'yywyy..', 'yyyyy..', '.yyy...', '.kkk...', '.kkk...'],
  switch: ['kkkkk..', 'kwwwk..', 'krrwk..', 'kwwwk..', 'kbbwk..', 'kkkkk..'],
  bag: ['..kk...', '.k..k..', 'kookkk.', 'koyook.', 'kooook.', 'kkkkkk.'],
  leave: ['...k...', '...kk..', 'kkkkkk.', '...kk..', '...k...'],
};
const COLUMNS = 4, W = 58, H = 19, Y = 101;

export class Commands {
  constructor(options, { start = 0, aside = [] } = {}) { Object.assign(this, { options, at: Math.min(start, options.length - 1), aside }); }
  update(_, input) {
    const n = this.options.length, go = (to) => { if (to >= 0 && to < n) this.at = to; };
    if (input.pressed('left')) go(this.at % COLUMNS ? this.at - 1 : Math.min(n - 1, this.at + COLUMNS - 1));
    if (input.pressed('right')) go(this.at % COLUMNS < COLUMNS - 1 && this.at < n - 1 ? this.at + 1 : this.at - (this.at % COLUMNS));
    if (input.pressed('up') || input.pressed('down')) go(this.at < COLUMNS ? Math.min(n - 1, this.at + COLUMNS) : this.at - COLUMNS);
    if (input.pressed('a')) this.leave(this.options[this.at].value);
    if (input.pressed('b')) this.leave(null);
  }
  #place(i) { return [3 + (i % COLUMNS) * (W + 1), Y + Math.floor(i / COLUMNS) * (H + 2)]; }
  tap(x, y) { const i = this.options.findIndex((_, k) => { const [a, b] = this.#place(k); return x >= a && x < a + W && y >= b && y < b + H; }); if (i >= 0) this.leave(this.options[i].value); }
  sheet() { return { grid: this.options.map((o) => ({ label: o.label, faded: o.faded, act: () => this.leave(o.value) })), body: this.aside }; }
  draw(brush) {
    if (brush.panel) return;
    brush.plate(0, 98, WIDTH, 62);
    this.options.forEach((o, i) => {
      const [x, y] = this.#place(i), on = i === this.at;
      brush.rect(x, y, W, H, INK); brush.rect(x + 1, y + 1, W - 2, H - 2, on ? '#ffe4a0' : PAPER); brush.rect(x + 1, y + H - 3, W - 2, 2, on ? '#e8a848' : '#d8c8a8');
      brush.icon(ICONS[o.value ?? 'leave'], x + 3, y + 5, C);
      brush.text(o.label, x + 12, y + 5.5, { size: 7, colour: o.faded ? MUTED : INK, fit: W - 14 });
    });
    brush.text(this.options[this.at].help, 5, 146, { size: 7, colour: GOLD, fit: 230 });
  }
}
