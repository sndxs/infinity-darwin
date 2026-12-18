// A NEW KIND OF PUZZLE (chemistry only): a pond in equilibrium.
//
// Some chemistry creatures live in a pond where A <=> B runs both ways. The
// player can add A, add B, and cool or heat the pond, and sees which way the
// reaction SHIFTS (Le Chatelier): forward (more B is made), back, or not at
// all, and how strongly. Hackling & Garnett (1985, "Misconceptions of chemical
// equilibrium", Eur. J. Sci. Educ. 7) and later studies found students who
// treat each substance on its own (adding ANY substance makes the reaction go
// forward), who think heating always speeds the forward reaction, and who do
// not see that temperature changes the balance itself. Those are the rivals.
//
// Pushes add up: adding A pushes forward (+1), adding B pushes back (-1),
// heating pushes the heat-absorbing way (+1 if forward absorbs heat, -1 if it
// releases heat); cooling does the opposite. In advanced species A is a solid:
// adding more solid changes nothing (a pure solid is not in the balance).
import { RNG } from '../rng.js';

const T = ['COOL', 'SAME', 'HEAT'];
const WORD = ['strongly BACK', 'BACKWARD', 'does not shift', 'FORWARD', 'strongly FORWARD']; // BACKWARD: 'BACK' is the menu's word (i18n)
const SHORT = ['<<', '<', '=', '>', '>>'];

function shift(rule, i) {
  let s = 0;
  const t = i.t - 1; // -1 cool, 0 same, +1 heat
  if (rule.k === 'anyForward') s = i.a + i.b + t * (rule.endo ? 1 : -1);
  else if (rule.k === 'heatForward') s = i.a - i.b + t;
  else if (rule.k === 'noTemp') s = i.a - i.b;
  else s = (rule.solid ? 0 : i.a) - i.b + t * (rule.endo ? 1 : -1);
  return Math.max(-2, Math.min(2, s)) + 2;
}

const INPUTS = [];
for (let a = 0; a < 2; a++) for (let b = 0; b < 2; b++) for (let t = 0; t < 3; t++) INPUTS.push({ a, b, t });

export const EQUILIBRIUM = {
  key: 'shift',
  pv: 1,
  label: () => 'POND',
  verb: () => 'tending its pond',
  makeRule(r, sp, tier) {
    return { k: 'true', endo: r.int(0, 1), solid: tier >= 2 && r.next() < 0.5 ? 1 : 0 };
  },
  wrongRule(r, sp, known) {
    const ks = ['anyForward', 'heatForward', 'noTemp'];
    for (let t = 0; t < 9; t++) {
      const c = { k: r.pick(ks), endo: r.int(0, 1), wrong: 1 };
      if (known.every((o) => shift(c, o.i) === o.o)) return c;
    }
    return null;
  },
  outcome: shift,
  vary: (o) => (o === 2 ? 3 : 4 - o), // the other way (a balanced one drifts forward)
  sig: (rule) => INPUTS.map((i) => shift(rule, i)).join(''),
  inputs: () => INPUTS,
  randomInput: (r) => ({ a: r.int(0, 1), b: r.int(0, 1), t: r.int(0, 2) }),
  initInput: () => ({ a: 1, b: 0, t: 1 }),
  rows: () => [
    { label: 'ADD A', get: (i) => (i.a ? 'YES' : 'NO'), step: (i) => { i.a = 1 - i.a; } },
    { label: 'ADD B', get: (i) => (i.b ? 'YES' : 'NO'), step: (i) => { i.b = 1 - i.b; } },
    { label: 'POND', get: (i) => T[i.t], step: (i, d = 1) => { i.t = (i.t + d + 30) % 3; } },
  ],
  ruleText(sp, rule) {
    const heat = rule.endo ? 'heat pushes it forward, cold back' : 'heat pushes it back, cold forward';
    if (rule.k === 'anyForward') return `Adding A OR B makes it go forward; ${heat}`;
    if (rule.k === 'heatForward') return 'More A forward, more B back; heating always pushes it forward';
    if (rule.k === 'noTemp') return 'More A forward, more B back; temperature does nothing';
    return `${rule.solid ? 'A is a solid: more A does nothing' : 'More A pushes it forward'}; more B pushes it back; ${heat}`;
  },
  obsText: (sp, o) => [[o.i.a ? '+A' : '', o.i.b ? '+B' : '', o.i.t === 1 ? '' : T[o.i.t].toLowerCase()].filter(Boolean).join(' ') || 'nothing', SHORT[o.o], true],
  outText: (sp, o) => WORD[o.o],
  narrate: (sp, o) => `${o.i.a || o.i.b ? `Some ${[o.i.a ? 'A' : '', o.i.b ? 'B' : ''].filter(Boolean).join(' and ')} washes into its pond` : 'Nothing washes into its pond'}${o.i.t === 1 ? '' : o.i.t ? ' as the sun heats it' : ' as night cools it'}: the reaction ${WORD[o.o].includes('shift') ? 'does not shift' : `shifts ${WORD[o.o]}`}.`,
  testNarrate: (sp, o) => `You ${[o.i.a ? 'add A' : '', o.i.b ? 'add B' : '', o.i.t === 2 ? 'warm the pond' : o.i.t === 0 ? 'cool the pond' : ''].filter(Boolean).join(', ') || 'change nothing'}: the reaction ${WORD[o.o].includes('shift') ? 'does not shift' : `shifts ${WORD[o.o]}`}!`,
  testHint: () => 'A: try it',
  refuteTip: () => ['TIP: the balance pushes BACK against each change. Test each change alone: add A only, add B only, heat only.'],
  draw(g, sp, i) {
    g.fillStyle = '#6aa0c8'; g.fillRect(122, 74, 40, 8);
    if (i.a) { g.fillStyle = '#c85a3a'; g.fillRect(126, 70, 4, 4); }
    if (i.b) { g.fillStyle = '#3a9a5a'; g.fillRect(134, 70, 4, 4); }
    if (i.t !== 1) { g.fillStyle = i.t ? '#e0a030' : '#a0c8e8'; g.fillRect(150, 66, 6, 6); }
  },
};

export function selfTest() {
  const r = new RNG(8), s = new Set();
  for (let t = 0; t < 30; t++) s.add(EQUILIBRIUM.sig(EQUILIBRIUM.makeRule(r, {}, 2)));
  return s.size;
}
