// THE BRUSH: everything seen on the screen goes through here.
//
// Pictures are drawn on a small canvas (240 x 160) and enlarged by a whole
// number, so pixels stay square. Words are drawn at full resolution, so they
// stay sharp. `text` takes messages only: see text/message.js.
import { write } from '../text/message.js';

export const WIDTH = 240, HEIGHT = 160;
export const INK = '#231f3a', PAPER = '#fcf4e2', MUTED = '#6a6070', ACCENT = '#2458a8', GOOD = '#22753f', BAD = '#b02c34', GOLD = '#ffe08a';
const WOOD = '#b0743c', CREAM = '#fffaf0', DARK = 'rgba(27,28,51,0.86)';
const FONT = '"Consolas", "Lucida Console", "Courier New", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", monospace';
const HAN = /[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]/;
export const KEYWORD = /((?<![\p{L}\p{N}])\p{Lu}[\p{Lu}\p{N}'-]*[\p{Lu}\p{N}](?![\p{L}\p{N}]))/u;

export class Brush {
  constructor(canvas) {
    this.canvas = canvas;
    this.out = canvas.getContext('2d');
    this.small = document.createElement('canvas');
    this.small.width = WIDTH; this.small.height = HEIGHT;
    this.g = this.small.getContext('2d');
    this.g.imageSmoothingEnabled = false;
    this.language = 'en';
    this.scale = 1;
    this.room = null;    // the space given to the screen; null is the whole window
    this.touch = false;  // played with fingers
    this.panel = false;  // words to read are shown below the screen, not on it
    this.veil = 0;       // 1 hides everything; it opens by itself
    this.calm = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    this.resize();
  }
  resize() {
    // Counted in the display's own pixels, so words are sharp on every screen.
    // A phone has pixels so small that whole steps are not needed.
    const dots = devicePixelRatio || 1, { width, height } = this.room ?? { width: innerWidth, height: innerHeight };
    const most = Math.min(width / WIDTH, height / HEIGHT) * dots;
    this.scale = Math.max(1, this.room ? most : Math.floor(most));
    this.canvas.width = Math.round(WIDTH * this.scale); this.canvas.height = Math.round(HEIGHT * this.scale);
    this.canvas.style.width = `${this.canvas.width / dots}px`; this.canvas.style.height = `${this.canvas.height / dots}px`;
  }
  begin() { this.out.fillStyle = '#171629'; this.out.fillRect(0, 0, this.canvas.width, this.canvas.height); }

  // A picture: `paint` draws on the small canvas, which then covers the screen.
  picture(paint) {
    this.g.clearRect(0, 0, WIDTH, HEIGHT);
    paint(this.g);
    this.out.imageSmoothingEnabled = false;
    this.out.drawImage(this.small, 0, 0, this.canvas.width, this.canvas.height);
  }
  rect(x, y, w, h, colour) {
    const s = this.scale;
    this.out.fillStyle = colour;
    this.out.fillRect(Math.round(x * s), Math.round(y * s), Math.round(w * s), Math.round(h * s));
  }
  box(x, y, w, h) {
    // rounded corners, a wooden frame, paper inside, a shadow below
    this.#soft(x + 1, y + 2, w, h, 2, 'rgba(20,20,50,0.35)');
    this.#soft(x, y, w, h, 2, INK); this.#soft(x + 1, y + 1, w - 2, h - 2, 1, WOOD); this.rect(x + 2, y + 1, w - 4, 0.6, '#e8b468');
    this.#soft(x + 2.4, y + 2.4, w - 4.8, h - 4.8, 1, PAPER); this.rect(x + 3.4, y + 2.4, w - 6.8, 1, CREAM);
  }
  #soft(x, y, w, h, cut, colour) { for (let i = 0; i < cut; i++) { this.rect(x + cut - i, y + i, w - 2 * (cut - i), 1, colour); this.rect(x + cut - i, y + h - 1 - i, w - 2 * (cut - i), 1, colour); } this.rect(x, y + cut, w, h - 2 * cut, colour); }
  // A dark plate for words that lie over the picture.
  plate(x, y, w, h) { this.#soft(x, y, w, h, 1, DARK); this.rect(x + 1, y + h - 1, w - 2, 0.5, 'rgba(255,224,138,0.5)'); }
  // A small picture made of letters; `colours` says what each letter is.
  icon(rows, x, y, colours) { rows.forEach((row, j) => [...row].forEach((ch, i) => { if (colours[ch]) this.rect(x + i, y + j, 1, 1, colours[ch]); })); }
  // An arrow that points along an angle.
  arrow(x, y, angle, colour) {
    const c = this.out, s = this.scale, at = (a, r) => [(x + Math.cos(angle + a) * r) * s, (y + Math.sin(angle + a) * r) * s];
    c.fillStyle = colour; c.beginPath(); c.moveTo(...at(0, 4.4)); c.lineTo(...at(2.45, 4.2)); c.lineTo(...at(Math.PI, 1.4)); c.lineTo(...at(-2.45, 4.2)); c.fill();
  }
  // The last thing drawn: a veil of squares that opens on a new scene.
  end(dt) {
    if (this.veil <= 0) return;
    if (this.calm) { this.veil = 0; return; }
    const S = 16;
    for (let j = 0; j < HEIGHT / S; j++) for (let i = 0; i < WIDTH / S; i++) { const size = Math.min(1, this.veil * 2.2 - Math.hypot(i - 7, j - 4.5) / 8) * S; if (size > 0) this.rect(i * S + (S - size) / 2, j * S + (S - size) / 2, size + 0.3, size + 0.3, INK); }
    this.veil -= dt * 2.6;
  }
  bar(x, y, w, part, colour) { this.rect(x, y, w, 4, INK); this.rect(x + 1, y + 1, w - 2, 2, '#d8d0c0'); this.rect(x + 1, y + 1, (w - 2) * Math.max(0, Math.min(1, part)), 2, colour); }
  cursor(x, y) { const at = x + (this.calm ? 0 : Math.round(Math.sin(performance.now() / 160) * 0.5 + 0.5) * 0.6); for (let i = 0; i < 4; i++) this.rect(at + i, y + i, 1, 7 - 2 * i, INK); for (let i = 0; i < 3; i++) this.rect(at + i, y + 1 + i, 1, 5 - 2 * i, '#e0523c'); }

  // ---- words
  words(message) { return write(message, this.language); }
  #font(size) { this.out.font = `bold ${Math.max(6, Math.round(size * this.scale))}px ${FONT}`; }
  #width(string, size) { this.#font(size); return this.out.measureText(string).width / this.scale; }
  width(message, size = 8) { return this.#width(this.words(message), size); }

  text(message, x, y, { size = 8, colour = INK, align = 'left', fit = 0 } = {}) {
    const string = this.words(message);
    while (fit && size > 5 && this.#width(string, size) > fit) size -= 0.5;
    this.#ink(string, x, y, size, colour, align);
  }
  #ink(string, x, y, size, colour, align = 'left') {
    this.#font(size);
    Object.assign(this.out, { fillStyle: colour, textAlign: align, textBaseline: 'top' });
    this.out.fillText(string, Math.round(x * this.scale), Math.round(y * this.scale));
  }

  // The message cut into lines that fit. Lines are only ever made here, so a
  // half-shown line (typing) is already in the right language.
  lines(message, width, size = 8) {
    const out = [];
    for (const paragraph of this.words(message).split('\n')) {
      const han = HAN.test(paragraph);
      const pieces = han ? paragraph.match(/[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]+|\s+/g) ?? [''] : paragraph.split(/(?<= )/);
      let line = '';
      for (const piece of pieces) {
        const clings = han && /^[,。!?:;、)」』,.!?:;)]/.test(piece);
        if (line.trim() && !clings && this.#width((line + piece).trimEnd(), size) > width) { out.push(line.trimEnd()); line = piece.trimStart(); } else line += piece;
      }
      out.push(line.trimEnd());
    }
    return out.map((string) => Object.freeze({ string, size }));
  }
  // Draws one line made by `lines`; words in CAPITALS are the key ones.
  line({ string, size }, x, y, { colour = INK, shown = Infinity, mark = true } = {}) {
    let at = x, left = shown;
    string.split(mark ? KEYWORD : /$^/).forEach((part, i) => {
      const seen = [...part].slice(0, Math.max(0, left)).join('');
      left -= [...part].length;
      if (seen) this.#ink(seen, at, y, size, i % 2 ? ACCENT : colour);
      at += this.#width(part, size);
    });
  }
  paragraph(message, x, y, width, { size = 8, colour = INK, gap = 2, mark = false } = {}) {
    for (const l of this.lines(message, width, size)) { this.line(l, x, y, { colour, mark }); y += size + gap; }
    return y;
  }
}
