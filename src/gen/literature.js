// Scientific journals written by fictional researchers. Each issue has a few
// papers about real species of this world. Their DATA is always true, but
// their CONCLUSIONS can be wrong, more often when the sample was small, so
// reading critically and replicating matters.
import { RNG, hash32 } from '../rng.js';
import { getSpecies, DISCIPLINES, FAMILIES_PER_DISC, PLANT_BASE, PLANT_FAMILIES_PER_DISC } from '../species.js';
import { behaviourFor, speciesBehaviours, ruleOf, consistent, equivalent } from '../behaviours.js';
import { variantFreq, isVariant, fitOf } from '../noise.js';
import { flowEpoch } from '../ecd/flow.js';

export const JOURNALS = [
  'Annals of Endless Zoology',
  'Journal of Strange Botany',
  'Letters in Xenogenetics',
  'Proceedings of the Infinite Society',
];

const FIRST = ['Amara', 'Lucía', 'Hiroshi', 'Priya', 'Mateus', 'Leila', 'Sven', 'Mei', 'Kwame', 'Aiyana', 'Nikolai', 'Fatima',
  'Diego', 'Ana', 'Rahul', 'Yuki', 'Chen', 'Oluwaseun', 'Ingrid', 'Tomás', 'Aroha', 'Elif', 'Kofi', 'Marisol', 'Dmitri', 'Nadia',
  'Kenji', 'Zainab', 'Rosa', 'Arjun', 'Thandiwe', 'Emil', 'Sakura', 'Ignacio', 'Layla', 'Mattias', 'Ngozi', 'Pablo', 'Soo-ah', 'Wanjiru'];
const LAST = ['Okafor', 'Ramírez', 'Tanaka', 'Raman', 'Silva', 'Haddad', 'Larsen', 'Lin', 'Mensah', 'Begay', 'Petrov', 'Zahra',
  'Quispe', 'Kowalski', 'Gupta', 'Sato', 'Wang', 'Adeyemi', 'Holm', 'Herrera', 'Ngata', 'Demir', 'Boateng', 'Flores', 'Volkov',
  'Karim', 'Mori', 'Bello', 'Castillo', 'Iyer', 'Dlamini', 'Berg', 'Kimura', 'Vargas', 'Nasser', 'Lindqvist', 'Eze', 'Mendoza', 'Park', 'Kamau'];

export function researcherName(r) { return `${r.pick(FIRST)} ${r.pick(LAST)}`; }

// How often a conclusion is right, by sample size.
const P_RIGHT = { 1: 0.35, 2: 0.5, 3: 0.65, 4: 0.8, 8: 0.92, 16: 0.97 };
const SAMPLES = [1, 2, 2, 3, 3, 4, 4, 8, 8, 16];

const TITLE = {
  feed: (sp) => (sp.kind === 'plant' ? `What nourishes ${sp.name}?` : `The diet of ${sp.name}`),
  court: (sp) => `Mate choice in ${sp.name}`,
  hunt: (sp) => (sp.kind === 'plant' ? `How light shapes the growth of ${sp.name}` : `A numerical response in ${sp.name}`),
  habitat: (sp) => (sp.kind === 'plant' ? `When does ${sp.name} bloom?` : `Habitat preference of ${sp.name}`),
  chance: (sp) => `Counting chances with ${sp.name}`,
  cell: (sp) => `The update rule of ${sp.name}`, milk: () => "Milk, ancestry and adult digestion in humans", grow: (sp) => `The limiting resource of ${sp.name}`, chirp: (sp) => `Temperature and song in ${sp.name}`, strata: (sp) => `Dating the beds of ${sp.name}`,
  glow: (sp) => `Bioluminescence in ${sp.name}`, dose: (sp) => `Dosing against ${sp.name}`,
  outbreak: (sp) => `Tracing an outbreak of ${sp.name}`, growth: (sp) => `Growth of ${sp.name}`,
  shift: (sp) => `The pond equilibrium of ${sp.name}`,
  cross: (sp) => `Inheritance of colour in ${sp.name}`,
  circuit: (sp) => `Glow and wiring in ${sp.name}`,
  repeat: (sp) => `The repeat in ${sp.name}'s ${({ Biology: 'song', Physics: 'drumming', Chemistry: 'chains' })[sp.disc] || 'digits'}`,
  balance: (sp) => `How ${sp.name} compares two options`,
  factors: (sp) => `What controls ${sp.name}'s ${({ Physics: 'swing', Chemistry: 'reaction speed', Biology: 'chick growth' })[sp.disc] || 'score'}?`,
};

const issueCache = new Map();

// Issue `vol` of the journals (vol 1, 2, 3...). Later volumes cover species from
// farther away (later generations).
export function getIssue(seed, vol) {
  const key = `${seed}:${vol}:${flowEpoch}`;
  if (issueCache.has(key)) return issueCache.get(key);
  const r = new RNG(hash32(seed, vol, 8080));
  const journal = JOURNALS[(vol - 1) % JOURNALS.length];
  const maxTier = Math.min(4, Math.floor((vol - 1) / 3));
  const papers = [];
  for (let i = 0; i < 3; i++) {
    const plant = journal === 'Journal of Strange Botany' || r.next() < 0.2;
    const di = r.int(0, DISCIPLINES.length - 1);
    const family = plant
      ? PLANT_BASE + di + DISCIPLINES.length * r.int(0, PLANT_FAMILIES_PER_DISC - 1)
      : di + DISCIPLINES.length * r.int(0, FAMILIES_PER_DISC - 1);
    const sp = getSpecies(seed, family, r.int(0, maxTier));
    const key = r.pick(speciesBehaviours(sp));
    const B = behaviourFor(sp, key);
    const truth = ruleOf(sp, key);
    const n = r.pick(SAMPLES);
    // their observations: always real
    const nData = Math.min(6, 2 + n);
    const data = [];
    for (let k = 0; k < nData; k++) { const inp = B.randomInput(r, sp, truth); data.push({ i: inp, o: B.outcome(truth, inp) }); }
    // their conclusion: right, or an over-generalisation that still fits their data
    let claim = truth;
    if (r.next() > P_RIGHT[n]) {
      for (let t = 0; t < 400; t++) {
        const d = B.makeRule(r, sp, Math.max(0, sp.tier + r.int(-1, 1)));
        if (consistent(B, d, data) && !equivalent(B, d, truth)) { claim = d; break; }
      }
    }
    const authors = [researcherName(r)];
    if (r.next() < 0.6) authors.push(researcherName(r));
    papers.push({
      id: `v${vol}p${i}`, vol, journal, sp: sp.id, key, claim, n, data,
      authors, title: TITLE[key](sp), right: equivalent(B, claim, truth),
    });
  }
  const issue = { vol, journal, papers };
  issueCache.set(key, issue);
  return issue;
}

export const citeOf = (p) => `${p.authors[0].split(' ').pop()}${p.authors.length > 1 ? ' et al.' : ''}`;

// ---------------------------------------------------------------- state

export function litState(st) {
  return (st.lit ||= { owned: [1], read: {}, imported: {}, verdict: {}, next: 2 });
}

// Gives you the next unread volume. Returns its number.
export function newIssue(st) {
  const L = litState(st);
  const vol = L.next++;
  L.owned.push(vol);
  return vol;
}

// Papers you own about a species/behaviour that you have not judged yet.
export function openClaims(st, spId, key) {
  const L = litState(st);
  const out = [];
  for (const vol of L.owned) for (const p of getIssue(st.seed, vol).papers) {
    if (p.sp === spId && p.key === key && !L.verdict[p.id]) out.push(p);
  }
  return out;
}

// Called whenever your own notes change: does your data refute a paper, or has
// your published result replicated it? Returns lines to show.
export function judgeClaims(st, sp, key, rec) {
  const L = litState(st);
  const B = behaviourFor(sp, key);
  const own = rec.obs.filter((o) => !o.src);
  const lines = [];
  const v = variantFreq(sp), dna = new Set(st.journal[sp.id]?.dna?.inds || []);
  const known = (o) => (o.ind != null && dna.has(o.ind) ? isVariant(sp, o.ind) : null);
  for (const p of openClaims(st, sp.id, key)) {
    if (v > 0 ? !fitOf(B, p.claim, own, v, known).ok : !consistent(B, p.claim, own)) {
      L.verdict[p.id] = 'refuted';
      lines.push(`Your data contradicts ${citeOf(p)} (${p.journal}, vol ${p.vol}, n=${p.n})! Their conclusion does not hold.`);
    } else if (rec.status === 'done' && equivalent(B, p.claim, ruleOf(sp, key))) {
      L.verdict[p.id] = 'replicated';
      lines.push(`Your published result replicates ${citeOf(p)} (vol ${p.vol}): their conclusion holds.`);
    }
  }
  return lines;
}
