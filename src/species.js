// Species, genomes, lineages and hidden behavioural rules.
//
// A species is identified by (family, tier). Tier 0 is the ancestral form found
// near the starting station; tier t is a mutated descendant of tier t-1 and lives
// farther away. Every species also has a hidden rule: a predicate over stimuli
// (amount, colour, form). Encounters are about discovering that rule.
import { RNG, hash32 } from './rng.js';
import { lang } from './i18n.js';
import { continentAt } from './gen/geo.js';

export const DISCIPLINES = ['Biology', 'Math', 'Physics', 'Chemistry'];
export const FAMILIES_PER_DISC = 8;
// v3 Oceana: every continent has its own fauna. Animal families of continent
// kind c are c*FAUNA_STRIDE + discipline + 4*k (k < FAMILIES_PER_DISC); plant
// families are PLANT_BASE + c*PLANT_STRIDE + ...  Kind 0 is the home continent.
export const FAUNA_STRIDE = 32;
export const PLANT_STRIDE = 16;
export const faunaOf = (family) => (family >= BRANCH_BASE ? 0 : family >= PLANT_BASE ? Math.floor((family - PLANT_BASE) / PLANT_STRIDE) : Math.floor(family / FAUNA_STRIDE));

export const DISC_INFO = {
  Biology: {
    hue: 110, color: '#3f9f4a', tool: 'food',
    forms: ['berry', 'leaf', 'beetle'], plural: ['berries', 'leaves', 'beetles'],
    yes: ['eagerly eats', 'happily nibbles'], no: ['sniffs and ignores', 'turns away from'],
  },
  Math: {
    hue: 215, color: '#3d7fd6', tool: 'tokens',
    forms: ['circle', 'square', 'triangle'], plural: ['circles', 'squares', 'triangles'],
    yes: ['neatly arranges', 'hums along with'], no: ['scatters', 'frowns at'],
  },
  Physics: {
    hue: 42, color: '#c98a10', tool: 'pulses',
    forms: ['wave', 'beam', 'spark'], plural: ['waves', 'beams', 'sparks'],
    yes: ['resonates with', 'glows brighter from'], no: ['deflects', 'shrugs off'],
  },
  Chemistry: {
    hue: 300, color: '#b84fb8', tool: 'reagents',
    forms: ['crystal', 'droplet', 'vapor'], plural: ['crystals', 'droplets', 'vapors'],
    yes: ['absorbs', 'bubbles happily at'], no: ['hisses at', 'recoils from'],
  },
};

export const COLORS = ['red', 'green', 'blue'];
export const COLOR_HEX = ['#e04848', '#3fae48', '#4070e0'];
export const MAX_N = 6;

export const ALL_STIMULI = [];
for (let n = 1; n <= MAX_N; n++) for (let c = 0; c < 3; c++) for (let f = 0; f < 3; f++) ALL_STIMULI.push({ n, c, f });

export function describeStimulus(disc, s) {
  const info = DISC_INFO[disc];
  return `${s.n} ${COLORS[s.c]} ${s.n === 1 ? info.forms[s.f] : info.plural[s.f]}`;
}

// ---------------------------------------------------------------- rules

export function testRule(r, s) {
  switch (r.k) {
    case 'color': return s.c === r.v;
    case 'notColor': return s.c !== r.v;
    case 'form': return s.f === r.v;
    case 'notForm': return s.f !== r.v;
    case 'even': return s.n % 2 === 0;
    case 'odd': return s.n % 2 === 1;
    case 'atLeast': return s.n >= r.v;
    case 'atMost': return s.n <= r.v;
    case 'prime': return s.n === 2 || s.n === 3 || s.n === 5;
    case 'mult3': return s.n % 3 === 0;
    case 'exactly': return s.n === r.v;
    case 'and': return testRule(r.a, s) && testRule(r.b, s);
    case 'or': return testRule(r.a, s) || testRule(r.b, s);
    default: return false;
  }
}

function shortAtom(disc, r) {
  const info = DISC_INFO[disc];
  switch (r.k) {
    case 'color': return COLORS[r.v];
    case 'notColor': return `not ${COLORS[r.v]}`;
    case 'form': return info.plural[r.v];
    case 'notForm': return `no ${info.plural[r.v]}`;
    case 'even': return 'even amount';
    case 'odd': return 'odd amount';
    case 'atLeast': return `${r.v} or more`;
    case 'atMost': return `${r.v} or fewer`;
    case 'prime': return 'prime amount';
    case 'mult3': return '3 or 6';
    case 'exactly': return `exactly ${r.v}`;
    default: return '?';
  }
}

export function ruleText(disc, r) {
  const info = DISC_INFO[disc];
  switch (r.k) {
    case 'and': return `Likes ${shortAtom(disc, r.a)} AND ${shortAtom(disc, r.b)}`;
    case 'or': return `Likes ${shortAtom(disc, r.a)} OR ${shortAtom(disc, r.b)}`;
    case 'color': return `Likes anything ${COLORS[r.v]}`;
    case 'notColor': return `Dislikes anything ${COLORS[r.v]}`;
    case 'form': return `Likes only ${info.plural[r.v]}`;
    case 'notForm': return `Dislikes ${info.plural[r.v]}`;
    case 'even': return 'Likes even amounts';
    case 'odd': return 'Likes odd amounts';
    case 'atLeast': return `Likes ${r.v} or more`;
    case 'atMost': return `Likes ${r.v} or fewer`;
    case 'prime': return 'Likes prime amounts (2,3,5)';
    case 'mult3': return 'Likes amounts of 3 or 6';
    case 'exactly': return `Likes exactly ${r.v}`;
    default: return '?';
  }
}

const ATOMS = {
  color: (r) => ({ k: 'color', v: r.int(0, 2) }),
  notColor: (r) => ({ k: 'notColor', v: r.int(0, 2) }),
  form: (r) => ({ k: 'form', v: r.int(0, 2) }),
  notForm: (r) => ({ k: 'notForm', v: r.int(0, 2) }),
  even: () => ({ k: 'even' }),
  odd: () => ({ k: 'odd' }),
  atLeast: (r) => ({ k: 'atLeast', v: r.int(3, 5) }),
  atMost: (r) => ({ k: 'atMost', v: r.int(2, 4) }),
  prime: () => ({ k: 'prime' }),
  mult3: () => ({ k: 'mult3' }),
  exactly: (r) => ({ k: 'exactly', v: r.int(1, 6) }),
};

// Each discipline "thinks" differently: maths beasts care about numbers,
// biology beasts about what the food looks like, and so on.
const WEIGHTS = {
  Biology: { color: 4, form: 4, notColor: 2, notForm: 2, atLeast: 1, atMost: 1, even: 1 },
  Math: { even: 3, odd: 3, prime: 3, mult3: 3, exactly: 1, atLeast: 1, color: 1, form: 1 },
  Physics: { atLeast: 4, atMost: 4, color: 2, form: 2, even: 1 },
  Chemistry: { color: 3, form: 3, notColor: 2, notForm: 2, atLeast: 1, odd: 1 },
};

const attrOf = (a) => (a.k === 'color' || a.k === 'notColor' ? 'c' : a.k === 'form' || a.k === 'notForm' ? 'f' : 'n');

function pickAtom(r, disc) {
  const w = WEIGHTS[disc];
  const keys = Object.keys(w);
  let total = 0;
  for (const k of keys) total += w[k];
  let x = r.next() * total;
  for (const k of keys) { x -= w[k]; if (x <= 0) return ATOMS[k](r); }
  return ATOMS[keys[0]](r);
}

const positives = (rule) => ALL_STIMULI.reduce((n, s) => n + (testRule(rule, s) ? 1 : 0), 0);
export const signature = (rule) => ALL_STIMULI.map((s) => (testRule(rule, s) ? '1' : '0')).join('');

export function makeRule(r, disc, tier) {
  const pCompound = Math.min(0.75, tier * 0.25 + (disc === 'Chemistry' ? 0.1 : 0));
  for (let i = 0; i < 50; i++) {
    let rule;
    if (tier > 0 && r.next() < pCompound) {
      const a = pickAtom(r, disc);
      let b = pickAtom(r, disc);
      for (let j = 0; j < 20 && attrOf(b) === attrOf(a); j++) b = pickAtom(r, disc);
      if (attrOf(b) === attrOf(a)) continue;
      rule = { k: r.next() < 0.6 ? 'and' : 'or', a, b };
    } else {
      rule = pickAtom(r, disc);
    }
    const p = positives(rule);
    if (p >= 6 && p <= 48) return rule;
  }
  return { k: 'color', v: 0 };
}

// The correct rule plus distractors that all agree with what is already known.
export function buildCandidates(r, sp, known, count = 4) {
  const seen = new Set([signature(sp.rule)]);
  const out = [sp.rule];
  for (let i = 0; i < 400 && out.length < count; i++) {
    const tier = Math.max(0, sp.tier - 1 + r.int(0, 2));
    const d = makeRule(r, sp.disc, tier);
    const sig = signature(d);
    if (seen.has(sig)) continue;
    if (!known.every((o) => testRule(d, o.s) === o.yes)) continue;
    seen.add(sig);
    out.push(d);
  }
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(r.next() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// ---------------------------------------------------------------- genomes & lineage

const genomeCache = new Map();

// A body plan made of parts, so families look clearly different and
// descendants keep a family resemblance while drifting a little each tier.
const DISC_PARTS = {
  Biology: { ears: [1, 1, 2, 5, 0], arms: [0, 1, 1, 2], eyes: [0, 0, 0, 1], mouth: [1, 2, 3], pattern: [1, 3, 3, 0] },
  Math: { ears: [3, 5, 0, 4], arms: [0, 1, 3], eyes: [1, 2, 0], mouth: [0, 1], pattern: [2, 2, 1, 4] },
  Physics: { ears: [3, 3, 4, 1], arms: [2, 2, 1, 0], eyes: [0, 1, 2], mouth: [0, 3, 1], pattern: [2, 4, 1, 0] },
  Chemistry: { ears: [0, 3, 2, 5], arms: [4, 4, 3, 0], eyes: [0, 2, 1], mouth: [2, 1, 0], pattern: [1, 1, 3, 4] },
};

function baseGenome(seed, family) {
  const r = new RNG(hash32(seed, family, 101));
  const disc = DISCIPLINES[family % DISCIPLINES.length];
  const P = DISC_PARTS[disc];
  const legs = r.pick([0, 2, 2, 4, 4]);
  return {
    rx: r.int(6, 11), ry: r.int(5, 8),
    headR: r.int(4, 7), headMode: r.int(0, 2) === 0 ? 0 : 1, // 0 = merged into the body
    legs, legLen: legs ? r.int(2, 5) : 0, legW: r.int(2, 3),
    ears: r.pick(P.ears), arms: r.pick(P.arms), eyes: r.pick(P.eyes), eyeSize: r.int(1, 2), eyeSep: r.int(2, 4),
    mouth: r.pick(P.mouth), pattern: r.pick(P.pattern), back: r.pick([0, 0, 1, 2]),
    noise: r.int(0, 0x7fffffff),
    hue: (DISC_INFO[disc].hue + r.int(-35, 35) + 360) % 360,
    sat: r.int(40, 75),
    lit: r.int(45, 58),
    accent: r.int(0, 359),
  };
}
function baseGenomeB(seed, family) {
  const g = baseGenome(seed, family), bi = branchIndex(family);
  if (bi >= 0) BRANCH_LOOK[bi](new RNG(hash32(seed, family, 107)), g);
  return g;
}

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

function mutate(g, r) {
  const m = { ...g };
  const n = r.int(1, 2);
  for (let i = 0; i < n; i++) {
    switch (r.int(0, 9)) {
      case 0: m.rx = clamp(m.rx + r.pick([-1, 1]), 6, 12); break;
      case 1: m.ry = clamp(m.ry + r.pick([-1, 1]), 4, 9); break;
      case 2: m.headR = clamp(m.headR + r.pick([-1, 1]), 3, 7); break;
      case 3: m.legLen = m.legs ? clamp(m.legLen + r.pick([-1, 1]), 1, 6) : 0; break;
      case 4: m.ears = r.int(0, 5); break;
      case 5: m.arms = r.int(0, 4); break;
      case 6: m.pattern = r.int(0, 4); break;
      case 7: m.mouth = r.int(0, 3); break;
      case 8: m.back = r.int(0, 2); break;
      default: m.eyeSep = clamp(m.eyeSep + r.pick([-1, 1]), 1, 5);
    }
  }
  m.hue = (m.hue + r.int(-18, 18) + 360) % 360;
  m.accent = (m.accent + r.int(-40, 40) + 360) % 360;
  m.noise = hash32(m.noise, 7) & 0x7fffffff;
  return m;
}

export function genomeOf(seed, family, tier) {
  const key = `${seed}:${family}:${tier}`;
  let g = genomeCache.get(key);
  if (g) return g;
  g = tier <= 0 ? baseGenomeB(seed, family) : mutate(genomeOf(seed, family, tier - 1), new RNG(hash32(seed, family, tier, 202)));
  genomeCache.set(key, g);
  return g;
}

// ---------------------------------------------------------------- names

const ROOT_A = ['ka', 'lo', 'mi', 'ze', 'ru', 'ta', 'vo', 'shi', 'pa', 'no', 'gri', 'fla', 'bru', 'qui', 'sel', 'dra', 'mor', 'tin', 'wa', 'yu', 'be', 'cha', 'fen', 'ho', 'ju', 'xe', 'ori', 'ula'];
const ROOT_B = ['ra', 'li', 'mo', 'ne', 'ka', 'zu', 'ri', 'po', 'la', 've', 'to', 'sa', 'bi', 'du'];
const ENDS = ['ix', 'on', 'ar', 'el', 'um', 'ox', 'ith', 'a', 'o', 'ee', 'ling', 'pip', 'fin', 'wick', 'dor', 'nut', 'opod', 'ite', 'yx', 'us', 'is', 'ora', 'ant', 'id'];
const EPITHETS = ['velox', 'minor', 'major', 'borealis', 'australis', 'montanus', 'aquaticus', 'lucidus', 'obscurus', 'spiralis', 'rapidus', 'silvestris', 'primus', 'novus', 'vetus', 'rubens', 'caeruleus', 'viridis', 'luminosus', 'magnus', 'parvus', 'ferox', 'placidus', 'curiosus', 'geometricus', 'quanticus', 'volatilis', 'mirabilis', 'errans', 'infinitus'];
const VOWELS = 'aeiouy';
const cap = (s) => s[0].toUpperCase() + s.slice(1);

const rootCache = new Map();
// Each family gets its own root. Names drop the root's last vowel before a
// vowel ending, so roots are compared by their STEM (without that vowel):
// two families with the same stem could share a name. There are fewer
// two-syllable stems than families, so a family that cannot find a free one
// takes a third syllable.
const stemOf = (root) => (VOWELS.includes(root[root.length - 1]) ? root.slice(0, -1) : root);
function familyRoot(seed, family) {
  const key = `${seed}:${family}`;
  if (rootCache.has(key)) return rootCache.get(key);
  const first = family >= BRANCH_BASE ? BRANCH_BASE : family >= PLANT_BASE ? PLANT_BASE : 0;
  const taken = new Set();
  for (let f = first; f < family; f++) { const t = familyRoot(seed, f); taken.add(stemOf(t)); taken.add(t); }
  const r = new RNG(hash32(seed, family, 303));
  const free = (x) => !taken.has(stemOf(x)) && !taken.has(x);
  let root = r.pick(ROOT_A) + r.pick(ROOT_B);
  for (let i = 0; i < 50 && !free(root); i++) root = r.pick(ROOT_A) + r.pick(ROOT_B);
  for (let i = 0; i < 400 && !free(root); i++) root = r.pick(ROOT_A) + r.pick(ROOT_B) + r.pick(ROOT_B);
  rootCache.set(key, root);
  return root;
}

function commonName(seed, family, tier) {
  let root = familyRoot(seed, family);
  // generations of a family step through the endings, so they never repeat
  const end = ENDS[(hash32(seed, family, 0, 304) + tier * 7) % ENDS.length];
  if (VOWELS.includes(root[root.length - 1]) && VOWELS.includes(end[0])) root = root.slice(0, -1);
  return cap(root + end);
}

// ---------------------------------------------------------------- species
function branchName(seed, family, tier) {
  if (BRANCHES[branchIndex(family)].fixed) return BRANCHES[branchIndex(family)].fixed;
  const ends = BRANCHES[branchIndex(family)].ends;
  let root = familyRoot(seed, family);
  const end = ends[(hash32(seed, family, 0, 306) + tier * 3) % ends.length];
  if (VOWELS.includes(root[root.length - 1]) && VOWELS.includes(end[0])) root = root.slice(0, -1);
  return cap(root + end);
}

const speciesCache = new Map();

// ---------------------------------------------------------------- plants
//
// Plant families start at PLANT_BASE, so a species id stays "family.tier" and
// every lookup by id works for plants too.
export const PLANT_BASE = 1000;
export const PLANT_FAMILIES_PER_DISC = 4;

// ---------------------------------------------------------------- hidden branches
// v4 (secret professions): nine branches of the tree of life that only a guild
// member can meet. Families start at BRANCH_BASE, BRANCH_STRIDE per branch
// (discipline = family % 4, as everywhere).
export const BRANCH_BASE = 3000, BRANCH_STRIDE = 32, BRANCH_FAMILIES = 8;
export const BRANCHES = [
  { id: 'insect', name: 'INSECTS', prof: 'ento', habitat: 'canopy', puzzles: ['chirp', 'feed'], ends: ['wing', 'mite', 'fly', 'bug', 'moth', 'hopper'] },
  { id: 'fossil', name: 'FOSSILS', prof: 'geo', habitat: 'strata', puzzles: ['strata'], ends: ['odon', 'saurus', 'ites', 'ichnus', 'therium'] },
  { id: 'abyss', name: 'DEEP SEA LIFE', prof: 'marine', habitat: 'abyss', puzzles: ['glow', 'feed'], ends: ['angler', 'gulper', 'lantern', 'eel', 'squid'] },
  { id: 'parasite', name: 'PARASITES', prof: 'vet', habitat: 'host', puzzles: ['dose'], ends: ['worm', 'fluke', 'tick', 'louse'] },
  { id: 'germ', name: 'HUMAN PATHOGENS', prof: 'doctor', habitat: 'clinic', puzzles: ['outbreak'], ends: ['coccus', 'virus', 'bacillus', 'vibrio'] },
  { id: 'microbe', name: 'MICROBES', prof: 'micro', habitat: 'micro', puzzles: ['growth'], ends: ['ella', 'monas', 'spora', 'yeast', 'coccus'] },
  { id: 'flora', name: 'RARE FLORA', prof: 'bot', habitat: 'meadow', puzzles: ['grow', 'hunt'], ends: ['orchid', 'wort', 'lily', 'sundew', 'fern'], plant: true },
  // Humans are animals too: one living species, Homo sapiens, on its own twig of the primates.
  { id: 'automata', name: 'DIGITAL LIFE', prof: 'cs', habitat: 'code', puzzles: ['cell'], ends: ['bit', 'glider', 'byte', 'loop', 'ant', 'pixel'], automaton: true },
  { id: 'human', name: 'HUMANS', prof: 'anth', habitat: 'town', puzzles: ['milk'], ends: ['an'], fixed: 'Human', sci: 'Homo sapiens' },
];
export const branchIndex = (family) => (family >= BRANCH_BASE ? Math.floor((family - BRANCH_BASE) / BRANCH_STRIDE) : -1);
export const branchOf = (sp) => BRANCHES[branchIndex(sp.family)] || null;
export const isPlantFamily = (family) => (family >= PLANT_BASE && family < BRANCH_BASE) || !!BRANCHES[branchIndex(family)]?.plant;
// A branch species met at (x, y): the lineage tier comes from the distance to
// the origin, the family from the region (a few families per region).
export function branchSpecies(seed, bid, x, y, origin, r) {
  const b = BRANCHES.findIndex((B) => B.id === bid);
  if (BRANCHES[b].fixed) return getSpecies(seed, BRANCH_BASE + b * BRANCH_STRIDE, 0); // one species everywhere
  const tier = Math.floor(Math.hypot(x - origin.x, y - origin.y) / TIER_DISTANCE);
  const di = r.int(0, DISCIPLINES.length - 1);
  const k = hash32(seed, Math.floor(x / 64), Math.floor(y / 64), di, b, 81) % BRANCH_FAMILIES;
  return getSpecies(seed, BRANCH_BASE + b * BRANCH_STRIDE + di + DISCIPLINES.length * k, tier);
}
// How each branch looks: the usual body plan, bent toward its kind.
const BRANCH_LOOK = [
  (r, g) => Object.assign(g, { rx: r.int(5, 8), ry: r.int(4, 5), headR: r.int(3, 4), headMode: 1, legs: 4, legLen: r.int(2, 3), legW: 2, ears: r.pick([5, 3]), arms: r.pick([2, 3]) }),
  (r, g) => Object.assign(g, { sat: r.int(6, 14), lit: r.int(55, 62), hue: r.int(25, 45) }),
  (r, g) => Object.assign(g, { lit: r.int(24, 34), ears: 3, eyeSize: 2, legs: 0, legLen: 0, arms: r.pick([3, 4]), accent: r.int(150, 200) }),
  (r, g) => Object.assign(g, { legs: 0, legLen: 0, arms: 4, rx: r.int(10, 12), ry: r.int(3, 4), headR: 3, headMode: 0, ears: 0, pattern: 1 }),
  (r, g) => Object.assign(g, { legs: 0, legLen: 0, ears: 0, headMode: 0, rx: 8, ry: 8, back: 1, arms: 0, mouth: 0, hue: r.int(300, 360) % 360 }),
  (r, g) => Object.assign(g, { legs: 0, legLen: 0, ears: 0, headMode: 0, rx: r.int(9, 11), ry: r.int(6, 8), back: 2, arms: 4, mouth: 0, hue: r.int(90, 180) }),
  (r, g) => g,
  (r, g) => g, // digital life is drawn as its own pattern (sprites.js)
  (r, g) => Object.assign(g, { legs: 2, legLen: 4, legW: 2, arms: 2, ears: 0, headMode: 1, headR: 4, rx: 5, ry: 7, pattern: 0, back: 0, hue: r.int(18, 32), sat: r.int(30, 45), lit: r.int(45, 70) }),
];
const PLANT_ENDS = ['wort', 'bloom', 'fern', 'leaf', 'thorn', 'cap', 'vine', 'moss', 'bell', 'reed', 'root', 'petal'];

function basePlantGenome(seed, family) {
  const r = new RNG(hash32(seed, family, 111));
  const disc = DISCIPLINES[family % DISCIPLINES.length];
  return {
    stem: r.int(8, 18), leaves: r.int(1, 4), leafShape: r.int(0, 2), petals: r.pick([3, 4, 5, 6, 8]),
    petalShape: r.int(0, 2), bloomR: r.int(3, 6), heads: r.pick([1, 1, 1, 2, 3]), thorns: r.next() < 0.3,
    hue: (DISC_INFO[disc].hue + 120 + r.int(-60, 60) + 360) % 360, leafHue: r.int(80, 150),
    sat: r.int(55, 80), lit: r.int(50, 62), accent: r.int(0, 359), noise: r.int(0, 0x7fffffff),
    // a few fields shared with animal genomes (used by remnants and genetics)
    ears: 0, back: r.int(0, 2), legs: 0, pattern: r.int(0, 4),
  };
}

function plantGenome(seed, family, tier) {
  const key = `${seed}:${family}:${tier}`;
  let g = genomeCache.get(key);
  if (g) return g;
  if (tier <= 0) g = basePlantGenome(seed, family);
  else {
    const p = plantGenome(seed, family, tier - 1);
    const r = new RNG(hash32(seed, family, tier, 212));
    g = { ...p };
    switch (r.int(0, 5)) {
      case 0: g.petals = r.pick([3, 4, 5, 6, 8]); break;
      case 1: g.stem = clamp(g.stem + r.pick([-3, 3]), 6, 20); break;
      case 2: g.leaves = clamp(g.leaves + r.pick([-1, 1]), 1, 5); break;
      case 3: g.petalShape = r.int(0, 2); break;
      case 4: g.heads = clamp(g.heads + r.pick([-1, 1]), 1, 3); break;
      default: g.thorns = !g.thorns;
    }
    g.hue = (g.hue + r.int(-25, 25) + 360) % 360;
    g.noise = hash32(g.noise, 9) & 0x7fffffff;
  }
  genomeCache.set(key, g);
  return g;
}

function plantName(seed, family, tier) {
  const root = familyRoot(seed, family);
  const end = PLANT_ENDS[(hash32(seed, family, 0, 314) + tier * 5) % PLANT_ENDS.length];
  const pre = tier > 0 ? ['', 'Tall ', 'Star', 'Ghost', 'Sun', 'Moon', 'Iron'][hash32(seed, family, tier, 315) % 7] : '';
  return pre.endsWith(' ') ? pre + cap(root + end) : cap(pre + root + end);
}

export function plantAt(seed, x, y, biome, origin) {
  const dist = Math.hypot(x - origin.x, y - origin.y);
  const tier = Math.floor(dist / TIER_DISTANCE);
  const rx = Math.floor(x / 64), ry = Math.floor(y / 64);
  // every biome has plants of all four disciplines: the discipline varies plant by plant
  const di = hash32(seed, x, y, HAB_LIST.length, 61) % DISCIPLINES.length;
  const famIdx = hash32(seed, rx, ry, di, 62) % PLANT_FAMILIES_PER_DISC;
  const kind = continentAt(seed, x, y).kind;
  return getSpecies(seed, PLANT_BASE + kind * PLANT_STRIDE + di + DISCIPLINES.length * famIdx, tier);
}

export function getSpecies(seed, family, tier) {
  const key = `${seed}:${family}:${tier}`;
  let sp = speciesCache.get(key);
  if (sp) return sp;
  const disc = DISCIPLINES[family % DISCIPLINES.length];
  const plant = isPlantFamily(family);
  const g = plant ? plantGenome(seed, family, tier) : genomeOf(seed, family, tier);
  sp = {
    id: `${family}.${tier}`,
    seed, family, tier, disc,
    kind: plant ? 'plant' : 'animal',
    habitat: familyHabitat(seed, family),
    ...(BRANCHES[branchIndex(family)]?.fixed ? { human: true } : {}),
    ...(BRANCHES[branchIndex(family)]?.automaton ? { automaton: true } : {}),
    name: family >= BRANCH_BASE ? branchName(seed, family, tier) : plant ? plantName(seed, family, tier) : commonName(seed, family, tier),
    sci: BRANCHES[branchIndex(family)]?.sci || `${cap(familyRoot(seed, family).replace(/[aeiouy]$/, ''))}ia ${EPITHETS[hash32(seed, family, tier, 305) % EPITHETS.length]}`,
    genome: g,
    rule: makeRule(new RNG(hash32(seed, family, tier, 404)), disc, tier),
    color: `hsl(${g.hue},${g.sat}%,${g.lit}%)`,
    sciPlant: plant,
    light: `hsl(${g.hue},${g.sat}%,${Math.min(88, g.lit + 24)}%)`,
    dark: `hsl(${g.hue},${g.sat}%,${Math.max(18, g.lit - 24)}%)`,
    accent: `hsl(${g.accent},65%,62%)`,
  };
  speciesCache.set(key, sp);
  return sp;
}

// The LOCAL NAME: what the people who live with a creature call it, from what
// it looks like and where it lives ("the spotted green hopper"). Locals have
// always known these creatures; what is new is describing them for science,
// which gives them their scientific name.
const HUE_WORDS = [[15, 'red'], [40, 'orange'], [65, 'yellow'], [150, 'green'], [190, 'teal'], [250, 'blue'], [290, 'violet'], [335, 'pink'], [361, 'red']];
const LOCAL_ANIMAL = { grass: 'hopper', forest: 'creeper', desert: 'scuttler', water: 'swimmer', snow: 'snowrunner', swamp: 'wader', jungle: 'climber', reef: 'finner' };
const LOCAL_PLANT = { grass: 'herb', forest: 'fern', desert: 'thornbush', water: 'reed', snow: 'snowcap', swamp: 'rush', jungle: 'vine', reef: 'weed' };
const LOCAL_ADJ = ['spotted', 'little', 'long-tailed', 'striped', 'big-eyed', 'quick', 'shy', 'noisy', 'round', 'crested', 'whiskered', 'slow'];
// The local name in the player's language, built from words (Spanish: noun,
// colour, adjective, all masculine so they agree; Chinese: no plural).
const LOCAL_ES = {
  red: ['rojo', 'rojos'], orange: ['naranja', 'naranjas'], yellow: ['amarillo', 'amarillos'], green: ['verde', 'verdes'], teal: ['turquesa', 'turquesas'],
  blue: ['azul', 'azules'], violet: ['violeta', 'violetas'], pink: ['rosado', 'rosados'],
  spotted: ['moteado', 'moteados'], little: ['pequeño', 'pequeños'], 'long-tailed': ['de cola larga', 'de cola larga'], striped: ['rayado', 'rayados'],
  'big-eyed': ['ojón', 'ojones'], quick: ['veloz', 'veloces'], shy: ['tímido', 'tímidos'], noisy: ['ruidoso', 'ruidosos'], round: ['redondo', 'redondos'],
  crested: ['crestado', 'crestados'], whiskered: ['bigotudo', 'bigotudos'], slow: ['lento', 'lentos'],
  hopper: ['saltón', 'saltones'], creeper: ['trepador', 'trepadores'], scuttler: ['corredor', 'corredores'], swimmer: ['nadador', 'nadadores'],
  snowrunner: ['correnieves', 'correnieves'], wader: ['vadeador', 'vadeadores'], climber: ['escalador', 'escaladores'], finner: ['aletudo', 'aletudos'],
  herb: ['pasto', 'pastos'], fern: ['helecho', 'helechos'], thornbush: ['espino', 'espinos'], reed: ['junco', 'juncos'], snowcap: ['nevadillo', 'nevadillos'],
  rush: ['carrizo', 'carrizos'], vine: ['bejuco', 'bejucos'], weed: ['sargazo', 'sargazos'], critter: ['bicho', 'bichos'],
};
const LOCAL_ZH = {
  red: '红', orange: '橙', yellow: '黄', green: '绿', teal: '青', blue: '蓝', violet: '紫', pink: '粉',
  spotted: '斑点', little: '小', 'long-tailed': '长尾', striped: '条纹', 'big-eyed': '大眼', quick: '快腿', shy: '怯生', noisy: '吵闹', round: '圆',
  crested: '冠羽', whiskered: '长须', slow: '慢',
  hopper: '跳虫', creeper: '爬虫', scuttler: '窜虫', swimmer: '游鱼', snowrunner: '雪奔兽', wader: '涉水兽', climber: '攀爬兽', finner: '鳍鱼',
  herb: '草', fern: '蕨', thornbush: '刺灌', reed: '苇', snowcap: '雪帽草', rush: '灯心草', vine: '藤', weed: '海草', critter: '小兽',
};
// plural: 'spotted green hoppers' (the English sentences that need it ask).
export function localName(sp, plural = false) {
  if (sp.human || sp.automaton) return sp.name;
  const hue = ((sp.genome?.hue ?? 0) % 360 + 360) % 360;
  const colour = HUE_WORDS.find(([h]) => hue < h)[1];
  const noun = (sp.kind === 'plant' ? LOCAL_PLANT : LOCAL_ANIMAL)[sp.habitat] || (sp.kind === 'plant' ? 'herb' : 'critter');
  const adj = LOCAL_ADJ[hash32(sp.seed, sp.family, sp.tier, 777) % LOCAL_ADJ.length];
  const L = lang(), n = plural ? 1 : 0;
  if (L === 'es') return `${LOCAL_ES[noun][n]} ${LOCAL_ES[colour][n]} ${LOCAL_ES[adj][n]}`;
  if (L === 'zh') return `${LOCAL_ZH[adj]}${LOCAL_ZH[colour]}${LOCAL_ZH[noun]}`;
  return `${adj} ${colour} ${noun}${plural ? 's' : ''}`;
}

export function speciesById(seed, id) {
  const [family, tier] = id.split('.').map(Number);
  return getSpecies(seed, family, tier);
}

// ---------------------------------------------------------------- habitats
//
// Every animal family lives in one habitat. Each discipline has families in
// every habitat, so every biome hosts Biology, Math, Physics and Chemistry
// species. Encounters happen on the habitat's own tile.
export const HABITATS = {
  grass: { name: 'tall grass', where: 'tall grass in meadows and highlands', bg: '#eef3dc', ground: '#c8dca0' },
  forest: { name: 'forest undergrowth', where: 'the ferns of the forests', bg: '#e2eedc', ground: '#8fbf7a' },
  desert: { name: 'desert scrub', where: 'dry scrub in the deserts', bg: '#f8eed4', ground: '#e2c98c' },
  water: { name: 'open water', where: 'lakes and seas (swim!)', bg: '#e0f0fa', ground: '#8cc0ec' },
};
// v3 habitats: snowfields, swamp reeds, jungle undergrowth and the reefs under the sea
Object.assign(HABITATS, {
  snow: { name: 'snowy brush', where: 'the snowy brush of the tundra', bg: '#eef4f8', ground: '#d4e2ea' },
  swamp: { name: 'swamp reeds', where: 'the reeds of the swamps', bg: '#eaeadc', ground: '#a89a68' },
  jungle: { name: 'jungle undergrowth', where: 'the undergrowth of hot jungles', bg: '#e0f0d8', ground: '#6aaa5a' },
  reef: { name: 'kelp and reefs', where: 'the kelp forests under the sea (snorkel!)', bg: '#d8ecf4', ground: '#7ab8c8' },
});
export const HAB_LIST = ['grass', 'forest', 'desert', 'water'];
export const HAB_ALL = ['grass', 'forest', 'desert', 'water', 'snow', 'swamp', 'jungle', 'reef'];
// When a place has no family of a discipline for its habitat, the nearest kin habitat stands in.
const HAB_FALLBACK = { snow: 'grass', swamp: 'water', jungle: 'forest', reef: 'water', grass: 'forest', forest: 'grass', desert: 'grass', water: 'grass' };

export function familyHabitat(seed, family) {
  if (family >= BRANCH_BASE) return BRANCHES[branchIndex(family)]?.habitat || null;
  if (family >= PLANT_BASE) return null;
  const kind = Math.floor(family / FAUNA_STRIDE), k = Math.floor((family % FAUNA_STRIDE) / DISCIPLINES.length);
  if (kind === 0) {
    if (k < 6) return HAB_LIST[(k + ((seed >>> 0) % 4)) % 4]; // the original home families
    return k === 6 ? 'reef' : 'swamp';
  }
  return HAB_ALL[(k + hash32(seed, kind, 6161)) % HAB_ALL.length];
}

// The species of each discipline living in a habitat around (x, y): one per
// discipline, chosen per region (so a patch has a handful of species, not dozens).
export function regionSpecies(seed, x, y, habitat, origin) {
  const tier = Math.floor(Math.hypot(x - origin.x, y - origin.y) / TIER_DISTANCE);
  const rx = Math.floor(x / 64), ry = Math.floor(y / 64);
  const kind = continentAt(seed, x, y).kind;
  return DISCIPLINES.map((d, di) => {
    let fams = [], h = habitat;
    for (let guard = 0; !fams.length && guard < 4; guard++, h = HAB_FALLBACK[h] || 'grass') {
      for (let k = 0; k < FAMILIES_PER_DISC; k++) { const f = kind * FAUNA_STRIDE + di + DISCIPLINES.length * k; if (familyHabitat(seed, f) === h) fams.push(f); }
    }
    if (!fams.length) fams = [kind * FAUNA_STRIDE + di];
    return getSpecies(seed, fams[hash32(seed, rx, ry, di, HAB_ALL.indexOf(habitat), 71) % fams.length], tier);
  });
}

// The region's most common species in that habitat (the others are rarer).
export function dominantIndex(seed, x, y, habitat) {
  return hash32(seed, Math.floor(x / 64), Math.floor(y / 64), HAB_ALL.indexOf(habitat), 72) % DISCIPLINES.length;
}

const BIOME_DISC = {
  meadow: ['Biology', 'Math', 'Biology', 'Physics'],
  forest: ['Biology', 'Chemistry', 'Biology', 'Math'],
  shore: ['Physics', 'Chemistry', 'Biology'],
  highland: ['Math', 'Physics', 'Chemistry', 'Physics'],
  desert: ['Chemistry', 'Physics', 'Math', 'Biology'],
};

export const TIER_DISTANCE = 140; // tiles from the origin per evolutionary step

// Which species lives here? Depends on biome, region (each region hosts a few
// families) and distance from the origin (which sets the lineage tier).
export function wildSpecies(seed, x, y, habitat, origin, r, rare = 0, weight = null) {
  if (!HABITATS[habitat]) habitat = 'grass';
  const list = regionSpecies(seed, x, y, habitat, origin);
  const dom = dominantIndex(seed, x, y, habitat);
  if (weight) {
    // encounters (v4): the region's mix (dominant 40%) times how well each
    // species fits the player's flow zone (ecd/flow.js flowWeight)
    const rareNow = rare && r.next() < rare;
    const w = list.map((sp, i) => (i === dom ? (rareNow ? 0 : 0.4) : 0.6 / Math.max(1, list.length - 1)) * weight(sp));
    let t = r.next() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { t -= w[i]; if (t <= 0 && w[i] > 0) return list[i]; }
    return list[list.length - 1];
  }
  if (rare && r.next() < rare) { const others = list.filter((_, i) => i !== dom); return others[r.int(0, others.length - 1)]; }
  // the region's dominant species turns up 40% of the time; the rest share
  // the other 60% equally (each discipline averages 25% across regions)
  if (r.next() < 0.4) return list[dom];
  const others = list.filter((_, i) => i !== dom);
  return others[r.int(0, others.length - 1)];
}

// FOCUS: species you chose in the journal. When some are set, only they
// appear in encounters. Returns a focus species living here, or null when
// none of them lives in this habitat and region (no encounter then).
export function focusedSpecies(seed, x, y, habitat, origin, r, focus) {
  if (!HABITATS[habitat]) habitat = 'grass';
  const here = regionSpecies(seed, x, y, habitat, origin).filter((sp) => focus.includes(sp.id));
  return here.length ? here[r.int(0, here.length - 1)] : null;
}

// ---------------------------------------------------------------- career

export const DEGREES = [
  { name: 'Novice', at: 0 },
  { name: 'B.Sc.', at: 60 },
  { name: 'M.Sc.', at: 200 },
  { name: 'Ph.D.', at: 500 },
  { name: 'Professor', at: 1200 },
  { name: 'Laureate', at: 3000 },
];

export function degreeIndex(points) {
  let i = 0;
  while (i + 1 < DEGREES.length && points >= DEGREES[i + 1].at) i++;
  return i;
}
