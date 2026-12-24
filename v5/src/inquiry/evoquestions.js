// Questions about evolution: life, germs and culture. The wrong options are
// the known misconceptions: need, effort, the ladder, culture in the blood.
import { msg, name } from '../text/message.js';
import { question } from './questions.js';
import { copy, fresh } from './evolution.js';
import { LIFE } from './lifequestions.js';

const write = (code) => name(code.map((c) => 'ACGT'[c]).join(''));
const tagged = (strand, q) => ({ ...q, strand });
const fixed = (id, strand) => (dice) => tagged(strand, question(dice, 'evolution', msg(`q.${id}`), msg(`q.${id}.right`), [1, 2, 3].map((i) => msg(`q.${id}.w${i}`)), msg(`q.${id}.why`)));

export const EVOLUTION = {
  // Read the letters: the fewest differences, the closest kin.
  kin(dice) {
    const x = fresh(dice, 12), few = dice.int(1, 2), others = dice.shuffle([few, few + dice.int(2, 3), few + dice.int(4, 5)]).map((n, i) => ({ who: name('ABC'[i]), code: copy(x, dice, n), n }));
    const right = others.find((o) => o.n === few);
    return tagged('ancestry', question(dice, 'evolution', msg('q.kin'), right.who, others.filter((o) => o !== right).map((o) => o.who), msg('q.kin.why'),
      [{ who: name('X'), code: x }, ...others].map(({ who, code }) => msg('q.kin.row', { who, code: write(code) }))));
  },
  breed(dice) {
    const r = dice.int(3, 9);
    return tagged('selection', question(dice, 'evolution', msg('q.breed', { r }), msg('q.breed.right'), [msg('q.breed.w1', { r }), msg('q.breed.w2'), msg('q.breed.w3')], msg('q.breed.why')));
  },
  need: fixed('need', 'selection'), ladder: fixed('ladder', 'ancestry'), culture: fixed('culture', 'culture'),
  ...LIFE,
};
// Ideas about how evolution works, and now and then the real tree of life.
const IDEAS = Object.keys(EVOLUTION).filter((k) => !LIFE[k]);
export const evolutionQuestion = (dice) => EVOLUTION[dice.pick(dice.chance(0.3) ? Object.keys(LIFE) : IDEAS)](dice);
