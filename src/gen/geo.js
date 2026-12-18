// Geography of v3 Oceana: continents separated by open sea, and climate.
//
// The world is cut into big Voronoi cells (CONT_CELL tiles across). Each cell is
// a continent; a band of ocean runs along the borders between cells, with a
// wobbly coastline. The first town sits in continent 0, and the continent to
// its WEST is pulled close, so the sea is about 120 steps west of the start
// (the rest of home stretches east, hundreds of steps).
//
// Climate: every point has a temperature and a wetness. Each continent has its
// own climate bias, so some continents are mostly cold, others tropical.
import { fbm, hash32, rand01, RNG } from '../rng.js';

export const CONT_CELL = 720;          // tiles across one continent cell
const OCEAN_HALF = 42;                 // half width of the sea between continents
export const CONTINENT_KINDS = 30;     // distinct faunas (continent 0 is home)

const cache = new Map();

// The centre of a continent cell (jittered; cell 0,0 is centred on the start).
function centre(seed, i, j) {
  if (i === 0 && j === 0) return { x: 32, y: 32 };
  if (i === -1 && j === 0) return { x: -300, y: 32 };
  const r = new RNG(hash32(seed, i, j, 8801));
  return { x: i * CONT_CELL + 32 + r.int(-170, 170), y: j * CONT_CELL + 32 + r.int(-170, 170) };
}

export const continentCentre = (seed, i, j) => centre(seed, i, j);

// Which continent cell a point belongs to, and how far it is from the border.
export function cellAt(seed, x, y) {
  const ci = Math.floor((x + CONT_CELL / 2 - 32) / CONT_CELL), cj = Math.floor((y + CONT_CELL / 2 - 32) / CONT_CELL);
  let b1 = null, b2 = null;
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
    const c = centre(seed, i, j), d = Math.hypot(c.x - x, c.y - y);
    if (!b1 || d < b1.d) { b2 = b1; b1 = { i, j, d }; } else if (!b2 || d < b2.d) b2 = { i, j, d };
  }
  return { i: b1.i, j: b1.j, edge: (b2.d - b1.d) / 2 };
}

// Distance to the open sea in tiles (negative = at sea).
export function coastDistance(seed, x, y) {
  const { edge } = cellAt(seed, x, y);
  const wobble = (fbm(seed + 9191, x / 90, y / 90, 3) - 0.5) * 70 + (fbm(seed + 9292, x / 18, y / 18, 2) - 0.5) * 14;
  return edge - OCEAN_HALF - wobble;
}
export const isOcean = (seed, x, y) => coastDistance(seed, x, y) < 0;

// Continent identity: index 0 is home; the rest draw one of the other faunas.
export function continentAt(seed, x, y) {
  const { i, j } = cellAt(seed, x, y);
  return continentInfo(seed, i, j);
}

const SYL1 = ['Ar', 'Bel', 'Cor', 'Dal', 'Esk', 'Fen', 'Gal', 'Hes', 'Ith', 'Kor', 'Lum', 'Mar', 'Nor', 'Ost', 'Pel', 'Quen', 'Ros', 'Sar', 'Tal', 'Ul', 'Ves', 'Zan'];
const SYL2 = ['avia', 'eon', 'icia', 'and', 'ora', 'umbra', 'esia', 'aria', 'ennia', 'ova', 'ith', 'alis'];
const CLIMATES = [
  { name: 'temperate', t: 0 }, { name: 'cold', t: -0.17 }, { name: 'tropical', t: 0.16 },
  { name: 'dry', t: 0.08, m: -0.12 }, { name: 'rainy', t: 0.04, m: 0.12 }, { name: 'frozen', t: -0.26 },
];

export function continentInfo(seed, i, j) {
  const key = `${seed}:${i},${j}`;
  let c = cache.get(key);
  if (c) return c;
  const home = i === 0 && j === 0;
  const r = new RNG(hash32(seed, i, j, 8802));
  const kind = home ? 0 : 1 + (hash32(seed, i, j, 8803) % (CONTINENT_KINDS - 1));
  const climate = home ? CLIMATES[0] : CLIMATES[r.int(1, CLIMATES.length - 1)];
  // cycle 49: home has a name of its own too (its people named it long ago)
  const name = home ? SYL1[hash32(seed, 0, 0, 8804) % SYL1.length] + SYL2[hash32(seed, 0, 0, 8805) % SYL2.length] : SYL1[r.int(0, SYL1.length - 1)] + SYL2[r.int(0, SYL2.length - 1)];
  c = { i, j, home, kind, name, climate: climate.name, tBias: climate.t, mBias: climate.m || 0 };
  cache.set(key, c);
  return c;
}

// Temperature and wetness in [0, 1] (0.5 = mild), with the continent's bias.
export function climateAt(seed, x, y) {
  const c = continentAt(seed, x, y);
  const t = fbm(seed + 777, x / 260, y / 260, 3) + c.tBias;
  return { t, mBias: c.mBias, cont: c };
}

// A per-continent random number, for anything that should differ by continent.
export const contRand = (seed, cont, k) => rand01(seed, cont.i, cont.j, k);
