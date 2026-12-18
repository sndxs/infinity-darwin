// People out in the wild: field researchers, farmers, rangers, travellers and
// students. A few live in every region, outside the towns. They are
// generated per region node (deterministic for the world seed), wander near
// their spot, share local news and tips, and some give you a small gift the
// first time you talk to them.
import { cultureAt, dressPal } from './culture.js';
import { keepClear } from '../clearway.js';
import { REGION } from '../config.js';
import { T, isSolid } from '../tiles.js';
import { RNG, hash32 } from '../rng.js';
import { wildSpecies, HABITATS, HAB_LIST, TIER_DISTANCE, localName } from '../species.js';
import { randomPal } from './towns.js';
import { Mover } from '../entities.js';
import { withPronoun } from './pronouns.js';

const NAMES = ['Ada', 'Bram', 'Chen', 'Dara', 'Ema', 'Femi', 'Gus', 'Hana', 'Ivo', 'Juno', 'Kai', 'Lia', 'Milo', 'Nia', 'Omar',
  'Pia', 'Quim', 'Rosa', 'Sami', 'Tove', 'Uma', 'Vito', 'Wen', 'Yara', 'Zeke', 'Ines', 'Noor', 'Tomas', 'Aiko', 'Bea'];

export const ROLES = {
  researcher: { title: 'field researcher', w: 35, shirt: '#f4f4ee', pants: '#404858', gift: 'swab' },
  farmer: { title: 'farmer', w: 20, shirt: '#c89040', pants: '#5a4030', gift: 'bait' },
  ranger: { title: 'ranger', w: 15, shirt: '#4a7a3a', pants: '#405a40', gift: 'lens' },
  traveller: { title: 'traveller', w: 15, shirt: null, pants: null, gift: 'bait' },
  student: { title: 'student', w: 15, shirt: null, pants: null, gift: null },
};
const GIFT_NAMES = { bait: 'BAIT', lens: 'LENS', swab: 'DNA SWAB' };

function pickRole(r) {
  let x = r.next() * 100;
  for (const [k, v] of Object.entries(ROLES)) { if ((x -= v.w) < 0) return k; }
  return 'researcher';
}

const walkable = (t) => t !== T.WATER && !isSolid(t);

// The wanderers of one region (cached on the node).
export function wanderersOf(world, node) {
  if (node.wanderers) return node.wanderers;
  const r = new RNG(hash32(world.seed, node.rx, node.ry, 4747));
  const x0 = node.rx * REGION, y0 = node.ry * REGION, town = node.town;
  const inTown = (x, y) => town && x >= town.bounds.x0 - 2 && x <= town.bounds.x1 + 2 && y >= town.bounds.y0 - 2 && y <= town.bounds.y1 + 2;
  const count = (town ? 2 : 3) + (r.next() < 0.4 ? 1 : 0);
  const list = [];
  for (let k = 0; k < count; k++) {
    const role = pickRole(r);
    const onRoad = role === 'traveller' || role === 'ranger';
    let spot = null;
    for (let tries = 0; tries < 40 && !spot; tries++) {
      // farmers keep near the town; everybody else anywhere in the region
      const near = role === 'farmer' && town;
      const x = near ? town.x + r.int(-22, 22) : x0 + r.int(4, REGION - 5);
      const y = near ? town.y + r.int(-16, 16) : y0 + r.int(4, REGION - 5);
      if (inTown(x, y) || list.some((w) => Math.abs(w.homeX - x) + Math.abs(w.homeY - y) < 6)) continue;
      const t = world.tile(x, y);
      if (!walkable(t) || world.itemAt(x, y)) continue;
      // nobody stands on the road itself (clearway.js); travellers and rangers
      // keep to its side
      if (keepClear((a, b) => world.tile(a, b), x, y)) continue;
      const besideRoad = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => world.tile(x + dx, y + dy) === T.PATH);
      if (onRoad && !besideRoad && tries < 30) continue;
      spot = { x, y };
    }
    if (!spot) continue;
    const pal = dressPal(randomPal(r), cultureAt(world.seed, spot.x, spot.y), spot.x + spot.y * 3); // the local dress
    const R = ROLES[role];
    if (R.shirt) pal.shirt = R.shirt;
    if (R.pants) pal.pants = R.pants;
    const m = new Mover(spot.x, spot.y, 'down');
    Object.assign(m, {
      wanderer: true, role, pal, name: r.pick(NAMES), homeX: spot.x, homeY: spot.y,
      wait: r.next() * 2, lineSeed: r.int(0, 1e9), id: `${node.rx},${node.ry},${k}`,
      giftRoll: r.next(),
    });
    list.push(m);
  }
  node.wanderers = list;
  return list;
}

// The nearest town to (x, y), with a compass direction. (Every town has a
// FIELD STATION, so this is also the nearest station.)
export function nearestTown(world, x, y) {
  const rx = Math.floor(x / REGION), ry = Math.floor(y / REGION);
  let best = null;
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) {
    const t = world.node(rx + i, ry + j).town;
    if (!t) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (!best || d < best.d) best = { t, d };
  }
  if (!best) return null;
  const dx = best.t.x - x, dy = best.t.y - y;
  const ns = dy < -Math.abs(dx) / 2 ? 'north' : dy > Math.abs(dx) / 2 ? 'south' : '';
  const ew = dx > Math.abs(dy) / 2 ? 'east' : dx < -Math.abs(dy) / 2 ? 'west' : '';
  return { town: best.t, d: Math.round(best.d), dir: ns + ew || 'right here' };
}

// What a wanderer says (pages), plus a gift the first time.
export function wandererTalk(world, st, w) {
  const r = new RNG(w.lineSeed);
  const R = ROLES[w.role];
  const sp = wildSpecies(world.seed, w.homeX, w.homeY, r.pick(HAB_LIST), world.origin, r);
  const where = HABITATS[sp.habitat].where;
  const near = nearestTown(world, w.x, w.y);
  const toTown = near ? `${near.town.name} is about ${near.d} steps ${near.dir} of here.` : 'There is no town near here. Follow the roads.';
  const opts = {
    researcher: [
      [`I'm tracking ${sp.name} in ${where}.`, `This one is SPLIT ${sp.tier}: its family split ${sp.tier} time${sp.tier === 1 ? '' : 's'} on the way out here, and its older relatives live closer to the first town. Cousins, not grandparents!`],
      ['I write down WHERE I saw every animal. Half of field science is remembering where.'],
      ['A rule that survives a test it could have failed is worth more than ten safe tests.'],
      ['Have you sequenced relatives? When a species and its older relative are both sequenced, the field station calls it a lineage link.', 'Three relatives in a row make a whole paper.'],
      ['In some species a few individuals carry a VARIANT and break the rule.', 'I swab the odd ones before I believe them. And the trickier a creature\'s rules, the more of them I meet: the wild seems to know what I am ready for.'],
    ],
    farmer: [
      [`The ${localName(sp, true)} come to my fields. That is what we call them here. You scientists will give them a proper name.`, 'If you work out what they want, the whole valley will thank you.'],
      ['Researchers can run their own FARMS, you know. Look for FARMS in your menu.'],
      [toTown, 'I sell my harvest at the market there.'],
      ['My grandmother kept notes on every animal that crossed this field. Forty years of notes!', 'She said one season tells you nothing. Many seasons tell you everything.'],
    ],
    ranger: [
      [toTown, 'Every town has a field station, a library, a market, a railway station and a biotech lab.'],
      ['Supply crates turn up along the roads. Rangers leave them for researchers like you.'],
      [`Watch the ${where.split(' in ')[0]} around here: the ${localName(sp, true)} live there.`, 'Rangers have known them for generations. Writing down their rules for science is your job.'],
      ['Lost? Press M for the map. The railway goes to the capital from every station.'],
    ],
    traveller: [
      [near ? `I'm walking to ${near.town.name}. ${near.d} more steps, if my feet hold.` : 'I have been walking for days. The roads never end.'],
      ['I took the EXPRESS train once. Fell asleep and woke up somewhere with creatures I had never seen.'],
      ['They say nobody has ever found the edge of the world.'],
      [`On the road I saw a ${localName(sp)}, as folk call it here.`, 'Strange is good, right? Strange is how you learn.'],
    ],
    student: [
      ['My professor says one case that breaks a rule is enough to refute it...', 'But what if the animal was just having a bad day?'],
      [`I'm counting ${sp.name}. I'm at three. Is that enough?`, '...Probably not.'],
      ['I am testing whether the creatures here prefer the morning. I changed the bait AND the time AND the place.', 'Wait. That was a mistake, wasn\'t it?'],
      ['I want to be a Doctor of Biology one day. How many papers did it take you?'],
    ],
  };
  const pages = r.pick(opts[w.role]).slice();
  pages[0] = `${withPronoun(w.name)} the ${R.title}: ${pages[0]}`;
  const met = (st.metWanderers ||= {});
  let gift = null;
  if (!met[w.id]) {
    met[w.id] = 1;
    if (R.gift && w.giftRoll < 0.6) {
      gift = R.gift;
      st.bag[gift] = (st.bag[gift] || 0) + 1;
      pages.push(`${w.name} gives you a ${GIFT_NAMES[gift]}. "Take it. Good luck out there!"`);
    }
  }
  return { pages, gift };
}
