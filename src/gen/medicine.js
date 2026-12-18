// Medicine: the researcher's own illnesses (statuses), wildlife diseases with
// symptoms to diagnose, and the medical career.
import { ticks, span } from '../clock.js';
import { STATUSES, STATUS_STEPS, DISEASES, MED_RANKS, RECIPES } from './techdata.js';
import { hash32 } from '../rng.js';
import { fx } from './gadgets.js';

export { STATUSES, DISEASES, MED_RANKS };

// ------------------------------------------------------------ the researcher
export const hasStatus = (st, k) => (st.status?.[k] || 0) > ticks(st);
export const activeStatuses = (st) => Object.keys(STATUSES).filter((k) => hasStatus(st, k));

// Tries to make the researcher ill. Returns a line to show, or null.
export function catchStatus(st, kind, chance) {
  if (hasStatus(st, kind) || Math.random() >= chance) return null;
  if (kind === 'fever' && (st.buffs?.vaccine || 0) > ticks(st)) return null; // vaccinated
  const f = fx(st);
  if (f.immune.has(kind)) return null;
  if (Math.random() < f.resist) return null;
  const steps = medRank(st) >= 4 ? STATUS_STEPS / 2 : STATUS_STEPS;
  (st.status ||= {})[kind] = ticks(st) + steps;
  return `You feel unwell: ${STATUSES[kind].name}! (${STATUSES[kind].effect}). It wears off in ${span(steps)}, or cure it with medicine.`;
}

export function cureStatus(st, kind) {
  if (!st.status) return false;
  if (kind === '*') { const had = activeStatuses(st).length > 0; st.status = {}; return had; }
  if (!hasStatus(st, kind)) return false;
  delete st.status[kind];
  return true;
}

// ------------------------------------------------------------ wildlife
const KEYS = Object.keys(DISEASES);

// Some regions have an outbreak of one disease; elsewhere a few individuals
// are sick with anything. Plants only get blight.
export function outbreakAt(seed, x, y) {
  const rx = Math.floor(x / 64), ry = Math.floor(y / 64);
  if (hash32(seed, rx, ry, 4747) % 5) return null;
  return KEYS[hash32(seed, rx, ry, 4748) % KEYS.length];
}

export function rollSickness(seed, where, sp, rand = Math.random) {
  const out = outbreakAt(seed, where.x, where.y);
  const p = out ? 0.4 : 0.07;
  if (rand() >= p) return null;
  if (sp.kind === 'plant') return 'blight';
  return out || KEYS[Math.floor(rand() * KEYS.length)];
}

// Diseases that fit the symptoms seen so far.
export function diagnoses(seen) {
  return KEYS.filter((k) => seen.every((s) => DISEASES[k].symptoms.includes(s)));
}

export const healsDisease = (recipe, disease) => recipe && (recipe.heals === disease || recipe.heals === '*');
export const medicinesHeld = (st) => RECIPES.filter((r) => r.kind === 'medicine' && (st.items?.[r.id] || 0) > 0);

// ------------------------------------------------------------ career
export function medRank(st) {
  const n = st.medicine?.cured || 0;
  let i = 0;
  while (i + 1 < MED_RANKS.length && n >= MED_RANKS[i + 1].at) i++;
  return i;
}
