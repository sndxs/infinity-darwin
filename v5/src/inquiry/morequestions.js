// Questions about variation, about ethics, and about games as systems.
import { msg } from '../text/message.js';
import { question } from './questions.js';

const fixed = (id, skill, prefix = 'q') => (dice) => question(dice, skill, msg(`${prefix}.${id}`), msg(`${prefix}.${id}.right`), [1, 2, 3].map((i) => msg(`${prefix}.${id}.w${i}`)), msg(`${prefix}.${id}.why`));
const number = (n) => msg('q.number', { n });

export const STATISTICS = {
  // The middle value against the average that one mistake drags away.
  outlier(dice) {
    const m = dice.int(30, 60), odd = m + dice.int(12, 18) * 5, all = [m - 4, m - 2, m, m + 1, odd], mean = Math.round(all.reduce((a, b) => a + b) / 5), [a, b, c, d, e] = dice.shuffle(all);
    return question(dice, 'statistics', msg('q.outlier'), number(m), [number(mean), number(odd), number(m - 4)], msg('q.outlier.why', { m }), [msg('q.outlier.data', { a, b, c, d, e })]);
  },
  small(dice) { const a = dice.int(3, 4), b = a * dice.int(3, 5); return question(dice, 'statistics', msg('q.small', { a, b }), msg('q.small.right'), [1, 2, 3].map((i) => msg(`q.small.w${i}`)), msg('q.small.why')); },
  spread(dice) {
    const a = dice.int(3, 6), row = (from, to, low, high) => msg('q.spread.row', { a: from, b: to, c: low, d: high });
    return question(dice, 'statistics', msg('q.spread'), row(a, a + 2, a + 4, a + 6), [row(a, a + 6, a + 1, a + 7), row(a, a + 8, a + 3, a + 9), msg('q.spread.w3')], msg('q.spread.why'));
  },
  twice(dice) { const n = dice.int(5, 9); return question(dice, 'statistics', msg('q.twice', { n }), msg('q.twice.right'), [1, 2, 3].map((i) => msg(`q.twice.w${i}`)), msg('q.twice.why')); },
};
// The best answer weighs harm, consent and honesty. It is not an opinion to
// guess: each of the others leaves somebody out.
export const DILEMMAS = Object.fromEntries(['odd', 'nest', 'consent', 'credit', 'release', 'control'].map((id) => [id, fixed(id, 'ethics', 'eth')]));
export const GAMES = Object.fromEntries(['loop', 'tool', 'rule'].map((id) => [id, fixed(id, 'games')]));

const any = (kinds) => (dice) => kinds[dice.pick(Object.keys(kinds))](dice);
export const statisticsQuestion = any(STATISTICS), ethicsQuestion = any(DILEMMAS), gamesQuestion = any(GAMES);
