// Pass 4: supply crates scattered in the wild.
import { CHUNK } from '../config.js';
import { RNG, hash32 } from '../rng.js';
import { T } from '../tiles.js';

const OK = new Set([T.GRASS, T.TALL, T.SAND, T.DIRT, T.FLOWER]);

const pickKind = (x) => (x < 0.45 ? 'bait' : x < 0.8 ? 'swab' : 'lens');

// Pass 5: rare plants worth studying (one solid FLORA tile each). Each plant
// is a single individual of the local plant species.
export function floraPass(chunk, world) {
  const r = new RNG(hash32(world.seed, chunk.cx, chunk.cy, 77));
  if (r.next() > 0.4) return;
  const n = r.next() < 0.3 ? 2 : 1;
  for (let k = 0, tries = 0; k < n && tries < 20; tries++) {
    const lx = r.int(1, CHUNK - 2), ly = r.int(1, CHUNK - 2);
    const t = chunk.tiles[ly * CHUNK + lx];
    if (t !== T.GRASS && t !== T.FLOWER && t !== T.TALL) continue;
    if (world.townAtTile(chunk.x0 + lx, chunk.y0 + ly)) continue;
    chunk.tiles[ly * CHUNK + lx] = T.FLORA;
    k++;
  }
}

export function itemPass(chunk, world) {
  const r = new RNG(hash32(world.seed, chunk.cx, chunk.cy, 99));
  if (r.next() > 0.3) return;
  for (let tries = 0; tries < 12; tries++) {
    const lx = r.int(0, CHUNK - 1), ly = r.int(0, CHUNK - 1);
    const x = chunk.x0 + lx, y = chunk.y0 + ly;
    if (!OK.has(chunk.tiles[ly * CHUNK + lx])) continue;
    if (world.townAtTile(x, y)) continue;
    chunk.items.push({ x, y, kind: pickKind(r.next()) });
    return;
  }
}
