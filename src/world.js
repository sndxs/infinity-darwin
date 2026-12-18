// The infinite world: chunks are generated lazily and cached; far ones are evicted.
import { CHUNK, REGION } from './config.js';
import { CHUNK_PASSES } from './gen/pipeline.js';
import { makeNode } from './gen/nodes.js';
import { biomeAt } from './gen/terrain.js';
import { Mover } from './entities.js';

export class World {
  constructor(seed, picked = {}) {
    this.seed = seed >>> 0;
    this.picked = picked; // "x,y" -> 1 for collected supply crates (saved)
    this.chunks = new Map();
    this.nodes = new Map();
  }

  node(rx, ry) {
    const k = `${rx},${ry}`;
    let n = this.nodes.get(k);
    if (!n) { n = makeNode(this, rx, ry); this.nodes.set(k, n); }
    return n;
  }

  get origin() { const t = this.node(0, 0).town; return { x: t.x, y: t.y }; }

  getChunk(cx, cy) {
    const k = `${cx},${cy}`;
    let c = this.chunks.get(k);
    if (c) return c;
    c = { cx, cy, x0: cx * CHUNK, y0: cy * CHUNK, tiles: new Uint8Array(CHUNK * CHUNK), items: [] };
    for (const pass of CHUNK_PASSES) pass(c, this);
    this.chunks.set(k, c);
    if (this.chunks.size > 900) {
      for (const [key, ch] of this.chunks) if (Math.abs(ch.cx - cx) > 14 || Math.abs(ch.cy - cy) > 14) this.chunks.delete(key);
    }
    return c;
  }

  tile(x, y) {
    const cx = Math.floor(x / CHUNK), cy = Math.floor(y / CHUNK);
    return this.getChunk(cx, cy).tiles[(y - cy * CHUNK) * CHUNK + (x - cx * CHUNK)];
  }

  itemAt(x, y) {
    const c = this.getChunk(Math.floor(x / CHUNK), Math.floor(y / CHUNK));
    for (const it of c.items) if (it.x === x && it.y === y && !this.picked[`${x},${y}`]) return it;
    return null;
  }

  pickItem(it) { this.picked[`${it.x},${it.y}`] = 1; }

  townAtTile(x, y) {
    const t = this.node(Math.floor(x / REGION), Math.floor(y / REGION)).town;
    if (t && x >= t.bounds.x0 && x <= t.bounds.x1 && y >= t.bounds.y0 && y <= t.bounds.y1) return t;
    return null;
  }

  // The building whose door is at (x, y): in a town, or a boathouse on the shore.
  buildingAt(x, y) {
    const town = this.node(Math.floor(x / REGION), Math.floor(y / REGION)).town;
    if (!town) return null;
    const b = town.buildings.find((bd) => bd.door.x === x && bd.door.y === y)
      || (town.boathouse?.door.x === x && town.boathouse?.door.y === y ? town.boathouse : null);
    return b ? { town, b } : null;
  }

  biome(x, y) { return biomeAt(this.seed, x, y); }

  townNPCs(town) {
    if (!town.npcs) {
      town.npcs = town.npcDefs.map((d) => {
        const m = new Mover(d.x, d.y, 'down');
        Object.assign(m, { pal: d.pal, town, homeX: d.x, homeY: d.y, wait: Math.random() * 2, lineSeed: d.lineSeed });
        return m;
      });
    }
    return town.npcs;
  }
}
