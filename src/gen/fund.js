// Every continent has its own public SCIENCE FUND, the agency that pays for
// research there (the prizes for published papers and lineage links come from
// it). Its office is in the town nearest the middle of the continent; on the
// home continent that is the town where you start.
import { REGION } from '../config.js';
import { continentAt, continentCentre } from './geo.js';
import { nodeSpot } from './nodes.js';

const seats = new Map();
export function fundSeat(seed, cont) {
  const key = `${seed}:${cont.i},${cont.j}`;
  if (seats.has(key)) return seats.get(key);
  const c = continentCentre(seed, cont.i, cont.j), ci = Math.floor(c.x / REGION), cj = Math.floor(c.y / REGION);
  let best = null;
  for (let rx = ci - 3; rx <= ci + 3; rx++) for (let ry = cj - 3; ry <= cj + 3; ry++) {
    const s = nodeSpot(seed, rx, ry);
    if (!s.town) continue;
    const d = Math.hypot(s.x - c.x, s.y - c.y);
    if (!best || d < best.d) best = { rx, ry, d };
  }
  seats.set(key, best);
  return best;
}
export const isFundSeat = (seed, node) => { const s = fundSeat(seed, continentAt(seed, node.x, node.y)); return !!s && s.rx === node.rx && s.ry === node.ry; };
export const fundName = (cont) => (cont.home ? 'HOME CONTINENT SCIENCE FUND' : `${cont.name.toUpperCase()} SCIENCE FUND`);
export const fundNameAt = (seed, x, y) => fundName(continentAt(seed, x, y));
