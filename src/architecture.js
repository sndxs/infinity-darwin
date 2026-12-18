// ARCHITECTURE: each continent's culture (gen/culture.js) builds its own way.
//
// The tiles of a building stay what they are (the roof is still solid, the
// door is still where you walk in); this paints the building over them as the
// local people build it: the shape of the roof, what the walls are made of,
// the windows, the door, and the things they hang on their houses. Service
// buildings keep the roof colour you know them by (teal field station, orange
// market...), in the local shape, so they are still easy to find.
//
// Home keeps the look the game has always had (no overlay there). Hospitals,
// the Darwin Tower, museums, glasshouses and boathouses keep theirs too.
import { TILE, REGION } from './config.js';
import { C, T } from './tiles.js';
import { hash32 } from './rng.js';
import { cultureAt } from './gen/culture.js';

const INK = C.ink;
const HEAD = 10; // pixels a building may rise above its own tiles (domes, eaves, chimneys)
const W = 64, H = 48 + HEAD;

// roof colours of the service buildings: [base, dark, light]
const SERVICE = {
  lab: [C.lab, C.labD, C.labL], test: [C.test, C.testD, C.testL], shop: [C.shop, C.shopD, C.shopL],
  train: [C.train, C.trainD, C.trainL], bio: ['#b04a4a', '#7a2a2a', '#d87a6a'], shelter: ['#c8a040', '#8a6a20', '#e8c870'],
};
const kindOf = (bd) => (bd.lab ? 'lab' : bd.test ? 'test' : bd.shop ? 'shop' : bd.train ? 'train' : bd.bio ? 'bio' : bd.shelter ? 'shelter' : 'house');
const skip = (bd) => bd.tower || bd.hospital || bd.museum || bd.fund || bd.boat || bd.prof === 'bot' || (bd.w || 4) !== 4 || (bd.h || 3) !== 3;

// ------------------------------------------------------------ colour helpers
function shade(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = (v) => Math.max(0, Math.min(255, Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f))));
  return `#${((1 << 24) | (c(n >> 16) << 16) | (c((n >> 8) & 255) << 8) | c(n & 255)).toString(16).slice(1)}`;
}
const tri = (base) => [base, shade(base, -0.32), shade(base, 0.3)];

// ------------------------------------------------------------ the painter
// A small pixel grid (like sprites.js), turned into a canvas at the end.
function grid() { return Array.from({ length: H }, () => Array(W).fill(null)); }

function paint(cult, kind, idx, snow) {
  const a = cult.arch, pal = cult.dress.palette;
  const g = grid();
  const P = (x, y, c) => { if (y >= 0 && y < H && x >= 0 && x < W && c) g[y][x] = c; };
  const R = (x0, y0, x1, y1, c) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P(x, y, c); };
  const rnd = (x, y, k = 0) => (hash32(x, y, 31 + k, idx) % 100) / 100;
  // living roofs (turf, straw) keep their own colour; a service building
  // shows its colour on a painted eave board instead
  const organic = a.roof === 'turf' || a.roof === 'thatch';
  const [rb, rd, rl] = kind === 'house' || organic ? tri(a.homeRoof[idx % a.homeRoof.length]) : SERVICE[kind];
  const wallC = a.wallCol[idx % a.wallCol.length], wallD = shade(wallC, -0.22), wallL = shade(wallC, 0.25);
  const Y = (y) => y + HEAD; // building rows (0..47) -> grid rows
  const stilts = a.base === 'stilts';
  const wy0 = Y(32), wy1 = Y(stilts ? 41 : 47); // the ground-floor wall

  // --- walls
  const wallPx = (x, y, y0) => {
    const ly = y - y0;
    switch (a.wall) {
      case 'timber': {
        if (ly === 0 || y === wy1 || x % 16 === 0 || x % 16 === 15) return '#5a3a22';
        const px = x % 16;
        if ((px === ly + 2 || px === 13 - ly) && x % 32 >= 16) return '#5a3a22'; // braces in every other panel
        return wallC;
      }
      case 'stone': { const row = Math.floor(ly / 4), off = row % 2 ? 4 : 0; return ly % 4 === 3 || (x + off) % 8 === 0 ? wallD : rnd(x, y) < 0.12 ? wallL : wallC; }
      case 'brick': { const row = Math.floor(ly / 3), off = row % 2 ? 3 : 0; return ly % 3 === 2 || (x + off) % 6 === 0 ? shade(wallC, 0.35) : rnd(x, y) < 0.15 ? wallD : wallC; }
      case 'adobe': return rnd(x, y) < 0.1 ? wallD : rnd(x, y, 1) < 0.05 ? wallL : wallC;
      case 'bamboo': return x % 3 === 0 ? wallD : ly % 6 === 0 && x % 3 === 1 ? wallD : x % 3 === 1 ? wallL : wallC;
      case 'felt': return ly === 2 || ly === 3 ? pal[0] : ly === 4 ? pal[1] : rnd(x, y) < 0.06 ? wallD : wallC;
      case 'coral': return rnd(x, y) < 0.08 ? wallD : rnd(x, y, 2) < 0.05 ? '#ffffff' : wallC;
      case 'painted': {
        // bold geometric bands along the top and the bottom
        if (ly <= 3) { const z = (x % 8) < 4 ? x % 4 : 3 - (x % 4); return ly >= z ? pal[Math.floor(x / 8) % 3] : wallC; }
        if (y >= wy1 - 3) return (Math.floor(x / 4) + (y - wy1)) % 2 ? pal[2] : pal[1];
        return wallC;
      }
      default: return ly === 0 || y === wy1 ? wallD : rnd(x, y) < 0.05 ? wallL : wallC; // plaster
    }
  };
  const wallBox = (x0, y0, x1, y1) => { for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) P(x, y, wallPx(x, y, y0)); };
  wallBox(0, wy0, 63, wy1);

  // --- roof (rows 0..31 of the building, plus the headroom)
  const ry0 = Y(0), ry1 = Y(31);
  const tiles = (x, y, y0) => { const ly = y - y0; if (ly % 4 === 3) return rd; if ((x + (Math.floor(ly / 4) % 2) * 2) % 4 === 0) return rd; return ly % 4 === 0 ? rl : rb; };
  switch (a.roof) {
    case 'gable':
      for (let y = ry0; y <= ry1; y++) for (let x = 0; x < W; x++) P(x, y, y === ry0 ? INK : tiles(x, y, ry0));
      R(0, ry1, 63, ry1, rd);
      break;
    case 'hip':
      for (let y = ry0; y <= ry1; y++) { const cut = Math.max(0, 10 - (y - ry0)); for (let x = cut; x < W - cut; x++) P(x, y, tiles(x, y, ry0)); }
      R(10, ry0, 53, ry0, rl);
      break;
    case 'eave': {
      // a ridge on top, a long sweep down, the corners turned up
      for (let y = ry0 + 2; y <= ry1; y++) {
        const ly = y - ry0, cut = Math.max(0, 8 - Math.floor(ly / 2));
        for (let x = cut; x < W - cut; x++) P(x, y, x % 4 === 0 ? rd : ly % 6 === 5 ? rd : x % 4 === 1 ? rl : rb);
      }
      R(6, ry0, 57, ry0 + 1, rd); R(4, ry0 - 2, 6, ry0, rd); R(57, ry0 - 2, 59, ry0, rd); // ridge with raised ends
      for (let k = 0; k < 4; k++) { P(k, ry1 - 3 + k, rd); P(63 - k, ry1 - 3 + k, rd); }
      P(0, ry1 - 5, rd); P(63, ry1 - 5, rd); P(0, ry1 - 4, rd); P(63, ry1 - 4, rd); // upturned tips
      R(0, ry1, 63, ry1, INK);
      break;
    }
    case 'turf': {
      for (let y = ry0; y <= ry1; y++) for (let x = 0; x < W; x++) {
        const bump = hash32(x >> 2, idx, 77) % 3;
        if (y < ry0 + bump) continue;
        const ly = y - ry0;
        P(x, y, ly > 27 ? '#6a4a2a' : rnd(x, y) < 0.08 ? '#f0e070' : rnd(x, y, 1) < 0.2 ? shade(rb, -0.25) : rnd(x, y, 2) < 0.1 ? shade(rb, 0.25) : rb);
      }
      R(0, ry1 - 3, 63, ry1 - 3, '#4a3018');
      break;
    }
    case 'thatch': {
      // a rounded heap of straw with a ragged edge
      for (let y = ry0 - 4; y <= ry1; y++) for (let x = 0; x < W; x++) {
        const dx = (x - 31.5) / 34, dy = (ry1 - y) / 36;
        if (dx * dx + dy * dy > 1) continue;
        if (y === ry1 && rnd(x, 0) < 0.4) continue;
        const straw = (x + (y >> 1)) % 3 === 0 ? rd : rnd(x, y) < 0.15 ? rl : rb;
        P(x, y, straw);
      }
      R(0, ry1 - 1, 63, ry1 - 1, rd);
      break;
    }
    case 'flat': {
      // a second storey under a flat roof with a parapet
      wallBox(0, ry0 + 6, 63, ry1);
      R(0, ry0 + 2, 63, ry0 + 5, rb); R(0, ry0 + 2, 63, ry0 + 2, rl); R(0, ry0 + 5, 63, ry0 + 5, rd);
      for (let x = 2; x < W; x += 8) R(x, ry0, x + 3, ry0 + 1, rb); // crenels
      upperWindows();
      break;
    }
    case 'stepped': {
      // terraces climbing back from the street
      const steps = [[0, 63, 20], [6, 57, 10], [14, 49, 1]];
      for (const [x0, x1, top] of steps) { wallBox(x0, ry0 + top, x1, ry1); R(x0, ry0 + top, x1, ry0 + top + 1, rb); R(x0, ry0 + top, x1, ry0 + top, rl); }
      R(26, ry0 + 6, 37, ry0 + 9, INK); R(27, ry0 + 6, 36, ry0 + 8, '#3a2a1a'); // a doorway onto the top terrace
      break;
    }
    case 'dome': {
      wallBox(0, ry0 + 16, 63, ry1);
      R(0, ry0 + 16, 63, ry0 + 17, rd);
      for (let y = ry0 - HEAD; y <= ry0 + 15; y++) for (let x = 0; x < W; x++) {
        const dx = (x - 31.5) / 26, dy = (ry0 + 16 - y) / 24;
        if (dx * dx + dy * dy > 1) continue;
        P(x, y, dx * dx + dy * dy > 0.86 ? rd : dx < -0.3 && dy > 0.4 ? rl : (x % 7 === 0 && y > ry0) ? rd : rb);
      }
      P(31, ry0 - HEAD, rl); P(32, ry0 - HEAD, rl); P(31, ry0 - HEAD + 1, rd); P(32, ry0 - HEAD + 1, rd); // finial
      upperWindows(ry0 + 20);
      break;
    }
    case 'vault': {
      // a barrel vault of glass panes in copper ribs, plants inside
      for (let y = ry0 - 4; y <= ry1; y++) for (let x = 0; x < W; x++) {
        const dx = (x - 31.5) / 33, dy = (ry1 - y) / 36;
        if (dx * dx + dy * dy > 1) continue;
        const rib = x % 8 === 0 || (ry1 - y) % 9 === 0;
        P(x, y, rib ? rd : rnd(x, y) < 0.06 ? '#4a9a48' : (x % 8) + ((ry1 - y) % 9) < 4 ? '#e0f8f0' : '#a8d8d0');
      }
      R(0, ry1, 63, ry1, rd);
      break;
    }
  }
  if (a.roof === 'gable' || a.roof === 'hip' || a.roof === 'turf') R(0, ry1 + 1, 63, ry1 + 1, shade(wallC, -0.4)); // the eave's shadow
  if (organic && kind !== 'house') { const [sb, sd] = SERVICE[kind]; R(0, ry1 - 3, 63, ry1, sb); R(0, ry1, 63, ry1, sd); R(0, ry1 - 3, 63, ry1 - 3, sd); }

  function upperWindows(y0 = ry0 + 12) {
    for (const x of [8, 26, 44]) winAt(x, y0, 10, 9);
  }

  // --- windows
  function winAt(x0, y0, w, h) {
    const x1 = x0 + w - 1, y1 = y0 + h - 1, glass = C.glass, glassL = C.glassL;
    const shape = a.window;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const lx = x - x0, ly = y - y0;
      let inside = true;
      if (shape === 'arched' && ly < w / 2) { const dx = lx - (w - 1) / 2, dy = w / 2 - ly; inside = dx * dx + dy * dy <= (w / 2) * (w / 2); }
      if (shape === 'round') { const dx = lx - (w - 1) / 2, dy = ly - (h - 1) / 2; inside = dx * dx + dy * dy <= Math.min(w, h) * Math.min(w, h) / 4; }
      if (!inside) continue;
      const edge = lx === 0 || ly === 0 || lx === w - 1 || ly === h - 1;
      let c = lx + ly < w / 2 ? glassL : glass;
      if (shape === 'lattice') c = lx % 2 === 0 || ly % 2 === 0 ? '#5a3a22' : '#f4ecd0';
      if (shape !== 'lattice' && ly === Math.floor(h / 2)) c = INK;
      P(x, y, edge ? INK : c);
    }
    // round/arched outlines: ink on the curve
    if (shape === 'round' || shape === 'arched') for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      if (!g[y][x] || g[y][x] === INK) continue;
      const isWin = (xx, yy) => g[yy]?.[xx] === glass || g[yy]?.[xx] === glassL || g[yy]?.[xx] === INK;
      if (!(isWin(x - 1, y) && isWin(x + 1, y) && isWin(x, y - 1) && isWin(x, y + 1)) && isWin(x, y) && g[y][x] !== INK) P(x, y, INK);
    }
    if (shape === 'shutter') { R(x0 - 3, y0, x0 - 1, y1, rb); R(x1 + 1, y0, x1 + 3, y1, rb); for (let y = y0 + 1; y < y1; y += 2) { P(x0 - 2, y, rd); P(x1 + 2, y, rd); } }
  }
  const wTop = Y(stilts ? 34 : 35), wH = stilts ? 6 : 9;
  winAt(3, wTop, 10, wH); winAt(51, wTop, 10, wH);

  // --- door (tile column 1: x 16..31)
  {
    const x0 = 20, x1 = 27, y1 = wy1, y0 = stilts ? Y(34) : Y(36);
    const door = a.door;
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
      const lx = x - x0, ly = y - y0;
      if ((door === 'arched' || door === 'round') && ly < 4) { const dx = lx - 3.5, dy = 4 - ly; if (dx * dx + dy * dy > 16.5) continue; }
      const edge = lx === 0 || lx === 7 || ly === 0;
      if (door === 'curtain') P(x, y, edge ? INK : (lx + ly) % 4 < 2 ? pal[1] : pal[3 % pal.length]);
      else P(x, y, edge ? INK : door === 'round' ? (lx === 6 && ly === 6 ? C.doorK : '#3a6a3a') : lx === 5 && ly === 6 ? C.doorK : C.door);
    }
    if (door === 'round' || door === 'arched') for (let y = y0; y <= y0 + 4; y++) for (let x = x0; x <= x1; x++) {
      const c = g[y][x]; if (c && c !== INK && (g[y - 1]?.[x] !== c && g[y - 1]?.[x] !== INK)) P(x, y, INK);
    }
  }

  // --- base
  if (a.base === 'plinth') { R(0, Y(46), 63, Y(47), '#8a8478'); R(0, Y(46), 63, Y(46), '#a8a294'); R(19, Y(46), 28, Y(47), '#a8a294'); }
  if (stilts) {
    R(0, wy1, 63, wy1, '#5a3a22');
    for (const x of [2, 14, 34, 48, 60]) R(x, wy1 + 1, x + 1, Y(47), '#5a3a22');
    for (let y = wy1 + 1; y <= Y(47); y++) { P(20, y, '#8a5a34'); P(27, y, '#8a5a34'); if (y % 2 === 0) R(21, y, 26, y, '#8a5a34'); } // the ladder up to the door
  }

  // --- decoration
  for (const d of a.deco) {
    switch (d) {
      case 'chimney': if (['gable', 'hip', 'turf', 'eave', 'thatch'].includes(a.roof)) { R(46, ry0 - 6, 51, ry0 + 6, '#8a4a3a'); R(46, ry0 - 6, 51, ry0 - 5, INK); for (let y = ry0 - 4; y < ry0 + 6; y += 3) R(46, y, 51, y, '#6a3a2a'); } break;
      case 'flowerbox': for (const x0 of [3, 51]) { R(x0, wTop + wH, x0 + 9, wTop + wH + 1, '#8a5a34'); for (let x = x0; x <= x0 + 9; x += 2) P(x, wTop + wH - 1, x % 4 ? '#e04050' : '#f0d040'); } break;
      case 'lantern': for (const x of [1, 60]) { P(x + 1, wy0, INK); R(x, wy0 + 1, x + 2, wy0 + 4, '#d03030'); P(x + 1, wy0 + 2, '#f0d040'); P(x + 1, wy0 + 5, '#f0d040'); } break;
      case 'bunting': for (let x = 0; x < W; x++) { const k = Math.floor(x / 5); P(x, wy0 + 1, '#5a3a22'); if (x % 5 < 3) P(x, wy0 + 2, pal[k % pal.length]); if (x % 5 === 1) P(x, wy0 + 3, pal[k % pal.length]); } break;
      case 'banner': R(33, wy0 + 1, 37, wy0 + 9, pal[0]); R(33, wy0 + 1, 37, wy0 + 1, INK); P(35, wy0 + 5, pal[2]); P(34, wy0 + 10, pal[0]); P(36, wy0 + 10, pal[0]); break;
      case 'carving': for (const x of [0, 63]) { const s = x ? -1 : 1; for (let k = 0; k < 4; k++) P(x + s * k, ry0 - 1 - k, '#5a3a22'); } break;
      case 'plants': for (const x0 of [33, 40]) { R(x0, Y(44), x0 + 3, Y(47), '#b8603a'); R(x0 - 1, Y(40), x0 + 4, Y(43), '#3f9f4a'); P(x0 + 1, Y(39), '#7ccc64'); P(x0 + 2, Y(41), '#7ccc64'); } break;
      case 'beams': { const by = a.roof === 'flat' ? ry0 + 7 : wy0 + 1; for (let x = 4; x < W; x += 9) { R(x, by, x + 2, by + 1, '#5a3a22'); P(x, by + 1, INK); } } break;
      case 'pots': for (const x0 of [36, 44]) { R(x0, Y(43), x0 + 4, Y(47), '#c87a4a'); R(x0 + 1, Y(42), x0 + 3, Y(42), '#c87a4a'); R(x0, Y(45), x0 + 4, Y(45), pal[0]); } break;
      case 'shells': for (let x = 3; x < W; x += 7) { P(x, wy0 + 1, '#ffffff'); P(x + 1, wy0 + 1, '#f0c0c0'); P(x, wy0 + 2, '#f0c0c0'); } break;
    }
  }

  // --- snow lies on the roof in winter
  if (snow) for (let x = 0; x < W; x++) { let y = 0; while (y < H && !g[y][x]) y++; if (y < wy0) { P(x, y, '#ffffff'); P(x, y + 1, '#eef4f8'); } }
  return g;
}

function toCanvas(g) {
  const c = document.createElement('canvas');
  c.width = W; c.height = H;
  const x2 = c.getContext('2d');
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { if (!g[y][x]) continue; x2.fillStyle = g[y][x]; x2.fillRect(x, y, 1, 1); }
  return c;
}

const cache = new Map();
export function buildingImage(cult, kind, idx, snow) {
  const key = `${cult.id}|${kind}|${idx % 3}|${snow ? 1 : 0}`;
  let c = cache.get(key);
  if (!c) { c = toCanvas(paint(cult, kind, idx % 3, snow)); cache.set(key, c); if (cache.size > 300) cache.delete(cache.keys().next().value); }
  return c;
}

// Paint the towns on screen. si is the local season index (3 = snow).
export function drawArchitecture(g, world, tileset, camX, camY, si) {
  const x0 = Math.floor(camX / TILE) - 8, y0 = Math.floor(camY / TILE) - 8;
  const x1 = x0 + 28, y1 = y0 + 26;
  const seen = new Set();
  for (let ry = Math.floor(y0 / REGION); ry <= Math.floor(y1 / REGION); ry++) for (let rx = Math.floor(x0 / REGION); rx <= Math.floor(x1 / REGION); rx++) {
    const t = world.node(rx, ry).town;
    if (!t || seen.has(t)) continue;
    seen.add(t);
    if (t.bounds.x1 < x0 || t.bounds.x0 > x1 || t.bounds.y1 < y0 || t.bounds.y0 > y1) continue;
    const cult = t.culture || (t.culture = cultureAt(world.seed, t.x, t.y));
    if (!cult || cult.tradition === 'meadow') continue;
    t.buildings.forEach((bd) => {
      if (skip(bd)) return;
      // the town's own ground first, where the old roof showed past the new shape
      const ground = t.look?.ground ?? T.GRASS;
      for (let dy = 0; dy < 3; dy++) for (let dx = 0; dx < 4; dx++) g.drawImage(tileset, ground * TILE, 0, TILE, TILE, (bd.x + dx) * TILE - camX, (bd.y + dy) * TILE - camY, TILE, TILE);
      const img = buildingImage(cult, kindOf(bd), hash32(world.seed, bd.x, bd.y, 61) % 3, si === 3);
      g.drawImage(img, bd.x * TILE - camX, bd.y * TILE - camY - HEAD);
    });
  }
}
