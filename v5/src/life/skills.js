// WHAT THE PLAYER SHOWS. Evidence-centred assessment: actions and answers are
// evidence about a skill, and a small Bayesian model turns them into a level.
// Titles come from here and nowhere else: not from points, not from visits.
import { clock } from './game-state.js';
import { GUILD_IDS, guildOfSubject } from '../inquiry/subjects.js';

// The skills of every scientist, and one for each guild: its way of knowing.
// The title follows the first seven, those the wild itself teaches.
const REASONING = ['hypotheses', 'experiments', 'evidence', 'sampling', 'revision', 'quantities', 'evolution'];
export const SKILLS = [...REASONING, 'statistics', 'ethics', 'games'];
export const CRAFTS = GUILD_IDS;
export const LEVELS = ['novice', 'developing', 'proficient', 'expert', 'researcher'];
const LOG = 60; // how much of the evidence is kept to be read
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
  // evolution runs through the whole game: each of these also names its strand
  evoIdea: { skill: 'evolution', hard: 0 },           // an idea about evolution that fits the notes
  evoTrue: { skill: 'evolution', hard: 0.4 },         // and that survived review
  kinship: { skill: 'evolution', hard: 0.2, strand: 'ancestry' },   // placed a species by its DNA
  young: { skill: 'evolution', hard: 0.2, strand: 'separation' },   // foresaw what two relatives would do
  germs: { skill: 'evolution', hard: 0.2, strand: 'selection' },    // avoided a medicine the germs resist
  tuneKin: { skill: 'evolution', hard: 0.2, strand: 'culture' },    // placed a tune by its notes
  craft: { skill: null, hard: 0.2 },                  // the same work, in the field of a guild
  toolUse: { skill: 'games', hard: 0 },               // spent a tool when it could help
  grantQuestion: { skill: 'hypotheses', hard: 0.2 }, grantControl: { skill: 'experiments', hard: 0.2 }, // the parts of a proposal
  grantSample: { skill: 'statistics', hard: 0.3 }, grantCare: { skill: 'ethics', hard: 0.2 },
  answer: { skill: null, hard: 0.2 },                 // a practice question; its skill comes with it
};

export function show(state, kind, good, { skill = EVIDENCE[kind].skill, strand = EVIDENCE[kind].strand } = {}) {
  const { hard } = EVIDENCE[kind];
  const record = (state.skills[skill] ??= { log: ABILITY.map(() => 0), n: 0 });
  record.log = record.log.map((l, i) => { const p = 1 / (1 + Math.exp(-1.2 * (ABILITY[i] - hard))); return l * MEMORY + Math.log(good ? p : 1 - p); });
  record.n++;
  if (strand) { const s = (state.strands[strand] ??= { good: 0, n: 0 }); s.n++; if (good) s.good++; }
  state.log.unshift({ kind, good, skill, day: clock(state).day });
  state.log.length = Math.min(state.log.length, LOG);
}
// The same, for work on a phenomenon: some also say something about evolution.
export function showStudy(state, kind, good, ph) {
  show(state, kind, good);
  const guild = guildOfSubject(ph.subject);
  if (guild) show(state, 'craft', good, { skill: guild });
  if (ph.strand && kind === 'ideaFits') show(state, 'evoIdea', good, { strand: ph.strand });
  if (ph.strand && kind === 'ideaTrue') show(state, 'evoTrue', good, { strand: ph.strand });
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
  const all = REASONING.map((s) => level(state, s)).sort((a, b) => a - b);
  return Math.min(all[Math.floor(all.length / 2)], all[0] + 1);
}
// How sure the model is that you are at least at this level.
export const sureOf = (state, skill, at) => belief(state, skill).slice(at).reduce((a, b) => a + b, 0);
// What to work on next: the skill with the least evidence, then the lowest level.
export const nextSkill = (state) => [...SKILLS].sort((a, b) => level(state, a) - level(state, b) || (state.skills[a]?.n ?? 0) - (state.skills[b]?.n ?? 0))[0];
export const bestSkill = (state) => { const seen = SKILLS.filter((s) => state.skills[s]?.n >= 3); return seen.sort((a, b) => level(state, b) - level(state, a) || sureOf(state, b, level(state, b)) - sureOf(state, a, level(state, a)))[0] ?? null; };
// What the game looks at to judge a skill.
export const seenBy = (skill) => (CRAFTS.includes(skill) ? ['craft', 'answer'] : [...Object.keys(EVIDENCE).filter((k) => EVIDENCE[k].skill === skill), 'answer']);

// A saved game of the previous edition measured the same skills with the same
// steps, and higher ones besides. Its beliefs can be carried over.
const BEFORE = { HYP: 'hypotheses', EXP: 'experiments', EVI: 'evidence', SAMP: 'sampling', REV: 'revision', STAT: 'statistics', EVO: 'evolution', ETH: 'ethics', GAME: 'games' };
export function skillsFrom(old) {
  const out = {};
  for (const [id, skill] of Object.entries(BEFORE)) {
    const log = old?.ecd?.ll?.[id]?.slice(0, ABILITY.length), n = old?.ecd?.n?.[id];
    if (n > 0 && log?.length === ABILITY.length && log.every(Number.isFinite)) out[skill] = { log, n };
  }
  return out;
}
