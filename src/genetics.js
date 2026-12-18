// Fictional genetics. Each family has an ancestral genome; every tier inherits
// its parent's genome with mutations (chromosome fusions and fissions, drifting
// DNA, gained or lost traits). Comparing relatives shows evolution at work.
import { RNG, hash32 } from './rng.js';
import { DISCIPLINES } from './species.js';

export const BASES_4 = ['#d84a4a', '#3d9a4a', '#3d6fd0', '#d8a830'];
export const BASES_6 = [...BASES_4, '#a050c0', '#30b0b0'];
export const CODE_LEN = 48;

const FEATURES = {
  Biology: ['Bioluminescent proteins', 'Photosynthetic skin cells', 'Regrows lost limbs', 'Virgin birth (parthenogenesis)', 'Venom glands', 'Gut symbiont genes'],
  Math: ['Palindromic genome', 'Fractal branching genes', 'Genes repeat at prime spacings', 'Fibonacci-spaced genes', 'Self-correcting DNA code'],
  Physics: ['Magnetite crystals (magnetic sense)', 'Piezoelectric bones', 'Radiation-proof DNA repair', 'Superconducting nerves', 'Infrared-sensing eyes'],
  Chemistry: ['Silicon-based scaffold', 'Mirror-image proteins', 'Ammonia-based blood', 'Crystal-lattice shell', 'Acid-proof membranes'],
};
const GENERAL = ['Jumping genes (transposons)', 'Second mitochondrial genome', 'Borrowed genes from other species'];
const PLOIDY_NAME = { 2: 'diploid', 3: 'triploid', 4: 'tetraploid' };

const cache = new Map();

function base(seed, family) {
  const r = new RNG(hash32(seed, family, 505));
  const disc = DISCIPLINES[family % DISCIPLINES.length];
  const x = r.next();
  const ploidy = x < 0.78 ? 2 : x < 0.88 ? 3 : 4;
  const n = r.int(3, 18);
  const lengths = Array.from({ length: n }, () => r.int(30, 100));
  const bases = r.next() < 0.85 ? 4 : 6;
  const pool = FEATURES[disc].slice();
  const features = [];
  const nf = r.int(1, 2);
  for (let i = 0; i < nf; i++) features.push(pool.splice(r.int(0, pool.length - 1), 1)[0]);
  if (r.next() < 0.15) features.push(r.pick(GENERAL));
  return {
    // cycle 49: real biology only. Every genome is a double helix with a
    // four-letter code (the random draws are kept so worlds stay the same)
    ploidy, lengths, bases: 4,
    helix: (r.next(), 'double'),
    sizeMb: r.int(80, 3000),
    code: Array.from({ length: CODE_LEN }, () => r.int(0, bases - 1) % 4),
    features,
    events: [],
  };
}

function mutate(g, r, disc) {
  const m = { ...g, lengths: g.lengths.slice(), code: g.code.slice(), features: g.features.slice(), events: [] };
  const x = r.next();
  if (x < 0.25 && m.lengths.length > 2) {
    m.lengths.sort((a, b) => b - a);
    const a = m.lengths.pop(), b = m.lengths.pop();
    m.lengths.push(Math.min(140, a + b));
    m.events.push('Chromosome fusion');
  } else if (x < 0.45 && m.lengths.length < 24) {
    m.lengths.sort((a, b) => b - a);
    const big = m.lengths.shift();
    const cut = Math.max(15, Math.round(big * (0.3 + r.next() * 0.3)));
    m.lengths.push(cut, Math.max(15, big - cut));
    m.events.push('Chromosome fission');
  }
  const flips = r.int(3, 6);
  for (let i = 0; i < flips; i++) m.code[r.int(0, CODE_LEN - 1)] = r.int(0, m.bases - 1);
  m.events.push(`${flips} point mutations`);
  m.sizeMb = Math.round(m.sizeMb * (0.9 + r.next() * 0.25));
  if (r.next() < 0.18) {
    const pool = FEATURES[disc].filter((f) => !m.features.includes(f));
    if (pool.length) { const f = r.pick(pool); m.features.push(f); m.events.push(`Gained: ${f}`); }
  } else if (r.next() < 0.08 && m.features.length > 1) {
    const f = m.features.splice(r.int(0, m.features.length - 1), 1)[0];
    m.events.push(`Lost: ${f}`);
  }
  return m;
}

export function geneticsOf(sp) {
  const key = `${sp.seed}:${sp.family}:${sp.tier}`;
  let g = cache.get(key);
  if (g) return g;
  g = sp.tier <= 0
    ? base(sp.seed, sp.family)
    : mutate(geneticsOf({ seed: sp.seed, family: sp.family, tier: sp.tier - 1 }), new RNG(hash32(sp.seed, sp.family, sp.tier, 606)), DISCIPLINES[sp.family % 4]);
  g.lengths.sort((a, b) => b - a);
  cache.set(key, g);
  return g;
}

export const chromosomeCount = (g) => g.lengths.length * g.ploidy;
export const ploidyName = (g) => PLOIDY_NAME[g.ploidy];

// Share of identical positions between two genomes' marker regions.
export function similarity(a, b) {
  let same = 0;
  for (let i = 0; i < CODE_LEN; i++) if (a.code[i] === b.code[i]) same++;
  return Math.round((same / CODE_LEN) * 100);
}

// Individuals differ from the species consensus at a few positions.
export function individualCode(g, indId) {
  const r = new RNG(hash32(indId, 4242));
  const c = g.code.slice();
  const k = r.int(0, 3);
  for (let i = 0; i < k; i++) c[r.int(0, CODE_LEN - 1)] = r.int(0, g.bases - 1);
  return c;
}

// Genetic diversity of a species (revealed after several samples).
export const diversityOf = (sp) => (hash32(sp.seed, sp.family, sp.tier, 707) % 90) / 10 + 0.4;
