// A NEW KIND OF PUZZLE: several causes at once (multivariable causality).
//
// Kuhn (2007, "Reasoning about multiple variables: control of variables is not
// the only challenge") and Kuhn, Iordanou, Pease & Wirkala (2008) found that
// even students who run controlled experiments struggle to (1) tell which of
// several factors really matter and which do not, and (2) combine the effects
// of the ones that do to PREDICT an outcome. Here a few ON/OFF factors set a
// number; some factors add to it, some change nothing, and at higher levels
// two factors interact. Each discipline uses a classic case:
//
//   Physics    SWINGING   the pendulum task (Inhelder & Piaget 1958): only the
//                         rope length sets the swing time; a heavy load does
//                         not (a famous misconception); a big push matters
//                         only a little, and only for advanced species.
//   Chemistry  DISSOLVING reaction rate (collision theory): heat, powder
//                         (surface area) and stirring speed it up; the colour
//                         of the flask cannot.
//   Biology    GROWING    a nestling's daily growth: warmth, extra food and
//                         long days can matter; being sung to cannot.
//   Math       SCORING    a card game: each card is worth points, and two cards
//                         together may give a bonus (an interaction).
//
// A factor marked `myth` never matters in the true rule; it turns up in rival
// ideas, so knowing the science lets you rule those out before testing.
import { RNG } from '../rng.js';
import { T } from '../i18n.js';

const KINDS = {
  Physics: {
    label: 'SWINGING', verb: 'swinging from a vine', unit: 'ticks', sign: 1, base: [2, 4],
    out: (v) => `${v} tick${v === 1 ? '' : 's'}`,
    factors: [
      { name: 'ROPE', off: 'SHORT', on: 'LONG', tag: 'long', must: true, e: [2, 3] },
      { name: 'LOAD', off: 'LIGHT', on: 'HEAVY', tag: 'heavy', myth: true },
      { name: 'PUSH', off: 'SMALL', on: 'BIG', tag: 'push', minTier: 2, e: [1, 1] },
    ],
    say: (on) => `It swings from a vine${on.length ? ` (${on.join(', ')})` : ''}`,
    test: 'You set up its vine',
    result: (v) => `one swing takes ${v} tick${v === 1 ? '' : 's'}`,
  },
  Chemistry: {
    label: 'DISSOLVING', verb: 'dissolving its fizzy pebbles', unit: 's', sign: -1, base: [9, 12],
    out: (v) => `${v} s`,
    factors: [
      { name: 'WATER', off: 'COLD', on: 'HOT', tag: 'hot', e: [2, 3] },
      { name: 'PEBBLE', off: 'WHOLE', on: 'POWDER', tag: 'powder', e: [2, 3] },
      { name: 'STIRRED', off: 'NO', on: 'YES', tag: 'stir', e: [1, 2] },
      { name: 'FLASK', off: 'CLEAR', on: 'BLUE', tag: 'blue', myth: true },
    ],
    say: (on) => `It drops a fizzy pebble in water${on.length ? ` (${on.join(', ')})` : ''}`,
    test: 'You prepare its pebble and water',
    result: (v) => `it fizzes away in ${v} s`,
  },
  Biology: {
    label: 'GROWING', verb: 'feeding its chick', unit: 'g', sign: 1, base: [1, 3],
    out: (v) => `${v} g`,
    factors: [
      { name: 'NEST', off: 'COOL', on: 'WARM', tag: 'warm', e: [1, 3] },
      { name: 'FOOD', off: 'USUAL', on: 'EXTRA', tag: 'food', e: [1, 3] },
      { name: 'DAYS', off: 'SHORT', on: 'LONG', tag: 'days', e: [1, 2] },
      { name: 'SONG', off: 'NO', on: 'YES', tag: 'song', myth: true },
    ],
    say: (on) => `Its chick grows for a day${on.length ? ` (${on.join(', ')})` : ''}`,
    test: 'You set up the nest',
    result: (v) => `the chick gains ${v} g`,
  },
  Math: {
    label: 'SCORING', verb: 'playing its card game', unit: 'pts', sign: 1, base: [0, 2],
    out: (v) => `${v} pt${v === 1 ? '' : 's'}`,
    factors: [
      { name: 'RED CARD', off: 'NO', on: 'YES', tag: 'red', e: [1, 4] },
      { name: 'BLUE CARD', off: 'NO', on: 'YES', tag: 'blue', e: [1, 4] },
      { name: 'GREEN CARD', off: 'NO', on: 'YES', tag: 'green', e: [1, 4] },
    ],
    say: (on) => `It plays a hand${on.length ? ` (${on.join(', ')})` : ' with no cards'}`,
    test: 'You deal it a hand',
    result: (v) => `it scores ${v} point${v === 1 ? '' : 's'}`,
    interactAlways: true,
  },
};

const kindOf = (sp) => KINDS[sp.disc] || KINDS.Math;

function value(K, rule, f) {
  let v = rule.b;
  rule.e.forEach((e, k) => { if (f[k]) v += K.sign * e; });
  if (rule.x && f[rule.x.i] && f[rule.x.j]) v += K.sign * rule.x.v;
  return Math.max(0, v);
}

function allInputs(K) {
  const n = K.factors.length, out = [];
  for (let m = 0; m < 1 << n; m++) out.push({ f: Array.from({ length: n }, (_, k) => (m >> k) & 1) });
  return out;
}

function make(disc) {
  const K = KINDS[disc];
  const n = K.factors.length;
  const inputs = allInputs(K);
  const B = {
    key: 'factors',
    pv: 1,
    label: () => K.label,
    verb: () => K.verb,
    makeRule(r, sp, tier) {
      const e = K.factors.map(() => 0);
      const can = K.factors.map((F, k) => (!F.myth && !F.must && (F.minTier ?? 0) <= tier ? k : -1)).filter((k) => k >= 0);
      K.factors.forEach((F, k) => { if (F.must) e[k] = r.int(F.e[0], F.e[1]); });
      const hasMust = K.factors.some((F) => F.must) ? 1 : 0;
      const total = tier === 0 ? r.int(1, 2) : tier === 1 ? 2 : r.int(2, 3);
      const want = Math.max(1 - hasMust, total - hasMust);
      for (let t = 0; t < want && can.length; t++) {
        const k = can.splice(r.int(0, can.length - 1), 1)[0];
        e[k] = r.int(K.factors[k].e[0], K.factors[k].e[1]);
      }
      const rule = { k: 'add', b: r.int(K.base[0], K.base[1]), e };
      const causes = e.map((x, k) => (x ? k : -1)).filter((k) => k >= 0);
      if (causes.length >= 2 && (tier >= 2 || (K.interactAlways && tier >= 1)) && r.next() < 0.45) {
        const [i, j] = causes.slice(0, 2);
        rule.x = { i, j, v: r.int(1, 3) };
      }
      // keep the outcome positive whatever the factors
      if (K.sign < 0) rule.b = Math.max(rule.b, e.reduce((a, x) => a + x, 0) + (rule.x?.v || 0) + 1);
      return rule;
    },
    // rivals: a myth factor that "matters", or a factor that really matters left out
    wrongRule(r, sp, known) {
      const myths = K.factors.map((F, k) => (F.myth ? k : -1)).filter((k) => k >= 0);
      for (let t = 0; t < 30; t++) {
        const base = B.makeRule(r, sp, 1);
        if (myths.length) base.e[r.pick(myths)] = r.int(1, 3);
        else { const k = r.int(0, n - 1); base.e = base.e.map(() => 0); base.e[k] = r.int(2, 5); base.single = 1; delete base.x; } // "only this one matters": no interaction either
        base.wrong = 1;
        if (known.every((o) => value(K, base, o.i.f) === o.o)) return base;
      }
      return null;
    },
    outcome: (rule, i) => value(K, rule, i.f),
    sig: (rule) => inputs.map((i) => value(K, rule, i.f)).join(','),
    inputs: () => inputs,
    randomInput: (r) => ({ f: Array.from({ length: n }, () => r.int(0, 1)) }),
    initInput: () => ({ f: Array.from({ length: n }, () => 0) }),
    rows: () => K.factors.map((F, k) => ({
      label: F.name, get: (i) => (i.f[k] ? F.on : F.off), step: (i) => { i.f[k] = i.f[k] ? 0 : 1; },
    })),
    ruleText(sp, rule) {
      const parts = [];
      const nm = (k) => `${K.factors[k].name} ${K.factors[k].on}`;
      // each part is translated here: nested three deep, the whole sentence is past the dictionary's reach
      rule.e.forEach((e, k) => { if (e) parts.push(T(`${nm(k)} ${K.sign > 0 ? 'adds' : 'takes off'} ${K.out(e)}`)); });
      if (rule.x) parts.push(T(`${nm(rule.x.i)} together with ${nm(rule.x.j)} ${K.sign > 0 ? 'adds' : 'takes off'} ${K.out(rule.x.v)} more`));
      const none = K.factors.filter((F, k) => !rule.e[k]).map((F) => F.name.toLowerCase());
      return `Starts at ${K.out(rule.b)}; ${parts.join('; ') || 'nothing changes it'}${none.length ? `; ${T(`${none.join(' and ')} change${none.length === 1 ? 's' : ''} nothing`)}` : ''}`;
    },
    obsText(sp, o) {
      const on = K.factors.filter((F, k) => o.i.f[k]).map((F) => F.tag);
      return [on.length ? on.map((g) => T(g)).join('+') : T('none'), K.out(o.o), true]; // each tag on its own: hot+stir is no key
    },
    outText: (sp, o) => K.out(o.o),
    narrate(sp, o) {
      const on = K.factors.map((F, k) => `${F.name.toLowerCase()} ${(o.i.f[k] ? F.on : F.off).toLowerCase()}`);
      return `${K.say(on)}: ${K.result(o.o)}.`;
    },
    testNarrate(sp, o) {
      const on = K.factors.map((F, k) => `${F.name.toLowerCase()} ${(o.i.f[k] ? F.on : F.off).toLowerCase()}`);
      return `${K.test} (${on.join(', ')}): ${K.result(o.o)}!`;
    },
    testHint: () => 'A: try it',
    refuteTip: (sp, hyp) => ['TIP: several things can matter at once. Find each factor\'s effect with tests that change only that factor, then ADD the effects up to predict.'],
    draw(g, sp, i) {
      K.factors.forEach((F, k) => {
        g.fillStyle = i.f[k] ? '#3a6ec8' : '#d8d0c0';
        g.fillRect(124 + k * 10, 74, 7, 7);
      });
    },
  };
  return B;
}

export const FACTORS = Object.fromEntries(Object.keys(KINDS).map((d) => [d, make(d)]));
export const factorsFor = (sp) => FACTORS[sp.disc] || FACTORS.Math;
export { kindOf };
// a deterministic check that every discipline's puzzle is well formed
export function selfTest() {
  const out = {};
  for (const [d, B] of Object.entries(FACTORS)) {
    const r = new RNG(7);
    const sigs = new Set();
    for (let t = 0; t < 40; t++) sigs.add(B.sig(B.makeRule(r, { disc: d }, t % 3)));
    out[d] = sigs.size;
  }
  return out;
}
