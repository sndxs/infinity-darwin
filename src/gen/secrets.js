// HIDDEN THINGS (v4). Some tiles look like plain ground but hide something:
// press A facing the exact spot to find it. Nothing on the map gives them
// away... except CODE VISION: a computer scientist sees them as the numbers
// they are (code.js). Two kinds:
//   - buried ITEMS: anyone can dig them up (a swab, bait, a lens, old coins);
//   - DIG SITES: ancient human remains. Anyone may notice bones, but only an
//     anthropologist excavates them, with the permission of the nearest town,
//     and studies them like an archaeologist (species.js: ancient humans).
// Townsfolk who tell an anthropologist their story sometimes know where the
// old ones lie (stories.js / guild.js: LEADS).
import { CHUNK, REGION } from '../config.js';
import { RNG, hash32 } from '../rng.js';
import { T } from '../tiles.js';

const GROUND = new Set([T.GRASS, T.TALL, T.SAND, T.DIRT, T.FLOWER, T.SNOW, T.DRYGRASS, T.ASH]);
export const ITEM_CHANCE = 0.25, DIG_CHANCE = 0.06;
const KINDS = ['coins', 'coins', 'swab', 'bait', 'swab', 'lens'];

// Chunk pass: where the hidden things of this chunk are.
export function secretsPass(chunk, world) {
  chunk.hidden = [];
  const r = new RNG(hash32(world.seed, chunk.cx, chunk.cy, 1414));
  const place = (kind) => {
    for (let tries = 0; tries < 12; tries++) {
      const lx = r.int(1, CHUNK - 2), ly = r.int(1, CHUNK - 2), x = chunk.x0 + lx, y = chunk.y0 + ly;
      if (!GROUND.has(chunk.tiles[ly * CHUNK + lx]) || world.townAtTile(x, y)) continue;
      if (chunk.items.some((it) => it.x === x && it.y === y) || chunk.hidden.some((h) => h.x === x && h.y === y)) continue;
      chunk.hidden.push({ x, y, kind, n: kind === 'coins' ? r.int(8, 25) : 1 });
      return;
    }
  };
  if (r.next() < ITEM_CHANCE) place(KINDS[r.int(0, KINDS.length - 1)]);
  if (r.next() < DIG_CHANCE) place('dig');
}

const key = (h) => `h:${h.x},${h.y}`;
export function hiddenAt(world, x, y) {
  const c = world.getChunk(Math.floor(x / CHUNK), Math.floor(y / CHUNK));
  return (c.hidden || []).find((h) => h.x === x && h.y === y && !world.picked[key(h)]) || null;
}
export const takeHidden = (world, h) => { world.picked[key(h)] = 1; };

// The dig sites in and around a town's region (nearest first): what a
// storyteller might know about.
export function digSitesNear(world, town) {
  const out = [];
  const rx = Math.floor(town.x / REGION), ry = Math.floor(town.y / REGION), per = REGION / CHUNK;
  for (let cy = (ry - 1) * per; cy < (ry + 2) * per; cy++) {
    for (let cx = (rx - 1) * per; cx < (rx + 2) * per; cx++) {
      for (const h of world.getChunk(cx, cy).hidden || []) if (h.kind === 'dig' && !world.picked[key(h)]) out.push(h);
    }
  }
  return out.sort((a, b) => Math.hypot(a.x - town.x, a.y - town.y) - Math.hypot(b.x - town.x, b.y - town.y));
}

// "About 20 steps east and 12 south of the town sign": a lead in words.
export function leadText(town, h) {
  const dx = h.x - town.x, dy = h.y - town.y;
  const part = (n, a, b) => (n ? `${Math.abs(n)} step${Math.abs(n) === 1 ? '' : 's'} ${n > 0 ? a : b}` : '');
  return [part(dx, 'east', 'west'), part(dy, 'south', 'north')].filter(Boolean).join(' and ') + ` of the centre of ${town.name}`;
}
