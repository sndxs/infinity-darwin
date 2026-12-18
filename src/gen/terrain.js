// Pass 1: base terrain from continuous noise fields (seamless across chunks).
import { CHUNK } from '../config.js';
import { fbm, rand01 } from '../rng.js';
import { T } from '../tiles.js';
import { coastDistance, climateAt } from './geo.js';

export function fields(seed, x, y) {
  return { e: fbm(seed, x / 56, y / 56, 4), m: fbm(seed + 101, x / 44, y / 44, 3) };
}

// Biome names: shore, highland, forest, desert, meadow, and in v3 also
// ocean, tundra, swamp, jungle, savanna and volcanic.
export function biomeAt(seed, x, y) {
  const cd = coastDistance(seed, x, y);
  if (cd < 0) return 'ocean';
  const { e, m: m0 } = fields(seed, x, y);
  const { t, mBias } = climateAt(seed, x, y);
  const m = m0 + mBias;
  if (cd < 3 || e < 0.42) return t < 0.33 ? 'tundra' : (e < 0.45 && m > 0.55 ? 'swamp' : 'shore');
  if (e > 0.66 && t > 0.64) return 'volcanic';
  if (t < 0.33) return 'tundra';
  if (e > 0.6) return 'highland';
  if (e < 0.46 && m > 0.55) return 'swamp';
  if (t > 0.64) return m > 0.5 ? 'jungle' : m < 0.42 ? 'desert' : 'savanna';
  if (m > 0.55) return 'forest';
  if (m < 0.42) return 'desert';
  return 'meadow';
}

export function terrainAt(seed, x, y) {
  const cd = coastDistance(seed, x, y);
  if (cd < 0) return T.WATER;
  const { e, m: m0 } = fields(seed, x, y);
  const { t, mBias } = climateAt(seed, x, y);
  const m = m0 + mBias;
  const cold = t < 0.33, hot = t > 0.64;
  if (cd < 3) return cold ? T.SNOW : T.SAND; // beaches
  if (e < 0.36) return cold ? T.ICE : T.WATER;
  if (e < 0.39) return cold ? T.SNOW : (m > 0.56 ? T.MUD : T.SAND);
  const clump = fbm(seed + 202, x / 6, y / 6, 2);
  const patch = fbm(seed + 404, x / 7, y / 7, 2);
  if (e > 0.66 && hot) return clump > 0.6 ? T.BASALT : T.ASH; // volcanic
  if (e > 0.64) {
    if (cold) return fbm(seed + 303, x / 4, y / 4, 2) > 0.5 ? T.ROCK : T.SNOW;
    return fbm(seed + 303, x / 4, y / 4, 2) > 0.5 ? T.ROCK : (fbm(seed + 404, x / 6, y / 6, 2) > 0.6 ? T.TALL : T.DIRT);
  }
  if (cold) { // tundra and snowy pine forest
    if (clump > (m > 0.5 ? 0.5 : 0.68)) return T.PINE;
    return patch > 0.52 ? T.SNOWBUSH : T.SNOW;
  }
  if (e < 0.46 && m > 0.55) { // swamp
    if (fbm(seed + 606, x / 5, y / 5, 2) > 0.62) return T.WATER;
    return patch > 0.45 ? T.REEDS : T.MUD;
  }
  if (hot && m > 0.5) { // jungle
    if (clump > 0.46) return T.PALM;
    return patch > 0.42 ? T.JUNGLE : T.GRASS;
  }
  if (hot && m >= 0.42) { // savanna
    if (clump > 0.78) return T.PALM;
    return patch > 0.5 ? T.DRYGRASS : (rand01(seed + 505, x, y) < 0.4 ? T.DIRT : T.SAND);
  }
  if (m > 0.56) { // forest
    if (clump > 0.47) return T.TREE;
    return patch > 0.45 ? T.FERN : T.GRASS;
  }
  if (m < 0.42) { // desert
    if (clump > 0.74 && t > 0.42) return T.CACTUS; // no cactus next to the snow
    return patch > 0.55 ? T.SCRUB : T.SAND;
  }
  if (patch > 0.6) return T.TALL;
  if (clump > 0.72) return T.TREE;
  if (rand01(seed + 505, x, y) < 0.03) return T.FLOWER;
  return T.GRASS;
}

export function terrainPass(chunk, world) {
  for (let ly = 0; ly < CHUNK; ly++) {
    for (let lx = 0; lx < CHUNK; lx++) {
      chunk.tiles[ly * CHUNK + lx] = terrainAt(world.seed, chunk.x0 + lx, chunk.y0 + ly);
    }
  }
  // A pine at the edge of the snow, with mostly snowless ground around it,
  // stands on grass instead (PINE is drawn on snow).
  const at = (lx, ly) => (lx >= 0 && ly >= 0 && lx < CHUNK && ly < CHUNK
    ? chunk.tiles[ly * CHUNK + lx] : terrainAt(world.seed, chunk.x0 + lx, chunk.y0 + ly));
  for (let ly = 0; ly < CHUNK; ly++) {
    for (let lx = 0; lx < CHUNK; lx++) {
      if (chunk.tiles[ly * CHUNK + lx] !== T.PINE) continue;
      let snowy = 0, open = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const n = at(lx + dx, ly + dy);
        if (n === T.PINE || n === T.PINE_G) continue;
        open++;
        if (SNOWY.has(n)) snowy++;
      }
      if (open && snowy * 2 < open) chunk.tiles[ly * CHUNK + lx] = T.PINE_G;
    }
  }
}
const SNOWY = new Set([T.SNOW, T.SNOWBUSH, T.ICE]);
