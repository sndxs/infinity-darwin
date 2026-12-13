// Remnants: things creatures leave behind (feathers, horns, droppings...).
// They turn up by chance at the end of an encounter: the player does nothing
// special to get them. Most carry DNA (a free sample); droppings also reveal
// something the creature ate (a free feeding observation).
import { RNG, hash32 } from './rng.js';
import { BEHAVIOURS, behaviourRecord, ruleOf } from './behaviours.js';

export const REMNANT_CHANCE = 0.22;

export const KINDS = {
  feather: { name: 'feather', dna: true },
  scale: { name: 'shed scale', dna: true },
  horn: { name: 'horn sheath', dna: true },
  fur: { name: 'tuft of fur', dna: true },
  skin: { name: 'moulted skin', dna: true },
  claw: { name: 'shed claw', dna: true },
  egg: { name: 'eggshell fragment', dna: true },
  dropping: { name: 'dropping', dna: true, diet: true },
  crystal: { name: 'crystal shard', dna: true },
  quill: { name: 'spiral quill', dna: true },
  static: { name: 'static-charged hair', dna: true },
  seed: { name: 'seed pod', dna: true },
  pollen: { name: 'pinch of pollen', dna: true },
  leaf: { name: 'fallen leaf', dna: true },
};

const BY_DISC = {
  Biology: ['feather', 'fur', 'egg'],
  Math: ['quill', 'scale', 'egg'],
  Physics: ['static', 'claw', 'feather'],
  Chemistry: ['crystal', 'skin', 'scale'],
};

// Each species leaves 3 kinds of remnant (always including droppings), picked
// from its body: horned species shed horn sheaths, spiny ones quills, etc.
export function remnantKinds(sp) {
  if (sp.kind === 'plant') return ['seed', 'pollen', 'leaf'];
  const r = new RNG(hash32(sp.seed >>> 0, 777));
  const g = sp.genome || {};
  const pool = [...(BY_DISC[sp.disc] || BY_DISC.Biology)];
  if (g.ears >= 3) pool.push('horn', 'horn');
  if (g.back === 2) pool.push('quill');
  if (g.back === 1 || g.pattern >= 3) pool.push('scale');
  if (g.legs >= 4) pool.push('claw');
  const out = ['dropping'];
  while (out.length < 3) {
    const k = r.pick(pool);
    if (!out.includes(k)) out.push(k);
  }
  return out;
}

// Rolls for a remnant. Applies its effects to the save and returns the lines
// to show, or null when nothing was left behind.
export function rollRemnant(st, sp, group, rand = Math.random) {
  if (rand() >= REMNANT_CHANCE) return null;
  const kinds = remnantKinds(sp);
  const kind = kinds[Math.floor(rand() * kinds.length)];
  const K = KINDS[kind];
  const ind = group[Math.floor(rand() * group.length)];
  st.remnants = st.remnants || {};
  (st.remnants[sp.id] = st.remnants[sp.id] || []).push(kind);
  const lines = [sp.kind === 'plant' ? `Before you go, you spot something under the ${sp.name}... a ${K.name}!` : `As it leaves, the ${sp.name} drops something... You found a ${K.name}!`];
  if (K.dna) {
    st.samples = st.samples || [];
    st.samples.push({ sp: sp.id, ind: ind.id, from: kind });
    if (st.samples.length > 60) st.samples.shift();
    lines.push(`It contains DNA: a free sample for the sequencer at a FIELD STATION.`);
  }
  if (K.diet) {
    const entry = st.journal[sp.id] || (st.journal[sp.id] = { seen: 0, documented: false, inds: 0 });
    const rec = behaviourRecord(entry, 'feed');
    const B = BEHAVIOURS.feed, truth = ruleOf(sp, 'feed');
    const r = new RNG(Math.floor(rand() * 2 ** 31));
    for (let i = 0; i < 40; i++) {
      const input = B.randomInput(r, sp, truth);
      if (!B.outcome(truth, input)) continue;
      const o = { i: input, o: true };
      rec.obs.push(o);
      const [l] = B.obsText(sp, { i: input, o: true });
      lines.push(`Inside are remains of ${l}: it ate that! (Added to your feeding notes.)`);
      break;
    }
  }
  return lines;
}
