// Pass 2: roads. Every region has one node; each node links to its east and
// south neighbours with an L-shaped road, so the whole infinite grid is connected.
// Any chunk can work out which roads cross it by looking at nearby nodes only.
import { CHUNK, REGION } from '../config.js';
import { hash32 } from '../rng.js';
import { T } from '../tiles.js';

function get(c, x, y) {
  const lx = x - c.x0, ly = y - c.y0;
  if (lx < 0 || ly < 0 || lx >= CHUNK || ly >= CHUNK) return undefined;
  return c.tiles[ly * CHUNK + lx];
}
function set(c, x, y, t) { c.tiles[(y - c.y0) * CHUNK + (x - c.x0)] = t; }

function paint(c, x, y) {
  for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
    const t = get(c, x + dx, y + dy);
    if (t === T.TREE) set(c, x + dx, y + dy, T.GRASS);
    else if (t === T.ROCK) set(c, x + dx, y + dy, T.DIRT);
  }
  const t = get(c, x, y);
  if (t === undefined) return;
  set(c, x, y, t === T.WATER || t === T.BRIDGE ? T.BRIDGE : T.PATH);
}

function hseg(c, y, xa, xb) { for (let x = Math.min(xa, xb); x <= Math.max(xa, xb); x++) paint(c, x, y); }
function vseg(c, x, ya, yb) { for (let y = Math.min(ya, yb); y <= Math.max(ya, yb); y++) paint(c, x, y); }

function drawRoad(c, a, b, flip) {
  const minX = Math.min(a.x, b.x) - 1, maxX = Math.max(a.x, b.x) + 1;
  const minY = Math.min(a.y, b.y) - 1, maxY = Math.max(a.y, b.y) + 1;
  if (maxX < c.x0 || minX >= c.x0 + CHUNK || maxY < c.y0 || minY >= c.y0 + CHUNK) return;
  if (flip) { hseg(c, a.y, a.x, b.x); vseg(c, b.x, a.y, b.y); }
  else { vseg(c, a.x, a.y, b.y); hseg(c, b.y, a.x, b.x); }
}

export function roadPass(chunk, world) {
  const rx = Math.floor(chunk.x0 / REGION), ry = Math.floor(chunk.y0 / REGION);
  for (let i = rx - 1; i <= rx; i++) {
    for (let j = ry - 1; j <= ry; j++) {
      const a = world.node(i, j);
      drawRoad(chunk, a, world.node(i + 1, j), hash32(world.seed, i, j, 1) & 1);
      drawRoad(chunk, a, world.node(i, j + 1), hash32(world.seed, i, j, 2) & 1);
    }
  }
}
