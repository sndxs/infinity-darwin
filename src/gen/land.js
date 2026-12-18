// What a town's land is like: the biome it stands in, and whether the sea is
// near. Towns take their look, their name, their tagline and their guild from
// it, so a town in the snow is built of snow and pines, is called something
// like Frostmere, and has no botanists.
import { biomeAt } from './terrain.js';
import { coastDistance } from './geo.js';
import { T } from '../tiles.js';

export const COAST_NEAR = 40; // the same reach as a harbour (towns.js HARBOUR_REACH)

const cache = new Map();
export function townLand(seed, node) {
  const key = `${seed}:${node.rx},${node.ry}`;
  let land = cache.get(key);
  if (land) return land;
  // the biome most of the ground around the town belongs to
  const count = {};
  for (let dy = -16; dy <= 16; dy += 8) for (let dx = -20; dx <= 20; dx += 10) {
    const b = biomeAt(seed, node.x + dx, node.y + dy);
    if (b !== 'ocean') count[b] = (count[b] || 0) + (dx === 0 && dy === 0 ? 3 : 1);
  }
  const biome = Object.entries(count).sort((a, b) => b[1] - a[1])[0]?.[0] || 'meadow';
  land = { biome, coastal: coastDistance(seed, node.x, node.y) < COAST_NEAR };
  if (cache.size > 4000) cache.clear();
  cache.set(key, land);
  return land;
}

// The town's own ground, trees, flowers and the ring around it, in the
// materials of its biome. (No habitat tiles: no wild creatures in the streets.)
const GREEN = { ground: T.GRASS, tree: T.TREE, flower: T.FLOWER, ring: T.TREE };
export const TOWN_LOOK = {
  meadow: GREEN, forest: GREEN, shore: GREEN,
  jungle: { ground: T.GRASS, tree: T.PALM, flower: T.FLOWER, ring: T.PALM },
  swamp: { ground: T.GRASS, tree: T.TREE, flower: T.MUD, ring: T.TREE },
  highland: { ground: T.GRASS, tree: T.PINE_G, flower: T.FLOWER, ring: T.ROCK },
  tundra: { ground: T.SNOW, tree: T.PINE, flower: T.SNOW, ring: T.PINE },
  desert: { ground: T.SAND, tree: T.CACTUS, flower: T.DIRT, ring: T.CACTUS },
  savanna: { ground: T.DIRT, tree: T.PALM, flower: T.SAND, ring: T.PALM },
  volcanic: { ground: T.ASH, tree: T.BASALT, flower: T.ASH, ring: T.BASALT },
};
export const lookOf = (land) => TOWN_LOOK[land?.biome] || GREEN;
