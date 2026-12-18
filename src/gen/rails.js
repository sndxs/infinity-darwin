// The RAILWAY: its own lines, apart from the roads you walk on.
// Every road node has a rail JUNCTION: for a town, just past the south-east
// corner of its tree ring; elsewhere, a few tiles off the crossroads. Each
// junction links to its east and south neighbours with an L-shaped line that
// keeps clear of both towns (the geometry guarantees it), and every town runs
// a short SPUR from the side wall of its railway station, out through the
// tree ring and round to its junction. Lines over rivers become rail bridges,
// and where a line meets a road there is a level crossing. A line that would
// touch the sea, a town or a harbour is not built at all.
import { CHUNK, REGION } from '../config.js';
import { T } from '../tiles.js';
import { isOcean } from './geo.js';

export function junction(node) {
  const t = node.town;
  return t ? { x: t.bounds.x1 + 4, y: t.bounds.y1 + 4 } : { x: node.x + 6, y: node.y + 6 };
}

// The spur of a town: from the tile beside its station's side wall to its
// junction (a list of corner points). Cached on the town.
export function stationSpur(town) {
  if (town.spur !== undefined) return town.spur;
  const st = town.buildings.find((b) => b.train);
  if (!st) return (town.spur = null);
  const b = town.bounds, J = { x: b.x1 + 4, y: b.y1 + 4 }, y = st.y + (st.h || 3) - 1;
  town.spur = st.x + 2 > town.x
    ? [{ x: st.x + (st.w || 4), y }, { x: J.x, y }, J]
    : [{ x: st.x - 1, y }, { x: b.x0 - 3, y }, { x: b.x0 - 3, y: J.y }, J];
  return town.spur;
}

// The spur tiles inside the town's own rectangle (townTile draws them).
export function spurInTown(town) {
  if (town.spurIn) return town.spurIn;
  const set = new Set(), b = town.bounds;
  eachTile(stationSpur(town) || [], (x, y) => { if (x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1) set.add(`${x},${y}`); });
  return (town.spurIn = set);
}

function eachTile(pts, fn) {
  for (let k = 0; k < pts.length - 1; k++) {
    const p = pts[k], q = pts[k + 1];
    const n = Math.max(Math.abs(q.x - p.x), Math.abs(q.y - p.y));
    const sx = Math.sign(q.x - p.x), sy = Math.sign(q.y - p.y);
    for (let s = k === 0 ? 0 : 1; s <= n; s++) fn(p.x + sx * s, p.y + sy * s);
  }
}

// The line from node (i, j) to its east (di=1) or south (dj=1) neighbour, as
// corner points, or null when it is not built.
const edgeCache = new Map();
export function railEdge(world, i, j, di, dj) {
  const key = `${world.seed}:${i},${j}:${di}`;
  if (edgeCache.has(key)) return edgeCache.get(key);
  const a = world.node(i, j), b = world.node(i + di, j + dj);
  let pts = null;
  if (!a.sea && !b.sea) {
    const pa = junction(a), pb = junction(b);
    pts = di ? [pa, { x: pa.x, y: pb.y }, pb] : [pa, { x: pb.x, y: pa.y }, pb];
    // keep off the sea, out of every town, and away from the harbours
    const boxes = [];
    for (let u = i - 1; u <= i + 2; u++) for (let v = j - 1; v <= j + 2; v++) {
      const t = world.node(u, v).town;
      if (!t) continue;
      boxes.push(t.bounds);
      const h = t.boathouse;
      if (h) boxes.push(h.box);
    }
    let ok = true;
    eachTile(pts, (x, y) => {
      if (!ok) return;
      if (boxes.some((r) => x >= r.x0 && x <= r.x1 && y >= r.y0 && y <= r.y1) || isOcean(world.seed, x, y)) ok = false;
    });
    if (!ok) pts = null;
  }
  if (edgeCache.size > 6000) edgeCache.clear();
  edgeCache.set(key, pts);
  return pts;
}

// The line between neighbouring nodes in either direction (for routes).
export function railLeg(world, i, j, di, dj) {
  const fwd = di + dj > 0;
  const pts = fwd ? railEdge(world, i, j, di, dj) : railEdge(world, i + di, j + dj, -di, -dj);
  return pts && (fwd ? pts : pts.slice().reverse());
}

const KEEP = new Set([T.DOCK, T.WALL, T.WINDOW, T.DOOR, T.ROOF_BOAT, T.SIGN]);
function paint(c, x, y, seed) {
  const lx = x - c.x0, ly = y - c.y0;
  if (lx < 0 || ly < 0 || lx >= CHUNK || ly >= CHUNK) return;
  const i = ly * CHUNK + lx, t = c.tiles[i];
  if (KEEP.has(t) || isOcean(seed, x, y)) return;
  c.tiles[i] = t === T.WATER || t === T.BRIDGE ? T.RAILBRIDGE : t === T.PATH ? T.CROSSING : T.RAIL;
}
function touches(c, pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of pts) { x0 = Math.min(x0, p.x); y0 = Math.min(y0, p.y); x1 = Math.max(x1, p.x); y1 = Math.max(y1, p.y); }
  return !(x1 < c.x0 || x0 >= c.x0 + CHUNK || y1 < c.y0 || y0 >= c.y0 + CHUNK);
}

// Pass: lay the rails (after the roads, before the towns).
export function railPass(chunk, world) {
  const rx = Math.floor(chunk.x0 / REGION), ry = Math.floor(chunk.y0 / REGION);
  for (let i = rx - 1; i <= rx + 1; i++) {
    for (let j = ry - 1; j <= ry + 1; j++) {
      const node = world.node(i, j);
      const spur = node.town && stationSpur(node.town);
      if (spur && touches(chunk, spur)) eachTile(spur, (x, y) => paint(chunk, x, y, world.seed));
      for (const [di, dj] of [[1, 0], [0, 1]]) {
        const a = junction(node), b = junction(world.node(i + di, j + dj));
        if (!touches(chunk, [a, b])) continue;
        const pts = railEdge(world, i, j, di, dj);
        if (pts) eachTile(pts, (x, y) => paint(chunk, x, y, world.seed));
      }
    }
  }
}
