// Bio-inspired technology. At a BIOTECH LAB the player turns what they learned
// about species (established rules, sequenced DNA) and what species left
// behind (remnants: feathers, scales, crystal shards...) into instruments.
// Each discipline inspires one gadget, upgraded in three levels: more parts,
// rarer parts (from evolved lineages) and deeper science (DNA) are needed.
import { speciesById, DISCIPLINES, HABITATS } from '../species.js';

export const GADGETS = {
  brush: {
    disc: 'Biology', name: 'DNA BRUSH',
    idea: 'A soft brush coated with the cell-grabbing proteins you found in Biology species.',
    levels: ['35% chance a sample costs no swab', '65% chance a sample costs no swab', 'samples never cost swabs'],
  },
  scanner: {
    disc: 'Math', name: 'PATTERN SCANNER',
    idea: 'Reads body patterns the way Math species count: it rules out wrong ideas before you start.',
    levels: ['rules out 1 wrong hypothesis per encounter', 'rules out 2 wrong hypotheses', 'rules out 3 wrong hypotheses'],
  },
  fins: {
    disc: 'Physics', name: 'HYDRO FINS',
    idea: 'Fins shaped like the limbs of Physics species: they cut drag in the water.',
    levels: ['swim at walking speed', 'meet water species more often', 'sprint while swimming'],
  },
  lamp: {
    disc: 'Chemistry', name: 'CALM DIFFUSER',
    idea: 'Releases a calming scent copied from Chemistry species pheromones.',
    levels: ['+1 patience in every encounter', '+2 patience', '+3 patience'],
  },
};
export const GADGET_KEYS = Object.keys(GADGETS);

// What each level needs: parts of that discipline, how many must come from
// different species, a rare part (an evolved lineage, gen 1+), established
// rules (papers) on species of that discipline, sequenced DNA, and credits.
export const RECIPE = [
  { parts: 2, species: 1, rare: 0, rules: 1, dna: 0, cost: 20 },
  { parts: 3, species: 2, rare: 0, rules: 2, dna: 1, cost: 40 },
  { parts: 4, species: 3, rare: 1, rules: 4, dna: 2, cost: 80 },
];

export const gadgetLevel = (st, key) => st.gadgets?.[key] || 0;

// Everything the player holds or knows about a discipline.
export function discKnowledge(st, disc) {
  const parts = [];
  for (const [id, list] of Object.entries(st.remnants || {})) {
    const sp = speciesById(st.seed, id);
    if (sp.disc !== disc) continue;
    list.forEach((kind, i) => parts.push({ id, i, kind, tier: sp.tier, name: sp.name }));
  }
  let rules = 0, dna = 0;
  for (const [id, e] of Object.entries(st.journal || {})) {
    const sp = speciesById(st.seed, id);
    if (sp.disc !== disc) continue;
    rules += Object.values(e.beh || {}).filter((r) => r.status === 'done').length;
    if (e.dna?.inds?.length && e.dna.sequenced !== false) dna++;
  }
  return { parts, rules, dna };
}

// Can the next level be built? Returns the list of missing things (empty = ok).
export function missing(st, key) {
  const lv = gadgetLevel(st, key);
  if (lv >= RECIPE.length) return ['fully upgraded'];
  const R = RECIPE[lv], k = discKnowledge(st, GADGETS[key].disc), out = [];
  const disc = GADGETS[key].disc;
  if (k.parts.length < R.parts) out.push(`${R.parts - k.parts.length} more ${disc} remnant${R.parts - k.parts.length > 1 ? 's' : ''}`);
  const sp = new Set(k.parts.map((p) => p.id)).size;
  if (sp < R.species) out.push(`remnants from ${R.species} different species`);
  if (R.rare && !k.parts.some((p) => p.tier >= 1)) out.push('a rare remnant (evolved lineage, gen 1+)');
  if (k.rules < R.rules) out.push(`${R.rules - k.rules} more established ${disc} rule${R.rules - k.rules > 1 ? 's' : ''}`);
  if (k.dna < R.dna) out.push(`${R.dna} sequenced ${disc} species`);
  if ((st.money ?? 0) < R.cost) out.push(`${R.cost} cr`);
  return out;
}

// Builds the next level: uses up the parts (duplicates first, then the rare one).
export function build(st, key) {
  const lv = gadgetLevel(st, key);
  const R = RECIPE[lv], k = discKnowledge(st, GADGETS[key].disc);
  const counts = {};
  k.parts.forEach((p) => { counts[p.id + p.kind] = (counts[p.id + p.kind] || 0) + 1; });
  const order = [...k.parts].sort((a, b) => (counts[b.id + b.kind] - counts[a.id + a.kind]) || (a.tier - b.tier));
  const use = [];
  if (R.rare) use.push(order.find((p) => p.tier >= 1));
  // make sure the species requirement holds: one part from each of R.species species first
  for (const p of order) if (use.length < R.species && !use.some((u) => u.id === p.id)) use.push(p);
  for (const p of order) if (use.length < R.parts && !use.includes(p)) use.push(p);
  const byId = {};
  for (const p of use) (byId[p.id] ||= []).push(p.i);
  for (const [id, idx] of Object.entries(byId)) {
    st.remnants[id] = st.remnants[id].filter((_, i) => !idx.includes(i));
    if (!st.remnants[id].length) delete st.remnants[id];
  }
  st.money -= R.cost;
  st.gadgets ||= {};
  st.gadgets[key] = lv + 1;
  return use;
}

// ------------------------------------------------------------ scent lures
// A lure is mixed from bait and what you know a species eats: it only works if
// your FEEDING rule is established, and only in that species' habitat.
export const LURE_COST = 10;
export const LURE_STEPS = 160;

export function lureCandidates(st) {
  const out = [];
  for (const [id, e] of Object.entries(st.journal || {})) {
    const sp = speciesById(st.seed, id);
    if (sp.kind === 'plant' || !sp.habitat) continue;
    if (e.beh?.feed?.status === 'done') out.push(sp);
  }
  return out;
}

export function makeLure(st, sp) {
  st.bag.bait--;
  st.money -= LURE_COST;
  st.lure = { sp: sp.id, until: (st.steps || 0) + LURE_STEPS };
  return `Lure for ${sp.name} ready. It works in ${HABITATS[sp.habitat].where} for the next ${LURE_STEPS} steps.`;
}

export { DISCIPLINES };
