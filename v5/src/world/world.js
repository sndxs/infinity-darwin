// The endless map: chunks made on demand from geography, roads and sites.
import { Geography } from './geography.js';
import { TILE, TILES } from './tiles.js';
import { hash, unit } from '../kernel/random.js';
import { planSite, layTiles, REGION } from './sites.js';

const LAND = new Set(['grass', 'sand', 'dirt', 'flower', 'snow']);
export const CHUNK = 16;
const KEEP = 700;
const floorDiv = (a, b) => Math.floor(a / b);

export class World {
  constructor(seed) {
    this.seed = seed;
    this.geography = new Geography(seed);
    this.chunks = new Map();
    this.sites = new Map();
  }
  site(rx, ry) {
    const key = `${rx},${ry}`;
    if (!this.sites.has(key)) this.sites.set(key, planSite(this.geography, rx, ry));
    return this.sites.get(key);
  }
  siteByKey(key) { return this.site(...key.split(',').map(Number)); }
  // The site whose ground (x, y) stands on, if any.
  siteAt(x, y) {
    const s = this.site(floorDiv(x, REGION), floorDiv(y, REGION)), b = s.bounds;
    return b && x >= b.x0 && x <= b.x1 && y >= b.y0 && y <= b.y1 ? s : null;
  }
  // Sites around a region, nearest first.
  sitesNear(x, y, reach = 5) {
    const rx = floorDiv(x, REGION), ry = floorDiv(y, REGION), out = [];
    for (let j = ry - reach; j <= ry + reach; j++) for (let i = rx - reach; i <= rx + reach; i++) out.push(this.site(i, j));
    const far = (s) => Math.abs(s.x - x) + Math.abs(s.y - y);
    return out.sort((a, b) => far(a) - far(b));
  }

  // Supply crates left along the way: at most one in each piece of land.
  crateIn(cx, cy) {
    if (unit(this.seed, cx, cy, 99) > 0.34) return null;
    for (let i = 0; i < 12; i++) {
      const x = cx * CHUNK + (hash(this.seed, cx, cy, i, 97) % CHUNK), y = cy * CHUNK + (hash(this.seed, cx, cy, i, 98) % CHUNK);
      if (LAND.has(this.tile(x, y).id) && !this.siteAt(x, y)) return { key: `${cx},${cy}`, x, y, roll: unit(this.seed, cx, cy, 96) };
    }
    return null;
  }
  crateAt(x, y) { const c = this.crateIn(floorDiv(x, CHUNK), floorDiv(y, CHUNK)); return c && c.x === x && c.y === y ? c : null; }

  tile(x, y) {
    const cx = floorDiv(x, CHUNK), cy = floorDiv(y, CHUNK), key = `${cx},${cy}`;
    let chunk = this.chunks.get(key);
    if (!chunk) {
      if (this.chunks.size > KEEP) this.chunks.clear();
      this.chunks.set(key, (chunk = this.#make(cx, cy)));
    }
    return TILES[chunk[(y - cy * CHUNK) * CHUNK + (x - cx * CHUNK)]];
  }

  #make(cx, cy) {
    const x0 = cx * CHUNK, y0 = cy * CHUNK, tiles = new Uint8Array(CHUNK * CHUNK);
    const put = (x, y, id) => { if (x >= x0 && y >= y0 && x < x0 + CHUNK && y < y0 + CHUNK) tiles[(y - y0) * CHUNK + (x - x0)] = TILE[id]; };
    for (let y = y0; y < y0 + CHUNK; y++) for (let x = x0; x < x0 + CHUNK; x++) put(x, y, this.geography.ground(x, y));
    const rx = floorDiv(x0, REGION), ry = floorDiv(y0, REGION);
    const pave = (x, y) => { if (x >= x0 && y >= y0 && x < x0 + CHUNK && y < y0 + CHUNK) put(x, y, TILES[tiles[(y - y0) * CHUNK + (x - x0)]].wet ? 'bridge' : 'road'); };
    for (let j = ry - 1; j <= ry + 1; j++) for (let i = rx - 1; i <= rx + 1; i++) {
      const a = this.site(i, j);
      this.#road(a, this.site(i + 1, j), pave);
      this.#road(a, this.site(i, j + 1), pave);
    }
    for (let j = ry - 1; j <= ry + 1; j++) for (let i = rx - 1; i <= rx + 1; i++) for (const [x, y, id] of layTiles(this.site(i, j))) put(x, y, id);
    return tiles;
  }

  // Roads leave a site along its main lane, and bend once halfway.
  #road(a, b, pave) {
    if (a.kind === 'wild' || b.kind === 'wild' || a.continent !== b.continent) return;
    if (a.ry === b.ry) {
      const mid = floorDiv(a.x + b.x, 2);
      for (let x = a.x; x <= mid; x++) pave(x, a.y);
      for (let y = Math.min(a.y, b.y); y <= Math.max(a.y, b.y); y++) pave(mid, y);
      for (let x = mid; x <= b.x; x++) pave(x, b.y);
    } else {
      const mid = floorDiv(a.y + b.y, 2);
      for (let y = a.y; y <= mid; y++) pave(a.x, y);
      for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) pave(x, mid);
      for (let y = mid; y <= b.y; y++) pave(b.x, y);
    }
  }
}
