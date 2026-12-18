// Farms and reserves: what complete knowledge of a species is good for.
//
// Once every behaviour of a species is published you know what it eats, how
// it courts, where it settles... enough to keep it alive. Some species can be
// FARMED (plants as a GARDEN): they breed in your care and give their PART and
// ESSENCE regularly while you travel. Breeding needs the genome too, so a farm
// also asks for sequenced DNA. Other species are WILD ONLY, like most animals
// Darwin wrote about: few have the temperament for domestication. Those can
// only be protected in a RESERVE: rangers collect what they shed (and a
// conservation trust pays a small stipend), slower than a farm.
import { localSeason, isMigrant } from '../clock.js';
import { continentAt } from './geo.js';
import { hash32 } from '../rng.js';
import { speciesById, branchOf } from '../species.js';
import { harvest, yieldsOf, MATS } from './materials.js';
import { speciesBehaviours } from '../behaviours.js';
import { lineOfSp } from './gadgets.js';
import { remnantName } from '../remnants.js';

export const MAX_FARMS = 3;
export const MAX_RESERVES = 3;
export const FARM_COST = 40;
export const FARM_EVERY = 90;
export const RESERVE_EVERY = 150;
export const STIPEND = 6;
export const FARM_SICK = 0.06; // chance a farm falls ill at each harvest

const WILD_REASONS = [
  'It needs a huge territory to find enough food.',
  'It stops breeding when it is kept in an enclosure.',
  'It panics behind fences and stops eating.',
  'It is too shy: it hides and stops feeding when people are near.',
  'It depends on a web of other species that a farm cannot copy.',
];
const TAME_REASONS = [
  'It is calm, eats what you can grow, and breeds readily in your care, like Darwin\'s pigeons.',
  'It tolerates people and raises its young anywhere it feels safe.',
  'It lives in big, easy-going groups that settle in a pen without trouble.',
];

// Can this species be farmed, and why (not)?
export function farmability(sp) {
  if (sp.kind === 'plant') return { farm: true, reason: 'Plants grow from seeds: you can keep them in a GARDEN. A few seeds from different plants are allowed; the wild plants stay where they are.' };
  const br = branchOf(sp)?.id;
  if (br === 'automata') return { farm: true, reason: 'It is a program: you can keep it running on a computer, a little SERVER FARM.' };
  if (br === 'human') return { farm: false, never: true, reason: 'People are never kept or farmed. What an anthropologist tends is a PARTNERSHIP with a community (at the teahouse): favours, gifts and knowledge, built on trust.' };
  if (br === 'fossil') return { farm: false, reason: 'It is extinct: you can only protect its fossil bed, and the rocks around it.' };
  if (br === 'germ' || br === 'parasite' || br === 'microbe') return { farm: true, reason: 'It can be grown as a CULTURE, sealed in a safe cabinet at the lab.' };
  if (br === 'abyss') return { farm: false, reason: 'It lives under crushing pressure in the dark: it would die at the surface.' };
  const h = hash32(sp.seed, sp.family, sp.tier, 6161);
  if (lineOfSp(sp).venomous) return { farm: false, reason: 'It is venomous: far too dangerous to keep, but it can be protected.' };
  if (isMigrant(sp)) return { farm: false, reason: 'It is a MIGRANT: it leaves with the seasons and cannot be held in one place.' };
  if (h % 3 === 0) return { farm: false, reason: WILD_REASONS[(h >>> 4) % WILD_REASONS.length] };
  return { farm: true, reason: TAME_REASONS[(h >>> 4) % TAME_REASONS.length] };
}

// What you know about a species, as a checklist.
export function stewardKnowledge(st, sp) {
  const e = st.journal?.[sp.id];
  const behs = speciesBehaviours(sp);
  const done = behs.filter((k) => e?.beh?.[k]?.status === 'done').length;
  const dna = !!e?.dna?.inds?.length;
  const f = farmability(sp);
  // digital life has no DNA: its code is all there is to know
  const needDna = f.farm && !sp.automaton && branchOf(sp)?.id !== 'automata';
  const ready = !f.never && done === behs.length && (dna || !needDna);
  return { done, total: behs.length, dna, needDna, ready, ...f };
}

export const stewardOf = (st, spId) => (st.farms || []).find((f) => f.sp === spId);
export const countKind = (st, kind) => (st.farms || []).filter((f) => f.kind === kind).length;
export const kindName = (sp, kind) => (kind === 'reserve' ? 'RESERVE' : sp.kind === 'plant' ? 'GARDEN' : 'FARM');

// Starts a farm or reserve. Returns an error message, or null on success.
export function establish(st, sp) {
  const k = stewardKnowledge(st, sp);
  if (k.never) return k.reason;
  if (!k.ready) return 'You do not know this species well enough yet.';
  if (stewardOf(st, sp.id)) return 'You already look after this species.';
  const kind = k.farm ? 'farm' : 'reserve';
  const max = kind === 'farm' ? MAX_FARMS : MAX_RESERVES;
  if (countKind(st, kind) >= max) return `You can look after at most ${max} ${kind === 'farm' ? 'farms and gardens' : 'reserves'}. RELEASE one first.`;
  if (kind === 'farm') {
    if ((st.money ?? 0) < FARM_COST) return `Setting up a ${kindName(sp, kind).toLowerCase()} costs ${FARM_COST} cr.`;
    st.money -= FARM_COST;
  }
  (st.farms ||= []).push({ sp: sp.id, kind, at: st.steps || 0, n: 0, x: st.player?.x ?? 0, y: st.player?.y ?? 0 });
  return null;
}

export function release(st, spId) {
  st.farms = (st.farms || []).filter((f) => f.sp !== spId);
}

// Farms give part, essence, part, essence...; reserves mostly parts (what
// animals shed: feathers, scales, old shells) and sometimes an essence
// (fossil beds: none, only their minerals).
const RESERVE_CYCLE = ['part', 'essence', 'part', 'part', 'essence'];
export const yieldEvery = (kind) => (kind === 'farm' ? FARM_EVERY : RESERVE_EVERY);

// Called every step. Adds what farms and reserves produced; returns banner bits.
export function stepFarms(st) {
  const out = [];
  const steps = st.steps || 0;
  for (const f of st.farms || []) {
    const t = steps - f.at;
    if (t <= 0 || t % yieldEvery(f.kind)) continue;
    const sp = speciesById(st.seed, f.sp);
    // cycle 46: in the lean season (winter, or the dry season in warm lands)
    // farms and gardens rest, and migrants have left their reserve
    const L = localSeason(st, f.x ?? 0, f.y ?? 0);
    if (L.lean && (f.kind === 'farm' ? branchOf(sp)?.id !== 'automata' && !['germ', 'parasite', 'microbe'].includes(branchOf(sp)?.id) : isMigrant(sp))) {
      out.push(`${sp.name} ${f.kind === 'farm' ? (sp.kind === 'plant' ? 'garden rests' : 'farm rests') : 'reserve is empty (migrants away)'} for the ${L.name.toLowerCase()}`);
      continue;
    }
    // cycle 47: the post carries a harvest anywhere on the farm's continent.
    // Across the sea it waits, and a field station forwards it (collectHeld).
    if (!sameContinent(st, f)) {
      if (f.kind === 'farm' && f.sick) continue;
      f.held = (f.held || 0) + 1;
      out.push(`${sp.name} ${f.kind === 'reserve' ? 'reserve' : sp.kind === 'plant' ? 'garden' : 'farm'}: a parcel waits for you (any FIELD STATION)`);
      continue;
    }
    // v4: farms (not reserves) can fall ill: no harvest until the animal
    // shelter's vet has been (FARM VISIT)
    if (f.kind === 'farm') {
      if (f.sick) { out.push(`${sp.name} ${sp.kind === 'plant' ? 'garden' : 'farm'} is SICK, no harvest (animal shelter: FARM VISIT)`); continue; }
      if (Math.random() < FARM_SICK) {
        f.sick = sp.kind === 'plant' ? 'blight' : ['parasites', 'flu', 'injury'][Math.floor(Math.random() * 3)];
        out.push(`your ${sp.name} ${sp.kind === 'plant' ? 'garden' : 'farm'} fell SICK (animal shelter: FARM VISIT)`);
        continue;
      }
    }
    const kind = f.kind === 'farm' ? (f.n % 2 ? 'essence' : 'part') : RESERVE_CYCLE[f.n % RESERVE_CYCLE.length];
    f.n++;
    // an extinct species sheds nothing: a protected fossil bed gives only its
    // rocks and minerals (and the stipend)
    if (branchOf(sp)?.id !== 'fossil') {
      st.remnants ||= {};
      (st.remnants[sp.id] ||= []).push(kind);
      out.push(`+1 ${remnantName(sp, kind)}`);
    }
    out.push(harvest(st, sp, f.n)); // v4: the materials of its own field
    if (f.kind === 'reserve') { st.money = (st.money ?? 0) + STIPEND; out.push(`+${STIPEND} cr`); }
  }
  return out;
}

const sameContinent = (st, f) => {
  const a = continentAt(st.seed, f.x ?? 0, f.y ?? 0), b = continentAt(st.seed, st.player?.x ?? 0, st.player?.y ?? 0);
  return a.i === b.i && a.j === b.j;
};

// At a field station: parcels from farms on other continents arrive.
export function collectHeld(st) {
  const lines = [];
  for (const f of st.farms || []) {
    if (!f.held) continue;
    const sp = speciesById(st.seed, f.sp), got = [];
    for (let k = 0; k < f.held; k++) {
      const kind = f.kind === 'farm' ? (f.n % 2 ? 'essence' : 'part') : RESERVE_CYCLE[f.n % RESERVE_CYCLE.length];
      f.n++;
      if (branchOf(sp)?.id !== 'fossil') { st.remnants ||= {}; (st.remnants[sp.id] ||= []).push(kind); got.push(remnantName(sp, kind)); }
      got.push(harvest(st, sp, f.n));
      if (f.kind === 'reserve') { st.money = (st.money ?? 0) + STIPEND; got.push(`${STIPEND} cr`); }
    }
    f.held = 0;
    lines.push(`PARCEL from your ${sp.name} ${f.kind === 'reserve' ? 'reserve' : sp.kind === 'plant' ? 'garden' : 'farm'}: ${got.filter(Boolean).join(', ')}.`);
  }
  return lines;
}

// Steps until a farm's next yield.
export const nextYield = (st, f) => {
  const e = yieldEvery(f.kind), t = (st.steps || 0) - f.at;
  return e - (((t % e) + e) % e);
};

// Lines for the field station when a species becomes ready.
export function stewardNews(st, sp) {
  const e = st.journal?.[sp.id];
  if (!e || e.stewardTold || stewardOf(st, sp.id)) return [];
  const k = stewardKnowledge(st, sp);
  if (!k.ready) return [];
  e.stewardTold = true;
  return k.farm
    ? [`You now know the ${sp.name} well enough to keep it. ${k.reason}`, `Open FARMS in the menu to start a ${kindName(sp, 'farm')} (${FARM_COST} cr): it gives its PART and ESSENCE as you travel, and ${yieldsOf(sp).map((id) => MATS[id].name).join(' and ')}.`]
    : [`You know every behaviour of the ${sp.name}, but it cannot be farmed. ${k.reason}`, 'Open FARMS in the menu to protect it in a RESERVE: rangers send you what it sheds, and a trust pays a small stipend.'];
}
