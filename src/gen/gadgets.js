// Bio-inspired technology, one tech line per FAMILY (gen/techdata.js holds the
// content). Three levels, each a different item; built items stay active. This
// module also aggregates every active effect (fx), runs machines, and mixes
// essences into special items and medicines.
import { ticks, span, seasonCount } from '../clock.js';
import { speciesById, getSpecies, familyHabitat, DISCIPLINES, PLANT_BASE, HABITATS, isPlantFamily } from '../species.js';
import { ANIMAL_LINES, PLANT_LINES, RECIPES, fxText } from './techdata.js';

export { fxText };
export const MAX_LEVEL = 3;

// ------------------------------------------------------------ lines
export function lineOf(seed, family) {
  if (isPlantFamily(family)) {
    const f = family - PLANT_BASE;
    return PLANT_LINES[DISCIPLINES[f % 4]][Math.floor((f % 16) / 4) % 4];
  }
  const k = Math.floor((family % 32) / 4);
  const h = familyHabitat(seed, family);
  const lines = ANIMAL_LINES[DISCIPLINES[family % 4]];
  // v3 habitats borrow the tech lines of their kin habitat
  const hab = lines[h] ? h : { snow: 'grass', swamp: 'water', jungle: 'forest', reef: 'water' }[h] || 'grass';
  return lines[hab][(k >= 4) !== (h !== hab) ? 1 : 0];
}
export const lineOfSp = (sp) => lineOf(sp.seed, sp.family);
export const techLevel = (st, family) => st.techs?.[family] || 0;
export const familyName = (seed, family) => getSpecies(seed, family, 0).name;

// What each level needs. Everything comes from the same family: parts (from
// any generation), established rules, DNA, and at level 3 parts from two
// different generations (relatives).
export const RECIPE = [null,
  { parts: 2, rules: 1, dna: 0, gens: 1, cost: 25 },
  { parts: 3, rules: 2, dna: 1, gens: 1, cost: 50 },
  { parts: 4, rules: 3, dna: 1, gens: 2, cost: 100 },
];

// Remnants are stored per species id as a list of 'part' / 'essence'.
const count = (list, kind) => (list || []).filter((k) => k === kind).length;

export function familyKnowledge(st, family) {
  let parts = 0, rules = 0, dna = 0;
  const gens = new Set();
  for (const [id, list] of Object.entries(st.remnants || {})) {
    const sp = speciesById(st.seed, id);
    if (sp.family !== family) continue;
    const n = count(list, 'part');
    parts += n;
    if (n) gens.add(sp.tier);
  }
  for (const [id, e] of Object.entries(st.journal || {})) {
    const sp = speciesById(st.seed, id);
    if (sp.family !== family) continue;
    rules += Object.values(e.beh || {}).filter((r) => r.status === 'done').length;
    if (e.dna?.inds?.length) dna = 1;
  }
  return { parts, rules, dna, gens: gens.size };
}

export function missing(st, family) {
  const lv = techLevel(st, family);
  if (lv >= MAX_LEVEL) return ['fully built'];
  const R = RECIPE[lv + 1], k = familyKnowledge(st, family), out = [];
  const part = lineOf(st.seed, family).part;
  if (k.parts < R.parts) out.push(`${R.parts - k.parts} more ${part}${R.parts - k.parts > 1 ? 's' : ''}`);
  if (R.gens > 1 && k.gens < R.gens) out.push(`${part}s from ${R.gens} relatives in the family`);
  if (k.rules < R.rules) out.push(`${R.rules - k.rules} more established rule${R.rules - k.rules > 1 ? 's' : ''} about the family`);
  if (k.dna < R.dna) out.push('DNA of the family sequenced');
  if ((st.money ?? 0) < R.cost) out.push(`${R.cost} cr`);
  return out;
}

// Takes n parts of a family, covering `gens` generations first, then from the
// biggest piles.
function takeParts(st, family, n, gens = 1) {
  const piles = Object.entries(st.remnants || {})
    .map(([id, list]) => ({ id, sp: speciesById(st.seed, id), n: count(list, 'part') }))
    .filter((p) => p.sp.family === family && p.n > 0);
  const used = [];
  const take = (p) => { const l = st.remnants[p.id]; l.splice(l.indexOf('part'), 1); p.n--; used.push(p.sp); if (!l.length) delete st.remnants[p.id]; };
  const tiers = [...new Set(piles.map((p) => p.sp.tier))].slice(0, gens);
  for (const t of tiers) { const p = piles.find((q) => q.sp.tier === t && q.n > 0); if (p && used.length < n) take(p); }
  while (used.length < n) {
    const p = piles.filter((q) => q.n > 0).sort((a, b) => b.n - a.n)[0];
    if (!p) break;
    take(p);
  }
  return used;
}

export function build(st, family) {
  const lv = techLevel(st, family) + 1, R = RECIPE[lv];
  takeParts(st, family, R.parts, R.gens);
  st.money -= R.cost;
  st.techs ||= {};
  st.techs[family] = lv;
  return lineOf(st.seed, family).items[lv - 1];
}

// Families the lab can work on: parts held, rules known, or tech built.
export function workableFamilies(st) {
  const fams = new Set(Object.keys(st.techs || {}).map(Number));
  for (const [id, list] of Object.entries(st.remnants || {})) if (count(list, 'part')) fams.add(speciesById(st.seed, id).family);
  for (const [id, e] of Object.entries(st.journal || {})) if (Object.values(e.beh || {}).some((r) => r.status === 'done')) fams.add(speciesById(st.seed, id).family);
  return [...fams].sort((a, b) => techLevel(st, b) - techLevel(st, a) || a - b);
}

// ------------------------------------------------------------ effects
const either = (a, b) => 1 - (1 - (a || 0)) * (1 - b);

// Everything active right now: built items plus timed field effects.
export function fx(st) {
  const f = { patience: [], strike: 0, extraObs: 0, swabSave: 0, autoDna: 0, remnant: 0, swim: 0, stride: new Set(), attract: {},
    rare: 0, group: 0, freeTest: 0, freeWatch: 0, crateRadar: false, floraRadar: false, forage: 0, income: [], gen: [], sell: 0,
    product: 0, immune: new Set(), resist: 0, examine: 1, vet: 0, lureTime: 1, beacon: false, sense: false, sources: [] };
  for (const [fam, lv] of Object.entries(st.techs || {})) {
    const line = lineOf(st.seed, Number(fam));
    for (let i = 0; i < lv; i++) {
      const it = line.items[i];
      add(f, it.fx);
      f.sources.push(it.name);
    }
  }
  const steps = st.steps || 0;
  if ((st.buffs?.flare || 0) > ticks(st)) { f.crateRadar = true; f.floraRadar = true; }
  return f;
}

function add(f, x) {
  for (const [k, v] of Object.entries(x)) {
    if (k === 'patience') f.patience.push(v);
    else if (['strike', 'extraObs', 'freeTest', 'freeWatch', 'remnant', 'sell', 'product'].includes(k)) f[k] += v;
    else if (['swabSave', 'autoDna', 'rare', 'group', 'forage', 'resist', 'vet'].includes(k)) f[k] = either(f[k], v);
    else if (k === 'swim' || k === 'examine' || k === 'lureTime') f[k] = Math.max(f[k], v);
    else if (k === 'stride') v.forEach((h) => f.stride.add(h));
    else if (k === 'attract') f.attract[v.hab] = (f.attract[v.hab] || 1) * v.x;
    else if (k === 'immune') f.immune.add(v);
    else if (k === 'income') f.income.push(v);
    else if (k === 'gen') f.gen.push(...[].concat(v));
    else f[k] = true;
  }
}

// Patience bonus with a species in a habitat.
export function patienceBonus(f, sp, habitat) {
  let n = 0;
  for (const p of f.patience) if (p.scope === 'all' || (p.scope === 'hab' && p.hab === habitat)) n += p.n;
  return n;
}

// Called every step: income and item generators.
export function stepTech(st) {
  const f = fx(st), steps = st.steps || 0, out = [];
  for (const inc of f.income) if (steps % inc.every === 0) { st.money = (st.money ?? 0) + inc.cr; out.push(`+${inc.cr} cr royalty`); }
  for (const g of f.gen) if (steps % g.every === 0) { st.bag[g.item] = (st.bag[g.item] || 0) + 1; out.push(`+1 ${g.item}`); }
  return out;
}

// ------------------------------------------------------------ machines
export const productValue = (sp, lv, f) => Math.round((10 + 8 * lv + 5 * sp.tier) * (1 + (f?.product || 0)));
export const productName = (sp) => `${sp.name} ${lineOfSp(sp).product}`;

export function runMachine(st, family) {
  const lv = techLevel(st, family);
  if (!lv) return null;
  const [sp] = takeParts(st, family, 1);
  if (!sp) return null;
  const item = { sp: sp.id, value: productValue(sp, lv, fx(st)) };
  (st.products ||= []).push(item);
  return item;
}

// Each market wants one family's products this season and pays 1.5x.
export function marketDemand(st, town) {
  const fams = Object.keys(st.techs || {}).map(Number);
  if (!fams.length) return null;
  let h = seasonCount(st) * 31;
  for (const ch of town?.name || '') h = (h * 33 + ch.charCodeAt(0)) >>> 0;
  return fams[h % fams.length];
}
export function salePrice(st, item, demand) {
  const sp = speciesById(st.seed, item.sp);
  return Math.round(item.value * (sp.family === demand ? 1.5 : 1) * (1 + fx(st).sell));
}

// ------------------------------------------------------------ essences & mixing
export const essenceOf = (sp) => lineOfSp(sp).essence;
// You know an essence's properties once you established a rule about its
// family or used it in a mixture before.
export function essenceKnown(st, family) {
  if (st.knownEss?.[family]) return true;
  return familyKnowledge(st, family).rules > 0;
}

export function essencePiles(st) {
  return Object.entries(st.remnants || {})
    .map(([id, list]) => ({ id, sp: speciesById(st.seed, id), n: count(list, 'essence') }))
    .filter((p) => p.n > 0);
}

// Which recipes a set of essences (from different families) can form.
export function mixResult(sps) {
  const tags = new Set(sps.flatMap((sp) => essenceOf(sp).tags));
  return RECIPES.filter((r) => r.tags && r.tags.every((t) => tags.has(t)))
    .sort((a, b) => b.tags.length - a.tags.length || RECIPES.indexOf(a) - RECIPES.indexOf(b))
    .slice(0, 2);
}

export function mix(st, ids) {
  const sps = ids.map((id) => speciesById(st.seed, id));
  for (const id of ids) { const l = st.remnants[id]; l.splice(l.indexOf('essence'), 1); if (!l.length) delete st.remnants[id]; }
  st.knownEss ||= {};
  sps.forEach((sp) => { st.knownEss[sp.family] = 1; });
  const made = mixResult(sps);
  st.items ||= {};
  st.recipes ||= {};
  for (const r of made) { st.items[r.id] = (st.items[r.id] || 0) + 1; st.recipes[r.id] = 1; }
  return made;
}

export const recipeById = (id) => RECIPES.find((r) => r.id === id);

// ------------------------------------------------------------ lures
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
  const steps = LURE_STEPS * fx(st).lureTime;
  st.lure = { sp: sp.id, until: ticks(st) + steps };
  return `Lure for ${sp.name} ready. It works in ${HABITATS[sp.habitat].where} for the next ${span(steps)}: it only draws them closer where they already live, never out of their home.`;
}
