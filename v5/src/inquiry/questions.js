// PRACTICE QUESTIONS. Two kinds:
//   reasoning   patterns that tests of scientific reasoning measure: control of
//               variables, proportions, chance, correlation, refutation, samples
//   subject     made from the phenomena themselves (which idea fits? which test
//               decides?), plus one concept question for each subject
// Numbers and cases are new every time. Wrong options are the typical wrong
// ways of thinking, so a mistake says something. No question is copied.
import { msg } from '../text/message.js';
import { PHENOMENA, phenomenaOf } from './phenomena.js';
import { SUBJECTS } from './subjects.js';
import { lawText, caseText, noteText, titleOf } from './say.js';

export const question = (dice, skill, prompt, right, wrong, why, data = []) => {
  const options = dice.shuffle([right, ...wrong]);
  return { skill, prompt, data, options, answer: options.indexOf(right), why };
};

export const REASONING = {
  control(dice) {
    const other = dice.pick(['light', 'water']), tested = other === 'light' ? 'water' : 'light';
    const pot = (l, w) => msg('q.control.pots', { light: l, water: w });
    const right = tested === 'light' ? pot(msg('q.differ'), msg('q.same')) : pot(msg('q.same'), msg('q.differ'));
    const swapped = tested === 'light' ? pot(msg('q.same'), msg('q.differ')) : pot(msg('q.differ'), msg('q.same'));
    return question(dice, 'experiments', msg('q.control', { tested: msg(`q.${tested}`) }), right, [swapped, pot(msg('q.differ'), msg('q.differ')), pot(msg('q.same'), msg('q.same'))], msg('q.control.why'));
  },
  proportion(dice) {
    const k = dice.pick([2, 3]), a = dice.int(2, 4), more = dice.int(2, 4), wide = a + more;
    // wide jar: `a` marks fill `a*k` marks of the narrow one; the additive mistake keeps the difference
    const right = wide * k, added = wide + (a * k - a);
    const wrong = [added, right + k, wide].filter((v, i, all) => v !== right && all.indexOf(v) === i);
    return question(dice, 'quantities', msg('q.proportion', { a, b: a * k, c: wide }), msg('q.marks', { n: right }), wrong.map((n) => msg('q.marks', { n })), msg('q.proportion.why', { k }));
  },
  chance(dice) {
    // the bag with MORE red ones is not the one with the better chance
    const red = dice.int(2, 3), white = red, red2 = red + dice.int(1, 2), white2 = red2 + dice.int(3, 5);
    return question(dice, 'quantities', msg('q.chance', { red, white, red2, white2 }), msg('q.chance.first'), [msg('q.chance.second'), msg('q.chance.equal'), msg('q.chance.unknown')], msg('q.chance.why', { red, all: red + white, red2, all2: red2 + white2 }));
  },
  correlation(dice) {
    const linked = dice.chance(0.5), a = dice.int(2, 4) * 4, b = a / 4, big = dice.int(2, 3);
    const [c, d] = linked ? [b * big, a * big] : [a * big, b * big];
    return question(dice, 'quantities', msg('q.correlation'), msg(linked ? 'q.correlation.linked' : 'q.correlation.free'),
      [msg(linked ? 'q.correlation.free' : 'q.correlation.linked'), msg('q.correlation.total'), msg('q.correlation.one')],
      msg('q.correlation.why', { p: Math.round((100 * a) / (a + b)), r: Math.round((100 * c) / (c + d)) }),
      [msg('q.correlation.row1', { a, b }), msg('q.correlation.row2', { c, d })]);
  },
  refute: (dice) => question(dice, 'evidence', msg('q.refute'), msg('q.refute.right'), [msg('q.refute.w1'), msg('q.refute.w2'), msg('q.refute.w3')], msg('q.refute.why')),
  sample(dice) {
    const n = dice.int(4, 9) * 10;
    return question(dice, 'sampling', msg('q.sample'), msg('q.sample.right', { n }), [msg('q.sample.w1', { n: n * 2 }), msg('q.sample.w2'), msg('q.sample.w3')], msg('q.sample.why'));
  },
  cause: (dice) => question(dice, 'evidence', msg('q.cause'), msg('q.cause.right'), [msg('q.cause.w1'), msg('q.cause.w2'), msg('q.cause.w3')], msg('q.cause.why')),
  blind: (dice) => question(dice, 'experiments', msg('q.blind'), msg('q.blind.right'), [msg('q.blind.w1'), msg('q.blind.w2'), msg('q.blind.w3')], msg('q.blind.why')),
  replicate: (dice) => question(dice, 'sampling', msg('q.replicate'), msg('q.replicate.right'), [msg('q.replicate.w1'), msg('q.replicate.w2'), msg('q.replicate.w3')], msg('q.replicate.why')),
};

const notesFor = (ph, law, dice, n) => dice.sample(ph.cases, n).map((given) => ({ given, seen: ph.predict(law, given) }));

export const FROM_PHENOMENA = {
  // Which idea explains every note? The others each miss at least one.
  fits(dice, ph) {
    for (let tries = 0; tries < 60; tries++) {
      const law = dice.pick(ph.ideas.filter((i) => !ph.isMyth(i))), notes = notesFor(ph, law, dice, Math.min(4, ph.cases.length));
      const wrong = [];
      for (const i of dice.shuffle(ph.ideas)) if (wrong.length < 3 && !ph.explains(i, notes) && !wrong.some((w) => ph.agree(w, i))) wrong.push(i);
      if (wrong.length < 2) continue;
      return question(dice, dice.pick(['hypotheses', 'revision']), msg('q.fits', { study: titleOf(ph) }), lawText(ph, law), wrong.map((w) => lawText(ph, w)), msg('q.fits.why'), notes.map((n) => noteText(ph, n)));
    }
    return null;
  },
  // Two ideas are left: which experiment can tell them apart?
  decides(dice, ph) {
    for (let tries = 0; tries < 60; tries++) {
      const [a, b] = dice.sample(ph.ideas, 2);
      if (!a || !b) return null;
      const deciding = ph.deciding([a, b]), idle = ph.cases.filter((c) => ph.predict(a, c) === ph.predict(b, c));
      if (!deciding.length || idle.length < 2) continue;
      return question(dice, 'experiments', msg('q.decides', { study: titleOf(ph) }), caseText(dice.pick(deciding)), dice.sample(idle, 3).map(caseText), msg('q.decides.why'),
        [msg('q.ideaA', { law: lawText(ph, a) }), msg('q.ideaB', { law: lawText(ph, b) })]);
    }
    return null;
  },
};

// A question remembers its subject: a guild's skill learns from it.
const about = (subject, q) => q && { ...q, subject };
export const concept = (dice, subject) => about(subject, question(dice, 'evidence', msg(`concept.${subject}`), msg(`concept.${subject}.right`), [1, 2, 3].map((i) => msg(`concept.${subject}.w${i}`)), msg(`concept.${subject}.why`)));

export const reasoningQuestion = (dice) => REASONING[dice.pick(Object.keys(REASONING))](dice);
export function subjectQuestion(dice, subject = dice.pick(SUBJECTS)) {
  if (dice.chance(0.25)) return concept(dice, subject);
  const kinds = dice.shuffle(Object.values(FROM_PHENOMENA));
  return about(subject, kinds[0](dice, dice.pick(phenomenaOf(subject))) ?? kinds[1](dice, dice.pick(phenomenaOf(subject)))) ?? concept(dice, subject);
}
export const everyPhenomenon = PHENOMENA;
