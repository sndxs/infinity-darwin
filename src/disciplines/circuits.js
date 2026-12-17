// A NEW KIND OF PUZZLE (physics only): glowing circuits.
//
// Some physics creatures glow like bulbs on a living circuit. The player sets
// how many bulbs sit in a row (SERIES), how many rows sit side by side
// (PARALLEL) and how many cells power it, and sees how bright ONE bulb glows.
// McDermott & Shaffer (1992, "Research as a guide for curriculum development",
// Am. J. Phys. 60) found that the most persistent student idea is the battery
// as a CONSTANT CURRENT source: it gives the same current whatever is
// connected, so bulbs side by side must share it and get dimmer. Shipstone
// (1984) also found the "sharing" model (every bulb takes an equal share of a
// fixed supply). In a real circuit the battery keeps the VOLTAGE: bulbs in a
// row dim (each gets less voltage), rows side by side do not, unless the cell
// itself resists (internal resistance r, which differs between species).
//
// Brightness (power of one bulb), scaled so one bulb on one cell glows 9:
//   true      9 c^2 ((1 + r) / (s + r p))^2
//   constI    9 c^2 / p^2         (constant current, the misconception)
//   share     9 c^2 / (s p)       (an equal share for every bulb)
import { RNG } from '../rng.js';

const glow = (x) => Math.round(x);

function level(rule, i) {
  const { s, p, c } = i;
  if (rule.k === 'constI') return glow((9 * c * c) / (p * p));
  if (rule.k === 'share') return glow((9 * c * c) / (s * p));
  const r = rule.r || 0;
  return glow(9 * c * c * ((1 + r) / (s + r * p)) ** 2);
}

const INPUTS = [];
for (let s = 1; s <= 3; s++) for (let p = 1; p <= 3; p++) for (let c = 1; c <= 2; c++) INPUTS.push({ s, p, c });

export const CIRCUIT = {
  key: 'circuit',
  pv: 1,
  label: () => 'GLOWING',
  verb: () => 'glowing',
  makeRule(r, sp, tier) {
    return { k: 'true', r: tier <= 0 ? 0 : r.pick(tier === 1 ? [0, 1] : [0, 1, 2]) };
  },
  wrongRule(r, sp, known) {
    for (const k of r.next() < 0.5 ? ['constI', 'share'] : ['share', 'constI']) {
      const c = { k, wrong: 1 };
      if (known.every((o) => level(c, o.i) === o.o)) return c;
    }
    return null;
  },
  outcome: level,
  sig: (rule) => INPUTS.map((i) => level(rule, i)).join(','),
  inputs: () => INPUTS,
  randomInput: (r) => ({ s: r.int(1, 3), p: r.int(1, 3), c: r.int(1, 2) }),
  initInput: () => ({ s: 1, p: 1, c: 1 }),
  rows: () => [
    { label: 'IN A ROW', get: (i) => i.s, step: (i, d = 1) => { i.s = ((i.s - 1 + d + 30) % 3) + 1; } },
    { label: 'ROWS', get: (i) => i.p, step: (i, d = 1) => { i.p = ((i.p - 1 + d + 30) % 3) + 1; } },
    { label: 'CELLS', get: (i) => i.c, step: (i) => { i.c = i.c === 1 ? 2 : 1; } },
  ],
  ruleText(sp, rule) {
    if (rule.k === 'constI') return 'The cell gives a fixed current: rows side by side share it and dim; bulbs in a row do not dim';
    if (rule.k === 'share') return 'Every bulb gets an equal share: twice the bulbs, half the glow';
    const base = 'Bulbs in a row share the voltage and dim a lot';
    return rule.r ? `${base}; extra rows dim them ${rule.r === 1 ? 'a little' : 'more'} (the cell itself resists)` : `${base}; extra rows do not dim them`;
  },
  obsText: (sp, o) => [`${o.i.s} x ${o.i.p}, ${o.i.c} cell${o.i.c > 1 ? 's' : ''}`, `glow ${o.o}`, true],
  outText: (sp, o) => `glow ${o.o}`,
  narrate: (sp, o) => `It lights up with ${o.i.s} bulb${o.i.s > 1 ? 's' : ''} in a row, ${o.i.p} row${o.i.p > 1 ? 's' : ''} side by side, on ${o.i.c} cell${o.i.c > 1 ? 's' : ''}: each bulb glows ${o.o}.`,
  testNarrate: (sp, o) => `You wire ${o.i.s} in a row, ${o.i.p} row${o.i.p > 1 ? 's' : ''}, ${o.i.c} cell${o.i.c > 1 ? 's' : ''}: each bulb glows ${o.o}!`,
  testHint: () => 'A: try it',
  refuteTip: () => ['TIP: a cell keeps its PUSH (voltage), not its current. Compare 1 row with 2 rows, then 1 bulb in a row with 2.'],
  draw(g, sp, i) {
    for (let row = 0; row < i.p; row++) for (let k = 0; k < i.s; k++) {
      g.fillStyle = '#e8c840'; // how bright is the puzzle: the drawing does not tell
      g.fillRect(126 + k * 9, 70 + row * 7, 5, 5);
    }
    g.fillStyle = '#5a4a3a';
    for (let k = 0; k < i.c; k++) g.fillRect(118, 70 + k * 6, 3, 5);
  },
};

export function selfTest() {
  const r = new RNG(2), s = new Set();
  for (let t = 0; t < 20; t++) s.add(CIRCUIT.sig(CIRCUIT.makeRule(r, {}, 2)));
  return { truths: s.size, conflictVsConstI: INPUTS.filter((i) => level({ k: 'true' }, i) !== level({ k: 'constI' }, i)).length };
}
