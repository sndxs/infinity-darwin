// A PET: a young creature that joins you in a story, follows you around the
// map, and gets into curious situations with the creatures you observe.
// Sometimes its antics are useful: it nudges something toward the creature
// and you get one more real observation, so a pet is also a (cheeky) lab
// assistant. Its bond grows with every creature you watch together.
import { speciesById } from './species.js';
import { behaviourFor } from './behaviours.js';
import { logEvent } from './ecd/model.js';

const NAMES = ['Pip', 'Biscuit', 'Noodle', 'Mochi', 'Pebble', 'Sprout', 'Waffle', 'Fig', 'Tofu', 'Bean', 'Comet', 'Pickle'];

export const petOf = (st) => st.pet || null;

export const petName = (sp, seed = 0) => NAMES[(Math.abs(seed) + sp.name.length) % NAMES.length];

export function adoptPet(st, sp, seed = 0) {
  const name = petName(sp, seed);
  st.pet = { spId: sp.id, name, bond: 0, met: {}, at: st.playTime || 0 };
  logEvent(st, `${name} the young ${sp.name} joins you`);
  return st.pet;
}

// Which creature can become your pet: one from your farms or reserves first
// (you already look after it), otherwise one you have met (the most seen).
export function petCandidate(st) {
  const farmed = (st.farms || []).map((f) => speciesById(st.seed, f.sp)).filter((sp) => sp.kind !== 'plant');
  if (farmed.length) return { sp: farmed[(st.steps || 0) % farmed.length], from: 'farm' };
  const seen = Object.entries(st.journal || {}).filter(([, e]) => e.seen > 0)
    .map(([id, e]) => ({ sp: speciesById(st.seed, id), n: e.seen })).filter((x) => x.sp.kind !== 'plant')
    .sort((a, b) => b.n - a.n);
  return seen.length ? { sp: seen[0].sp, from: 'seen' } : null;
}

export function petSpecies(st) { return st.pet ? speciesById(st.seed, st.pet.spId) : null; }

const BOND = [[0, 'shy'], [5, 'curious'], [15, 'loyal'], [35, 'inseparable']];
export const bondLabel = (pet) => BOND.filter(([n]) => pet.bond >= n).pop()[1];

// Interactions while observing. `enc` is the encounter scene.
// Returns lines to show, and may add a real observation through enc.observe.
export function petMoment(enc, when) {
  const st = enc.game.state, pet = st.pet;
  if (!pet || enc.plant) return [];
  const sp = enc.sp, me = petSpecies(st), n = pet.name, r = enc.r;
  if (when === 'intro') {
    pet.met[sp.id] = (pet.met[sp.id] || 0) + 1;
    if (me.id === sp.id) return [r.pick([
      `${n} squeaks: it has found its own kind! The ${sp.name}s sniff it all over.`,
      `${n} hides behind your leg. Even among its own kind, it is a little shy.`,
    ])];
    if (pet.met[sp.id] === 1) return [r.pick([
      `${n} has never seen a ${sp.name} before. Its eyes go very, very round.`,
      `${n} and the ${sp.name} stare at each other. Neither blinks. ${n} loses.`,
      `${n} puffs itself up to look bigger. The ${sp.name} is not impressed.`,
    ])];
    return r.next() < 0.5 ? [r.pick([
      `${n} remembers the ${sp.name}s and waves a paw. One of them waves back. Probably.`,
      `${n} sits down politely, like you taught it. Well, like it taught itself.`,
    ])] : [];
  }
  // while watching: a curious interaction, sometimes a useful one
  pet.bond++;
  if (pet.bond === 5 || pet.bond === 15 || pet.bond === 35) logEvent(st, `${n} is now ${bondLabel(pet)}`);
  if (r.next() < 0.45) {
    const B = enc.B;
    const input = B.randomInput(r, sp, enc.truth);
    const lines = [`${n} ${r.pick(NUDGE[`${sp.disc}.${enc.key}`] || NUDGE[enc.key] || NUDGE.any).replace(/the creature/g, `the ${sp.name}`)}`, ...enc.observe(input, 'natural')];
    lines.push(`(A real note for your journal. Good ${n}!)`);
    return lines;
  }
  const verb = behaviourFor(sp, enc.key).verb(sp);
  return [r.pick([
    `${n} tries to copy the ${sp.name}, ${verb}. It is not good at it.`,
    `${n} sneezes. The ${sp.name} sneezes back. A greeting? A coincidence? Not enough data.`,
    `${n} brings the ${sp.name} a pebble. The ${sp.name} is unimpressed.`,
    `${n} falls asleep in your notebook bag. You write around it.`,
    `The ${sp.name} chases ${n} in a circle. Then ${n} chases the ${sp.name}. Then both forget why.`,
    `${n} watches the ${sp.name} with you, very seriously. A tiny scientist.`,
  ])];
}

// what the pet does when its antics set up a natural experiment, by behaviour
const NUDGE = {
  any: ['knocks something toward the creature by accident. You note what happens.'],
  court: ['starts showing off. The creature is distracted... and a rival turns up.', 'does a little dance. It is terrible, but it gets things going.'],
  'Biology.feed': ['drops a snack it was hoarding right in front of the creature!', 'rolls a morsel over with its nose, as if offering it.'],
  'Biology.hunt': ['scares up some prey from the grass!', 'chases something out of a bush, straight toward the creature.'],
  'Biology.habitat': ['digs a hole. The weather changes while you both watch.', 'curls up to nap; the temperature shifts as the hours go by.'],
  'Chemistry.feed': ['rolls a shiny crystal over to the creature.', 'licks a salty rock, then pushes it toward the creature.'],
  'Chemistry.hunt': ['tips a little bowl of mixture over. Whoops, a reaction!', 'mixes two puddles with its paws.'],
  'Chemistry.habitat': ['splashes the creature with puddle water.', 'dips its tail in a strange puddle and flicks it at the creature.'],
  'Physics.feed': ['shakes a dewdrop and the light flashes a new colour.', 'moves a leaf; the light on the creature changes.'],
  'Physics.hunt': ['pushes a stone off a ledge. It bounces!', 'drops something from a branch, on purpose this time.'],
  'Physics.habitat': ['knocks a pebble into the water. Splash!', 'drops something into the pond to see what happens.'],
  'Math.feed': ['scatters a pile of seeds. Some get counted, some get eaten.', 'brings a pawful of seeds. How many? Count them!'],
  'Math.hunt': ['knocks over a pile of stones, and the creature rebuilds it.', 'adds a stone to the pile. The creature sighs and continues.'],
  'Math.habitat': ['runs through the group and they regroup.', 'herds a few more of them over.'],
};
