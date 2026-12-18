// Behaviours: every species shows several behaviours, and each one is a
// different kind of puzzle:
//   feed    - classification: which offerings does it eat? (yes / no)
//   court   - comparison: which of two suitors does it choose?
//   hunt    - function: given an input number, what number does it answer?
//   habitat - interval: in which range of a quantity does it settle?
//
// A behaviour is only established after a hypothesis survives several
// predictions on at least two individuals, and then passes peer review.
import { RNG, hash32 } from './rng.js';
import { difficultyOf } from './ecd/flow.js';
import { CHEMISTRY } from './disciplines/chemistry.js';
import { PHYSICS } from './disciplines/physics.js';
import { BIOLOGY } from './disciplines/biology.js';
import { MATH } from './disciplines/math.js';
import { factorsFor } from './disciplines/factors.js';
import { balanceFor } from './disciplines/balance.js';
import { repeatFor } from './disciplines/repeat.js';
import { CIRCUIT } from './disciplines/circuits.js';
import { GENETICS } from './disciplines/genetics.js';
import { EQUILIBRIUM } from './disciplines/equilibrium.js';
import { CHANCE } from './disciplines/chance.js';
import {
  ALL_STIMULI, COLORS, DISC_INFO, MAX_N, describeStimulus,
  makeRule as makeFeedRule, ruleText as feedRuleText, signature as feedSig, testRule, branchOf,
} from './species.js';
import { GUILD_PUZZLES } from './disciplines/guilds.js';

// ---------------------------------------------------------------- individuals

export const TRAITS = ['size', 'shade', 'marks'];

export function makeIndividual(r) {
  return { id: r.int(1, 0x7fffffff), sex: r.next() < 0.5 ? 'F' : 'M', size: r.int(1, 5), shade: r.int(1, 5), marks: r.int(1, 5) };
}
export function individualFromTraits(t, id = 1) {
  return { id, sex: 'F', size: t[0], shade: t[1], marks: t[2] };
}
export const traitsOf = (ind) => [ind.size, ind.shade, ind.marks];
export const describeIndividual = (ind) =>
  `${ind.sex === 'F' ? 'female' : 'male'}, size ${ind.size}, shade ${ind.shade}, ${ind.marks} mark${ind.marks > 1 ? 's' : ''}`;

// ---------------------------------------------------------------- helpers

function weighted(r, w) {
  let total = 0;
  for (const k in w) total += w[k];
  let x = r.next() * total;
  for (const k in w) { x -= w[k]; if (x <= 0) return k; }
  return Object.keys(w)[0];
}

const SINGULAR = { leaps: 'leap', taps: 'tap', echoes: 'echo', bubbles: 'bubble', leaves: 'leaf' };
const unitN = (H, n) => (n === 1 ? SINGULAR[H.unit] : H.unit);
const HUNT = {
  Biology: { label: 'HUNTING', row: 'DISTANCE', v: 'distance', unit: 'leaps', phrase: (n) => `prey ${n} pace${n > 1 ? 's' : ''} away`, form: 2 },
  Math: { label: 'COUNTING', row: 'PEBBLES', v: 'pebbles', unit: 'taps', phrase: (n) => `${n} pebble${n > 1 ? 's' : ''}`, form: 0 },
  Physics: { label: 'ECHOING', row: 'PULSE', v: 'pulse', unit: 'echoes', phrase: (n) => `a pulse of strength ${n}`, form: 2 },
  Chemistry: { label: 'BREWING', row: 'DROPS', v: 'drops', unit: 'bubbles', phrase: (n) => `${n} drop${n > 1 ? 's' : ''} of brine`, form: 1 },
};

const HABITAT = {
  Biology: { label: 'NESTING', q: 'warmth', row: 'WARMTH', yes: 'settles down to nest', no: 'refuses to nest' },
  Math: { label: 'FLOCKING', q: 'flock size', row: 'FLOCK', yes: 'joins the flock', no: 'keeps away' },
  Physics: { label: 'BASKING', q: 'light', row: 'LIGHT', yes: 'basks happily', no: 'hides in the shade' },
  Chemistry: { label: 'SOAKING', q: 'acidity', row: 'ACIDITY', yes: 'soaks contentedly', no: 'climbs out' },
};
// Plants use the same puzzles with their own story: GROWTH (light -> leaves),
// BLOOMING (temperature range) and NUTRIENTS (what helps it thrive).
const PLANT_HUNT = { label: 'GROWTH', row: 'LIGHT HRS', v: 'light', unit: 'leaves', phrase: (n) => `${n} hour${n > 1 ? 's' : ''} of light`, form: 0 };
const PLANT_HAB = { label: 'BLOOMING', q: 'temperature', row: 'TEMP', yes: 'opens its blooms', no: 'keeps its buds shut' };
const isPlant = (sp) => sp.kind === 'plant';
const HU = (sp) => (isPlant(sp) ? PLANT_HUNT : HUNT[sp.disc]);
const HA = (sp) => (isPlant(sp) ? PLANT_HAB : HABITAT[sp.disc]);
export const HABITAT_MAX = 12;
export const HUNT_MAX = 9;

// ---------------------------------------------------------------- FEEDING

const feed = {
  key: 'feed',
  label: (sp) => (isPlant(sp) ? 'NUTRIENTS' : 'FEEDING'),
  verb: (sp) => (isPlant(sp) ? 'drawing water from the soil' : 'foraging'),
  makeRule: (r, sp, tier) => makeFeedRule(r, sp.disc, tier),
  outcome: (rule, i) => testRule(rule, i),
  sig: (rule) => feedSig(rule),
  inputs: () => ALL_STIMULI,
  randomInput(r, sp, truth) {
    // natural foraging tends to show food it likes
    const pool = r.next() < 0.6 ? ALL_STIMULI.filter((s) => testRule(truth, s)) : ALL_STIMULI;
    return { ...r.pick(pool) };
  },
  initInput: () => ({ n: 2, c: 0, f: 0 }),
  rows: (sp) => [
    { label: 'AMOUNT', get: (i) => String(i.n), step: (i, d) => { i.n = ((i.n - 1 + d + MAX_N) % MAX_N) + 1; } },
    { label: 'COLOR', get: (i) => COLORS[i.c], step: (i, d) => { i.c = (i.c + d + 3) % 3; }, color: (i) => i.c },
    { label: 'FORM', get: (i) => DISC_INFO[sp.disc].forms[i.f], step: (i, d) => { i.f = (i.f + d + 3) % 3; } },
  ],
  ruleText: (sp, rule) => feedRuleText(sp.disc, rule),
  obsText: (sp, o) => [describeStimulus(sp.disc, o.i), o.o ? 'YES' : 'NO', o.o],
  outText: (sp, o) => (o.o ? (isPlant(sp) ? 'THRIVES' : 'EATS') : 'NO'),
  narrate(sp, o, r) {
    if (isPlant(sp)) return `You find ${describeStimulus(sp.disc, o.i)} among its roots. Its leaves ${o.o ? 'perk up!' : 'droop.'}`;
    const info = DISC_INFO[sp.disc];
    return `It finds ${describeStimulus(sp.disc, o.i)}. It ${r.pick(o.o ? info.yes : info.no)} ${o.i.n === 1 ? 'it' : 'them'}${o.o ? '!' : '.'}`;
  },
  testNarrate(sp, o, r) {
    if (isPlant(sp)) return `You bury ${describeStimulus(sp.disc, o.i)} by its roots. ${sp.name} ${o.o ? 'perks up and thrives!' : 'droops a little.'}`;
    const info = DISC_INFO[sp.disc];
    return `${sp.name} ${r.pick(o.o ? info.yes : info.no)} the ${describeStimulus(sp.disc, o.i)}${o.o ? '!' : '.'}`;
  },
  testHint: (sp) => (sp && isPlant(sp) ? 'A: bury' : 'A: offer'),
};

// ---------------------------------------------------------------- COURTSHIP

const PHRASE = {
  max: ['the larger suitor', 'the brighter suitor', 'the suitor with more marks'],
  min: ['the smaller suitor', 'the darker suitor', 'the suitor with fewer marks'],
};
function courtPhrase(k, t, v) {
  if (k === 'near') return `the suitor whose ${['size', 'shade', 'number of marks'][t]} is closest to ${v}`;
  return PHRASE[k][t];
}
function score(k, v, x) { return k === 'max' ? x : k === 'min' ? -x : -Math.abs(x - v); }
function courtPick(rule, a, b) {
  const sa = score(rule.k, rule.v, a[rule.t]), sb = score(rule.k, rule.v, b[rule.t]);
  if (sa !== sb) return sa > sb ? 0 : 1;
  if (rule.tie) {
    const ta = score(rule.tie.k, 0, a[rule.tie.t]), tb = score(rule.tie.k, 0, b[rule.tie.t]);
    if (ta !== tb) return ta > tb ? 0 : 1;
  }
  return -1;
}
const randTraits = (r) => [r.int(1, 5), r.int(1, 5), r.int(1, 5)];

let courtAll = null, courtSample = null;
function courtInputs() {
  if (courtAll) return courtAll;
  courtAll = [];
  for (let i = 0; i < 15625; i++) {
    const d = []; let x = i;
    for (let k = 0; k < 6; k++) { d.push((x % 5) + 1); x = Math.floor(x / 5); }
    courtAll.push({ a: d.slice(0, 3), b: d.slice(3) });
  }
  return courtAll;
}
function courtSampleInputs() {
  if (courtSample) return courtSample;
  const r = new RNG(777);
  courtSample = [];
  for (let i = 0; i < 240; i++) {
    const a = randTraits(r), b = randTraits(r);
    if (i % 3 === 0) b[r.int(0, 2)] = a[r.int(0, 2)]; // plenty of ties
    if (i % 5 === 0) { const t = r.int(0, 2); b[t] = a[t]; }
    courtSample.push({ a, b });
  }
  return courtSample;
}

const COURT_W = {
  Biology: [4, 2, 2], Math: [1, 1, 4], Physics: [2, 4, 1], Chemistry: [2, 3, 2],
};

const court = {
  key: 'court',
  label: () => 'COURTSHIP',
  verb: () => 'looking for a mate',
  makeRule(r, sp, tier) {
    const w = COURT_W[sp.disc];
    const t = Number(weighted(r, { 0: w[0], 1: w[1], 2: w[2] }));
    const k = tier >= 1 && r.next() < 0.3 ? 'near' : r.pick(['max', 'min']);
    const rule = { k, t, v: k === 'near' ? r.int(2, 4) : 0, tie: null };
    if (tier >= 2 && r.next() < 0.55) {
      let t2 = r.int(0, 2);
      if (t2 === t) t2 = (t + 1 + r.int(0, 1)) % 3;
      rule.tie = { k: r.pick(['max', 'min']), t: t2 };
    }
    return rule;
  },
  outcome: (rule, i) => courtPick(rule, i.a, i.b),
  sig: (rule) => courtSampleInputs().map((i) => courtPick(rule, i.a, i.b) + 1).join(''),
  inputs: courtInputs,
  randomInput: (r) => ({ a: randTraits(r), b: randTraits(r) }),
  initInput: (r) => ({ a: randTraits(r), b: [3, 3, 3] }),
  rows: () => TRAITS.map((name, t) => ({
    label: `DECOY ${name.toUpperCase()}`,
    get: (i) => String(i.b[t]),
    step: (i, d) => { i.b[t] = ((i.b[t] - 1 + d + 5) % 5) + 1; },
  })),
  ruleText(sp, rule) {
    let s = `Chooses ${courtPhrase(rule.k, rule.t, rule.v)}`;
    if (rule.tie) s += `; if tied, ${PHRASE[rule.tie.k][rule.tie.t]}`;
    return s;
  },
  obsText: (sp, o) => [`${o.i.a.join('/')} vs ${o.i.b.join('/')}`, o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE', o.o >= 0],
  outText: (sp, o) => (o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE'),
  narrate(sp, o) {
    const pick = o.o === 0 ? 'the one on the left' : o.o === 1 ? 'the one on the right' : null;
    return `Two suitors approach: ${o.i.a.join('/')} and ${o.i.b.join('/')} (size/shade/marks). ${pick ? `It chooses ${pick}.` : "It can't decide and ignores both."}`;
  },
  testNarrate(sp, o) {
    if (o.o === 1) return `${sp.name} courts your decoy (${o.i.b.join('/')})!`;
    if (o.o === 0) return `${sp.name} prefers the rival (${o.i.a.join('/')}) over your decoy.`;
    return `${sp.name} hesitates and ignores both suitors.`;
  },
  testHint: () => 'A: show decoy',
};

// ---------------------------------------------------------------- HUNTING (number -> number)

function huntValue(rule, n) {
  switch (rule.k) {
    case 'lin': return rule.a * n + rule.b;
    case 'half': return Math.ceil(n / 2) + rule.b;
    case 'mod': return (n % rule.m) + rule.b;
    case 'mirror': return rule.s - n;
    case 'sq': return n * n;
    case 'tri': return (n * (n + 1)) / 2;
    case 'cap': return Math.min(n, rule.c) + rule.b;
    default: return n;
  }
}
const HUNT_W = {
  Biology: { lin: 5, half: 3, mirror: 1, mod: 1, cap: 2 },
  Math: { lin: 2, mod: 4, sq: 2, tri: 2, half: 1 },
  Physics: { lin: 3, mirror: 4, half: 2, sq: 1, cap: 2 },
  Chemistry: { lin: 2, mod: 3, mirror: 3, half: 2, cap: 1 },
};
const hunt = {
  key: 'hunt',
  label: (sp) => HU(sp).label,
  verb: (sp) => HU(sp).label.toLowerCase(),
  makeRule(r, sp, tier) {
    const k = tier === 0 ? r.pick(['lin', 'lin', 'half']) : weighted(r, HUNT_W[sp.disc]);
    if (k === 'lin') {
      const a = tier === 0 ? 1 : r.int(1, 3);
      return { k, a, b: r.int(Math.max(1 - a, -2), tier === 0 ? 3 : 5) || (a === 1 ? 1 : 0) };
    }
    if (k === 'cap') return { k, c: r.int(3, 6), b: r.int(0, 2) };
    if (k === 'half') return { k, b: r.int(0, 2) };
    if (k === 'mod') return { k, m: r.int(2, 4), b: r.int(0, 1) };
    if (k === 'mirror') return { k, s: r.int(10, 14) };
    return { k };
  },
  outcome: (rule, i) => huntValue(rule, i.n),
  sig: (rule) => Array.from({ length: HUNT_MAX }, (_, n) => huntValue(rule, n + 1)).join(','),
  inputs: () => Array.from({ length: HUNT_MAX }, (_, n) => ({ n: n + 1 })),
  randomInput: (r) => ({ n: r.int(1, HUNT_MAX) }),
  initInput: () => ({ n: 3 }),
  rows: (sp) => [{ label: HU(sp).row, get: (i) => String(i.n), step: (i, d) => { i.n = ((i.n - 1 + d + HUNT_MAX) % HUNT_MAX) + 1; } }],
  ruleText(sp, rule) {
    const H = HU(sp);
    const U = H.unit[0].toUpperCase() + H.unit.slice(1);
    const plus = (b) => (b > 0 ? ` + ${b}` : b < 0 ? ` - ${-b}` : '');
    switch (rule.k) {
      case 'lin': return `${U} = ${rule.a > 1 ? `${rule.a} x ` : ''}${H.v}${plus(rule.b)}`;
      case 'half': return `${U} = half the ${H.v}, rounded up${plus(rule.b)}`;
      case 'mod': return `${U} = remainder of ${H.v} / ${rule.m}${plus(rule.b)}`;
      case 'mirror': return `${U} = ${rule.s} - ${H.v}`;
      case 'sq': return `${U} = ${H.v} x ${H.v}`;
      case 'tri': return `${U} = 1 + 2 + ... + ${H.v}`;
      case 'cap': return `${U} = ${H.v}${plus(rule.b)}, but never more than ${rule.c + rule.b}`;
      default: return '?';
    }
  },
  obsText: (sp, o) => [`${HU(sp).v} ${o.i.n}`, `${o.o} ${unitN(HU(sp), o.o)}`, true],
  outText: (sp, o) => `${o.o} ${unitN(HU(sp), o.o)}`,
  narrate: (sp, o) => (isPlant(sp) ? `After ${HU(sp).phrase(o.i.n)}, it unfolds ${o.o} new ${unitN(HU(sp), o.o)}.` : `It notices ${HU(sp).phrase(o.i.n)} and answers with ${o.o} ${unitN(HU(sp), o.o)}.`),
  testNarrate: (sp, o) => (isPlant(sp) ? `You shade it to get ${HU(sp).phrase(o.i.n)}. ${sp.name} unfolds ${o.o} new ${unitN(HU(sp), o.o)}!` : `You set up ${HU(sp).phrase(o.i.n)}. ${sp.name} answers with ${o.o} ${unitN(HU(sp), o.o)}!`),
  testHint: () => 'A: set up',
  prey: (sp) => HU(sp).form,
};

// ---------------------------------------------------------------- HABITAT (interval)

const habitat = {
  key: 'habitat',
  label: (sp) => HA(sp).label,
  verb: (sp) => `looking for a place (${HA(sp).q})`,
  makeRule(r, sp, tier) {
    const w = tier === 0 ? r.int(4, 6) : r.int(2, 5);
    const lo = r.int(1, HABITAT_MAX - w + 1);
    return { lo, hi: lo + w - 1, inv: tier >= 2 && r.next() < 0.3 };
  },
  outcome: (rule, i) => (i.v >= rule.lo && i.v <= rule.hi) !== rule.inv,
  sig: (rule) => Array.from({ length: HABITAT_MAX }, (_, v) => ((v + 1 >= rule.lo && v + 1 <= rule.hi) !== rule.inv ? 1 : 0)).join(''),
  inputs: () => Array.from({ length: HABITAT_MAX }, (_, v) => ({ v: v + 1 })),
  randomInput: (r) => ({ v: r.int(1, HABITAT_MAX) }),
  initInput: () => ({ v: 6 }),
  rows: (sp) => [{ label: HA(sp).row, get: (i) => String(i.v), step: (i, d) => { i.v = ((i.v - 1 + d + HABITAT_MAX) % HABITAT_MAX) + 1; } }],
  ruleText(sp, rule) {
    const q = HA(sp).q;
    return rule.inv ? `Avoids ${q} ${rule.lo}-${rule.hi}, settles anywhere else` : `Settles only at ${q} ${rule.lo}-${rule.hi}`;
  },
  obsText: (sp, o) => [`${HA(sp).q} ${o.i.v}`, o.o ? 'STAYS' : 'LEAVES', o.o],
  outText: (sp, o) => (o.o ? 'STAYS' : 'LEAVES'),
  narrate: (sp, o) => `The ${HA(sp).q} here is ${o.i.v}. It ${o.o ? HA(sp).yes : HA(sp).no}.`,
  testNarrate: (sp, o) => `You set the ${HA(sp).q} to ${o.i.v}. ${sp.name} ${o.o ? HA(sp).yes : HA(sp).no}${o.o ? '!' : '.'}`,
  testHint: () => 'A: adjust',
};

export const BEHAVIOURS = { feed, court, hunt, habitat };
const EXTRA = ['court', 'hunt', 'habitat'];

// Each discipline can have its own puzzle for a behaviour (see
// docs/puzles-por-disciplina.md). Plants keep the plant puzzles.
const BY_DISC = { Chemistry: CHEMISTRY, Physics: PHYSICS, Biology: BIOLOGY, Math: MATH };
export function behaviourFor(sp, key) {
  if (key === 'factors') return factorsFor(sp);
  if (key === 'balance') return balanceFor(sp);
  if (key === 'repeat') return repeatFor(sp);
  if (key === 'circuit') return CIRCUIT;
  if (key === 'cross') return GENETICS;
  if (key === 'shift') return EQUILIBRIUM;
  if (key === 'chance') return CHANCE;
  if (GUILD_PUZZLES[key]) return GUILD_PUZZLES[key];
  return (sp.kind !== 'plant' && BY_DISC[sp.disc]?.[key]) || BEHAVIOURS[key];
}

// Saves made before a discipline got its own puzzles hold notes in the old
// format: those notes and open hypotheses are cleared (published results stay).
export function migratePuzzles(st, speciesById) {
  for (const [id, e] of Object.entries(st.journal || {})) {
    const sp = speciesById(st.seed, id);
    for (const [key, rec] of Object.entries(e.beh || {})) {
      const B = behaviourFor(sp, key);
      if (!B.pv || rec.pv === B.pv) continue;
      rec.pv = B.pv;
      rec.obs = [];
      if (rec.status !== 'done') Object.assign(rec, { hyp: null, conf: 0, inds: [], status: 'open', miss: 0, risky: 0 });
      else rec.hyp = ruleOf(sp, key);
    }
  }
}

// ---------------------------------------------------------------- per species

// Every species feeds; older lineages show more behaviours.
export function speciesBehaviours(sp) {
  if (sp._behs) return sp._behs;
  const br = branchOf(sp);
  if (br) return (sp._behs = sp.ancient ? ['strata'] : br.puzzles.slice()); // remains are dated by their layer
  const r = new RNG(hash32(sp.seed, sp.family, 909));
  const order = isPlant(sp) ? ['hunt', 'habitat'] : EXTRA.slice();
  for (let i = order.length - 1; i > 0; i--) { const j = r.int(0, i); [order[i], order[j]] = [order[j], order[i]]; }
  const extra = Math.min(order.length, sp.tier === 0 ? 1 : sp.tier < 3 ? 2 : 3);
  sp._behs = ['feed', ...order.slice(0, extra)];
  // New puzzle types are added on their own draw, so the puzzles a species
  // already had (and saved games) do not change.
  if (!isPlant(sp)) {
    const r2 = new RNG(hash32(sp.seed, sp.family, 9191));
    if (sp.tier >= 1 || r2.next() < 0.5) sp._behs.push('factors');
    if (sp.tier >= 2 || r2.next() < 0.4) sp._behs.push('balance');
    if (r2.next() < 0.4) sp._behs.push('repeat');
    if (sp.disc === 'Physics' && r2.next() < 0.5) sp._behs.push('circuit');
    if (sp.disc === 'Biology' && r2.next() < 0.5) sp._behs.push('cross');
    if (sp.disc === 'Chemistry' && r2.next() < 0.5) sp._behs.push('shift');
    if (sp.disc === 'Math' && r2.next() < 0.5) sp._behs.push('chance');
  }
  // At most 3 puzzles a species (2 for the youngest lineages), so a study can
  // be finished: feeding, plus a fixed draw from the rest.
  const cap = sp.tier === 0 ? 2 : MAX_BEHAVIOURS;
  if (sp._behs.length > cap) {
    const rest = sp._behs.slice(1), r3 = new RNG(hash32(sp.seed, sp.family, 9292));
    for (let i = rest.length - 1; i > 0; i--) { const j = r3.int(0, i); [rest[i], rest[j]] = [rest[j], rest[i]]; }
    sp._behs = [sp._behs[0], ...rest.slice(0, cap - 1)];
  }
  return sp._behs;
}
export const MAX_BEHAVIOURS = 3;

// The hidden rule is built at the species' puzzle DIFFICULTY (ecd/flow.js),
// chosen for the player's flow zone; the generation only seeds it.
export function ruleOf(sp, key) {
  sp._rules = sp._rules || {};
  const gen = sp.genTier ?? sp.tier, d = difficultyOf(sp);
  const k = `${key}@${d}`;
  if (!sp._rules[k]) {
    const B = behaviourFor(sp, key);
    sp._rules[k] = key === 'feed' && B === BEHAVIOURS.feed
      ? (d === gen ? sp.rule : makeFeedRule(new RNG(hash32(sp.seed, sp.family, gen, 404)), sp.disc, d))
      : B.makeRule(new RNG(hash32(sp.seed, sp.family, gen, 404 + EXTRA.indexOf(key) + 1)), sp, d);
  }
  return sp._rules[k];
}

export const consistent = (B, rule, obs) => obs.every((o) => B.outcome(rule, o.i) === o.o);
export const sameRule = (B, a, b) => B.sig(a) === B.sig(b);

// The first input where two rules disagree (used by peer review).
export function counterexample(B, hyp, truth) {
  for (const i of B.inputs()) if (B.outcome(hyp, i) !== B.outcome(truth, i)) return i;
  return null;
}
export const equivalent = (B, a, b) => counterexample(B, a, b) === null;

// The true rule plus distractors that all agree with `known`.
export function buildCandidates(B, sp, truth, known, r, count = 4, include = null) {
  const out = [truth];
  const seen = new Set([B.sig(truth)]);
  const dl = difficultyOf(sp);
  if (include && !seen.has(B.sig(include))) { out.push(include); seen.add(B.sig(include)); }
  for (let i = 0; i < 500 && out.length < count; i++) {
    const tier = Math.max(0, dl - 1 + r.int(0, 2) + (i > 250 ? 2 : 0));
    // some disciplines add rivals that fit the notes but break what the
    // science knows (a bounce higher than the drop): knowledge rules them out
    const d = B.wrongRule && i % 4 === 0 && !out.some((c) => c.wrong) ? B.wrongRule(r, sp, known) : B.makeRule(r, sp, tier);
    if (!d) continue;
    const s = B.sig(d);
    if (seen.has(s) || !consistent(B, d, known)) continue;
    seen.add(s);
    out.push(d);
  }
  // Small rule spaces: top up with honest distractors your notes can rule out.
  for (let i = 0; i < 300 && out.length < Math.min(count, 3); i++) {
    const d = B.makeRule(r, sp, dl + r.int(0, 3));
    const s = B.sig(d);
    if (seen.has(s)) continue;
    seen.add(s);
    out.push(d);
  }
  for (let i = out.length - 1; i > 0; i--) { const j = r.int(0, i); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// How many confirmed predictions a hypothesis needs before peer review.
// `level` is the player's ECD level in the discipline: an Expert (3+) is
// trusted with one confirmation less.
export function evidenceNeeded(sp, level = 0) {
  return 4 + Math.min(3, Math.floor(difficultyOf(sp) / 2)) - (level >= 3 ? 1 : 0);
}
export const INDIVIDUALS_NEEDED = 2;

// Papers by sample size: the first paper needs 2 individuals; each follow-up
// (replication) paper doubles the sample and is worth more.
export const SAMPLE_TIERS = [2, 4, 8, 16, 32];
export function tierFor(n) {
  let i = -1;
  while (i + 1 < SAMPLE_TIERS.length && n >= SAMPLE_TIERS[i + 1]) i++;
  return i;
}
export const paperTier = (rec) => (rec.paper ?? (rec.status === 'done' ? 0 : -1));
export const nextSample = (rec) => SAMPLE_TIERS[paperTier(rec) + 1];
export const paperPoints = (sp, i) => Math.round((25 + 10 * difficultyOf(sp)) * (1 + 0.5 * i));

export function behaviourRecord(entry, key, pv) {
  entry.beh = entry.beh || {};
  return entry.beh[key] || (entry.beh[key] = { obs: [], hyp: null, conf: 0, inds: [], status: 'open', ...(pv ? { pv } : {}) });
}
