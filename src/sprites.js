// Procedural sprites: characters, specimens (from their genome), items, stimuli.
import { C } from './tiles.js';
import { DISC_INFO } from './species.js';
import { hash32 as _h } from './rng.js';
import { profilePal } from './avatar.js';

const INK = C.ink;

function shadeHex(hex, f) {
  if (!hex || hex[0] !== '#') return hex;
  const n = parseInt(hex.slice(1), 16), c = (v) => Math.max(0, Math.min(255, Math.round(v * (1 + f))));
  return `#${((1 << 24) | (c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).slice(1)}`;
}

function blank(w, h) { return Array.from({ length: h }, () => Array(w).fill(null)); }

function gridToCanvas(grid, outline = true) {
  const h = grid.length, w = grid[0].length;
  const out = grid.map((r) => r.slice());
  if (outline) {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (grid[y][x]) continue;
        if ((grid[y][x - 1]) || (grid[y][x + 1]) || (grid[y - 1] && grid[y - 1][x]) || (grid[y + 1] && grid[y + 1][x])) out[y][x] = INK;
      }
    }
  }
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const g = c.getContext('2d');
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (!out[y][x]) continue;
    g.fillStyle = out[y][x];
    g.fillRect(x, y, 1, 1);
  }
  return c;
}

// ---------------------------------------------------------------- characters

const charCache = new Map();

export function characterSprite(pal, dir, step) {
  const key = `${pal.hair}${pal.skin}${pal.shirt}${pal.pants}${pal.acc}${pal.hairStyle}${pal.outfit}${pal.head}${pal.headCol}${pal.pattern}|${dir}|${step}`;
  let c = charCache.get(key);
  if (c) return c;
  const g = blank(16, 16);
  const R = (x0, y0, x1, y1, col) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (g[y] && x >= 0 && x < 16) g[y][x] = col; };
  const P = (x, y, col) => { if (g[y] && x >= 0 && x < 16) g[y][x] = col; };
  const side = dir === 'left' || dir === 'right';
  const outfit = pal.outfit || 'field', acc = pal.acc || pal.shirt, hs = pal.hairStyle || 'short';
  const longWear = outfit === 'robe' || outfit === 'thobe' || outfit === 'sarong' || outfit === 'longcoat';
  const gold = '#e8c040';
  // legs (robes cover them)
  const legCol = longWear ? pal.shirt : pal.pants;
  if (!side) {
    R(5, 13, 6, step === 1 ? 14 : 15, legCol);
    R(9, 13, 10, step === 2 ? 14 : 15, legCol);
    if (longWear) R(5, 13, 10, 14, pal.shirt);
  } else if (step === 0) R(6, 13, 9, 15, legCol);
  else { R(4, 13, 6, 14, legCol); R(9, 13, 11, 15, legCol); if (longWear) R(5, 13, 10, 13, pal.shirt); }
  // body + arms
  R(4, 9, 11, 12, pal.shirt);
  if (!side) {
    R(3, 9, 3, 11, pal.shirt); R(12, 9, 12, 11, pal.shirt);
    P(3, 12, pal.skin); P(12, 12, pal.skin);
  } else R(7, 10, 8, 11, pal.skin);
  // outfit details
  switch (outfit) {
    case 'field': if (!side && pal.coat) { P(7, 10, pal.coat); P(7, 11, pal.coat); P(7, 12, pal.coat); } break;
    case 'poncho':
      R(2, 9, 13, 12, pal.shirt); R(2, 10, 13, 10, acc); R(2, 12, 13, 12, acc); P(7, 9, pal.skin); P(8, 9, pal.skin);
      for (let x = 3; x <= 12; x += 3) P(x, 11, gold);
      break;
    case 'kente':
      for (let y = 9; y <= 12; y++) for (let x = 3; x <= 12; x++) if (g[y][x] === pal.shirt) g[y][x] = ((x >> 1) + (y >> 1)) % 3 === 0 ? acc : ((x >> 1) + (y >> 1)) % 3 === 1 ? gold : pal.shirt;
      break;
    case 'robe':
      R(4, 11, 11, 11, acc); if (!side) { P(7, 9, acc); P(8, 9, acc); P(6, 9, '#f4f4ee'); P(9, 9, '#f4f4ee'); }
      break;
    case 'kurta':
      R(4, 13, 11, 13, pal.shirt); if (!side) { R(6, 9, 9, 9, acc); P(7, 10, acc); P(7, 11, acc); P(5, 13, acc); P(10, 13, acc); }
      break;
    case 'huipil':
      R(5, 9, 10, 10, acc); for (let x = 5; x <= 10; x += 2) P(x, 10, gold); P(7, 9, '#f4f4ee');
      break;
    case 'sweater':
      for (let x = 3; x <= 12; x++) { if (g[10][x]) g[10][x] = x % 2 ? acc : '#f4f4ee'; }
      R(4, 12, 11, 12, acc);
      break;
    case 'thobe':
      if (!side) { P(7, 9, acc); P(7, 10, acc); }
      break;
    // cultures (gen/culture.js)
    case 'tunic': // belted, to the hip
      R(4, 13, 11, 13, pal.shirt); R(4, 11, 11, 11, acc); if (!side) P(7, 11, gold);
      break;
    case 'longcoat': // to the shins, buttoned
      if (!side) { for (let y = 9; y <= 14; y++) P(7, y, acc); P(8, 10, gold); P(8, 12, gold); }
      R(4, 9, 11, 9, acc);
      break;
    case 'sarong': // a shirt above, a wrapped skirt below in another cloth
      for (let y = 13; y <= 14; y++) for (let x = 4; x <= 11; x++) if (g[y][x]) g[y][x] = (x + y) % 3 ? acc : pal.pants;
      R(4, 12, 11, 12, acc);
      break;
  }
  // the woven pattern of the cloth
  const pat = pal.pattern;
  if (pat && pat !== 'plain') {
    const alt = acc === pal.shirt ? '#f4f4ee' : acc;
    for (let y = 9; y <= 14; y++) for (let x = 2; x <= 13; x++) {
      if (g[y][x] !== pal.shirt) continue;
      const on = pat === 'stripes' ? y % 2 === 0 : pat === 'checks' ? ((x >> 1) + (y >> 1)) % 2 === 0 : pat === 'dots' ? (x + y * 2) % 4 === 0 && y % 2 === 1
        : pat === 'zigzag' ? (y - 9) % 3 === Math.abs((x % 4) - 2) % 3 : pat === 'border' ? y === 12 || y === 14 : false;
      if (on) g[y][x] = alt;
    }
  }
  // head
  R(4, 3, 11, 8, pal.skin);
  const face = () => {
    if (dir === 'down') { P(6, 6, INK); P(9, 6, INK); }
    else if (dir === 'left') P(5, 6, INK);
  };
  // hair styles
  const H = pal.hair;
  if (hs === 'covered') {
    const sc = acc;
    if (dir === 'up') R(3, 1, 12, 9, sc);
    else if (dir === 'down') { R(3, 1, 12, 3, sc); R(3, 4, 4, 9, sc); R(11, 4, 12, 9, sc); R(5, 9, 10, 9, sc); }
    else { R(3, 1, 12, 3, sc); R(8, 4, 12, 9, sc); R(3, 4, 3, 8, sc); }
    face();
  } else if (hs === 'shaved') {
    if (dir === 'up') R(4, 2, 11, 5, H); else R(4, 2, 11, 2, H);
    face();
  } else {
    const top = hs === 'curly' ? 0 : 1;
    if (dir === 'up') R(4, top, 11, 8, H);
    else if (dir === 'down') { R(4, top, 11, 3, H); P(4, 4, H); P(11, 4, H); }
    else { R(4, top, 11, 3, H); R(9, 4, 11, 6, H); P(4, 4, H); }
    if (hs === 'curly') { R(3, 1, 12, 4, H); R(3, 5, 3, 6, H); R(12, 5, 12, 6, H); if (dir === 'up') R(3, 0, 12, 8, H); else R(5, 0, 10, 0, H); }
    if (hs === 'long') {
      if (dir === 'up') R(4, 1, 11, 11, H);
      else if (dir === 'down') { R(3, 3, 4, 10, H); R(11, 3, 12, 10, H); }
      else R(9, 4, 12, 10, H);
    }
    if (hs === 'bun') { R(6, 0, 9, 0, H); R(7, -1, 8, -1, H); if (dir !== 'down') R(6, 0, 9, 1, H); }
    if (hs === 'braids') {
      if (dir === 'down') for (let y = 4; y <= 11; y++) { P(3, y, y % 2 ? H : acc); P(12, y, y % 2 ? H : acc); }
      else if (dir === 'up') { R(4, 1, 11, 8, H); for (let y = 9; y <= 12; y++) { P(5, y, H); P(10, y, H); } }
      else for (let y = 4; y <= 11; y++) P(11, y, y % 2 ? H : acc);
    }
    if (hs !== 'curly' && hs !== 'bun') { P(4, 1, hs === 'long' && dir === 'up' ? H : null); P(11, 1, hs === 'long' && dir === 'up' ? H : null); }
    face();
  }
  // headwear (cultures)
  const hw = pal.head, hc = pal.headCol || acc;
  if (hw && hw !== 'none' && hs !== 'covered') {
    const hd = shadeHex(hc, -0.3);
    if (hw === 'brim') { R(1, 3, 14, 3, hc); R(4, 0, 11, 2, hc); R(4, 2, 11, 2, hd); }
    else if (hw === 'cone') { R(1, 3, 14, 3, hc); R(3, 2, 12, 2, hc); R(5, 1, 10, 1, hc); R(7, 0, 8, 0, hc); R(1, 3, 14, 3, hd); }
    else if (hw === 'knit') { R(4, 0, 11, 3, hc); R(4, 3, 11, 3, hd); R(7, -1, 8, -1, '#f4f4ee'); for (let x = 4; x <= 11; x += 2) P(x, 1, hd); }
    else if (hw === 'wrap') { R(3, 0, 12, 3, hc); for (let x = 3; x <= 12; x++) P(x, (x % 3) === 0 ? 1 : 2, hd); if (dir === 'up' || side) R(9, 4, 11, 5, hc); }
    else if (hw === 'band') { R(4, 3, 11, 3, hc); if (dir === 'up') R(7, 4, 8, 6, hc); }
    else if (hw === 'cap') { R(5, 0, 10, 2, hc); R(5, 2, 10, 2, hd); }
  }
  if (dir === 'right') for (const row of g) row.reverse();
  c = gridToCanvas(g);
  charCache.set(key, c);
  return c;
}

// ---------------------------------------------------------------- specimens
//
// Specimens are 32x32, built from body parts in the genome (body, head, legs,
// ears/horns/antennae, arms/wings/fins/tentacles, eyes, mouth, pattern) and
// mirrored. Individuals vary in size, shade, number of marks and sex.

const S = 32;
const CX = 15.5;

function hsl(h, s, l) { return `hsl(${(h + 360) % 360},${s}%,${Math.max(8, Math.min(92, l))}%)`; }

// Tags: 1 body, 2 head, 3 limb, 4 appendage (ears/arms), 5 horn
function layout(gen) {
  const t = Array.from({ length: S }, () => new Uint8Array(S));
  const set = (x, y, v) => { if (x >= 0 && x < S && y >= 0 && y < S && !t[y][x]) t[y][x] = v; };
  const setM = (x, y, v) => { set(x, y, v); set(S - 1 - x, y, v); };
  const ell = (cx, cy, rx, ry, v, mirror = true) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = 0; x < S; x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry;
      if (dx * dx + dy * dy <= 1) mirror ? setM(x, y, v) : set(x, y, v);
    }
  };
  const ground = 30;
  const legLen = gen.legs ? gen.legLen : 0;
  const ry = gen.ry, rx = gen.rx;
  const bodyCy = ground - legLen - ry;
  // head
  let hr = gen.headR;
  let headCy = gen.headMode === 0 ? bodyCy - ry + hr * 0.5 : bodyCy - ry - hr + 2;
  if (headCy - hr < 5) { headCy = 5 + hr; }
  ell(CX, headCy, hr + 0.4, hr, 2);
  ell(CX, bodyCy, rx + 0.4, ry, 1);
  // back
  if (gen.back === 1) for (let k = -2; k <= 2; k++) {
    const x = Math.round(CX + k * 3 - 0.5);
    for (let d = 0; d < 3; d++) setM(x, Math.round(bodyCy - ry * 0.85) - d - (gen.headMode ? 0 : 0), d ? 5 : 1);
  }
  // legs
  if (gen.legs) {
    const offs = gen.legs === 2 ? [rx * 0.45] : [rx * 0.25, rx * 0.72];
    for (const o of offs) {
      const x0 = Math.round(CX - o - gen.legW / 2);
      for (let y = Math.floor(bodyCy + ry * 0.6); y <= ground; y++) for (let w = 0; w < gen.legW; w++) setM(x0 + w, y, 3);
      setM(x0 - 1, ground, 3);
    }
  }
  // arms
  const ax = CX - rx - 0.5;
  if (gen.arms === 1) ell(ax, bodyCy + 1, 1.6, 2.8, 3);
  else if (gen.arms === 2) ell(ax - 2.5, bodyCy - ry * 0.4, 4, 5, 4);
  else if (gen.arms === 3) { for (let k = 0; k < 5; k++) for (let w = 0; w <= k; w++) setM(Math.round(ax - k), Math.round(bodyCy - 2 + w), 4); }
  else if (gen.arms === 4) for (let y = 0; y < 9; y++) setM(Math.round(ax + Math.sin(y * 0.9) * 1.3), Math.round(bodyCy + y - 1), 3);
  // ears & co
  const top = headCy - hr;
  const eo = Math.max(1.5, hr * 0.6);
  if (gen.ears === 1) for (let k = 0; k < 5; k++) for (let w = 0; w < Math.max(1, 3 - k * 0.7); w++) setM(Math.round(CX - eo - k * 0.4 - w + 1), Math.round(top + 1 - k), 4);
  else if (gen.ears === 2) ell(CX - eo - 0.5, top + 0.5, 2.4, 2.4, 4);
  else if (gen.ears === 3) { for (let k = 0; k < 6; k++) setM(Math.round(CX - 1.5 - k * 0.6), Math.round(top - k + 1), 5); ell(CX - 1.5 - 3.6, top - 5, 1.2, 1.2, 4); }
  else if (gen.ears === 4) for (let k = 0; k < 5; k++) { setM(Math.round(CX - eo - k * 0.7), Math.round(top + 1 - k), 5); setM(Math.round(CX - eo - k * 0.7 + 1), Math.round(top + 1 - k), 5); }
  else if (gen.ears === 5) for (let k = 0; k < 4; k++) { setM(15, Math.round(top - k + 1), 4); if (k % 2 === 0) setM(14, Math.round(top - k + 1), 4); }
  // fuzzy edge
  if (gen.back === 2) {
    let h = gen.noise;
    for (let y = 1; y < S - 3; y++) for (let x = 1; x < 16; x++) {
      if (t[y][x] || !(t[y][x + 1] === 1 || t[y + 1][x] === 1)) continue;
      h = _h(h, x, y);
      if (h % 3 === 0) setM(x, y, 1);
    }
  }
  return { t, headCy, hr, bodyCy, rx, ry };
}

const spriteCache = new Map();

export function individualSprite(sp, ind) {
  const key = `${sp.seed}:${sp.id}:${ind ? `${ind.id}:${ind.shade}:${ind.marks}:${ind.sex}` : 'base'}`;
  let c = spriteCache.get(key);
  if (c) return c;
  if (spriteCache.size > 300) spriteCache.clear();
  if (sp.kind === 'plant') { c = plantSprite(sp, ind); spriteCache.set(key, c); return c; }
  if (sp.automaton) { // digital life: a little cellular automaton, run from one ON cell
    const n = [30, 90, 110, 150, 60, 102, 18, 126][_h(sp.family, 3) % 8], col = `hsl(${_h(sp.family, 5) % 360},70%,${ind ? 35 + (ind.shade || 0) * 4 : 40}%)`;
    let row = new Array(S).fill(0); row[S >> 1] = 1;
    const grid = [];
    for (let y = 0; y < S; y++) {
      grid.push(row.map((v) => (v ? col : null)));
      row = row.map((_, x) => (n >> ((row[(x + S - 1) % S] << 2) | (row[x] << 1) | row[(x + 1) % S])) & 1);
    }
    c = gridToCanvas(grid); spriteCache.set(key, c); return c;
  }
  if (sp.human) { // people are drawn as people: every volunteer looks different
    const h = ind ? _h(ind.id, 77) : 5;
    const pal = profilePal({ skin: h % 8, hairColor: (h >> 3) % 9, hairStyle: (h >> 7) % 8, outfit: (h >> 10) % 6, colors: (h >> 13) % 6 });
    const small = characterSprite(pal, 'down', 0);
    c = document.createElement('canvas'); c.width = c.height = S;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(small, 0, 0, 16, 16, 0, 0, S, S);
    spriteCache.set(key, c); return c;
  }
  const gen = sp.genome;
  const { t, headCy, hr, bodyCy, rx, ry } = layout(gen);
  const jitter = ind ? (_h(ind.id, 1) % 17) - 8 : 0;
  const shadeL = ind ? (ind.shade - 3) * 6 : 0;
  const hue = gen.hue + jitter, sat = gen.sat, lit = gen.lit + shadeL;
  const col = {
    base: hsl(hue, sat, lit), light: hsl(hue, sat, lit + 18), dark: hsl(hue, sat, lit - 18),
    belly: hsl(hue + 10, Math.max(20, sat - 25), lit + 26),
    acc: hsl(gen.accent, 65, 58), accD: hsl(gen.accent, 60, 40),
    horn: '#efe6c8', limb: hsl(hue, sat, lit - 10),
  };
  const grid = blank(S, S);
  const filled = (x, y) => x >= 0 && y >= 0 && x < S && y < S && t[y][x] > 0;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const v = t[y][x];
    if (!v) continue;
    let cl;
    if (v === 5) cl = col.horn;
    else if (v === 4) cl = filled(x, y + 1) ? col.acc : col.accD;
    else if (v === 3) cl = col.limb;
    else {
      cl = !filled(x, y - 1) ? col.light : !filled(x, y + 1) ? col.dark : col.base;
      const hx = x < 16 ? x : S - 1 - x;
      if (v === 1 && cl === col.base) {
        const dx = (x - CX) / (rx * 0.55), dy = (y - bodyCy - ry * 0.25) / (ry * 0.6);
        if (gen.pattern === 3 && dx * dx + dy * dy <= 1) cl = col.belly;
        if (gen.pattern === 1 && (hx * 7 + y * 13) % 9 === 0) cl = col.accD;
        if (gen.pattern === 2 && y % 4 === 0) cl = col.dark;
      }
      if (v === 2 && gen.pattern === 4 && Math.abs(y - (headCy - 1)) <= 1 && cl === col.base) cl = col.dark;
    }
    grid[y][x] = cl;
  }
  // individual marks: an exact, countable number of 2x2 accent dots on the body
  if (ind) {
    const cand = [];
    for (let y = Math.round(bodyCy - ry + 2); y < bodyCy + ry - 2; y += 3) for (let x = 3; x < S - 4; x += 3) {
      if (t[y][x] === 1 && t[y][x + 1] === 1 && t[y + 1][x] === 1 && t[y + 1][x + 1] === 1 && t[y - 1][x] && t[y + 2][x]) cand.push([x, y]);
    }
    let h = ind.id;
    for (let k = 0; k < ind.marks && cand.length; k++) {
      h = _h(h, k);
      const [x, y] = cand.splice(h % cand.length, 1)[0];
      grid[y][x] = '#fff2a0'; grid[y][x + 1] = '#ffe060'; grid[y + 1][x] = '#e0a828'; grid[y + 1][x + 1] = '#c08820';
    }
    if (ind.sex === 'M') { // a small crest of feathers/scales
      const ty = Math.round(headCy - hr);
      for (const x of [14, 15, 16, 17]) if (!grid[ty - 1]?.[x]) grid[ty - 1][x] = col.acc;
      grid[ty - 2][15] = col.acc; grid[ty - 2][16] = col.acc;
    }
  }
  // eyes
  const ey = Math.round(headCy - 1);
  const eye = (x) => {
    if (gen.eyeSize === 2) {
      grid[ey][x] = '#ffffff'; grid[ey][x + 1] = '#ffffff'; grid[ey + 1][x] = INK; grid[ey + 1][x + 1] = INK; grid[ey][x + 1] = '#ffffff';
    } else { grid[ey][x] = INK; if (grid[ey - 1]) grid[ey - 1][x] = '#ffffff'; }
  };
  const sep = Math.min(gen.eyeSep, Math.max(1, hr - 2));
  if (gen.eyes === 1) { grid[ey][15] = '#ffffff'; grid[ey][16] = '#ffffff'; grid[ey + 1][15] = INK; grid[ey + 1][16] = INK; }
  else {
    const xl = Math.round(CX - sep - 1), xr = S - 1 - xl - (gen.eyeSize === 2 ? 1 : 0);
    eye(xl); eye(xr);
    if (gen.eyes === 2 && hr >= 4) { grid[ey + 2][xl + 1] = INK; grid[ey + 2][S - 2 - xl] = INK; }
  }
  // mouth
  const my = Math.min(S - 1, Math.round(headCy + hr * 0.5));
  if (gen.mouth === 1) for (const x of [14, 15, 16, 17]) { if (filled(x, my)) grid[my][x] = INK; }
  else if (gen.mouth === 2) { for (const x of [14, 15, 16, 17]) if (filled(x, my)) grid[my][x] = INK; if (filled(14, my + 1)) grid[my + 1][14] = '#ffffff'; if (filled(17, my + 1)) grid[my + 1][17] = '#ffffff'; }
  else if (gen.mouth === 3) { grid[my][15] = '#e8a030'; grid[my][16] = '#e8a030'; grid[my - 1][14] = '#e8a030'; grid[my - 1][17] = '#e8a030'; grid[my - 1][15] = '#c07020'; grid[my - 1][16] = '#c07020'; }
  c = gridToCanvas(grid);
  spriteCache.set(key, c);
  return c;
}

// The species' typical look (used in the journal).
export function specimenSprite(sp) { return individualSprite(sp, null); }

// How big an individual looks, relative to its species average.
export const sizeScale = (ind) => (ind ? 0.78 + ind.size * 0.08 : 1);

// A greyed-out silhouette for species seen but not yet documented.
// Plants: a stem with paired leaves and one or more blooms. Individuals vary in
// height (size), bloom shade, number of golden buds (marks), and flower sex:
// female blooms have a dark pistil, male blooms carry yellow pollen.
function plantSprite(sp, ind) {
  const g = sp.genome;
  const grid = blank(S, S);
  const P = (x, y, c) => { if (x >= 0 && x < S && y >= 0 && y < S) grid[y][x] = c; };
  const shade = ind ? (ind.shade - 3) * 6 : 0;
  const petal = hsl(g.hue, g.sat, g.lit + shade), petalL = hsl(g.hue, g.sat, g.lit + 18 + shade), petalD = hsl(g.hue, g.sat, g.lit - 16 + shade);
  const leaf = hsl(g.leafHue, 55, 40), leafL = hsl(g.leafHue, 55, 54), stemC = hsl(g.leafHue, 50, 30);
  const ground = 30;
  const h = Math.min(24, g.stem + (ind ? (ind.size - 3) * 2 : 0));
  const top = ground - h;
  // stem
  for (let y = top; y <= ground; y++) { P(15, y, stemC); P(16, y, stemC); }
  if (g.thorns) for (let y = top + 3; y < ground; y += 3) { P(14, y, stemC); P(17, y + 1, stemC); }
  // leaves in pairs
  for (let k = 0; k < g.leaves; k++) {
    const ly = ground - 3 - Math.round((k * (h - 6)) / Math.max(1, g.leaves));
    const len = g.leafShape === 0 ? 6 : g.leafShape === 1 ? 4 : 8;
    const wid = g.leafShape === 1 ? 2 : 1;
    for (let i = 1; i <= len; i++) {
      const yy = ly - Math.round(i * 0.5);
      const w = Math.max(0, Math.round(wid * Math.sin((i / (len + 1)) * Math.PI) + 0.4));
      for (let d = -w; d <= w; d++) { P(15 - i, yy + d, d < 0 ? leafL : leaf); P(16 + i, yy + d, d < 0 ? leafL : leaf); }
    }
  }
  // blooms: the main one on top, smaller side heads
  const bloom = (cx, cy, R) => {
    for (let p = 0; p < g.petals; p++) {
      const a = (p / g.petals) * Math.PI * 2 + (g.noise % 7) * 0.1;
      for (let r = 1; r <= R; r++) {
        const w = g.petalShape === 0 ? 1 : g.petalShape === 1 ? (r > R / 2 ? 1.6 : 0.8) : 0.6;
        for (let o = -w; o <= w; o += 0.5) {
          const x = Math.round(cx + Math.cos(a) * r - Math.sin(a) * o), y = Math.round(cy + Math.sin(a) * r + Math.cos(a) * o);
          P(x, y, r === R ? petalD : r < 2 ? petalL : petal);
        }
      }
    }
    const center = ind?.sex === 'M' ? '#f8e058' : '#5a2a1a';
    P(cx, cy, center); P(cx + 1, cy, center); P(cx, cy + 1, center); P(cx + 1, cy + 1, center);
    if (ind?.sex === 'M') { P(cx - 1, cy - 1, '#fff2a0'); P(cx + 2, cy + 2, '#fff2a0'); }
  };
  const R = g.bloomR;
  bloom(15, Math.max(R + 1, top), R);
  if (g.heads >= 2) { for (let x = 10; x <= 14; x++) P(x, top + 8, stemC); bloom(9, top + 7, Math.max(2, R - 2)); }
  if (g.heads >= 3) { for (let x = 17; x <= 21; x++) P(x, top + 11, stemC); bloom(22, top + 10, Math.max(2, R - 2)); }
  // golden buds: countable individual marks along the stem
  if (ind) {
    const n = ind.marks;
    for (let k = 0; k < n; k++) {
      const y = ground - 2 - Math.round(((k + 0.5) * (h - R - 4)) / n);
      const x = k % 2 ? 18 : 12;
      P(x, y, '#ffe060'); P(x + 1, y, '#e0a828'); P(x, y + 1, '#c08820'); P(x + 1, y + 1, '#c08820');
    }
  }
  return gridToCanvas(grid);
}

export function silhouette(sp) {
  if (sp._sil) return sp._sil;
  const src = specimenSprite(sp);
  const c = document.createElement('canvas');
  c.width = src.width; c.height = src.height;
  const g = c.getContext('2d');
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#5a5850';
  g.fillRect(0, 0, c.width, c.height);
  sp._sil = c;
  return c;
}

// ---------------------------------------------------------------- items

let crate = null;
export function supplySprite() {
  if (crate) return crate;
  const g = blank(16, 16);
  for (let y = 5; y <= 13; y++) for (let x = 3; x <= 12; x++) {
    g[y][x] = (y === 5 || y === 9) ? C.woodL : (x === 3 || x === 12 || x === 7 || x === 8) ? C.woodD : C.wood;
  }
  g[7][7] = '#f0d070'; g[7][8] = '#f0d070';
  crate = gridToCanvas(g);
  return crate;
}

// ---------------------------------------------------------------- stimuli icons (7x7)

const ART = {
  circle: ['..###..', '.#####.', '#######', '###w###', '#######', '.#####.', '..###..'],
  square: ['#######', '#w#####', '#######', '#######', '#######', '#######', '#######'],
  triangle: ['...#...', '..###..', '..###..', '.##w##.', '.#####.', '#######', '#######'],
  berry: ['...g...', '..ggg..', '.#####.', '##w####', '#######', '.#####.', '..###..'],
  leaf: ['.....##', '...####', '..####.', '.###w..', '####...', '.#k....', 'k......'],
  beetle: ['.k...k.', '..k#k..', '.#####.', '###k###', '#w#k###', '.##k##.', '..#.#..'],
  wave: ['.......', '.##....', '#..#..#', '....##.', '.##....', '#..#..#', '....##.'],
  beam: ['...#...', '..###..', '..#w#..', '..#w#..', '..#w#..', '..###..', '...#...'],
  spark: ['...#...', '#..#..#', '.#.#.#.', '..#w#..', '.#.#.#.', '#..#..#', '...#...'],
  crystal: ['...#...', '..##w..', '.###w#.', '#######', '.#####.', '..###..', '...#...'],
  droplet: ['...#...', '...#...', '..###..', '.##w##.', '.#w###.', '.#####.', '..###..'],
  vapor: ['.......', '..##...', '.####.#', '##w####', '.#####.', '..#.#..', '.......'],
};

export function drawForm(g, disc, f, color, x, y) {
  const art = ART[DISC_INFO[disc].forms[f]];
  for (let yy = 0; yy < 7; yy++) for (let xx = 0; xx < 7; xx++) {
    const ch = art[yy][xx];
    if (ch === '.') continue;
    g.fillStyle = ch === '#' ? color : ch === 'w' ? '#ffffff' : ch === 'g' ? '#3a8a3a' : INK;
    g.fillRect(x + xx, y + yy, 1, 1);
  }
}

// Draws n icons in up to two rows of three (27x16 area).
export function drawStimulus(g, disc, s, colorHex, x, y) {
  for (let i = 0; i < s.n; i++) drawForm(g, disc, s.f, colorHex, x + (i % 3) * 9, y + Math.floor(i / 3) * 9);
}
