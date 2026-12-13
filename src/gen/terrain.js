// Pass 1: base terrain from continuous noise fields (seamless across chunks).
import { CHUNK } from '../config.js';
import { fbm, rand01 } from '../rng.js';
import { T } from '../tiles.js';

export function fields(seed, x, y) {
  return { e: fbm(seed, x / 56, y / 56, 4), m: fbm(seed + 101, x / 44, y / 44, 3) };
}

export function biomeAt(seed, x, y) {
  const { e, m } = fields(seed, x, y);
  if (e < 0.42) return 'shore';
  if (e > 0.6) return 'highland';
  if (m > 0.55) return 'forest';
  if (m < 0.42) return 'desert';
  return 'meadow';
}

export function terrainAt(seed, x, y) {
  const { e, m } = fields(seed, x, y);
  if (e < 0.36) return T.WATER;
  if (e < 0.39) return T.SAND;
  if (e > 0.64) return fbm(seed + 303, x / 4, y / 4, 2) > 0.5 ? T.ROCK : (fbm(seed + 404, x / 6, y / 6, 2) > 0.6 ? T.TALL : T.DIRT);
  const clump = fbm(seed + 202, x / 6, y / 6, 2);
  const patch = fbm(seed + 404, x / 7, y / 7, 2);
  if (m > 0.56) { // forest
    if (clump > 0.47) return T.TREE;
    return patch > 0.45 ? T.FERN : T.GRASS;
  }
  if (m < 0.42) { // desert
    if (clump > 0.74) return T.CACTUS;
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
}
