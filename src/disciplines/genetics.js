// A NEW KIND OF PUZZLE (biology only): breeding crosses.
//
// The player crosses two parents from three lines (a DARK line, a PALE line,
// or a MIXED pair from a dark x pale cross) and sees the look of 4 chicks, the
// numbers Mendel's segregation predicts on average. Students of all ages hold
// non-Mendelian ideas about inheritance (Lewis & Wood-Robinson 2000, IJSE 22):
// BLENDING (chicks are a mix of their parents' looks), and "chicks look like
// their mother". Those become rival ideas here; a cross of two MIXED parents
// tells them apart (Mendel's 3 : 1, where blending says all in-between).
//
// Genotypes: DARK line = AA, MIXED = Aa, PALE line = aa. Each parent passes
// one copy; the 4 chicks are the 4 equally likely pairs (a Punnett square).
//   domD        any A gives a dark chick
//   domP        only AA is dark (pale dominant)
//   incomplete  AA dark, Aa medium, aa pale
//   (rivals) blend: every chick is the average look of its parents
//            mother: every chick looks like its mother
import { RNG } from '../rng.js';

const LINES = ['DARK', 'MIXED', 'PALE'];
const GENO = [['A', 'A'], ['A', 'a'], ['a', 'a']];
const LOOK = ['dark', 'medium', 'pale'];

function chickLook(rule, g) {
  const n = g.filter((x) => x === 'A').length;
  if (rule.k === 'domD') return n >= 1 ? 0 : 2;
  if (rule.k === 'domP') return n === 2 ? 0 : 2;
  return n === 2 ? 0 : n === 1 ? 1 : 2;
}
// how a parent looks, under the same rule
const parentLook = (rule, line) => chickLook(rule.k === 'blend' || rule.k === 'mother' ? { k: rule.base } : rule, GENO[line]);

function cross(rule, i) {
  const counts = [0, 0, 0];
  if (rule.k === 'blend') {
    const a = parentLook(rule, i.m), b = parentLook(rule, i.f);
    counts[Math.round((a + b) / 2)] = 4;
  } else if (rule.k === 'mother') counts[parentLook(rule, i.m)] = 4;
  else for (const x of GENO[i.m]) for (const y of GENO[i.f]) counts[chickLook(rule, [x, y])]++;
  return counts.join('-');
}

const INPUTS = [];
for (let m = 0; m < 3; m++) for (let f = 0; f < 3; f++) INPUTS.push({ m, f });

const say = (o) => o.split('-').map(Number).map((n, k) => (n ? `${n} ${LOOK[k]}` : '')).filter(Boolean).join(', ');

export const GENETICS = {
  key: 'cross',
  pv: 1,
  label: () => 'BREEDING',
  verb: () => 'raising chicks',
  makeRule(r, sp, tier) {
    return { k: tier <= 0 ? r.pick(['domD', 'domP']) : r.pick(['domD', 'domP', 'incomplete']) };
  },
  wrongRule(r, sp, known) {
    for (const k of r.next() < 0.5 ? ['blend', 'mother'] : ['mother', 'blend']) {
      const c = { k, base: r.pick(['domD', 'domP', 'incomplete']), wrong: 1 };
      if (known.every((o) => cross(c, o.i) === o.o)) return c;
    }
    return null;
  },
  outcome: cross,
  // a rare chick colour mix-up (a symmetric brood loses one middle chick to a side)
  vary: (o) => {
    const r = o.split('-').reverse().join('-');
    if (r !== o) return r;
    const [a, b, c] = o.split('-').map(Number);
    return (b > 0 ? [a + 1, b - 1, c] : [a - 1, b + 1, c]).join('-');
  },
  sig: (rule) => INPUTS.map((i) => cross(rule, i)).join(','),
  inputs: () => INPUTS,
  randomInput: (r) => ({ m: r.int(0, 2), f: r.int(0, 2) }),
  initInput: () => ({ m: 0, f: 2 }),
  rows: () => [
    { label: 'MOTHER', get: (i) => LINES[i.m], step: (i, d = 1) => { i.m = (i.m + d + 30) % 3; } },
    { label: 'FATHER', get: (i) => LINES[i.f], step: (i, d = 1) => { i.f = (i.f + d + 30) % 3; } },
  ],
  ruleText(sp, rule) {
    // the base says how a MIXED parent looks: without it, different rules read the same
    const mixed = { domD: 'dark', domP: 'pale', incomplete: 'medium' }[rule.base] || 'medium';
    if (rule.k === 'blend') return `Chicks are a BLEND of their parents' looks (a MIXED parent looks ${mixed})`;
    if (rule.k === 'mother') return `Chicks look like their mother (a MIXED mother looks ${mixed})`;
    if (rule.k === 'domD') return 'Dark wins: one dark copy is enough (a mixed bird is dark)';
    if (rule.k === 'domP') return 'Pale wins: a chick is dark only with two dark copies';
    return 'Neither wins: one dark copy gives a medium chick';
  },
  obsText: (sp, o) => [`${LINES[o.i.m][0]} x ${LINES[o.i.f][0]}`, say(o.o), true],
  outText: (sp, o) => say(o.o),
  narrate: (sp, o) => `A ${LINES[o.i.m].toLowerCase()}-line mother and a ${LINES[o.i.f].toLowerCase()}-line father raise 4 chicks: ${say(o.o)}.`,
  testNarrate: (sp, o) => `You pair a ${LINES[o.i.m].toLowerCase()} mother with a ${LINES[o.i.f].toLowerCase()} father. Their 4 chicks: ${say(o.o)}!`,
  testHint: () => 'A: pair them',
  noContrast: true,
  refuteTip: () => ['TIP: cross two MIXED birds. Blending says every chick is in-between; separate copies (Mendel) can bring back the hidden look.'],
  draw(g, sp, i) {
    // the lines, not the looks: a MIXED bird is drawn half and half
    const bird = (x, line) => {
      g.fillStyle = line === 2 ? '#f0e8d8' : '#3a3028'; g.fillRect(x, 72, 8, 8);
      if (line === 1) { g.fillStyle = '#f0e8d8'; g.fillRect(x + 4, 72, 4, 8); }
    };
    bird(124, i.m); bird(150, i.f);
    g.fillStyle = '#5a4a3a'; g.fillRect(136, 76, 10, 1);
  },
};

export function selfTest() {
  const r = new RNG(5), s = new Set();
  for (let t = 0; t < 30; t++) s.add(GENETICS.sig(GENETICS.makeRule(r, {}, 1)));
  return { truths: s.size, mixed: ['domD', 'domP', 'incomplete'].map((k) => cross({ k }, { m: 1, f: 1 })) };
}
