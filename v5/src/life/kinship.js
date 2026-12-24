// KINSHIP: who descends from whom. Every living species is the TIP of a
// branch; none is the ancestor of another. A family's line walks on, and at
// each split one species leaves it.
import { Dice, hash } from '../kernel/random.js';
import { SUBJECTS } from '../inquiry/subjects.js';
import { fresh, copy, differences, nearest } from '../inquiry/evolution.js';
import { species, speciesId, FAMILIES, PLANTS } from './species.js';

export const DNA = 48;
const KINGDOMS = { animal: 1, deep: 1, insect: 1, worm: 1, plant: 2, flower: 2, microbe: 3, germ: 3 };
const PRIVATE = 2; // changes since a species left its family's line

// Why no DNA can be taken, or null. Programs have none, fossils have lost it,
// a person's is medical data, and a virus is not made of cells.
export const noDna = (sp) => (sp.person ? 'person' : sp.look === 'automaton' ? 'automaton' : sp.look === 'fossil' ? 'fossil' : sp.name.endsWith('virus') ? 'virus' : null);

const lines = new Map();
const remember = (key, make) => { if (!lines.has(key)) { if (lines.size > 4000) lines.clear(); lines.set(key, make()); } return lines.get(key); };
export const landOf = (sp) => (sp.guild ? 0 : 1 + (sp.plant ? Math.floor((sp.family - 1000) / PLANTS) : Math.floor(sp.family / FAMILIES)));

// The family's line after `splits` splits.
function line(sp, splits) {
  const { seed, subject, family } = sp, k = KINGDOMS[sp.look], s = SUBJECTS.indexOf(subject), land = landOf(sp);
  return remember(`${seed}/${k}/${s}/${family}/${splits}`, () => {
    if (splits > 0) return copy(line(sp, splits - 1), new Dice(seed, 906, k, s, family, splits), 1);
    const first = fresh(new Dice(seed, 900), DNA), kingdom = copy(first, new Dice(seed, 901, k), 13), there = copy(kingdom, new Dice(seed, 902, k, land), 5);
    return copy(copy(there, new Dice(seed, 903, k, land, s), 3), new Dice(seed, 904, k, s, family), 3);
  });
}
export const dnaOf = (sp) => remember(`dna/${sp.seed}/${sp.id}`, () => copy(line(sp, sp.generation), new Dice(sp.seed, 905, SUBJECTS.indexOf(sp.subject), sp.family, sp.generation), PRIVATE));

// The parts of the body two species have in common, of those both have.
const PARTS = { animal: ['legs', 'ears', 'tail', 'marks', 'neck', 'eye'], plant: ['petals', 'stem', 'marks'] };
export const partsOf = (sp) => PARTS[sp.plant ? 'plant' : 'animal'];
export const sharedParts = (a, b) => partsOf(a).filter((p) => a.genome[p] === b.genome[p]);

// ---- two coats in one species. Hunters see one of them better on each ground.
const PALE_GROUND = { snow: 0.88, desert: 0.8, water: 0.55, grass: 0.42, forest: 0.2, swamp: 0.18, jungle: 0.14 };
export const hasCoats = (sp) => !sp.plant && (sp.look === 'animal' || sp.look === 'insect');
export const paleShare = (sp) => PALE_GROUND[sp.habitat] ?? 0.3;

// ---- the tree the player builds: state.tree = [{ id, kin }]
export const itemsOf = (seed, tree) => tree.map(({ id, kin }) => { const sp = species(seed, id); return { id, kin, sp, code: dnaOf(sp) }; });
export const isKnown = (state, id) => state.tree.some((t) => t.id === id);
// Who it could be placed beside: the closest one, and others that are not.
export function candidates(code, items, dice, count = 3) {
  const best = nearest(code, items.map((i) => i.code)), all = items.map((_, i) => i), close = all.filter((i) => differences(code, items[i].code) === best);
  return dice.shuffle([dice.pick(close), ...dice.shuffle(all.filter((i) => !close.includes(i))).slice(0, count - 1)]);
}
export const isRight = (items, i, kin) => i > 0 && kin >= 0 && kin < i && differences(items[i].code, items[kin].code) === nearest(items[i].code, items.slice(0, i).map((o) => o.code));

// What a tree says about its maker. These are counts, not points.
export function measure(items) {
  const judged = items.filter((_, i) => i > 1), right = items.filter((it, i) => i > 1 && isRight(items, i, it.kin)).length;
  return { species: items.length, families: new Set(items.map(({ sp }) => `${sp.subject}/${sp.family}`)).size, lands: new Set(items.map(({ sp }) => landOf(sp))).size, right, judged: judged.length };
}

// ---- when two species meet
// What they do follows from kinship first, then from what they are.
export function meeting(a, b) {
  if (a.subject === b.subject && a.family === b.family) return Math.abs(a.generation - b.generation) <= 1 ? 'mix' : 'apart';
  if (a.plant && b.plant) return 'shade';
  if (a.plant || b.plant) return hash(a.seed, a.family, b.family, 71) % 2 ? 'pollen' : 'graze';
  const size = (s) => s.genome.width * s.genome.height, gap = size(a) - size(b);
  return Math.abs(gap) >= 16 ? (gap > 0 ? 'hunts' : 'hunted') : 'compete';
}
export const pairKey = (a, b) => [a.id, b.id].sort().join(' ');
// A relative that has wandered in from the next region.
export const relativeOf = (sp, dice) => species(sp.seed, speciesId(sp.subject, sp.family, sp.generation === 0 ? dice.int(1, 2) : Math.max(0, sp.generation + dice.pick([-2, -1, 1]))));
