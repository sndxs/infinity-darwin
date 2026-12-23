// THE GROUND, painted in pieces of 8 x 8 tiles and kept.
//
// The world is made of squares, but land is not: the border between two
// materials wanders a few pixels, higher ground drops a shadow on lower
// ground, and water grows lighter and foams where it meets the shore.
import { GROUND } from './palette.js';
import { hash, unit } from '../kernel/random.js';

const T = 16, N = 8, SIZE = N * T, EDGE = 12, WIDE = SIZE + 2 * EDGE, KEEP = 140;
// What lies under each kind of tile.
export const UNDER = {
  tall: 'forest', flower: 'grass', fence: 'pasture', sign: 'grass', building: 'grass', door: 'plaza', tree: 'forest', fern: 'forest', palm: 'jungle',
  cactus: 'sand', scrub: 'sand', pine: 'snow', snowbrush: 'snow', rock: 'dirt', reeds: 'mud',
};
const NAMES = Object.keys(GROUND), RGB = NAMES.map((n) => GROUND[n].map((hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))));
const ID = Object.fromEntries(NAMES.map((n, i) => [n, i]));
// How high each stands over the others; equal heights blend without a step.
const HEIGHT = NAMES.map((n) => ({ deep: 0, water: 0, ice: 1, mud: 2, soil: 2, sand: 3, road: 3, ash: 3, dirt: 3, plaza: 3, bridge: 9 }[n] ?? 4));
const FIXED = new Set([ID.bridge, ID.soil]);
const wet = (m) => m === ID.water || m === ID.deep;
const FOAM = [232, 248, 252], BANK = [[92, 66, 58], [124, 90, 68]];

const kept = new Map();
// The piece at (cx, cy). When `budget.left` is spent it waits for a later frame.
export function groundPiece(world, cx, cy, budget) {
  const key = `${world.seed}:${cx},${cy}`;
  if (kept.has(key)) return kept.get(key);
  if (budget && budget.left-- <= 0) return null;
  const canvas = paint(world, cx, cy);
  kept.set(key, canvas);
  if (kept.size > KEEP) kept.delete(kept.keys().next().value);
  return canvas;
}
export const PIECE = SIZE;

function paint(world, cx, cy) {
  const canvas = Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE }), c = canvas.getContext('2d'), x0 = cx * N, y0 = cy * N;
  const tiles = [], at = (tx, ty) => tiles[(ty + 2) * (N + 4) + tx + 2];
  for (let y = -2; y < N + 2; y++) for (let x = -2; x < N + 2; x++) { const id = world.tile(x0 + x, y0 + y).id; tiles.push(ID[UNDER[id] ?? id] ?? ID.grass); }
  const field = lattice(x0 * T - EDGE, y0 * T - EDGE, 5, 1), field2 = lattice(x0 * T - EDGE, y0 * T - EDGE, 5, 2), broad = lattice(x0 * T - EDGE, y0 * T - EDGE, 22, 3), mid = lattice(x0 * T - EDGE, y0 * T - EDGE, 7, 4);
  const M = new Uint8Array(WIDE * WIDE);
  for (let y = 0; y < WIDE; y++) for (let x = 0; x < WIDE; x++) {
    const px = x - EDGE, py = y - EDGE, home = at(px >> 4, py >> 4);
    if (FIXED.has(home)) { M[y * WIDE + x] = home; continue; }
    const wx = Math.round(px + (field(x, y) - 0.5) * 9), wy = Math.round(py + (field2(x, y) - 0.5) * 9), there = at(wx >> 4, wy >> 4);
    M[y * WIDE + x] = FIXED.has(there) ? home : there;
  }
  const image = c.createImageData(SIZE, SIZE), data = image.data;
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) {
    const i = (y + EDGE) * WIDE + x + EDGE, m = M[i], gx = x0 * T + x, gy = y0 * T + y, h = HEIGHT[m];
    const grain = unit(gx, gy, 5), b = broad(x + EDGE, y + EDGE), d = mid(x + EDGE, y + EDGE);
    let rgb = null, tone = 2;
    if (wet(m)) {
      // depth: how far the nearest land is
      let near = 12;
      for (let k = 1; k <= 11 && near === 12; k += k < 5 ? 1 : 2) if (!wet(M[i - k]) || !wet(M[i + k]) || !wet(M[i - k * WIDE]) || !wet(M[i + k * WIDE])) near = k;
      let above = 0;
      for (let k = 1; k <= 5 && !above; k++) if (HEIGHT[M[i - k * WIDE]] > 1 && M[i - k * WIDE] !== ID.bridge) above = k;
      const under = M[i - WIDE] === ID.bridge || M[i - 2 * WIDE] === ID.bridge || M[i - 3 * WIDE] === ID.bridge;
      if (above && above < 4) rgb = BANK[above === 3 ? 0 : 1];
      else if (above === 4 || (near <= 2 && !above)) rgb = near === 1 || above === 4 ? FOAM : null, tone = 4;
      else tone = near < 6 ? 3 : near < 10 ? 2 + (d > 0.55 ? 1 : 0) : b > 0.62 ? 2 : b < 0.36 ? 1 : (d > 0.6 ? 2 : 1);
      if (under) tone = 0;
    } else if (m === ID.plaza) {
      // cobbles in uneven rows
      const row = Math.floor(gy / 6), shift = unit(row, 7) * 12, u = gx + shift, stone = Math.floor(u / 10), fx = u - stone * 10, fy = gy - row * 6, k = unit(stone, row, 8);
      tone = fx < 1 || fy === 0 ? 1 : fy === 1 || fx < 2 ? 4 : k > 0.75 ? 4 : k < 0.2 ? 2 : 3;
      if (tone === 4 && k < 0.5) tone = 3;
      if (tone === 1 && grain > 0.8) tone = 2;
    } else if (m === ID.bridge) {
      const across = [ID.bridge, ID.road].includes(at((x >> 4) - 1, y >> 4)) || [ID.bridge, ID.road].includes(at((x >> 4) + 1, y >> 4)), u = across ? gx : gy, v = across ? y & 15 : x & 15, k = ((u % 5) + 5) % 5;
      tone = v < 2 || v > 13 ? (v === 0 || v === 15 ? 0 : 4) : k === 0 ? 0 : k === 1 ? 4 : unit(Math.floor(u / 5), 9) > 0.5 ? 3 : 2;
      if (grain > 0.94 && k > 1) tone = 1;
    } else if (m === ID.soil) {
      const k = ((gy % 8) + 8) % 8;
      tone = k < 2 ? 0 : k === 2 ? 1 : k < 5 ? 3 : 2;
      if (grain > 0.9) tone = Math.max(0, tone - 1); else if (grain < 0.06) tone = Math.min(4, tone + 1);
    } else {
      // soft patches of light and shade, with a little grain
      const v = b * 0.65 + d * 0.35;
      tone = v > 0.6 ? 3 : v < 0.36 ? 1 : 2;
      if (Math.abs(v - 0.6) < 0.02 || Math.abs(v - 0.36) < 0.02) tone = (x + y) & 1 ? tone : 2;
      if (grain > 0.972) tone = Math.min(4, tone + 1); else if (grain < 0.03) tone = Math.max(0, tone - 1);
      if (m === ID.sand && Math.sin(gy * 0.9 + Math.sin(gx * 0.11) * 3 + b * 9) > 0.93 && d > 0.45) tone = Math.max(1, tone - 1);
      if (m === ID.ice && ((gx + gy * 2) % 37 === 0 || (gx * 2 - gy) % 53 === 0) && d > 0.5) tone = 4;
    }
    if (!wet(m) && m !== ID.bridge) {
      const up = M[i - WIDE], down = M[i + WIDE], left = M[i - 1], right = M[i + 1];
      if (HEIGHT[down] < h || HEIGHT[left] < h || HEIGHT[right] < h) tone = 0;                  // the lip of higher ground
      else if (HEIGHT[up] < h) tone = 4;
      else if (HEIGHT[M[i + 2 * WIDE]] < h) tone = 1;
      else if (HEIGHT[up] > h || HEIGHT[M[i - 2 * WIDE]] > h) tone = up === ID.bridge ? tone : 0; // its shadow
    }
    const [r, g, bl] = rgb ?? RGB[m][tone], j = (y * SIZE + x) * 4;
    data[j] = r; data[j + 1] = g; data[j + 2] = bl; data[j + 3] = 255;
  }
  c.putImageData(image, 0, 0);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) details(c, x * T, y * T, x0 + x, y0 + y, at(x, y), [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].every((m) => m === at(x, y)));
  return canvas;
}
// Smooth noise over the piece, from random values on a grid of `step` pixels.
function lattice(ox, oy, step, salt) {
  const i0 = Math.floor(ox / step), j0 = Math.floor(oy / step), n = Math.ceil(WIDE / step) + 3, v = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) v[j * n + i] = unit(i0 + i, j0 + j, salt, 77);
  return (x, y) => {
    const u = (ox + x) / step - i0, w = (oy + y) / step - j0, i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, s = a * a * (3 - 2 * a), t = b * b * (3 - 2 * b), k = j * n + i;
    return (v[k] * (1 - s) + v[k + 1] * s) * (1 - t) + (v[k + n] * (1 - s) + v[k + n + 1] * s) * t;
  };
}
// Small things lying about: tufts, petals, shells, stones, embers.
function details(c, x, y, wx, wy, m, inside) {
  const tones = GROUND[NAMES[m]], dot = (dx, dy, colour, w = 1, h = 1) => { c.fillStyle = colour; c.fillRect(x + dx, y + dy, w, h); }, r = (k) => unit(wx, wy, k, 21), px = (k) => 2 + Math.floor(r(k) * 11), kind = NAMES[m];
  if (['grass', 'forest', 'jungle', 'pasture'].includes(kind)) {
    for (let k = 0; k < 3; k++) if (r(k) < 0.6) { const a = px(k + 10), b = px(k + 20); dot(a, b, tones[0], 1, 2); dot(a + 1, b - 1, tones[4], 1, 2); dot(a + 2, b, tones[0], 1, 2); }
    if (r(4) < 0.05 && kind !== 'forest') { const a = px(5), b = px(6), petal = ['#fff6f0', '#ffd8e8', '#ffe880'][hash(wx, wy) % 3]; dot(a, b, petal, 3, 1); dot(a + 1, b - 1, petal, 1, 3); dot(a + 1, b, '#f0a030'); }
    if (kind === 'forest' && r(7) < 0.08) { const a = px(8), b = px(9); dot(a, b, '#c8483c', 4, 2); dot(a + 1, b, '#ffe8d8'); dot(a + 1, b + 2, '#f4e4cc', 2, 2); }
    if (kind === 'forest' && r(12) < 0.3) dot(px(13), px(14), '#c89048', 2, 1);
  } else if (kind === 'sand' && inside) {
    if (r(1) < 0.1) { const a = px(2), b = px(3); dot(a, b, '#fff4ec', 3, 2); dot(a + 1, b, '#e8a8a0', 1, 2); dot(a, b + 2, tones[0], 3, 1); }
    if (r(4) < 0.12) { const a = px(5), b = px(6); dot(a, b, tones[1], 3, 2); dot(a, b, tones[3], 2, 1); }
  } else if (['dirt', 'road', 'ash'].includes(kind)) {
    for (let k = 0; k < 2; k++) if (r(k) < 0.3) { const a = px(k + 2), b = px(k + 4), w = 2 + (hash(wx, wy, k) % 2); dot(a, b + 1, tones[0], w, 1); dot(a, b, tones[4], w, 1); }
    if (kind === 'ash' && r(8) < 0.14) { const a = px(9), b = px(10); dot(a, b, '#ff8a3a', 2, 1); dot(a, b + 1, '#b83a30', 3, 1); }
  } else if (kind === 'snow') {
    if (r(1) < 0.3) dot(px(2), px(3), '#ffffff', 2, 1);
    if (r(4) < 0.12) { const a = px(5), b = px(6); dot(a, b, tones[1], 5, 1); dot(a + 1, b - 1, '#ffffff', 4, 1); }
  } else if (kind === 'mud' && inside && r(1) < 0.25) { const a = px(2), b = px(3); dot(a, b, '#4a6a70', 5, 2); dot(a + 1, b, '#7aa0a0', 2, 1); }
  else if (kind === 'water' && inside && r(1) < 0.035) { const a = px(2), b = px(3); dot(a, b, '#2f8a58', 5, 3); dot(a + 1, b, '#58b070', 3, 1); dot(a + 3, b + 1, '#ff9ac0', 2, 2); }
}
// Glints that drift over the water, drawn every frame.
export function glint(g, x, y, wx, wy, t) {
  const k = hash(wx, wy, 31), phase = t * 0.7 + (k % 100) / 16, on = Math.sin(phase);
  if (on < 0.25) return;
  const a = (k >> 7) % 9, b = 3 + ((k >> 11) % 10), w = on > 0.7 ? 5 : 3;
  g.fillStyle = on > 0.7 ? 'rgba(236,250,255,0.75)' : 'rgba(210,240,252,0.5)';
  g.fillRect(x + a, y + b, w, 1);
  if (k % 3 === 0) g.fillRect(x + ((a + 6) % 12), y + ((b + 5) % 14), 3, 1);
}
