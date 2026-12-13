import { CAPITAL } from '../config.js';
// One road node per region. About half of them grow a town around them.
import { REGION } from '../config.js';
import { RNG, hash32 } from '../rng.js';
import { buildTown } from './towns.js';

export function makeNode(world, rx, ry) {
  const r = new RNG(hash32(world.seed, rx, ry, 31337));
  const node = { rx, ry, x: rx * REGION + 16 + r.int(0, 31), y: ry * REGION + 16 + r.int(0, 31), town: null };
  const capital = rx === CAPITAL.rx && ry === CAPITAL.ry;
  if ((rx === 0 && ry === 0) || r.next() < 0.5 || capital) node.town = buildTown(world.seed, node, r);
  return node;
}
