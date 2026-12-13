// Bio-inspired technology, one per species. At a BIOTECH LAB the player turns
// what they know about a species (its established rules, its sequenced DNA)
// and what it left behind (remnants) into that species' own instrument, in
// three levels. An instrument also works as a MACHINE: it turns more remnants
// of its species into products the markets buy.
//
// Each discipline's instruments share an effect (Biology brushes save swabs,
// Math scanners rule out ideas, Physics fins help you swim, Chemistry
// diffusers calm specimens). The effect's strength is your best instrument of
// that discipline; on top, every instrument calms its own species.
import { speciesById, getSpecies, HABITATS } from '../species.js';
import { speciesBehaviours } from '../behaviours.js';
import { KINDS, remnantKinds } from '../remnants.js';

export const GADGETS = {
  brush: { disc: 'Biology', device: 'BRUSH', idea: 'a soft brush that grabs cells without a swab',
    levels: ['35% chance a sample costs no swab', '65% chance a sample costs no swab', 'samples never cost swabs'] },
  scanner: { disc: 'Math', device: 'SCANNER', idea: 'a scanner that reads body patterns and rules out wrong ideas',
    levels: ['rules out 1 wrong hypothesis per encounter', 'rules out 2 wrong hypotheses', 'rules out 3 wrong hypotheses'] },
  fins: { disc: 'Physics', device: 'FINS', idea: 'fins shaped like its limbs, cutting drag in the water',
    levels: ['swim at walking speed', 'meet water species more often', 'sprint while swimming'] },
  lamp: { disc: 'Chemistry', device: 'DIFFUSER', idea: 'a diffuser releasing a calming scent copied from its chemistry',
    levels: ['+1 patience in every encounter', '+2 patience', '+3 patience'] },
};
export const GADGET_KEYS = Object.keys(GADGETS);
export const keyOfDisc = (disc) => GADGET_KEYS.find((k) => GADGETS[k].disc === disc);

// What products each kind of remnant becomes in a machine.
export const PRODUCTS = {
  feather: 'down insulation', scale: 'armour tiles', horn: 'keratin combs', fur: 'felt', skin: 'bio-film',
  claw: 'grip hooks', egg: 'calcium powder', dropping: 'fertiliser', crystal: 'pigment', quill: 'needle set',
  static: 'static filter', seed: 'seed oil', pollen: 'pollen tonic', leaf: 'leaf dye',
};

export const MAX_LEVEL = 3;
export const techLevel = (st, spId) => st.tech?.[spId] || 0;
export const techName = (sp) => `${sp.name.toUpperCase()} ${GADGETS[keyOfDisc(sp.disc)].device}`;

// Strength of a discipline's shared effect: your best instrument of that discipline.
export function gadgetLevel(st, key) {
  const disc = GADGETS[key].disc;
  let best = 0;
  for (const [id, lv] of Object.entries(st.tech || {})) if (speciesById(st.seed, id).disc === disc) best = Math.max(best, lv);
  return Math.min(MAX_LEVEL, best);
}

// What level L (1..3) of a species' instrument needs. Everything is about
// THAT species: its remnants, its rules, its DNA, and at level 3 a remnant
// from a relative (same family, another generation).
export function recipe(sp, L) {
  const all = speciesBehaviours(sp).length;
  return [
    null,
    { parts: 2, rules: 1, dna: 0, kin: 0, cost: 20 },
    { parts: 3, rules: Math.min(2, all), dna: 1, kin: 0, cost: 40 },
    { parts: 4, rules: all, dna: 1, kin: 1, cost: 80 },
  ][L];
}

export function speciesKnowledge(st, sp) {
  const e = st.journal?.[sp.id] || {};
  const parts = (st.remnants?.[sp.id] || []).length;
  const rules = Object.values(e.beh || {}).filter((r) => r.status === 'done').length;
  const dna = e.dna?.inds?.length ? 1 : 0;
  let kin = 0;
  for (const id of Object.keys(st.remnants || {})) {
    const o = speciesById(st.seed, id);
    if (o.family === sp.family && o.tier !== sp.tier && st.remnants[id].length) { kin = 1; break; }
  }
  return { parts, rules, dna, kin };
}

// The missing things for the next level ([] = ready).
export function missing(st, sp) {
  const lv = techLevel(st, sp.id);
  if (lv >= MAX_LEVEL) return ['fully upgraded'];
  const R = recipe(sp, lv + 1), k = speciesKnowledge(st, sp), out = [];
  if (k.parts < R.parts) out.push(`${R.parts - k.parts} more ${sp.name} remnant${R.parts - k.parts > 1 ? 's' : ''}`);
  if (k.rules < R.rules) out.push(`${R.rules - k.rules} more established rule${R.rules - k.rules > 1 ? 's' : ''} about it`);
  if (k.dna < R.dna) out.push('its DNA sequenced');
  if (k.kin < R.kin) out.push('a remnant from a relative (same family, other generation)');
  if ((st.money ?? 0) < R.cost) out.push(`${R.cost} cr`);
  return out;
}

// Builds the next level. Uses up the species' remnants, duplicates first.
export function build(st, sp) {
  const lv = techLevel(st, sp.id) + 1, R = recipe(sp, lv);
  const used = takeParts(st, sp.id, R.parts);
  st.money -= R.cost;
  st.tech ||= {};
  st.tech[sp.id] = lv;
  return used;
}

function takeParts(st, id, n) {
  const list = st.remnants[id];
  const used = [];
  for (let k = 0; k < n && list.length; k++) {
    const counts = {};
    list.forEach((x) => { counts[x] = (counts[x] || 0) + 1; });
    const kind = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
    list.splice(list.indexOf(kind), 1);
    used.push(kind);
  }
  if (!list.length) delete st.remnants[id];
  return used;
}

// ------------------------------------------------------------ machines
// An instrument doubles as a machine: one remnant in, one product out. Better
// instruments and more evolved species make more valuable products.
export const productValue = (sp, lv) => 10 + 8 * lv + 5 * sp.tier;
export const productName = (sp, kind) => `${sp.name} ${PRODUCTS[kind] || 'extract'}`;

export function runMachine(st, sp) {
  const lv = techLevel(st, sp.id);
  if (!lv || !(st.remnants?.[sp.id] || []).length) return null;
  const [kind] = takeParts(st, sp.id, 1);
  const item = { sp: sp.id, kind, value: productValue(sp, lv) };
  (st.products ||= []).push(item);
  return item;
}

// Each market wants one kind of product this season and pays 1.5x for it.
export function marketDemand(town, steps) {
  const kinds = Object.keys(PRODUCTS);
  let h = Math.floor((steps || 0) / 500) * 31;
  for (const ch of town?.name || '') h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return kinds[h % kinds.length];
}
export const salePrice = (item, demand) => Math.round(item.value * (item.kind === demand ? 1.5 : 1));

// Species the lab can work on: anything you have remnants of or rules about.
export function workableSpecies(st) {
  const ids = new Set([...Object.keys(st.remnants || {}), ...Object.keys(st.tech || {})]);
  for (const [id, e] of Object.entries(st.journal || {})) if (Object.values(e.beh || {}).some((r) => r.status === 'done')) ids.add(id);
  return [...ids].map((id) => speciesById(st.seed, id)).sort((a, b) => techLevel(st, b.id) - techLevel(st, a.id) || a.name.localeCompare(b.name));
}

// ------------------------------------------------------------ scent lures
// A lure is mixed from bait and what you know a species eats: it only works
// if your FEEDING rule is established, and only in that species' habitat.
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

// For the atlas: a species' instrument described in full.
export function techSheet(sp) {
  const G = GADGETS[keyOfDisc(sp.disc)];
  return {
    name: techName(sp),
    idea: G.idea,
    parts: remnantKinds(sp).map((k) => KINDS[k].name),
    products: remnantKinds(sp).map((k) => productName(sp, k)),
    levels: [1, 2, 3].map((L) => ({ L, effect: G.levels[L - 1], need: recipe(sp, L), value: productValue(sp, L) })),
  };
}

export { getSpecies };
