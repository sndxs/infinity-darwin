// SPECIES. A species is (subject, family, generation): its id says all of it,
// and its name, body and hidden laws follow from the seed. It has exactly ONE
// subject. A guild's species take the guild's own.
import { Dice, hash, hashText } from '../kernel/random.js';
import { SCHOOLS, SUBJECTS, GUILDS, guildOfSubject } from '../inquiry/subjects.js';
import { phenomenaOf, firstPhenomenaOf, laterPhenomenaOf } from '../inquiry/phenomena.js';
import { HABITATS } from '../world/tiles.js';

export const FAMILIES = 7;              // per school and continent: one for each habitat
export const PLANTS = 3;                // of those numbers, plants use a range of their own
const GENERATION = 240;          // steps from the first town for each new generation
const A = ['ka', 'lo', 'mi', 'ze', 'ru', 'ta', 'vo', 'shi', 'pa', 'no', 'gri', 'fla', 'bru', 'sel', 'dra', 'mor', 'tin', 'wa', 'yu', 'be', 'cha', 'fen', 'ho', 'ju', 'ori', 'ula'];
const B = ['ra', 'li', 'mo', 'ne', 'ka', 'zu', 'ri', 'po', 'la', 've', 'to', 'sa', 'bi', 'du'];
const ENDS = {
  animal: ['x', 'n', 'r', 'lum', 'th', 'fin', 'dor', 'pod', 'ling', 'mus'], plant: ['wort', 'bloom', 'leaf', 'vine', 'moss', 'bell'],
  automaton: ['bit', 'glider', 'loop', 'byte'], fossil: ['saurus', 'therium', 'ites'], deep: ['angler', 'lantern', 'gulper'], insect: ['wing', 'fly', 'moth', 'hopper'],
  worm: ['worm', 'fluke', 'tick'], germ: ['coccus', 'virus', 'bacillus'], microbe: ['ella', 'monas', 'spora'], flower: ['orchid', 'lily', 'sundew'],
};
const HUES = { biology: 110, physics: 38, chemistry: 312, mathematics: 215 };

const made = new Map();
export const speciesId = (subject, family, generation = 0) => `${subject}/${family}/${generation}`;

export function species(seed, id) {
  const key = `${seed}:${id}`;
  if (!made.has(key)) made.set(key, make(seed, id));
  return made.get(key);
}

function make(seed, id) {
  const [subject, f, g] = id.split('/'), family = Number(f), generation = Number(g);
  if (!SUBJECTS.includes(subject)) throw new Error(`unknown subject in ${id}`);
  const s = SUBJECTS.indexOf(subject), guild = guildOfSubject(subject), spec = guild && GUILDS[guild];
  const plant = spec ? spec.look === 'flower' : family >= 1000;
  const look = spec?.look ?? (plant ? 'plant' : 'animal');
  const roots = new Dice(seed, s, family, 7), dice = new Dice(seed, s, family, generation, 8);
  const person = look === 'person';
  const root = roots.pick(A) + roots.pick(B), ends = ENDS[look] ?? ENDS.animal;
  const first = firstPhenomenaOf(subject), later = laterPhenomenaOf(subject), turn = hash(seed, s, family, 55);
  const phenomena = person ? ['milk', 'tune'] : roots.sample(first, Math.min(2 + Math.min(1, generation), first.length)).map((p) => p.id);
  // questions about evolution: every species of a guild that has one, and half of the wild ones
  if (!person && later.length && (guild || turn % 2)) phenomena.push(later[(turn >>> 1) % later.length].id);
  return {
    id, seed, subject, family, generation, guild, plant, look, person,
    habitat: spec?.habitat ?? HABITATS[(family % 1000) % HABITATS.length],
    name: person ? 'Homo sapiens' : (root + ends[(hash(seed, s, family) + generation) % ends.length]).replace(/^./, (c) => c.toUpperCase()),
    phenomena,
    genome: genome(seed, s, family, generation, subject),
    laws: Object.fromEntries(phenomena.map((p) => [p, lawOf(subject, p, new Dice(seed, s, family, generation, hashText(p)), generation)])),
  };
}
const lawOf = (subject, id, dice, generation) => phenomenaOf(subject).find((p) => p.id === id).choose(dice, Math.min(2, generation));

// Bodies are inherited: each generation changes a little of the one before.
function genome(seed, s, family, generation, subject) {
  const d = new Dice(seed, s, family, 9);
  const body = {
    width: d.int(5, 9), height: d.int(4, 7), head: d.int(3, 5), neck: d.int(0, 3), legs: d.pick([0, 2, 2, 4]), leg: d.int(2, 4), ears: d.int(0, 3), tail: d.int(0, 2),
    eye: d.int(1, 2), marks: d.int(0, 3), hue: ((HUES[subject] ?? d.int(0, 359)) + d.int(-28, 28) + 360) % 360, accent: d.int(0, 359), petals: d.int(4, 8), stem: d.int(6, 12), grain: d.int(1, 1e6),
  };
  for (let g = 1; g <= generation; g++) {
    const m = new Dice(seed, s, family, g, 10), part = m.pick(['width', 'height', 'ears', 'tail', 'marks', 'petals', 'stem']);
    body[part] = { width: m.int(5, 9), height: m.int(4, 7), ears: m.int(0, 3), tail: m.int(0, 2), marks: m.int(0, 3), petals: m.int(4, 8), stem: m.int(6, 12) }[part];
    body.hue = (body.hue + m.int(-14, 14) + 360) % 360;
  }
  return body;
}

export const generationAt = (x, y) => Math.floor(Math.hypot(x - 28, y - 28) / GENERATION);
const region = (v) => Math.floor(v / 64);

// Who lives in this habitat around here: one species of each school.
export function residents(seed, geography, x, y, habitat) {
  const { fauna } = geography.locate(x, y).continent, g = generationAt(x, y);
  return SCHOOLS.map((subject) => species(seed, speciesId(subject, fauna * FAMILIES + HABITATS.indexOf(habitat), g)));
}
export function plantsOf(seed, geography, x, y) {
  const { fauna } = geography.locate(x, y).continent, g = generationAt(x, y);
  return SCHOOLS.map((subject, i) => species(seed, speciesId(subject, 1000 + fauna * PLANTS + (hash(seed, region(x), region(y), i) % PLANTS), g)));
}
// Half of the wild things you meet are the commonest species of the place.
export function meetWild(seed, geography, x, y, habitat, dice) {
  const here = dice.chance(0.25) && habitat !== 'water' ? plantsOf(seed, geography, x, y) : residents(seed, geography, x, y, habitat);
  const common = here[hash(seed, region(x), region(y), HABITATS.indexOf(habitat)) % here.length];
  return dice.chance(0.5) ? common : dice.pick(here);
}
// A guild's species: always of the guild's one subject.
export function meetGuild(seed, guild, x, y, dice) {
  const { subject, look } = GUILDS[guild];
  return species(seed, speciesId(subject, look === 'person' ? 0 : dice.int(0, 7), look === 'person' ? 0 : generationAt(x, y)));
}
