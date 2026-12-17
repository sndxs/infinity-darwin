// Remnants: what creatures and plants leave behind at the end of an encounter.
// Every species has exactly two:
//   PART    - a piece of its body (a digging claw, a fin ray, a petal...) used
//             to build its family's technology and to run its machine;
//   ESSENCE - a substance (musk, venom, nectar...) with two chemical
//             properties, mixed with other species' essences into special
//             items and medicines.
// Both carry DNA: finding one gives a free sample for the sequencer.
import { lineOfSp, fx } from './gen/gadgets.js';

export const REMNANT_CHANCE = 0.3;
export const ESSENCE_SHARE = 0.4;

export const partName = (sp) => lineOfSp(sp).part;
export const essenceName = (sp) => lineOfSp(sp).essence.name;
export const remnantName = (sp, kind) => (kind === 'essence' ? essenceName(sp) : partName(sp));

// Old saves stored many kinds (feather, dropping...): they all become parts.
export function normalizeRemnants(st) {
  for (const [id, list] of Object.entries(st.remnants || {})) {
    st.remnants[id] = list.map((k) => (k === 'essence' ? 'essence' : 'part'));
  }
}

// Rolls for a remnant. Applies it to the save and returns the lines to show,
// or null. `force` = 'part' / 'essence' always drops that kind.
export function rollRemnant(st, sp, group, { force = null, rand = Math.random } = {}) {
  if (sp.family >= 3000 && sp.name === 'Human') return null; // people leave no 'remnants'
  const f = fx(st);
  if (!force && rand() >= REMNANT_CHANCE + f.remnant) return null;
  const kind = force || (rand() < ESSENCE_SHARE ? 'essence' : 'part');
  const ind = group[Math.floor(rand() * group.length)];
  st.remnants ||= {};
  (st.remnants[sp.id] ||= []).push(kind);
  const name = remnantName(sp, kind);
  const lines = [sp.kind === 'plant' ? `Before you go, you collect something from the ${sp.name}... ${kind === 'essence' ? 'some' : 'a'} ${name}!` : `As it leaves, the ${sp.name} leaves something behind... ${kind === 'essence' ? 'some' : 'a'} ${name}!`];
  lines.push(kind === 'part' ? 'A PART: the BIOTECH LAB builds technology from it.' : 'An ESSENCE: mix it with other species\' essences at the BIOTECH LAB.');
  st.samples ||= [];
  st.samples.push({ sp: sp.id, ind: ind.id, from: kind });
  if (st.samples.length > 60) st.samples.shift();
  lines.push('It carries DNA: a free sample for the sequencer at a FIELD STATION.');
  return lines;
}
