// A NEW KIND OF PUZZLE: discover what a mystery key does (dual-space search).
//
// Klahr & Dunbar (1988, "Dual space search during scientific reasoning",
// Cognitive Science 12) gave adults a programmable toy (BigTrak) and one
// unknown key, RPT n. Most started from "repeat the whole program n times";
// the truth was "repeat the last n steps". People found it by searching two
// spaces: the HYPOTHESIS space (recall ideas) and the EXPERIMENT space (run
// programs and generalise). Programs that separate ideas need n smaller AND
// larger than the program length. Here a creature does a short sequence, then
// its own REPEAT n. The player sets the sequence length and n.
//
//   Biology    SONG      phrases of a bird song (chirp, trill, buzz, whistle).
//   Physics    DRUM      beats on a drum (low, mid, high, rim).
//   Chemistry  CHAIN     monomers of a polymer chain (A, B, C, D).
//   Math       DIGITS    digits of a number (1, 2, 3, 4).
//
// Rules: `times` (the whole sequence n times), `lastN` (the last n steps once
// more; all of them if n is bigger), `nth` (step n once more), `lastTimes`
// (the last step n more times). The usual first idea, `times`, is common in
// the candidates; only programs where n differs from the length separate it.
import { RNG } from '../rng.js';
import { T } from '../i18n.js';

const KINDS = {
  Biology: { label: 'SONG', verb: 'singing', sym: ['chirp', 'trill', 'buzz', 'whistle'], ab: 'CTBW', len: 'PHRASES', who: 'It sings' },
  Physics: { label: 'DRUM', verb: 'drumming', sym: ['low', 'mid', 'high', 'rim'], ab: 'LMHR', len: 'BEATS', who: 'It drums' },
  Chemistry: { label: 'CHAIN', verb: 'building a chain', sym: ['A', 'B', 'C', 'D'], ab: 'ABCD', len: 'MONOMERS', who: 'It links' },
  Math: { label: 'DIGITS', verb: 'writing digits', sym: ['1', '2', '3', '4'], ab: '1234', len: 'DIGITS', who: 'It writes' },
};

function run(rule, i) {
  const prog = [0, 1, 2, 3].slice(0, i.L);
  let extra = [];
  if (rule.k === 'times') for (let t = 1; t < i.n; t++) extra.push(...prog); // n times in all
  else if (rule.k === 'lastN') extra = prog.slice(Math.max(0, i.L - i.n));
  else if (rule.k === 'nth') extra = i.n <= i.L ? [prog[i.n - 1]] : rule.over === 'last' ? [prog[i.L - 1]] : [];
  else if (rule.k === 'lastTimes') extra = Array.from({ length: i.n }, () => prog[i.L - 1]);
  return [...prog, ...extra];
}

const INPUTS = [];
for (let L = 1; L <= 4; L++) for (let n = 1; n <= 4; n++) INPUTS.push({ L, n });

const plural = (K, n) => { const w = K.len.toLowerCase(); return n === 1 ? w.replace(/s$/, '') : w; };

function make(disc) {
  const K = KINDS[disc];
  const code = (seq) => seq.map((s) => K.ab[s]).join('');
  const words = (seq) => seq.map((s) => T(K.sym[s])).join(' '); // each note in the player's language
  const B = {
    key: 'repeat',
    pv: 1,
    label: () => K.label,
    verb: () => K.verb,
    makeRule(r, sp, tier) {
      const pool = tier <= 0 ? ['times', 'lastTimes'] : tier === 1 ? ['times', 'lastN', 'lastTimes', 'nth'] : ['lastN', 'nth', 'nth', 'lastN', 'times'];
      const k = r.pick(pool);
      return k === 'nth' ? { k, over: r.pick(['last', 'none']) } : { k };
    },
    outcome: (rule, i) => code(run(rule, i)),
    vary: (o) => (o.length > 1 ? o.slice(0, -1) : o + o), // a sloppy singer drops or doubles a note
    sig: (rule) => INPUTS.map((i) => code(run(rule, i))).join(','),
    inputs: () => INPUTS,
    randomInput: (r) => ({ L: r.int(2, 4), n: r.int(1, 3) }),
    initInput: () => ({ L: 3, n: 2 }),
    rows: () => [
      { label: K.len, get: (i) => i.L, step: (i, d = 1) => { i.L = ((i.L - 1 + d + 40) % 4) + 1; } },
      { label: 'REPEAT', get: (i) => i.n, step: (i, d = 1) => { i.n = ((i.n - 1 + d + 40) % 4) + 1; } },
    ],
    ruleText(sp, rule) {
      if (rule.k === 'times') return 'REPEAT n plays the whole sequence n times in all';
      if (rule.k === 'lastN') return 'REPEAT n plays the last n steps once more (all, if n is bigger)';
      if (rule.k === 'lastTimes') return 'REPEAT n plays the last step n more times';
      return `REPEAT n plays step number n once more${rule.over === 'last' ? ' (the last step, if n is too big)' : ' (nothing, if n is too big)'}`;
    },
    obsText: (sp, o) => [`${o.i.L} then R${o.i.n}`, o.o, true],
    outText: (sp, o) => words([...o.o].map((c) => K.ab.indexOf(c))),
    noContrast: true, // a longer sequence always sounds different: no lesson there
    narrate: (sp, o) => `${K.who} ${o.i.L} ${plural(K, o.i.L)} and then REPEAT ${o.i.n}: ${words([...o.o].map((c) => K.ab.indexOf(c)))}.`,
    testNarrate: (sp, o) => `You teach it ${o.i.L} ${plural(K, o.i.L)} and press REPEAT ${o.i.n}: ${words([...o.o].map((c) => K.ab.indexOf(c)))}!`,
    testHint: () => 'A: try it',
    refuteTip: () => ['TIP: try REPEAT with n SMALLER than the length, then BIGGER. Ideas that agree on one kind of case often split on the other.'],
    draw(g, sp, i) {
      const col = ['#3a6ec8', '#c85a3a', '#3a9a5a', '#c8a03a'];
      for (let k = 0; k < i.L; k++) { g.fillStyle = col[k]; g.fillRect(122 + k * 7, 76, 5, 5); }
      g.fillStyle = '#5a4a3a';
      g.fillRect(122 + i.L * 7, 78, 4, 1);
      for (let k = 0; k < i.n; k++) g.fillRect(128 + i.L * 7 + k * 3, 76, 2, 5);
    },
  };
  return B;
}

export const REPEAT = Object.fromEntries(Object.keys(KINDS).map((d) => [d, make(d)]));
export const repeatFor = (sp) => REPEAT[sp.disc] || REPEAT.Math;
export function selfTest() {
  const B = REPEAT.Math, r = new RNG(3), s = new Set();
  for (let t = 0; t < 60; t++) s.add(B.sig(B.makeRule(r, {}, t % 3)));
  return s.size;
}
