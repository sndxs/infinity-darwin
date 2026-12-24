// BODIES, drawn from a genome. The same body is painted at two sizes: small
// for the map and the journal (34), large for a meeting (68). Where a creature
// lives shows on it: fins, spikes, fur, a crest.
import { Pixels, ellipse, round } from './pixels.js';
import { ramp, NIGHT } from './palette.js';
import { person } from './people.js';
import { portrait } from './portraits.js';
import { Dice, unit } from '../kernel/random.js';

const drawn = new Map();
const keep = (key, make) => { if (!drawn.has(key)) drawn.set(key, make()); return drawn.get(key); };
export const creature = (sp) => keep(`${sp.seed}:${sp.id}`, () => paint(sp, 0.5));
export const creatureTiny = (sp) => keep(`${sp.seed}:${sp.id}:tiny`, () => paint(sp, 0.36));
// `pale` says which coat this one was born with; null where there is only one.
export const creatureLarge = (sp, blink = false, pale = null) => keep(`${sp.seed}:${sp.id}:${blink}:${pale}`, () => paint(sp, 1, blink, pale));

const LOOK = { hair: '#4a3020', skin: '#c08458', shirt: '#c8784a' };

function paint(sp, k, blink = false, coat = null) {
  const p = new Pixels(Math.round(68 * k), Math.round(68 * k)), g = sp.genome, b = brushFor(p, k);
  if (sp.person) { if (k === 1) p.c.drawImage(portrait(LOOK), 10, 14); else p.c.drawImage(person(LOOK), (p.width - 16) >> 1, p.height - 24); return p.canvas; }
  const pale = sp.look === 'fossil', night = sp.look === 'deep';
  const skin = pale ? ramp(38, 34, 70, 6, 24) : ramp(g.hue, night || coat === true ? 46 : 58, night ? 40 : coat === null ? 56 : coat ? 70 : 42, 6, coat === true ? 24 : 30), accent = ramp(g.accent, 66, 60, 5, 26), belly = pale ? skin : ramp((g.hue + 20) % 360, 46, 78, 5, 18);
  const draw = { automaton, plant, flower: plant, germ, microbe, worm, deep, insect }[sp.look] ?? animal;
  draw({ p, b, g, k, sp, skin, accent, belly, blink });
  return p.outline(NIGHT).canvas;
}
// Shapes are written on a 68 x 68 page and scaled to the size being painted.
function brushFor(p, k) {
  const sized = (path) => path.replace(/-?\d+(\.\d+)?/g, (n) => String(Number(n) * k));
  return {
    k,
    oval: (x, y, rx, ry, tones, base = 0.58, strength = 0.6) => p.fill(ellipse(x * k, y * k, rx * k, ry * k), tones, round(x * k, y * k, rx * k, ry * k, base, strength), { blend: 0.4 }),
    shape: (path, tones, light) => p.fill(sized(path), tones, (x, y) => (typeof light === 'function' ? light(x / k, y / k) : light), { blend: 0.4 }),
    // colour only where two shapes meet: markings that follow the body
    within: (outer, inner, tones, light) => { const a = p.mask(outer), c = p.mask(inner); p.paint(a.map((v, i) => v & c[i]), tones, (x, y) => light(x / k, y / k), 0.4); },
    path: (x, y, rx, ry) => ellipse(x * k, y * k, rx * k, ry * k), sized,
    dot: (x, y, w, h, colour) => p.dot(Math.round(x * k), Math.round(y * k), colour, Math.max(1, Math.round(w * k)), Math.max(1, Math.round(h * k))),
  };
}
const irisOf = (g) => ['#5868b8', '#3c8468', '#946038', '#7c5ca0'][g.accent % 4];
function eye(b, x, y, big, blink, iris = '#4a6ad0') {
  if (b.k < 1) { b.dot(x - 1.6, y - 3, 3.4, 6, NIGHT); b.dot(x - 1.6, y - 3, 1.6, 2, '#ffffff'); return; } // small: just a dark dot with a spark
  const r = big ? 4 : 3;
  if (blink) { b.dot(x - r, y, r * 2, 1.6, NIGHT); return; }
  b.dot(x - r + 1, y - r - 1, r * 2 - 2, r * 2 + 2, NIGHT); b.dot(x - r, y - r + 1, r * 2, r * 2 - 2, NIGHT);
  b.dot(x - r + 1.5, y + 0.5, r * 2 - 3, r - 1, iris); b.dot(x - r + 1, y - r, 2.6, 2.6, '#ffffff'); b.dot(x + r - 2, y + 1, 1, 1, '#ffffff');
}

function animal({ p, b, g, sp, skin, accent, belly, blink, k }) {
  const home = sp.habitat, swims = home === 'water', bones = sp.look === 'fossil';
  const rx = 11 + (g.width - 5) * 2, ry = 9 + (g.height - 4) * 1.8, legs = swims ? 0 : g.legs, leg = legs ? 5 + (g.leg - 2) * 2.5 : 0, ground = 63;
  const X = 39, Y = ground - leg - ry + (legs ? 2 : 0) - (swims ? 4 : 0), r = 10 + (g.head - 3) * 1.6, HX = Math.max(r + 5, X - rx * 0.72 - 2), HY = Math.max(r + 9, Y - ry * 0.55 - g.neck * 2.6 - r * 0.35);
  const back = X + rx;
  // tail
  if (swims) b.shape(`M${back - 5} ${Y}Q${back + 5} ${Y - 3} ${back + 10} ${Y - 12}Q${back + 9} ${Y} ${back + 11} ${Y + 10}Q${back + 4} ${Y + 4} ${back - 5} ${Y + 3}Z`, accent, (x, y) => 0.75 - (y - Y + 12) / 34);
  else if (g.tail === 1) { b.oval(back + 1, Y + 1, 5, 4, skin); b.oval(back + 5, Y - 5, 5.5, 6, skin); b.oval(back + 4, Y - 11, 4, 4, accent, 0.7); }
  else if (g.tail === 2) { b.shape(`M${back - 5} ${Y + 4}Q${back + 8} ${Y + 4} ${back + 7} ${Y - 14}L${back + 3} ${Y - 14}Q${back + 3} ${Y - 2} ${back - 6} ${Y - 3}Z`, skin, 0.5); b.shape(`M${back + 5} ${Y - 24}L${back + 11} ${Y - 12}L${back + 5} ${Y - 9}L${back - 1} ${Y - 12}Z`, accent, (x) => 0.9 - (x - back + 1) / 16); }
  else if (!bones) b.oval(back, Y + 1, 4, 4, belly, 0.7);
  // legs on the far side
  const foot = (x, tones, base) => { b.shape(`M${x - 3.4} ${Y + ry * 0.4}H${x + 3.4}V${ground - 2}Q${x + 3.4} ${ground} ${x + 1} ${ground}H${x - 5}Q${x - 5.4} ${ground - 3} ${x - 3.4} ${ground - 3}Z`, tones, (a) => base - (a - x) / 16); };
  if (legs === 4) { foot(X - rx * 0.32, skin, 0.16); foot(X + rx * 0.8, skin, 0.16); } else if (legs === 2) foot(X + rx * 0.42, skin, 0.18);
  if (home === 'desert' && !bones) for (let i = 0; i < 5; i++) { const x = X - rx * 0.4 + i * rx * 0.34, y = Y - ry * Math.sqrt(Math.max(0, 1 - ((x - X) / rx) ** 2)); b.shape(`M${x - 3.5} ${y + 3}L${x + 1.5} ${y - 7}L${x + 4} ${y + 3}Z`, accent, (a) => 0.9 - (a - x + 3) / 9); }
  if (swims) b.shape(`M${X - 8} ${Y - ry + 3}Q${X} ${Y - ry - 13} ${X + 11} ${Y - ry - 8}Q${X + 7} ${Y - ry} ${X + 9} ${Y - ry + 5}Z`, accent, (x, y) => 0.8 - (y - Y + ry + 12) / 26);
  // neck and body
  if (g.neck) b.shape(`M${HX - r * 0.4} ${HY + 2}L${HX + r * 0.65} ${HY - 1}L${X + 3} ${Y - 2}L${X - rx * 0.8} ${Y + 3}Z`, skin, 0.52);
  b.oval(X, Y, rx, ry, skin, 0.6, 0.66);
  const body = b.path(X, Y, rx, ry);
  b.within(body, b.path(X - 4, Y + ry * 0.75, rx * 0.85, ry * 0.62), belly, (x, y) => 0.75 - (x - X + rx) / (rx * 5) - (y - Y) / (ry * 4));
  const mark = (path, light = 0.5) => b.within(body, b.sized(path), g.marks === 2 ? skin.slice(0, 3) : accent, () => light);
  if (g.marks === 1) for (let i = 0; i < 4; i++) { const x = X - rx * 0.35 + i * rx * 0.36; mark(`M${x} ${Y - ry - 1}L${x + 4} ${Y - ry - 1}L${x + 3} ${Y + 1}L${x + 1} ${Y - 1}Z`); }
  if (g.marks === 2) for (let i = 0; i < 3; i++) { const x = X + i * rx * 0.32; mark(`M${x} ${Y - ry - 1}Q${x + 5} ${Y - 4} ${x + 1} ${Y + 3}L${x + 4} ${Y + 1}Q${x + 9} ${Y - 5} ${x + 5} ${Y - ry - 1}Z`); }
  if (g.marks === 3) for (let i = 0; i < 6; i++) { const x = X - rx * 0.4 + unit(g.grain, i) * rx * 1.2, y = Y - ry * 0.8 + unit(g.grain, i, 2) * ry * 0.9, s = 1.8 + unit(g.grain, i, 3) * 1.8; b.within(body, b.path(x, y, s, s), accent, () => 0.6); }
  if (bones) for (let i = 0; i < 5; i++) { const x = X - rx * 0.5 + i * rx * 0.32; b.within(body, b.sized(`M${x} ${Y - ry * 0.6}Q${x - 4} ${Y + 2} ${x + 1} ${Y + ry * 0.75}L${x + 3} ${Y + ry * 0.75}Q${x - 1} ${Y + 2} ${x + 2.5} ${Y - ry * 0.6}Z`), ['#4c3c40', '#6c5650'], () => 0.4); }
  if (swims) b.shape(`M${X - 6} ${Y + 2}Q${X + 2} ${Y + 4} ${X + 6} ${Y + 14}Q${X - 6} ${Y + 13} ${X - 10} ${Y + 5}Z`, accent, (x, y) => 0.85 - (y - Y) / 22);
  // legs on the near side; two-legged ones have arms
  if (legs === 4) { foot(X - rx * 0.62, skin, 0.66); foot(X + rx * 0.5, skin, 0.6); } else if (legs === 2) { foot(X - rx * 0.3, skin, 0.66); b.shape(`M${X - rx * 0.62} ${Y - 3}L${X - rx * 0.2} ${Y}L${X - rx * 0.75} ${Y + 8}L${X - rx * 1.02} ${Y + 6}Z`, skin, 0.72); }
  else if (!swims) for (let i = 0; i < 3; i++) b.oval(X - rx * 0.5 + i * rx * 0.5, ground - 2, 4, 2.6, skin, 0.5);
  if (home === 'snow' && !bones) for (let i = 0; i < 6; i++) b.oval(HX - 3 + i * 3.4, HY + r * 0.85 + Math.abs(i - 2) * -0.4, 4, 4.4, ['#c4d4e8', '#e8f0f8', '#ffffff'], 0.8, 0.4);
  // ears, crest, antlers
  const ear = (x, base) => {
    const top = HY - r * 0.8;
    if (g.ears === 1) { b.oval(x, top - 1, 4.4, 4.4, skin, base); b.oval(x - 0.4, top - 0.6, 2.2, 2.2, accent, 0.6); }
    if (g.ears === 2) { b.shape(`M${x - 5} ${top + 4}L${x - 2} ${top - 8}L${x + 4.5} ${top + 3}Z`, skin, base); b.shape(`M${x - 2.6} ${top + 2}L${x - 1.6} ${top - 4}L${x + 1.6} ${top + 2}Z`, accent, 0.6); }
    if (g.ears === 3) { b.shape(`M${x - 3} ${top + 4}Q${x - 6} ${top - 10} ${x + 1} ${top - 11}Q${x + 6} ${top - 8} ${x + 3} ${top + 4}Z`, skin, base); b.shape(`M${x - 1} ${top + 2}Q${x - 2} ${top - 7} ${x + 1} ${top - 8}Q${x + 3} ${top - 5} ${x + 1.4} ${top + 2}Z`, accent, 0.6); }
  };
  if (!bones) ear(HX + r * 0.55, 0.3);
  if (home === 'jungle' && !bones) for (let i = 0; i < 3; i++) b.shape(`M${HX - 1 + i * 3} ${HY - r + 4}Q${HX + 1 + i * 6} ${HY - r - 9 + i * 2} ${HX + 6 + i * 5} ${HY - r - 5 + i * 4}Q${HX + 5 + i * 2} ${HY - r + 1} ${HX + 4 + i * 3} ${HY - r + 6}Z`, accent, 0.85 - i * 0.2);
  // head
  b.oval(HX, HY, r, r * 0.92, skin, 0.64, 0.62);
  if (!bones) ear(HX - r * 0.4, 0.68);
  const swampy = home === 'swamp' && !bones, ex = HX - r * 0.5, fx = HX + r * 0.34, ey = swampy ? HY - r * 0.72 : HY - 0.5;
  if (swampy) for (const x of [fx, ex]) b.oval(x, ey, 5, 5, skin, 0.7);
  b.within(b.path(HX, HY, r, r * 0.92), b.path(HX - r * 0.25, HY + r * 0.62, r * 0.66, r * 0.5), belly, (x, y) => 0.8 - (y - HY) / (r * 4));
  if (bones) { for (const x of [ex, fx]) b.oval(x, ey, 3.4, 4, ['#2c2434', '#4a3c44'], 0.3); for (let i = 0; i < 4; i++) b.dot(HX - r * 0.7 + i * 3, HY + r * 0.6, 1.4, 3, '#4a3c44'); return; }
  eye(b, ex, ey, g.eye === 2, blink, irisOf(g)); eye(b, fx, ey, g.eye === 2, blink, irisOf(g));
  const nx = HX - r * 0.18, ny = HY + r * 0.36;
  b.dot(nx - 1.5, ny, 3, 2, NIGHT); if (k === 1) { b.dot(nx - 4, ny + 4, 2, 1, NIGHT); b.dot(nx - 2, ny + 5, 4, 1, NIGHT); b.dot(nx + 2, ny + 4, 2, 1, NIGHT); }
  for (const x of [ex - 4, fx + 3]) b.dot(x, HY + r * 0.36, 3, 1.6, '#ff9a90');
  if (home === 'forest') { b.shape(`M${HX + 1} ${HY - r + 2}Q${HX + 1} ${HY - r - 9} ${HX + 10} ${HY - r - 8}Q${HX + 9} ${HY - r} ${HX + 1} ${HY - r + 2}Z`, ['#2f7a48', '#58ac50', '#a4dc70'], (x, y) => 0.9 - (y - HY + r + 9) / 13); }
}

function plant({ p, b, g, sp, skin, accent }) {
  const green = ramp(118, 44, 44, 6, 26), X = 34, top = 34 - (g.stem - 6) * 1.7, lean = unit(g.grain, 4) * 8 - 4;
  b.shape(`M${X - 2} 64Q${X - 3 + lean} 46 ${X - 1.5} ${top}H${X + 1.5}Q${X + 2 + lean} 46 ${X + 2.4} 64Z`, green, (x) => 0.8 - (x - X + 3) / 10);
  const leaf = (x, y, dx, dy) => { const w = Math.sign(dx) * 2; b.shape(`M${x} ${y}Q${x + dx * 0.35} ${y + dy - 7} ${x + dx} ${y + dy}Q${x + dx * 0.6} ${y + 5} ${x} ${y + 2}Z`, green, (a, c) => 0.86 - (c - y - dy + 7) / 16 - (dx > 0 ? 0.12 : 0)); p.line([[x, y], [x + dx * 0.5, y + dy * 0.5 - 1], [x + dx - w, y + dy]].map((q) => q.map((v) => Math.round((v * p.width) / 68))), green[1]); };
  for (const [y, w] of [[62, 24], [54, 20], [46, 14]]) { if (y < top + 10) continue; leaf(X, y, -w, -6 - unit(g.grain, y) * 6); leaf(X, y - 3, w, -5 - unit(g.grain, y, 1) * 7); }
  const n = g.petals, R = sp.look === 'flower' ? 15 : 12;
  for (const back of [true, false]) for (let i = 0; i < n; i++) {
    const a = ((i + (back ? 0.5 : 0)) / n) * Math.PI * 2 - Math.PI / 2, d = back ? R * 0.68 : R * 0.56, x = X + Math.cos(a) * d, y = top + Math.sin(a) * d * 0.86, s = (R * 1.9) / Math.max(5, n);
    b.oval(x, y, Math.max(3.6, s), Math.max(3.6, s), back ? skin.slice(0, 5) : skin, back ? 0.3 : 0.7, 0.5);
    if (!back && g.marks > 1) b.oval(X + Math.cos(a) * d * 0.9, top + Math.sin(a) * d * 0.75, 1.5, 1.5, accent, 0.5);
  }
  b.oval(X, top, 5, 4.6, accent, 0.66); for (const [x, y] of [[-2, -1], [1, -2], [2, 1], [-1, 2]]) b.dot(X + x, top + y, 1, 1, accent[4]);
}
function germ({ b, g, skin, accent, blink }) {
  const X = 34, Y = 36, R = 14 + g.width * 0.6, n = 11;
  for (let i = 0; i < n; i++) { const a = (i / n) * 6.283, x = X + Math.cos(a) * (R + 6), y = Y + Math.sin(a) * (R + 6), w = 1.6; b.shape(`M${X + Math.cos(a + 0.12) * R} ${Y + Math.sin(a + 0.12) * R}L${x} ${y}L${X + Math.cos(a - 0.12) * R} ${Y + Math.sin(a - 0.12) * R}Z`, accent, 0.4); b.oval(x, y, 3.4 + w * 0.2, 3.4, accent, 0.66); }
  b.oval(X, Y, R, R, skin, 0.62, 0.68);
  for (let i = 0; i < 7; i++) { const a = i * 2.4 + g.grain, d = R * 0.32 * (1 + (i % 3) * 0.6); b.oval(X + Math.cos(a) * d, Y + Math.sin(a) * d, 2.6, 2.4, skin.slice(0, 4), 0.35); }
  eye(b, X - 7, Y - 1, false, blink, irisOf(g)); eye(b, X + 4, Y - 1, false, blink, irisOf(g)); b.dot(X - 4, Y + 6, 5, 1.2, NIGHT);
}
function microbe({ b, g, skin, accent, belly }) {
  const X = 34, Y = 37, rx = 16 + g.width, ry = 11 + g.height * 0.7;
  for (let i = 0; i < 26; i++) { const a = (i / 26) * 6.283, s = 4 + (i % 2) * 1.5; b.shape(`M${X + Math.cos(a) * rx} ${Y + Math.sin(a) * ry}L${X + Math.cos(a + 0.12) * (rx + s)} ${Y + Math.sin(a + 0.12) * (ry + s)}L${X + Math.cos(a + 0.09) * rx} ${Y + Math.sin(a + 0.09) * ry}Z`, accent, 0.7); }
  b.oval(X, Y, rx, ry, skin, 0.55, 0.4); b.oval(X, Y, rx - 3, ry - 3, belly, 0.6, 0.5);
  b.oval(X + 5, Y - 1, 6.5, 5.6, accent, 0.55); b.oval(X + 5, Y - 1, 2.4, 2.2, skin.slice(0, 3), 0.3);
  for (let i = 0; i < 6; i++) b.oval(X - rx * 0.6 + unit(g.grain, i) * rx * 0.8, Y - ry * 0.5 + unit(g.grain, i, 1) * ry, 1.8 + (i % 2), 1.6, i % 2 ? ['#ffffff', '#e0f0ff'] : skin, 0.7);
}
function worm({ b, g, skin, accent, belly, blink }) {
  const n = 13, at = (i) => [60 - i * 3.9, 48 + Math.sin(i * 0.75 + (g.grain % 6)) * 6 - Math.max(0, i - 8) * 4.4], w = 5.4 + g.width * 0.3;
  for (let i = 0; i < n; i++) { const [x, y] = at(i), r = w * (i < 3 ? 0.55 + i * 0.16 : 1); b.oval(x, y, r, r, i % 3 === 1 ? accent : skin, 0.62, 0.62); b.oval(x - 0.5, y + r * 0.55, r * 0.55, r * 0.35, belly, 0.7); }
  const [x, y] = at(n); b.oval(x + 1, y + 1, w + 2, w + 1.6, skin, 0.68); eye(b, x - 3, y - 1, false, blink, irisOf(g)); eye(b, x + 5, y - 1, false, blink, irisOf(g)); b.dot(x - 2, y + 5, 5, 1.2, NIGHT);
}
function deep({ b, g, skin, accent, blink }) {
  const X = 36, Y = 40, rx = 17 + (g.width - 5), ry = 14 + (g.height - 4);
  b.shape(`M${X + rx - 5} ${Y - 2}Q${X + rx + 6} ${Y - 8} ${X + rx + 9} ${Y - 14}Q${X + rx + 7} ${Y} ${X + rx + 10} ${Y + 12}Q${X + rx + 3} ${Y + 6} ${X + rx - 5} ${Y + 4}Z`, accent, 0.5);
  b.shape(`M${X - 4} ${Y - ry + 3}Q${X + 6} ${Y - ry - 10} ${X + 14} ${Y - ry + 1}L${X + 12} ${Y - ry + 7}Z`, accent, 0.4);
  // the lure
  for (let i = 0; i <= 12; i++) { const f = i / 12; b.dot(X - 4 - f * 17, Y - ry + 2 - Math.sin(f * 2.6) * 13, 2, 2, skin[1]); }
  const lx = X - 21, ly = Y - ry - 3; b.oval(lx, ly, 6, 6, ['#3f8a88', '#5fb8a0'], 0.4); b.oval(lx, ly, 4, 4, ['#8ff0c0', '#d8ffe4', '#ffffff'], 0.8);
  b.oval(X, Y, rx, ry, skin, 0.58, 0.64);
  b.shape(`M${X - rx + 1} ${Y + 3}Q${X - 8} ${Y + 1} ${X + 3} ${Y + 6}Q${X - 6} ${Y + 14} ${X - rx + 5} ${Y + 9}Z`, ['#2a1428', '#5a2440'], 0.3);
  for (let i = 0; i < 5; i++) b.shape(`M${X - rx + 3 + i * 4} ${Y + 3}L${X - rx + 5 + i * 4} ${Y + 8}L${X - rx + 6.6 + i * 4} ${Y + 3.4}Z`, ['#e8f0e0', '#ffffff'], 1);
  b.shape(`M${X + 4} ${Y + 4}Q${X + 12} ${Y + 6} ${X + 13} ${Y + 14}Q${X + 5} ${Y + 13} ${X + 2} ${Y + 8}Z`, accent, 0.65);
  eye(b, X - rx * 0.4, Y - 5, true, blink, '#c8e860'); for (let i = 0; i < 5; i++) b.dot(X + i * 4 - 2, Y + ry * 0.45 - Math.abs(i - 2), 1.6, 1.6, '#a8ffd8');
}
function insect({ b, g, skin, accent, belly, blink }) {
  const X = 34, Y = 38, w = g.width, wing = [['#a8c8e0', '#d0e8f4', '#f4fcff'], accent][g.marks % 2];
  for (const s of [1, -1]) for (const [dx, dy, rx, ry] of [[17, -10, 13, 9 + g.height * 0.5], [14, 6, 10, 7]]) { b.oval(X + s * dx, Y + dy, rx, ry, wing, s < 0 ? 0.7 : 0.5, 0.5); b.oval(X + s * (dx + 2), Y + dy, 3.4, 3, g.marks % 2 ? belly : accent, 0.6); }
  for (const s of [1, -1]) for (let i = 0; i < 3; i++) for (let j = 0; j <= 8; j++) b.dot(X + s * (4 + j * 1.3), Y + 2 + i * 6 + Math.abs(j - 3) * 0.9, 1.4, 1.4, NIGHT);
  for (let i = 3; i >= 0; i--) b.oval(X, Y + 5 + i * 4.6, 6.4 + w * 0.2 - i * 0.9, 4.6, i % 2 ? accent : skin, 0.62);
  b.oval(X, Y - 3, 6.6 + w * 0.2, 6.4, skin, 0.66);
  for (const s of [1, -1]) { for (let j = 0; j <= 9; j++) b.dot(X + s * (2 + j * 0.9), Y - 17 - j * 1.4 + (j * j) / 14, 1.2, 1.4, NIGHT); b.oval(X + s * 11, Y - 24, 2, 2, accent, 0.7); }
  b.oval(X, Y - 13, 7.4, 6.6, skin, 0.7); eye(b, X - 4, Y - 13, false, blink, irisOf(g)); eye(b, X + 5, Y - 13, false, blink, irisOf(g)); b.dot(X - 2, Y - 8.5, 4, 1, NIGHT);
}
// Digital life is drawn as what it is: rows of its own rule, glowing.
function automaton({ p, b, g, sp, k }) {
  const N = k === 1 ? 50 : 25, x0 = k === 1 ? 9 : 4, y0 = k === 1 ? 6 : 3, rule = sp.laws.cell?.params.n ?? 90, dice = new Dice(g.grain), glow = ramp(g.hue, 78, 62, 5, 24);
  b.shape('M5 3H63V57H5Z', ['#2c3354', '#4c5684', '#8c98c4'], (x, y) => (x < 7 || y < 5 ? 1 : x > 61 || y > 55 ? 0.1 : 0.5)); p.dot(x0 - 1, y0 - 1, '#0c1226', N + 2, N + 1);
  let row = Array.from({ length: N }, (_, x) => (sp.generation ? dice.next() < 0.3 : x === N >> 1));
  for (let y = 0; y < N - 1; y++) {
    row.forEach((on, x) => { if (on) p.dot(x0 + x, y0 + y, glow[Math.min(4, 1 + Math.floor((y / N) * 4))]); });
    row = row.map((_, x) => !!((rule >> ((row[x - 1] ? 4 : 0) + (row[x] ? 2 : 0) + (row[x + 1] ? 1 : 0))) & 1));
  }
  b.shape('M22 58H46L50 64H18Z', ['#2c3354', '#5c6898'], 0.8); b.dot(24, 60, 3, 2, glow[3]); b.dot(41, 60, 3, 2, glow[3]);
}
