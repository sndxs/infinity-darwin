// WHAT STANDS ON THE GROUND: trees, plants, rocks, fences, lamps. Each is
// drawn taller than its tile, with its foot at the bottom, so you can walk
// behind it. `sway` (-1, 0, 1) bends what the wind can move.
import { Pixels, ellipse, round } from './pixels.js';
import { NIGHT } from './palette.js';
import { unit } from '../kernel/random.js';

const drawn = new Map();
const keep = (key, make) => { if (!drawn.has(key)) drawn.set(key, make()); return drawn.get(key); };
const BARK = ['#3c2a30', '#5c4038', '#7e5a44', '#a07a58'];
const LEAF = {
  tree: [['#1d4a44', '#2a6a48', '#3f8a4c', '#62ac54', '#94cc64'], ['#24504a', '#33744c', '#509650', '#78b458', '#aed46c'], ['#1a4448', '#24644e', '#347f50', '#50a056', '#80c066']],
  palm: [['#174e46', '#1f744c', '#34985a', '#62bc5c', '#a4da6c']],
};
const VARIANTS = { tree: 7, pine: 2, rock: 3, palm: 2, cactus: 2, flower: 3 };
export const STANDS = new Set(['tree', 'pine', 'palm', 'cactus', 'rock', 'sign', 'flower']);
export const BRUSHY = new Set(['tall', 'fern', 'jungle', 'reeds', 'scrub', 'snowbrush']);
const TALLNESS = new Set(['tree', 'pine', 'palm']);
export const hides = (id) => TALLNESS.has(id);

export function prop(id, x, y, sway = 0) {
  const v = Math.floor(unit(x, y, 51) * (VARIANTS[id] ?? 1)), s = TALLNESS.has(id) || id === 'rock' || id === 'sign' || id === 'cactus' ? 0 : sway;
  return keep(`${id}${v}${s}`, () => PAINT[id](v, s));
}
export function brushy(id, x, y, sway = 0) { const v = Math.floor(unit(x, y, 52) * 3); return keep(`${id}${v}${sway}`, () => blades(id, v, sway)); }

// A crown is many small round clumps, each with its own light.
function crown(p, clumps, tones) {
  const x0 = Math.min(...clumps.map((c) => c[0] - c[2])), x1 = Math.max(...clumps.map((c) => c[0] + c[2])), y0 = Math.min(...clumps.map((c) => c[1] - c[2])), y1 = Math.max(...clumps.map((c) => c[1] + c[2]));
  for (const [x, y, r] of clumps) {
    const place = 0.62 - ((x - (x0 + x1) / 2) / (x1 - x0)) * 0.35 - ((y - (y0 + y1) / 2) / (y1 - y0)) * 0.6;
    p.fill(ellipse(x, y, r, r * 0.86), tones, (a, b) => { const u = (a - x) / r, v = (b - y) / r; return place - (u * 0.3 + v * 0.42) - (u * u + v * v > 0.75 && v > 0 ? 0.25 : 0); }, { blend: 0.35 });
  }
}
const PAINT = {
  tree(v) { // seven kinds: three shapes, three greens, and one that bears fruit
    const p = new Pixels(30, 38), X = 15;
    p.fill(`M${X - 3} 26 L${X + 3} 26 L${X + 3} 34 L${X + 6} 37 H${X - 6} L${X - 3} 34 Z`, BARK, (x) => 0.75 - (x - X + 4) / 9);
    const spots = [[[7, 20, 5.5], [23, 20, 5.5], [15, 23, 6.5], [10, 24, 5], [20, 24, 5], [5.5, 15, 4.8], [24.5, 15, 4.8], [15, 16, 7], [9, 10, 5.4], [21, 10, 5.4], [15, 7, 5.8], [11, 14, 5], [19, 15, 5]],
      [[8, 21, 6], [22, 21, 6], [15, 24, 6], [15, 17, 7], [8, 14, 5.6], [22, 14, 5.6], [15, 9, 7], [11, 6, 4], [19, 6, 4], [12, 18, 4.5]],
      [[9, 22, 5.6], [21, 22, 5.6], [15, 22, 6.6], [10, 16, 5.6], [20, 16, 5.6], [15, 12, 6.4], [13, 7, 5], [17, 6, 4.6], [15, 4.5, 3.2]]][v % 3];
    crown(p, spots, LEAF.tree[(v * 2) % 3]);
    if (v === 6) for (let i = 0; i < 5; i++) { const x = 6 + Math.floor(unit(i, 3) * 18), y = 8 + Math.floor(unit(i, 4) * 15); p.dot(x, y, '#f07850', 2, 2).dot(x, y, '#ffc890'); }
    return p.outline('#17343a').canvas;
  },
  pine(v) {
    const p = new Pixels(28, 40), X = 14, tones = ['#1c3c4c', '#28565a', '#3a7466', '#5a967a'], snow = ['#a8c4e0', '#dcebf6', '#ffffff'];
    p.fill(`M${X - 2} 32H${X + 2}V39H${X - 2}Z`, BARK, (x) => 0.7 - (x - X + 2) / 8);
    for (const [y, w, h] of [[34, 12, 13], [26, 10, 12], [18, 8, 11], [11, 5, 10]]) {
      p.fill(`M${X} ${y - h}L${X + w} ${y - 2}L${X + w * 0.7} ${y - 1}L${X + w * 0.45} ${y - 2}L${X + w * 0.2} ${y}L${X - w * 0.2} ${y - 1}L${X - w * 0.5} ${y}L${X - w * 0.75} ${y - 1}L${X - w} ${y - 1}Z`, tones, (x, b) => 0.75 - (x - X + w) / (2.6 * w) - (b - y + h) / (h * 3.5));
      if (v === 0) p.fill(`M${X} ${y - h}L${X + w * 0.5} ${y - h * 0.45}L${X + w * 0.15} ${y - h * 0.5}L${X - w * 0.2} ${y - h * 0.3}L${X - w * 0.75} ${y - h * 0.18}Z`, snow, (x) => 0.9 - (x - X + w) / (2 * w));
    }
    return p.outline('#152a3a').canvas;
  },
  palm(v) {
    const p = new Pixels(32, 40), X = 16;
    for (let y = 14; y < 39; y++) { const b = Math.round(Math.sin((y - 14) / 16) * (v ? 3 : -3)), at = X - 1 + b; p.dot(at - 1, y, BARK[1]).dot(at, y, y % 3 ? BARK[3] : BARK[1], 2, 1).dot(at + 2, y, BARK[1]); }
    for (const [dx, dy, bend] of [[-13, 7, 5], [13, 7, 5], [-14, -1, 6], [14, -1, 6], [-7, -8, 4], [7, -8, 4], [-6, 11, 2], [6, 11, 2]]) {
      const x = X + (v ? 0 : 0), y = 13, mx = x + dx * 0.55, my = y + dy * 0.4 - bend;
      p.fill(`M${x} ${y - 2}Q${mx} ${my - 2} ${x + dx} ${y + dy}Q${mx} ${my + 4} ${x} ${y + 2}Z`, LEAF.palm[0], (a, b) => 0.75 - (dx > 0 ? 0.2 : 0) - (b - my) / 16);
    }
    p.fill(ellipse(X - 2, 16, 2, 2), ['#5a3428', '#8a5838', '#b88050'], round(X - 3, 15, 3, 3)); p.fill(ellipse(X + 3, 16.5, 2, 2), ['#5a3428', '#8a5838', '#b88050'], round(X + 2, 15, 3, 3));
    return p.outline('#143a3c').canvas;
  },
  cactus(v) {
    const p = new Pixels(22, 28), tones = ['#22584a', '#32784e', '#4a9a58', '#74ba68'], arm = (x, y, w, h) => { p.fill(`M${x} ${y + w / 2}a${w / 2} ${w / 2} 0 0 1 ${w} 0V${y + h}H${x}Z`, tones, (a) => 0.9 - (a - x) / w); };
    arm(3, 11, 4, 7); p.fill('M3 16H9V20H5Q3 20 3 17Z', tones, () => 0.45);
    if (!v) { arm(15, 7, 4, 9); p.fill('M13 14H19Q19 18 16 18H13Z', tones, () => 0.3); }
    arm(8, 3, 7, 23);
    for (let y = 7; y < 25; y += 3) p.dot(10, y, '#d8f0b0').dot(13, y + 1, '#1c4a40');
    if (v) p.dot(9, 1, '#ff7aa8', 5, 3).dot(10, 0, '#ffb8d0', 3, 2);
    return p.outline('#163a38').canvas;
  },
  rock(v) {
    const p = new Pixels(22, 20), tones = ['#4a4454', '#6c6470', '#8f868c', '#b4aaa8', '#d8d0c4'];
    const shape = ['M2 18L1 12L5 5L12 2L18 6L20 13L19 18Z', 'M1 18L3 10L8 6L10 3L15 4L19 10L21 18Z', 'M2 18L2 13L6 9L9 8L13 4L18 9L20 18Z'][v];
    p.fill(shape, tones, (x, y) => 0.85 - x / 34 - y / 30); p.fill('M11 3L18 7L20 13L19 18L13 18L14 10Z', tones, (x, y) => 0.42 - y / 60);
    p.line([[6, 9], [9, 12], [8, 15]], tones[1]).line([[14, 10], [16, 13]], tones[0]);
    p.dot(4, 16, '#5a8a54', 4, 2).dot(5, 15, '#7ab060', 2, 1);
    return p.outline('#2c2838').canvas;
  },
  sign() {
    const p = new Pixels(18, 20), wood = ['#6a4434', '#946444', '#bc8c5a', '#dcb47c'];
    p.fill('M7 10H11V19H7Z', BARK, (x) => 0.9 - (x - 7) / 5); p.fill('M1 2H17V12H1Z', wood, (x, y) => 0.9 - (y - 2) / 14);
    p.line([[4, 5], [13, 5]], wood[0]).line([[4, 7], [11, 7]], wood[0]).line([[4, 9], [12, 9]], wood[0]).dot(2, 3, '#f8e0a8', 14, 1);
    return p.outline(NIGHT).canvas;
  },
  flower(v, s) {
    const p = new Pixels(18, 18), kinds = [['#c83a6a', '#ff7aa0', '#ffc0d0'], ['#d07820', '#ffb838', '#fff0a0'], ['#6a5ac8', '#9a8cf0', '#e0d8ff']];
    for (let i = 0; i < 5; i++) {
      const x = 2 + i * 3 + (i % 2), y = 5 + ((i * 7 + v * 3) % 5), [dark, mid, light] = kinds[(i + v) % 3];
      p.line([[x + 1, 16], [x + 1 + s, y + 2]], '#2f7a48'); p.dot(x, 12 + (i % 3), '#58a850', 2, 1);
      p.dot(x + s, y, mid, 3, 3).dot(x + s, y + 2, dark, 3, 1).dot(x + s, y, light, 2, 1).dot(x + 1 + s, y + 1, '#fff4b0');
    }
    return p.canvas;
  },
};
// Tall plants the wind moves and small creatures hide in.
const BLADES = {
  tall: [['#24604a', '#3a8650', '#5eac54', '#96d064'], 15, 9], fern: [['#1c4c44', '#2a704c', '#44925a', '#74b464'], 13, 8], jungle: [['#155048', '#1f7850', '#38a058', '#84cc60'], 18, 9],
  reeds: [['#4a5040', '#6c7448', '#949c58', '#c4c47c'], 19, 7], scrub: [['#7a6440', '#a48a50', '#ccb068', '#ecd898'], 11, 8], snowbrush: [['#5a7c90', '#88acba', '#c0dae2', '#ffffff'], 13, 8],
};
function blades(id, v, sway) {
  const [tones, tall, count] = BLADES[id], p = new Pixels(18, 22), base = 21;
  for (let row = 0; row < 2; row++) for (let i = 0; i < count; i++) {
    const x = 1 + ((i + (row ? 0.5 : 0) + (unit(i, row, v, 9) - 0.5) * 0.9) * 16) / count, h = tall * (0.62 + unit(i, row, v, 5) * 0.38) - row * 3, lean = (unit(i, row, v, 6) - 0.5) * 5 + sway * 1.6, y0 = base - (row ? 0 : 4) - Math.floor(unit(i, row, v, 8) * 3);
    for (let k = 0; k < h; k++) { const f = k / h, at = Math.round(x + lean * f * f), y = Math.round(y0 - k); p.dot(at, y, tones[Math.min(3, Math.floor(f * 2.6 + (k > 1 ? 0.8 : 0.3)) + (row && f > 0.2 ? 1 : 0))], f < 0.55 ? 2 : 1, 1); }
    if (id === 'reeds' && i % 3 === 1 && !row) { const at = Math.round(x + lean); p.dot(at, Math.round(y0 - h - 2), '#7a4a34', 2, 5).dot(at, Math.round(y0 - h - 2), '#b07850', 1, 3); }
    if (id === 'fern' && i % 2) { const at = Math.round(x + lean * 0.5); p.dot(at - 2, Math.round(y0 - h * 0.6), tones[2], 5, 1).dot(at - 1, Math.round(y0 - h * 0.8), tones[3], 3, 1); }
  }
  return p.canvas;
}
// A fence joins the pieces beside it.
export const fence = (left, right, up, down) => keep(`fence${+left}${+right}${+up}${+down}`, () => {
  const p = new Pixels(16, 20), wood = ['#6a4838', '#946848', '#c0925e', '#e4be88'];
  const rail = (x, w) => { for (const y of [8, 13]) { p.dot(x, y, wood[3], w, 1).dot(x, y + 1, wood[2], w, 1).dot(x, y + 2, wood[0], w, 1); } };
  if (up || down) { if (up) p.dot(7, 0, wood[1], 3, 12).dot(7, 0, wood[3], 1, 12); if (down) p.dot(7, 12, wood[1], 3, 8).dot(7, 12, wood[3], 1, 8); }
  if (left) rail(0, 8); if (right) rail(8, 8);
  p.dot(5, 4, NIGHT, 6, 15).dot(6, 3, NIGHT, 4, 1).dot(6, 5, wood[1], 4, 13).dot(6, 5, wood[2], 3, 13).dot(6, 5, wood[3], 1, 13).dot(6, 4, wood[3], 4, 1);
  return p.canvas;
});
export const lamp = (shaded) => keep(`lamp${shaded}`, () => {
  const p = new Pixels(14, 30), iron = ['#24263c', '#3c4060', '#646c90'];
  p.dot(6, 9, iron[1], 2, 19).dot(6, 9, iron[2], 1, 19).dot(4, 27, iron[0], 6, 2).dot(5, 25, iron[1], 4, 2);
  p.fill('M3 9L4 3H10L11 9Z', ['#e8a040', '#ffd878', '#fff8d0'], (x, y) => 1 - Math.abs(x - 7) / 5);
  p.dot(3, 9, iron[1], 8, 1).fill('M2 3L7 0L12 3Z', iron, (x) => 0.9 - (x - 2) / 14);
  if (shaded) p.fill('M1 9L3 1H11L13 9Z', iron, (x) => 0.9 - (x - 1) / 14);
  return p.outline(NIGHT).canvas;
});
// A supply crate somebody left by the way.
export const crate = () => keep('crate', () => {
  const p = new Pixels(14, 14), wood = ['#5c3c30', '#94643c', '#c89454', '#f0c888'];
  p.fill('M1 2H13V13H1Z', wood, (x, y) => (y < 4 ? 1 : 0.62 - (x - 1) / 40)); p.dot(1, 4, wood[0], 12, 1).dot(1, 8, wood[1], 12, 1).dot(1, 2, wood[1], 2, 11).dot(11, 2, wood[1], 2, 11);
  p.dot(6, 5, '#e85a48', 2, 6).dot(4, 7, '#e85a48', 6, 2);
  return p.outline(NIGHT).canvas;
});
export const shadow = (g, x, y, rx, ry = rx * 0.4) => { g.fillStyle = 'rgba(20,26,58,0.26)'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, 7); g.fill(); };
