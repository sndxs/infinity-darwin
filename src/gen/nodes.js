import { CAPITAL } from '../config.js';
// One road node per region. About half of them grow a town around them.
import { REGION } from '../config.js';
import { RNG, hash32 } from '../rng.js';
import { buildTown } from './towns.js';
import { coastDistance, continentAt } from './geo.js';

// Where a region's node is, and whether a town grows there (no world needed).
export function nodeSpot(seed, rx, ry) {
  const r = new RNG(hash32(seed, rx, ry, 31337));
  const x = rx * REGION + 16 + r.int(0, 31), y = ry * REGION + 16 + r.int(0, 31);
  const capital = rx === CAPITAL.rx && ry === CAPITAL.ry;
  const wantTown = (rx === 0 && ry === 0) || r.next() < 0.5 || capital;
  return { x, y, town: wantTown && coastDistance(seed, x, y) >= 16 };
}

export function makeNode(world, rx, ry) {
  const r = new RNG(hash32(world.seed, rx, ry, 31337));
  const node = { rx, ry, x: rx * REGION + 16 + r.int(0, 31), y: ry * REGION + 16 + r.int(0, 31), town: null };
  const capital = rx === CAPITAL.rx && ry === CAPITAL.ry;
  const cd = coastDistance(world.seed, node.x, node.y);
  node.sea = cd < 2;                       // a node out at sea: no roads, no town
  node.coast = cd < 40;                    // towns here get a harbour
  node.continent = continentAt(world.seed, node.x, node.y);
  const wantTown = (rx === 0 && ry === 0) || r.next() < 0.5 || capital;
  if (wantTown && cd >= 16) node.town = buildTown(world.seed, node, r);
  return node;
}
