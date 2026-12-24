// THE DUEL: two players, two creatures, one question at a time. Rules only:
// who may do what, and what each answer costs.
import { SCHOOLS } from '../inquiry/subjects.js';
import { differences } from '../inquiry/evolution.js';
import { question, reasoningQuestion, subjectQuestion } from '../inquiry/questions.js';
import { evolutionQuestion } from '../inquiry/evoquestions.js';
import { statisticsQuestion } from '../inquiry/morequestions.js';
import { lifeQuestion } from '../inquiry/lifequestions.js';
import { species, speciesId } from '../life/species.js';
import { dnaOf, noDna } from '../life/kinship.js';
import { Dice } from '../kernel/random.js';
import { encode, decode } from '../life/exchange.js';
import { msg, name } from '../text/message.js';

export const ENERGY = 12, ROUNDS = 6, SAFE = 2, BOLD = 4, SLIP = 2, STEAL = 2;
export const TOPICS = ['tree', 'evolution', 'reasoning', 'nature'];
export const side = (sp, pool) => ({ sp, pool, energy: ENERGY });

// Everybody can take part, with a tree or without one.
const lent = (seed) => SCHOOLS.flatMap((s) => [0, 1, 2, 3].map((f) => species(seed, speciesId(s, f, f % 2)))).filter((sp) => !noDna(sp));
export const poolOf = (seed, tree = []) => [...tree.map((t) => species(seed, t.id)), ...lent(seed)];

// Twelve letters of each, chosen so that one of them is clearly the closest.
const LETTERS = 12;
export function kinQuestion(dice, pool) {
  for (let tries = 0; tries < 200; tries++) {
    const [x, ...others] = dice.sample(pool, 4);
    if (new Set([x, ...others].map((s) => s.name)).size < 4) continue;
    const at = dice.sample(dnaOf(x).map((_, i) => i), LETTERS).sort((a, b) => a - b), read = (sp) => at.map((i) => dnaOf(sp)[i]), far = others.map((o) => differences(read(x), read(o))), best = Math.min(...far);
    if (far.filter((n) => n <= best + 1).length > 1) continue;
    const write = (sp) => name(read(sp).map((c) => 'ACGT'[c]).join('')), right = others[far.indexOf(best)];
    return question(dice, 'evolution', msg('q.pool', { sp: name(x.name) }), name(right.name), others.filter((o) => o !== right).map((o) => name(o.name)), msg('q.kin.why'), [x, ...others].map((sp) => msg('q.kin.row', { who: name(sp.name), code: write(sp) })));
  }
  return lifeQuestion(dice);
}
export function ask(dice, topic, pool, subject) {
  if (topic === 'tree') return dice.chance(0.5) ? kinQuestion(dice, pool) : lifeQuestion(dice);
  if (topic === 'evolution') return evolutionQuestion(dice);
  if (topic === 'reasoning') return dice.chance(0.35) ? statisticsQuestion(dice) : reasoningQuestion(dice);
  return subjectQuestion(dice, topic === 'own' ? subject : dice.pick(SCHOOLS));
}
// What an answer does. `sides[i]` was asked; the other may answer after a miss.
export const strike = (topic, bold) => (bold ? BOLD : SAFE) + (topic === 'own' ? 1 : 0);
export const tire = (one, n) => { const lost = Math.min(one.energy, n); one.energy -= lost; return lost; };
// Both have had the same number of turns when this is asked.
export function outcome([a, b], round) {
  if (a.energy > 0 && b.energy > 0 && round < ROUNDS) return null;
  return a.energy === b.energy ? 'even' : a.energy > b.energy ? 0 : 1;
}

// ---- at a distance: a number grows the same ten questions for both, and a
// code carries that number and which answers were right.
const MARK = 'DUEL-', EDITION = 1;
export const TEN = 10;
export function tenQuestions(seed) {
  const dice = new Dice(seed, 1001), pool = lent(seed), kinds = dice.shuffle([...TOPICS, ...TOPICS, 'tree', 'evolution']);
  return kinds.map((topic) => ({ topic, q: ask(dice, topic, pool) }));
}
export const packDuel = (seed, right) => encode(MARK, [EDITION, seed >>> 0, right.reduce((n, ok, i) => n + (ok ? 2 ** i : 0), 0)]);
export function unpackDuel(text) {
  const nums = decode(MARK, text, 3);
  if (!nums || nums.length !== 3 || nums[0] !== EDITION || nums[1] >= 2 ** 32 || nums[2] >= 2 ** TEN) return null;
  return { seed: nums[1], right: Array.from({ length: TEN }, (_, i) => Math.floor(nums[2] / 2 ** i) % 2 === 1) };
}
