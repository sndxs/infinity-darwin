// BIOLOGY puzzles. Each behaviour follows an idea from ecology and
// evolution, so a biologist's reasoning helps.
//
//   FEEDING   foods of different kinds, colours and sizes: trophic guilds
//             (herbivore, insectivore, frugivore...), aposematism (it avoids
//             prey in warning colours), gape limits (nothing bigger than k).
//   HUNTING   prey size, distance and how many big prey are around -> does
//             it give chase? Optimal foraging (size x k >= distance) and
//             the optimal diet: with big prey plentiful, small ones are
//             ignored. Rival: bigger is always better, however far.
//   COURTSHIP two suitors: size, plumage brightness, symmetry. Honest
//             signals (symmetry, brightness), stabilising preference.
//   NESTING   temperature (deg C): its thermal tolerance range.
import { RNG } from '../rng.js';

const INK = '#1d2b26';
export const PUZZLE_VERSION = 2;

const weighted = (r, w) => {
  let total = 0;
  for (const k in w) total += w[k];
  let x = r.next() * total;
  for (const k in w) { x -= w[k]; if (x <= 0) return k; }
  return Object.keys(w)[0];
};

// ---------------------------------------------------------------- FEEDING (diet)
// plant foods and animal prey
export const FOODS = [
  { id: 'berry', plant: 1, part: 'fruit' }, { id: 'seed', plant: 1, part: 'seed' }, { id: 'leaf', plant: 1, part: 'leaf' },
  { id: 'nectar', plant: 1, part: 'nectar' }, { id: 'beetle', plant: 0, part: 'insect' }, { id: 'caterpillar', plant: 0, part: 'insect' },
  { id: 'fish', plant: 0, part: 'vertebrate' },
];
export const SHADES = ['green', 'brown', 'red-yellow'];
const SHADE_HEX = ['#4a9a48', '#8a6038', '#e0a020'];
const SIZE_MAX = 6;
const ALL_FEED = [];
for (let f = 0; f < FOODS.length; f++) for (let c = 0; c < 3; c++) for (let s = 1; s <= SIZE_MAX; s++) ALL_FEED.push({ f, c, s });

const GUILDS = {
  herbivore: (x) => x.part === 'leaf', frugivore: (x) => x.part === 'fruit', granivore: (x) => x.part === 'seed', nectarivore: (x) => x.part === 'nectar',
  insectivore: (x) => x.part === 'insect', piscivore: (x) => x.part === 'vertebrate', vegetarian: (x) => !!x.plant, carnivore: (x) => !x.plant,
};
const GUILD_TEXT = {
  herbivore: 'leaves', frugivore: 'fruit', granivore: 'seeds', nectarivore: 'nectar',
  insectivore: 'insects', piscivore: 'fish', vegetarian: 'any plant food', carnivore: 'any animal prey',
};
const GUILD_NAME = { herbivore: 'herbivore', frugivore: 'frugivore', granivore: 'granivore', nectarivore: 'nectarivore', insectivore: 'insectivore', piscivore: 'piscivore' };
function eats(rule, i) {
  const food = FOODS[i.f];
  if (!food) return false;
  const guild = rule.g.split('+').some((g) => GUILDS[g](food));
  if (!guild) return false;
  if (rule.apo && !food.plant && i.c === 2) return false; // warning colours on prey: poisonous
  if (rule.gape && i.s > rule.gape) return false;
  return true;
}
const MIXES = ['frugivore+insectivore', 'granivore+insectivore', 'herbivore+frugivore', 'nectarivore+insectivore', 'insectivore+piscivore'];
const feed = {
  key: 'feed',
  pv: PUZZLE_VERSION,
  label: () => 'FEEDING',
  verb: () => 'foraging',
  makeRule(r, sp, tier) {
    const g = tier === 0
      ? r.pick(['herbivore', 'frugivore', 'granivore', 'insectivore', 'vegetarian', 'carnivore'])
      : r.next() < 0.4 ? r.pick(MIXES) : r.pick(Object.keys(GUILDS));
    const hasPrey = g.split('+').some((x) => ['insectivore', 'piscivore', 'carnivore'].includes(x));
    return { g, apo: hasPrey && tier >= 1 && r.next() < 0.6, gape: tier >= 2 && r.next() < 0.5 ? r.int(2, 4) : 0 };
  },
  outcome: eats,
  sig: (rule) => ALL_FEED.map((i) => (eats(rule, i) ? 1 : 0)).join(''),
  inputs: () => ALL_FEED,
  randomInput(r, sp, truth) {
    for (let k = 0; k < 6; k++) {
      const i = { f: r.int(0, FOODS.length - 1), c: r.int(0, 2), s: r.int(1, SIZE_MAX) };
      if (!truth || k >= 2 || eats(truth, i) || r.next() < 0.4) return i;
    }
    return { f: 0, c: 0, s: 1 };
  },
  initInput: () => ({ f: 0, c: 0, s: 2 }),
  dims: [(i) => i.f, (i) => i.c, (i) => i.s],
  rows: () => [
    { label: 'FOOD', get: (i) => FOODS[i.f].id.toUpperCase(), step: (i, d) => { i.f = (i.f + d + FOODS.length) % FOODS.length; } },
    { label: 'COLOUR', get: (i) => SHADES[i.c].toUpperCase(), step: (i, d) => { i.c = (i.c + d + 3) % 3; } },
    { label: 'SIZE', get: (i) => String(i.s), step: (i, d) => { i.s = ((i.s - 1 + d + SIZE_MAX) % SIZE_MAX) + 1; } },
  ],
  ruleText(sp, rule) {
    const gs = rule.g.split('+');
    let s = `Eats ${gs.map((g) => GUILD_TEXT[g]).join(' and ')}`;
    if (gs.length === 1 && GUILD_NAME[gs[0]] && !rule.apo && !rule.gape) s += ` (a ${GUILD_NAME[gs[0]]})`;
    if (rule.apo) s += '; avoids warning colours';
    if (rule.gape) s += `; size ${rule.gape} max (gape)`;
    return s;
  },
  obsText: (sp, o) => [`${SHADES[o.i.c] ?? '?'} ${FOODS[o.i.f]?.id ?? '?'} ${o.i.s}`, o.o ? 'EATS' : 'NO', o.o],
  outText: (sp, o) => (o.o ? 'EATS' : 'NO'),
  narrate: (sp, o) => `It finds a ${SHADES[o.i.c]} ${FOODS[o.i.f].id} (size ${o.i.s}). ${o.o ? 'It eats it!' : 'It leaves it alone.'}`,
  testNarrate: (sp, o) => `You offer a ${SHADES[o.i.c]} ${FOODS[o.i.f].id} (size ${o.i.s}). ${sp.name} ${o.o ? 'eats it!' : 'leaves it alone.'}`,
  testHint: () => 'A: offer',
  draw(g, sp, i) {
    const s = 2 + i.s;
    g.fillStyle = SHADE_HEX[i.c];
    const part = FOODS[i.f].part;
    if (part === 'insect') { g.fillRect(140 - s, 72 - s / 2, s * 2, s); g.fillStyle = INK; g.fillRect(140 - s - 1, 72, 1, 1); }
    else if (part === 'vertebrate') { g.fillRect(138 - s, 70, s * 2, 4); g.fillRect(138 + s, 69, 3, 6); }
    else if (part === 'leaf') { g.fillRect(140 - s / 2, 70 - s / 2, s, s * 1.4); g.fillStyle = INK; g.fillRect(140, 70 - s / 2, 1, s * 1.4); }
    else { g.fillRect(140 - s / 2, 72 - s / 2, s, s); }
  },
};

// ---------------------------------------------------------------- HUNTING (optimal foraging)
// Optimal diet (Krebs, Erichsen, Webber & Charnov 1977, great tits): a prey is
// worth chasing when its energy beats the cost of the chase; and when big,
// profitable prey are PLENTIFUL, small prey are ignored, however close. When
// big prey are scarce, any prey worth the run is taken. "Bigger is always
// better, however far" ignores the cost: it is a rival idea, not a rule.
const PREY_MAX = 6, DIST_MAX = 9;
const worth = (rule, i) => i.n * rule.a >= i.d;
function chases(rule, i) {
  const p = i.p || 0;
  switch (rule.k) {
    case 'ratio': return worth(rule, i); // gain (prey size) worth the cost (distance)
    case 'near': return i.d <= rule.d; // a sit-and-wait hunter: only short lunges
    case 'diet': return worth(rule, i) && (p === 0 || i.n >= rule.s); // the optimal diet
    case 'ratioMin': return worth(rule, i) && i.n >= rule.n;
    case 'big': return i.n >= rule.n; // rival: bigger is always better, however far
    case 'plenty': return worth(rule, i) && p === 1; // rival: hunts only when prey is plentiful
    case 'any': return true; // a rival only
    default: return false;
  }
}
const ALL_HUNT = [];
for (let p = 0; p <= 1; p++) for (let n = 1; n <= PREY_MAX; n++) for (let d = 1; d <= DIST_MAX; d++) ALL_HUNT.push({ n, d, p });
const hunt = {
  key: 'hunt',
  pv: 3,
  label: () => 'HUNTING',
  verb: () => 'stalking prey',
  makeRule(r, sp, tier) {
    const k = tier === 0 ? r.pick(['ratio', 'ratio', 'near']) : weighted(r, { ratio: 2, diet: 4, near: 1, ...(tier >= 2 ? { ratioMin: 2 } : {}) });
    if (k === 'ratio') return { k, a: r.int(1, 2) };
    if (k === 'near') return { k, d: r.int(3, 6) };
    if (k === 'diet') return { k, a: r.int(1, 2), s: r.int(3, 4) };
    return { k, a: r.int(1, 2), n: r.int(2, 3) };
  },
  // rivals that fit the notes but go against foraging economics
  wrongRule(r, sp, known) {
    for (let t = 0; t < 16; t++) {
      const k = r.pick(['big', 'big', 'plenty']);
      const rule = k === 'big' ? { k, n: r.int(2, 5), wrong: 1 } : { k, a: r.int(1, 2), wrong: 1 };
      if (known.every((o) => chases(rule, o.i) === o.o)) return rule;
    }
    return null;
  },
  outcome: chases,
  sig: (rule) => ALL_HUNT.map((i) => (chases(rule, i) ? 1 : 0)).join(''),
  inputs: () => ALL_HUNT,
  randomInput: (r) => ({ n: r.int(1, PREY_MAX), d: r.int(1, DIST_MAX), p: r.int(0, 1) }),
  initInput: () => ({ n: 2, d: 4, p: 0 }),
  rows: () => [
    { label: 'PREY SIZE', get: (i) => String(i.n), step: (i, d) => { i.n = ((i.n - 1 + d + PREY_MAX) % PREY_MAX) + 1; } },
    { label: 'DISTANCE', get: (i) => `${i.d} m`, step: (i, d) => { i.d = ((i.d - 1 + d + DIST_MAX) % DIST_MAX) + 1; } },
    { label: 'BIG PREY AROUND', get: (i) => (i.p ? 'MANY' : 'FEW'), step: (i) => { i.p = i.p ? 0 : 1; } },
  ],
  ruleText(sp, rule) {
    const run = (a) => `prey size${a > 1 ? ` x ${a}` : ''} at least the distance`;
    switch (rule.k) {
      case 'ratio': return `Chases when the meal is worth the run: ${run(rule.a)} (optimal foraging)`;
      case 'near': return `Chases only prey within ${rule.d} m, whatever its size (a sit-and-wait hunter)`;
      case 'diet': return `Chases prey worth the run (${run(rule.a)}); when big prey are MANY, it ignores prey smaller than ${rule.s} (optimal diet)`;
      case 'ratioMin': return `Chases when ${run(rule.a)}, and never prey smaller than ${rule.n}`;
      case 'big': return `Chases any prey of size ${rule.n} or more, however far: bigger is always better`;
      case 'plenty': return `Hunts only when big prey are MANY, and then chases prey worth the run (${run(rule.a)})`;
      default: return 'Chases everything';
    }
  },
  obsText: (sp, o) => [`size ${o.i.n} at ${o.i.d} m, ${o.i.p ? 'many' : 'few'} big`, o.o ? 'CHASES' : 'IGNORES', o.o],
  outText: (sp, o) => (o.o ? 'CHASES' : 'IGNORES'),
  narrate: (sp, o) => `${o.i.p ? 'Big prey are everywhere today.' : 'Big prey are scarce today.'} A prey of size ${o.i.n} moves ${o.i.d} m away. ${o.o ? 'It gives chase!' : 'It does not bother.'}`,
  testNarrate: (sp, o) => `With ${o.i.p ? 'many' : 'few'} big prey around, you release a decoy prey of size ${o.i.n} at ${o.i.d} m. ${sp.name} ${o.o ? 'gives chase!' : 'does not bother.'}`,
  testHint: () => 'A: release',
  draw(g, sp, i) {
    g.fillStyle = '#9a9488';
    for (let k = 0; k < DIST_MAX; k++) g.fillRect(118 + k * 5, 80, 3, 1);
    if (i.p) for (let k = 0; k < 3; k++) g.fillRect(150 + k * 7, 60, 5, 5); // big prey in the distance
    g.fillStyle = INK;
    const x = 118 + (i.d - 1) * 5, s = 1 + i.n;
    g.fillRect(x, 79 - s, s, s);
  },
};

// ---------------------------------------------------------------- COURTSHIP (sexual selection)
// traits: [body size 1-5, plumage brightness 1-5, symmetry 1-5]
const randT = (r) => [r.int(1, 5), r.int(1, 5), r.int(1, 5)];
const suitor = (t) => `s${t[0]} b${t[1]} y${t[2]}`;
function score(rule, t) {
  const x = t[rule.t];
  return rule.k === 'max' ? x : rule.k === 'min' ? -x : -Math.abs(x - rule.v);
}
function pick(rule, a, b) {
  const sa = score(rule, a), sb = score(rule, b);
  if (sa !== sb) return sa > sb ? 0 : 1;
  if (rule.tie) { const ta = score(rule.tie, a), tb = score(rule.tie, b); if (ta !== tb) return ta > tb ? 0 : 1; }
  return -1;
}
let sample = null;
function sampleInputs() {
  if (sample) return sample;
  const r = new RNG(780);
  sample = [];
  for (let i = 0; i < 240; i++) {
    const a = randT(r), b = randT(r);
    if (i % 3 === 0) b[r.int(0, 2)] = a[r.int(0, 2)];
    if (i % 5 === 0) { const t = r.int(0, 2); b[t] = a[t]; }
    sample.push({ a, b });
  }
  return sample;
}
let all = null;
const allInputs = () => {
  if (all) return all;
  all = [];
  for (let i = 0; i < 15625; i++) { const d = []; let x = i; for (let k = 0; k < 6; k++) { d.push((x % 5) + 1); x = Math.floor(x / 5); } all.push({ a: d.slice(0, 3), b: d.slice(3) }); }
  return all;
};
function atomText(rule) {
  if (rule.t === 2) return rule.k === 'max' ? 'the more symmetrical suitor (an honest sign of good health)' : 'the less symmetrical suitor';
  if (rule.t === 1) return rule.k === 'max' ? 'the brighter plumage (costly to grow: an honest signal)' : rule.k === 'min' ? 'the duller plumage (less visible to predators)' : `plumage brightness closest to ${rule.v}`;
  return rule.k === 'max' ? 'the bigger suitor' : rule.k === 'min' ? 'the smaller suitor' : `a body size closest to ${rule.v} (stabilising selection: not too big, not too small)`;
}
const court = {
  key: 'court',
  pv: PUZZLE_VERSION,
  label: () => 'COURTSHIP',
  verb: () => 'choosing a mate',
  legend: 'size/bright/symmetry',
  makeRule(r, sp, tier) {
    const opts = [
      () => ({ k: 'max', t: 2 }), () => ({ k: 'max', t: 1 }), () => ({ k: 'max', t: 0 }),
      ...(tier >= 1 ? [() => ({ k: 'near', t: 0, v: r.int(2, 4) }), () => ({ k: 'min', t: 1 })] : []),
    ];
    const rule = { ...r.pick(opts)(), tie: null };
    if (tier >= 2 && r.next() < 0.55) rule.tie = { k: 'max', t: rule.t === 2 ? 1 : 2 };
    return rule;
  },
  outcome: (rule, i) => pick(rule, i.a, i.b),
  sig: (rule) => sampleInputs().map((i) => pick(rule, i.a, i.b) + 1).join(''),
  inputs: allInputs,
  randomInput: (r) => ({ a: randT(r), b: randT(r) }),
  initInput: (r) => ({ a: randT(r), b: [3, 3, 3] }),
  dims: [0, 1, 2].map((k) => (x) => x.b[k]),
  rows: () => ['SIZE', 'BRIGHTNESS', 'SYMMETRY'].map((label, t) => ({
    label: `DECOY ${label}`, get: (i) => String(i.b[t]), step: (i, d) => { i.b[t] = ((i.b[t] - 1 + d + 5) % 5) + 1; },
  })),
  suitorText: suitor,
  ruleText(sp, rule) {
    if (!rule.tie) return `Chooses ${atomText(rule)}`;
    // two conditions: without the explanations in brackets, so it stays readable
    const bare = (t) => t.replace(/ \([^)]*\)/, '');
    return `Chooses ${bare(atomText(rule))}; if tied, ${bare(atomText(rule.tie))}`;
  },
  obsText: (sp, o) => [`${suitor(o.i.a)} vs ${suitor(o.i.b)}`, o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE', o.o >= 0],
  outText: (sp, o) => (o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE'),
  narrate: (sp, o) => `Two suitors display (size, brightness, symmetry): ${suitor(o.i.a)} and ${suitor(o.i.b)}. ${o.o === 0 ? 'It chooses the one on the left.' : o.o === 1 ? 'It chooses the one on the right.' : 'It rejects both.'}`,
  testNarrate: (sp, o) => (o.o === 1 ? `${sp.name} chooses your decoy (${suitor(o.i.b)})!` : o.o === 0 ? `${sp.name} chooses the rival (${suitor(o.i.a)}).` : `${sp.name} rejects both.`),
  testHint: () => 'A: display',
};

// ---------------------------------------------------------------- NESTING (thermal tolerance)
const TEMPS = [-10, -5, 0, 5, 10, 15, 20, 25, 30, 35, 40, 45];
const T_MAX = TEMPS.length;
const deg = (v) => `${TEMPS[v - 1] ?? '?'} C`;
const habitat = {
  key: 'habitat',
  pv: PUZZLE_VERSION,
  max: T_MAX,
  label: () => 'NESTING',
  verb: () => 'looking for a nest site',
  makeRule(r, sp, tier) {
    // most animals tolerate a band; a tier-2 species may tolerate a narrow one
    const w = tier === 0 ? r.int(4, 6) : tier === 1 ? r.int(3, 5) : r.int(2, 4);
    const lo = r.int(1, T_MAX - w + 1);
    return { lo, hi: lo + w - 1 };
  },
  outcome: (rule, i) => i.v >= rule.lo && i.v <= rule.hi,
  sig: (rule) => Array.from({ length: T_MAX }, (_, v) => (v + 1 >= rule.lo && v + 1 <= rule.hi ? 1 : 0)).join(''),
  inputs: () => Array.from({ length: T_MAX }, (_, v) => ({ v: v + 1 })),
  randomInput: (r) => ({ v: r.int(1, T_MAX) }),
  initInput: () => ({ v: 6 }),
  rows: () => [{ label: 'TEMPERATURE', get: (i) => deg(i.v), step: (i, d) => { i.v = ((i.v - 1 + d + T_MAX) % T_MAX) + 1; } }],
  ruleText(sp, rule) {
    const lo = TEMPS[rule.lo - 1], hi = TEMPS[rule.hi - 1];
    const kind = hi <= 10 ? ' (cold-adapted)' : lo >= 25 ? ' (heat-adapted)' : '';
    return `Nests only between ${lo} and ${hi} C${kind}: its tolerance range`;
  },
  obsText: (sp, o) => [deg(o.i.v), o.o ? 'NESTS' : 'LEAVES', o.o],
  outText: (sp, o) => (o.o ? 'NESTS' : 'LEAVES'),
  narrate: (sp, o) => `The ground here is at ${deg(o.i.v)}. It ${o.o ? 'settles down to nest' : 'moves on'}.`,
  testNarrate: (sp, o) => `You warm or shade a nest site to ${deg(o.i.v)}. ${sp.name} ${o.o ? 'settles down to nest!' : 'moves on.'}`,
  testHint: () => 'A: adjust',
};

export const BIOLOGY = { feed, hunt, habitat, court };
