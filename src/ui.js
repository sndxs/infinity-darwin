// UI layer: drawn on the full-resolution canvas in low-res coordinates,
// so text stays crisp while the world stays pixelated.
export const INK = '#1d2b26';
export const PAPER = '#f8f4e8';
export const MUTED = '#736e62'; // 4.6:1 on PAPER (WCAG 1.4.3, cycle 79; was #9a9488, 2.7:1)
export const ACCENT = '#1f5fa8'; // key words in dialog (signaling)
// Chinese characters come from the system's CJK font (2026-12-18, languages)
const FAMILY = '"Consolas", "Lucida Console", "Courier New", "Microsoft YaHei", "PingFang SC", "Noto Sans CJK SC", "Noto Sans SC", monospace';
import { T, CJK } from './i18n.js';

export class UI {
  constructor(ctx) { this.ctx = ctx; this.scale = 1; }

  font(size) { this.ctx.font = `bold ${Math.max(6, Math.round(size * this.scale))}px ${FAMILY}`; }

  rect(x, y, w, h, color) {
    const s = this.scale;
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x * s), Math.round(y * s), Math.round(w * s), Math.round(h * s));
  }

  box(x, y, w, h) {
    this.rect(x, y, w, h, INK);
    this.rect(x + 1, y + 1, w - 2, h - 2, PAPER);
    this.rect(x + 2, y + 2, w - 4, h - 4, INK);
    this.rect(x + 2.5, y + 2.5, w - 5, h - 5, PAPER);
  }

  // every text is shown in the player's language (i18n.js)
  text(str, x, y, opts = {}) { this.draw(opts.raw ? str : T(str), x, y, opts); } // raw: already translated
  draw(str, x, y, opts = {}) {
    const { color = INK, size = 8, align = 'left' } = opts;
    const c = this.ctx;
    this.font(size);
    c.fillStyle = color;
    c.textAlign = align;
    c.textBaseline = 'top';
    c.fillText(str, Math.round(x * this.scale), Math.round(y * this.scale));
  }

  // SIGNALING (cycle 54): words in CAPITALS are the key terms of a message
  // (KEY STEPS, buttons, names of tools); they are drawn in an accent colour
  // so the eye finds them first (Mayer 2009; Richter, Scheiter & Eitel 2016;
  // Alpizar, Adesope & Wong 2020). Monospace, so every part keeps its place.
  textMarked(str, x, y, opts = {}) {
    const { color = INK, mark = ACCENT, size = 8 } = opts;
    // any capital letter, accented ones too (HIPÓTESIS, ESTACIÓN, ÑANDÚ):
    // \b and [A-Z] only know ASCII, and the colour stopped at the accent
    const parts = String(opts.raw ? str : T(str)).split(/((?<![\p{L}\p{N}])\p{Lu}[\p{Lu}\p{N}'-]*[\p{Lu}\p{N}](?![\p{L}\p{N}]))/u);
    let dx = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (!p) continue;
      this.draw(p, x + dx, y, { color: i % 2 ? mark : color, size });
      dx += this.ctx.measureText(p).width / this.scale;
    }
  }

  measure(str, size = 8) { this.font(size); return this.ctx.measureText(T(str)).width / this.scale; }
  rawMeasure(str, size = 8) { this.font(size); return this.ctx.measureText(str).width / this.scale; }

  wrap(text, maxW, size = 8) {
    const out = [];
    for (const para of String(T(text)).split('\n')) {
      let line = '';
      if (CJK.test(para)) {
        // Chinese: a line may break before any character, except before
        // closing punctuation, which stays with the text it ends
        for (const tok of para.match(/[\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]|[^\s\u2e80-\u9fff\u3000-\u303f\uff00-\uffef]+|\s+/g) || []) {
          const test = line + tok;
          if (line.trim() && !/^[，。！？：；、）」』\s]/.test(tok) && this.rawMeasure(test, size) > maxW) { out.push(line); line = tok.trimStart(); } else line = test;
        }
        out.push(line.trimEnd());
        continue;
      }
      for (const word of para.split(' ')) {
        const test = line ? `${line} ${word}` : word;
        if (line && this.rawMeasure(test, size) > maxW) { out.push(line); line = word; } else line = test;
      }
      out.push(line);
    }
    return out;
  }

  cursor(x, y) { for (let i = 0; i < 4; i++) this.rect(x + i, y + i, 1, 7 - 2 * i, INK); }

  image(img, x, y, k = 1) {
    const s = this.scale;
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(img, Math.round(x * s), Math.round(y * s), img.width * k * s, img.height * k * s);
  }

  // Draws a sprite about `w` low-res pixels wide, using a whole number of screen
  // pixels per sprite pixel so it stays crisp. (x, y) is the bottom-centre.
  sprite(img, x, y, w, flip = false) {
    const s = this.scale, c = this.ctx;
    const dp = Math.max(1, Math.round((w * s) / img.width));
    const W = img.width * dp, H = img.height * dp;
    c.imageSmoothingEnabled = false;
    const px = Math.round(x * s - W / 2), py = Math.round(y * s - H);
    if (flip) { c.save(); c.translate(px + W, py); c.scale(-1, 1); c.drawImage(img, 0, 0, W, H); c.restore(); }
    else c.drawImage(img, px, py, W, H);
    return W / s;
  }

  bar(x, y, w, ratio, color) {
    ratio = Math.max(0, Math.min(1, ratio));
    this.rect(x, y, w, 5, INK);
    this.rect(x + 1, y + 1, w - 2, 3, '#d8d0c0');
    if (ratio > 0) this.rect(x + 1, y + 1, (w - 2) * ratio, 3, color);
  }
}
