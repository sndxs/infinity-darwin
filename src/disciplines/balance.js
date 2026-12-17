// A NEW KIND OF PUZZLE: compare two sides (proportional reasoning).
//
// Siegler (1976, "Three aspects of cognitive development") gave children
// balance-scale problems and found they follow rules: Rule I looks only at the
// weights; Rule II uses distance only when the weights tie; Rule III sees both
// but guesses when they conflict; Rule IV compares weight x distance. Only
// "conflict" problems (more weight on one side, more distance on the other)
// tell the rules apart. Noelting (1980, the orange-juice task) found the same
// with ratios: many compare juice MINUS water (an additive strategy) instead of
// the proportion. So the creature looks at two sides and picks one (or calls it
// even); the player must find what it compares. Each discipline uses a classic:
//
//   Physics    SEESAW    weights x distance from the pivot (torque).
//   Chemistry  NEUTRAL   strength x volume of an acid: which beaker uses up
//                        more chalk (amount of substance, c x V).
//   Biology    PONDS     food per fish (the ideal free distribution, Milinski
//                        1979): a fish joins the pond with more food PER fish.
//   Math       JUICE     which jug tastes stronger: juice / (juice + water).
//
// A creature cannot tell tiny differences apart: it calls the sides even when
// they differ by less than its threshold `m` (m = 1: it sees every difference).
// The misconception rules (Rule I, Rule II, the additive rule) are rivals; only
// conflict problems rule them out.
import { RNG } from '../rng.js';

const KINDS = {
  Physics: {
    label: 'SEESAW', verb: 'playing on a seesaw', a: 'WEIGHTS', b: 'DISTANCE', an: 'weights', bn: 'distance',
    kind: 'product', addSign: 1,
    side: (s, x, y) => `${x} weight${x > 1 ? 's' : ''} at ${y} step${y > 1 ? 's' : ''}`,
    pick: ['it tips LEFT', 'it tips RIGHT', 'it stays LEVEL'], unit: 'turning effects',
    say: 'The seesaw', truth: 'weights x distance (the turning effect)',
    tip: 'TIP: try a CONFLICT case: more weights on one side, but farther out on the other side.',
  },
  Chemistry: {
    label: 'NEUTRAL', verb: 'neutralising chalk', a: 'STRENGTH', b: 'CUPS', an: 'strength', bn: 'cups',
    kind: 'product', addSign: 1,
    side: (s, x, y) => `${y} cup${y > 1 ? 's' : ''} of strength-${x} acid`,
    pick: ['LEFT eats more chalk', 'RIGHT eats more chalk', 'both eat the SAME'], unit: 'amounts of acid',
    say: 'It pours both beakers on chalk', truth: 'strength x cups (the amount of acid)',
    tip: 'TIP: try a case where one beaker is STRONGER but the other has MORE cups.',
  },
  Biology: {
    label: 'PONDS', verb: 'choosing a pond', a: 'FOOD', b: 'FISH', an: 'food', bn: 'fish already there',
    kind: 'ratio', addSign: -1,
    side: (s, x, y) => `${x} food, ${y} fish`,
    pick: ['it joins LEFT', 'it joins RIGHT', 'it cannot decide'],
    say: 'It looks at two ponds', truth: 'food per fish',
    tip: 'TIP: try a pond with MORE food but also MORE fish. Does the food alone decide?',
  },
  Math: {
    label: 'JUICE', verb: 'tasting juice', a: 'JUICE', b: 'WATER', an: 'juice', bn: 'water',
    kind: 'juice', addSign: -1,
    side: (s, x, y) => `${x} juice + ${y} water`,
    pick: ['LEFT tastes stronger', 'RIGHT tastes stronger', 'they taste the SAME'],
    say: 'It tastes two jugs', truth: 'juice / (juice + water), the share of juice',
    tip: 'TIP: compare SHARES, not differences: 2 juice + 1 water and 4 juice + 2 water taste the same.',
  },
};

// [left, right] values to compare (cross-multiplied for ratios: no fractions)
function sides(k, i) {
  const { la, lb, ra, rb } = i;
  if (k === 'product') return [la * lb, ra * rb];
  if (k === 'ratio') return [la * rb, ra * lb];
  if (k === 'juice') return [la * (ra + rb), ra * (la + lb)];
  return [0, 0];
}

const cmp = (l, r, m) => (Math.abs(l - r) < m ? 2 : l > r ? 0 : 1);

function decide(K, rule, i) {
  const m = rule.m || 1;
  if (rule.k === 'true') { const [l, r] = sides(K.kind, i); return cmp(l, r, m); }
  if (rule.k === 'onlyA') return cmp(i.la, i.ra, 1);
  if (rule.k === 'onlyB') return K.addSign > 0 ? cmp(i.lb, i.rb, 1) : cmp(i.rb, i.lb, 1);
  if (rule.k === 'aThenB') return i.la !== i.ra ? cmp(i.la, i.ra, 1) : (K.addSign > 0 ? cmp(i.lb, i.rb, 1) : cmp(i.rb, i.lb, 1));
  if (rule.k === 'add') return cmp(i.la + K.addSign * i.lb, i.ra + K.addSign * i.rb, 1);
  return 2;
}

const RANGE = [1, 2, 3, 4];
function allInputs() {
  const out = [];
  for (const la of RANGE) for (const lb of RANGE) for (const ra of RANGE) for (const rb of RANGE) out.push({ la, lb, ra, rb });
  return out;
}
const INPUTS = allInputs();

const RULE_TEXT = {
  onlyA: (K) => `Only look at the ${K.an}: more wins`,
  onlyB: (K) => `Only look at the ${K.bn}: ${K.addSign < 0 ? 'fewer' : 'more'} wins`,
  aThenB: (K) => `Look at the ${K.an} first; the ${K.bn} only break a tie`,
  add: (K) => (K.addSign > 0 ? `Add ${K.an} and ${K.bn}; the bigger sum wins` : `${K.an[0].toUpperCase()}${K.an.slice(1)} MINUS ${K.bn}; the bigger difference wins`),
};

function make(disc) {
  const K = KINDS[disc];
  const B = {
    key: 'balance',
    pv: 1,
    label: () => K.label,
    verb: () => K.verb,
    // the science is the same for every species; what differs is how fine a
    // difference it notices
    makeRule(r, sp, tier) {
      return { k: 'true', m: tier <= 0 ? 1 : r.pick(tier === 1 ? [1, 2] : [1, 2, 3]) };
    },
    // the documented wrong rules: Siegler's Rule I and II, the additive rule
    wrongRule(r, sp, known) {
      const ks = ['onlyA', 'aThenB', 'add', 'onlyB'];
      for (let t = 0; t < 12; t++) {
        const c = { k: r.pick(ks), wrong: 1 };
        if (known.every((o) => decide(K, c, o.i) === o.o)) return c;
      }
      return null;
    },
    outcome: (rule, i) => decide(K, rule, i),
    vary: (o) => (o === 0 ? 1 : 0), // a contrary individual picks the other side
    sig: (rule) => INPUTS.map((i) => decide(K, rule, i)).join(''),
    inputs: () => INPUTS,
    randomInput: (r) => ({ la: r.int(1, 4), lb: r.int(1, 4), ra: r.int(1, 4), rb: r.int(1, 4) }),
    initInput: () => ({ la: 2, lb: 1, ra: 1, rb: 2 }),
    rows: () => [
      ['LEFT ' + K.a, 'la'], ['LEFT ' + K.b, 'lb'], ['RIGHT ' + K.a, 'ra'], ['RIGHT ' + K.b, 'rb'],
    ].map(([label, f]) => ({ label, get: (i) => i[f], step: (i, d = 1) => { i[f] = ((i[f] - 1 + d + 40) % 4) + 1; } })),
    ruleText(sp, rule) {
      if (rule.k !== 'true') return RULE_TEXT[rule.k](K);
      if (rule.m <= 1) return `Compares ${K.truth}`;
      return `Compares ${K.truth}; ${K.unit ? `calls it even when the ${K.unit} differ by less than ${rule.m}` : rule.m === 2 ? 'only notices clear differences' : 'only notices big differences'}`;
    },
    obsText: (sp, o) => [`${o.i.la}/${o.i.lb} vs ${o.i.ra}/${o.i.rb}`, ['LEFT', 'RIGHT', 'EVEN'][o.o], true],
    outText: (sp, o) => ['LEFT', 'RIGHT', 'EVEN'][o.o],
    narrate: (sp, o) => `${K.say}: ${K.side(sp, o.i.la, o.i.lb)} on the left, ${K.side(sp, o.i.ra, o.i.rb)} on the right: ${K.pick[o.o]}.`,
    testNarrate: (sp, o) => `You set it up: ${K.side(sp, o.i.la, o.i.lb)} on the left, ${K.side(sp, o.i.ra, o.i.rb)} on the right: ${K.pick[o.o]}!`,
    testHint: () => 'A: try it',
    refuteTip: () => [K.tip],
    draw(g, sp, i) {
      g.fillStyle = '#5a4a3a';
      g.fillRect(118, 86, 56, 2); // the beam
      g.fillRect(145, 88, 2, 4);  // the pivot
      const col = ['#3a6ec8', '#c85a3a'];
      [[i.la, i.lb, -1], [i.ra, i.rb, 1]].forEach(([a, b, s], k) => {
        g.fillStyle = col[k];
        const x = 145 + s * (b * 6) - 2;
        for (let h = 0; h < a; h++) g.fillRect(x, 82 - h * 4, 5, 3);
      });
    },
  };
  return B;
}

export const BALANCE = Object.fromEntries(Object.keys(KINDS).map((d) => [d, make(d)]));
export const balanceFor = (sp) => BALANCE[sp.disc] || BALANCE.Math;
// how many inputs are CONFLICT items that separate the true rule from Rule I
export function selfTest() {
  const out = {};
  for (const [d, B] of Object.entries(BALANCE)) {
    const t = B.makeRule(new RNG(1), { disc: d }, 0);
    out[d] = ['onlyA', 'aThenB', 'add', 'onlyB'].map((k) => INPUTS.filter((i) => B.outcome(t, i) !== B.outcome({ k }, i)).length);
  }
  return out;
}
