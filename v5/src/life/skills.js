// WHAT THE PLAYER SHOWS. Evidence-centred assessment: actions and answers are
// evidence about a skill, and a small Bayesian model turns them into a level.
// Titles come from here and nowhere else: not from points, not from visits.
export const SKILLS = ['hypotheses', 'experiments', 'evidence', 'sampling', 'revision', 'quantities'];
export const LEVELS = ['novice', 'developing', 'proficient', 'expert', 'researcher'];
const ABILITY = [-1.5, -0.5, 0.5, 1.5, 2.5], PRIOR = [0.4, 0.3, 0.17, 0.09, 0.04];
const MEMORY = 0.985; // old evidence weighs a little less, so growth can show

export const EVIDENCE = {
  ideaTimed: { skill: 'hypotheses', hard: 0 },        // proposed after enough notes
  ideaTrue: { skill: 'hypotheses', hard: 0.4 },       // the idea survived review
  oneKnob: { skill: 'experiments', hard: 0.2 },       // changed one thing at a time
  decidingTest: { skill: 'experiments', hard: 0.4 },  // a test where rival ideas disagree
  ideaFits: { skill: 'evidence', hard: -0.2 },        // chose an idea that all the notes support
  riskyTest: { skill: 'evidence', hard: 0.3 },        // tested the idea where it could fail
  replicated: { skill: 'sampling', hard: 0.2 },       // checked on another individual
  revised: { skill: 'revision', hard: 0 },            // a new idea right after a refutation
  answer: { skill: null, hard: 0.2 },                 // a practice question; its skill comes with it
};

export function show(state, kind, good, skill = EVIDENCE[kind].skill, hard = EVIDENCE[kind].hard) {
  const record = (state.skills[skill] ??= { log: ABILITY.map(() => 0), n: 0 });
  record.log = record.log.map((l, i) => { const p = 1 / (1 + Math.exp(-1.2 * (ABILITY[i] - hard))); return l * MEMORY + Math.log(good ? p : 1 - p); });
  record.n++;
}

export function belief(state, skill) {
  const { log } = state.skills[skill] ?? { log: ABILITY.map(() => 0) }, top = Math.max(...log);
  const raw = log.map((l, i) => PRIOR[i] * Math.exp(l - top)), sum = raw.reduce((a, b) => a + b);
  return raw.map((r) => r / sum);
}
// The highest level we are at least 70% sure of.
export function level(state, skill) {
  const b = belief(state, skill);
  let sure = 0;
  for (let i = 1; i < b.length; i++) if (b.slice(i).reduce((x, y) => x + y, 0) >= 0.7) sure = i;
  return sure;
}
// A title needs every skill: it follows the median, held back by the weakest.
export function title(state) {
  const all = SKILLS.map((s) => level(state, s)).sort((a, b) => a - b);
  return Math.min(all[Math.floor(all.length / 2)], all[0] + 1);
}
