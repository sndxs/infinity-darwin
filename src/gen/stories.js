// LIFE STORIES (v4, the anthropology guild). Once you are an anthropologist,
// the people of the world start telling you their stories: where they come
// from, what they remember, what they believe, how they live with the
// creatures around them. Every person has their own story, always the same
// (it comes from who they are, not from chance).
//
// Many stories hold LOCAL KNOWLEDGE about a species near the town: what it
// eats, how it behaves. Like any knowledge it can be tested. It is often right
// (people have watched these creatures for generations) and sometimes it fits
// another place or season. In the field it becomes one of your candidate
// ideas; if your paper rests on it, you must credit the person who taught you.
// Inspiration: ethnobiology and traditional ecological knowledge (Berkes 1999),
// and the life-history interview of anthropology.
import { RNG, hash32 } from '../rng.js';
import { wildSpecies, HAB_LIST } from '../species.js';
import { speciesBehaviours, behaviourFor, ruleOf } from '../behaviours.js';

const FIRST = ['Amara', 'Tomas', 'Ines', 'Kofi', 'Mei', 'Rafael', 'Noor', 'Ivan', 'Lucia', 'Arjun', 'Sofia', 'Kwame', 'Yuki', 'Mateo', 'Leila', 'Pita', 'Elena', 'Omar', 'Hana', 'Diego', 'Aiyana', 'Bruno', 'Zara', 'Felix'];
const AGES = ['eight', 'twelve', 'nineteen', 'thirty', 'forty-five', 'sixty', 'seventy-three', 'almost ninety'];
const WORK = ['a fisher', 'a weaver', 'a miner', 'a goat herder', 'a teacher', 'a train driver', 'a midwife', 'a baker', 'a boat builder', 'a beekeeper', 'a potter', 'a ferry pilot', 'a healer', 'a farmer', 'a student', 'a carpenter'];
const FROM = [
  (t, n) => `I was born right here in ${t}. My family has lived on this street for five generations.`,
  (t, n) => `I came to ${t} from ${n} when I was small. Everything smelled different here.`,
  (t, n) => `My parents walked here from ${n} during the long drought. We had one goat and a cooking pot.`,
  (t, n) => `I came for one summer, from ${n}. That was thirty years ago.`,
  (t, n) => `My grandmother was the first to settle in ${t}, before there was a road.`,
];
const MEMORY = [
  'I remember the winter the river froze so hard we walked across it to the other town.',
  'I remember when the railway came. Some cheered. My father cried: the trains scared the herds.',
  'I remember the fever year. The market closed and we left food on each other\'s doorsteps.',
  'I remember my first day at school. The teacher had a jar of beetles on her desk.',
  'I remember the night the whole sky glowed green. The old people said it meant a good harvest.',
  'I remember the flood. We carried the hens up to the roof one by one.',
  'I remember when the scientists first came. They asked many questions and never wrote back.',
  'I remember the year the bees did not come back. The orchards were silent.',
];
const TRADITION = [
  'Every spring we leave the first fruit of the harvest by the old stone, for the animals.',
  'When a child is born we plant a tree. Mine is the crooked one behind the well.',
  'We sing to the boats before they go out. Laugh if you like: nobody here has drowned in my lifetime.',
  'At midwinter every house lights a lamp in the window, so travellers can find their way.',
  'We never hunt during the nesting moon. My grandfather said it is how there are still birds.',
  'When someone dies we tell their stories for three nights, so nobody forgets them.',
  'Our weavers put one wrong stitch in every blanket, on purpose. Only the gods are perfect.',
];
const VIEW = [
  'Things change so fast now. I do not know if it is better or worse. Just faster.',
  'Young people leave for the cities. I hope some come back.',
  'Science is good, but it should listen too. We have been watching this land for a long time.',
  'If you write about us, write it true. And send us a copy.',
  'Everyone thinks their own town is the centre of the world. Me too!',
  'I trust what I see with my own eyes. And what my grandmother saw with hers.',
];

const NEAR = [[1, 0], [-1, 0], [0, 1], [0, -1]];

// Towns are told apart by place, not name (names repeat across the world).
export const townId = (town) => `${town.name}@${town.rx},${town.ry}`;
export const townName = (id) => String(id).split('@')[0];

// The story of one person: pages, and maybe a piece of local knowledge.
export function lifeStory(world, town, key) {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0;
  const r = new RNG(hash32(world.seed, h, 8181));
  const name = r.pick(FIRST), a = r.int(0, AGES.length - 1), age = AGES[a];
  const work = a === 0 ? 'in my third year at school' : a === 1 ? 'in my last year at school' : a === 2 ? r.pick(['an apprentice baker', 'a student', 'a deckhand']) : a >= 6 ? `a retired ${r.pick(WORK).replace(/^an? /, '')}` : r.pick(WORK);
  const [dx, dy] = r.pick(NEAR);
  const other = world.node(town.rx + dx, town.ry + dy)?.town?.name || 'far away';
  const pages = [
    `"My name is ${name}. I am ${age}, and I am ${work}."`,
    `"${r.pick(FROM)(town.name, other)}"`,
    `"${r.pick(MEMORY)}"`,
    `"${r.pick(TRADITION)}"`,
  ];
  let folk = null;
  if (r.next() < 0.6) {
    const sp = wildSpecies(world.seed, town.x + r.int(-20, 20), town.y + r.int(-20, 20), r.pick(HAB_LIST), world.origin, r);
    const keys = speciesBehaviours(sp);
    const k = keys[0];
    const B = behaviourFor(sp, k);
    const truth = ruleOf(sp, k);
    // usually right; sometimes knowledge from another place or season
    let rule = truth, right = true;
    if (r.next() < 0.3) {
      for (let i = 0; i < 20; i++) { const c = B.makeRule(new RNG(r.int(1, 1e9)), sp, sp.tier); if (B.sig(c) !== B.sig(truth)) { rule = c; right = false; break; } }
    }
    folk = { sp: sp.id, key: k, rule, right, who: name, town: town.name, tid: townId(town), text: B.ruleText(sp, rule) };
    pages.push(`"The ${sp.name}? ${r.pick(['My grandmother taught me', 'Every child here knows', 'The old fishers say', 'I learned it the hard way'])}: ${B.ruleText(sp, rule).charAt(0).toLowerCase()}${B.ruleText(sp, rule).slice(1)}."`);
  }
  pages.push(`"${r.pick(VIEW)}"`);
  return { name, work, pages, folk };
}
