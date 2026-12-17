// A NEW KIND OF PUZZLE (math only): counting chances.
//
// Some math creatures carry shell-dice and lay out EVERY way they can land.
// The player picks how many dice and a target total; the creature shows how
// many ways give that total. The hidden part is how many faces its dice have.
// Lecoutre (1992, "Cognitive models and problem spaces in purely random
// situations") found an equiprobability bias in over 1000 students: "random
// outcomes are equally likely by nature", so 11 and 12 with two dice would be
// equally likely (but 5+6 and 6+5 are two ways; 6+6 is one). The old error of
// d'Alembert, counting {5, 6} only once (unordered), is the other rival.
//
//   true       ordered outcomes: every die is a different shell
//   unordered  each SET of faces counted once (d'Alembert)
//   equal      every reachable total has exactly one way (equiprobability)
import { RNG } from '../rng.js';

const memo = new Map();
function ways(f, d, t, ordered) {
  const key = `${f}|${d}|${t}|${ordered}`;
  if (memo.has(key)) return memo.get(key);
  let n = 0;
  const go = (left, sum, min) => {
    if (left === 0) { if (sum === t) n++; return; }
    for (let v = ordered ? 1 : min; v <= f; v++) go(left - 1, sum + v, v);
  };
  go(d, 0, 1);
  memo.set(key, n);
  return n;
}

function count(rule, i) {
  if (rule.k === 'equal') return i.t >= i.d && i.t <= i.d * rule.f ? 1 : 0;
  return ways(rule.f, i.d, i.t, rule.k !== 'unordered');
}

const INPUTS = [];
for (let d = 1; d <= 3; d++) for (let t = 2; t <= 12; t++) INPUTS.push({ d, t });

export const CHANCE = {
  key: 'chance',
  pv: 1,
  label: () => 'SHELL DICE',
  verb: () => 'throwing shells',
  makeRule(r, sp, tier) {
    return { k: 'true', f: tier <= 0 ? r.pick([3, 4]) : r.pick([3, 4, 5, 6]) };
  },
  wrongRule(r, sp, known) {
    for (const k of r.next() < 0.5 ? ['equal', 'unordered'] : ['unordered', 'equal']) for (const f of [3, 4, 5, 6]) {
      const c = { k, f, wrong: 1 };
      if (known.every((o) => count(c, o.i) === o.o)) return c;
    }
    return null;
  },
  outcome: count,
  vary: (o) => (o > 0 ? o - 1 : 1), // a creature that misses one way
  sig: (rule) => INPUTS.map((i) => count(rule, i)).join(','),
  inputs: () => INPUTS,
  randomInput: (r) => { const d = r.int(1, 3); return { d, t: r.int(Math.max(2, d), Math.min(12, d * 4)) }; },
  initInput: () => ({ d: 2, t: 5 }),
  rows: () => [
    { label: 'DICE', get: (i) => i.d, step: (i, d = 1) => { i.d = ((i.d - 1 + d + 30) % 3) + 1; } },
    { label: 'TOTAL', get: (i) => i.t, step: (i, d = 1) => { i.t = ((i.t - 2 + d + 110) % 11) + 2; } },
  ],
  ruleText(sp, rule) {
    if (rule.k === 'equal') return `Its dice have ${rule.f} faces; every total it can make comes up just ONE way`;
    if (rule.k === 'unordered') return `Its dice have ${rule.f} faces; 1+2 and 2+1 count as the SAME way`;
    return `Its dice have ${rule.f} faces; every die counts on its own (1+2 and 2+1 are two ways)`;
  },
  obsText: (sp, o) => [`${o.i.d} dice, total ${o.i.t}`, `${o.o} way${o.o === 1 ? '' : 's'}`, true],
  outText: (sp, o) => `${o.o} way${o.o === 1 ? '' : 's'}`,
  narrate: (sp, o) => `It lays out every way ${o.i.d} shell${o.i.d > 1 ? 's' : ''} can land: total ${o.i.t} comes up ${o.o} way${o.o === 1 ? '' : 's'}.`,
  testNarrate: (sp, o) => `You ask it about ${o.i.d} shell${o.i.d > 1 ? 's' : ''} and a total of ${o.i.t}: it finds ${o.o} way${o.o === 1 ? '' : 's'}!`,
  testHint: () => 'A: ask it',
  noContrast: true,
  refuteTip: () => ['TIP: with ONE die you learn how many faces it has (the biggest total). With two dice, count the middle totals: are 1+2 and 2+1 different?'],
  draw(g, sp, i) {
    g.fillStyle = '#f0e8d8';
    for (let k = 0; k < i.d; k++) g.fillRect(124 + k * 10, 72, 7, 7);
    g.fillStyle = '#5a4a3a';
    for (let k = 0; k < i.d; k++) g.fillRect(127 + k * 10, 75, 1, 1);
  },
};

export function selfTest() {
  return { two6: [2, 7, 11, 12].map((t) => count({ k: 'true', f: 6 }, { d: 2, t })), un: [7, 11, 12].map((t) => count({ k: 'unordered', f: 6 }, { d: 2, t })) };
}
