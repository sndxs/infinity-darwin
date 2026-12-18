// Dev tool: finds text that spills out of its box or off the screen.
// In the browser console:
//   const O = await import('/tools/overflow.js'); O.watch();
//   ... visit screens ...
//   O.report()   // [{ text, scene, over, box }]
// A text belongs to the last box drawn (this frame) that contains its
// starting point; it overflows when it passes that box's inner edge.
import { UI } from '../src/ui.js';
import { SCREEN_W, SCREEN_H } from '../src/config.js';

const found = new Map();
let boxes = [];
let on = false;

export function watch() {
  if (on) return;
  on = true;
  const box = UI.prototype.box, draw = UI.prototype.draw;
  UI.prototype.box = function (x, y, w, h) { boxes.push({ x, y, w, h }); return box.call(this, x, y, w, h); };
  UI.prototype.draw = function (str, x, y, opts = {}) {
    const r = draw.call(this, str, x, y, opts);
    try {
      const size = opts.size || 8, align = opts.align || 'left';
      const w = this.ctx.measureText(String(str)).width / this.scale;
      const left = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x;
      const right = left + w;
      const cy = y + size / 2;
      let b = null;
      for (let i = boxes.length - 1; i >= 0; i--) {
        const q = boxes[i];
        if (x >= q.x && x <= q.x + q.w && cy >= q.y && cy <= q.y + q.h) { b = q; break; }
      }
      const lo = b ? b.x + 2 : 0, hi = b ? b.x + b.w - 2 : SCREEN_W;
      // past the right or left edge, or below the box / the screen
      const over = Math.max(right - hi, lo - left, y + size * 0.85 - Math.min(SCREEN_H, b ? b.y + b.h : SCREEN_H));
      if (over > 0.75 && String(str).trim()) {
        const scene = window.game?.scenes?.at(-1)?.constructor?.name;
        const key = `${scene}|${str}`;
        if (!found.has(key)) found.set(key, { text: String(str), scene, over: Math.round(over * 10) / 10, box: b && `${b.x},${b.y},${b.w}x${b.h}` });
      }
    } catch { /* measuring never breaks the game */ }
    return r;
  };
  // boxes belong to one frame: forget them when a new frame starts
  const g = window.game, render = g.render.bind(g);
  g.render = () => { boxes = []; return render(); };
}
export const report = () => [...found.values()];
export const clear = () => found.clear();
