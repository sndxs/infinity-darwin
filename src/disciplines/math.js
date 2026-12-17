// MATH puzzles. Every behaviour is a piece of number sense, so knowing some
// maths helps: primes, divisibility, sequences, patterns.
//
//   FEEDING   numbered seeds (1-30): it eats the primes, the squares,
//             the multiples of 3, the divisors of 24...
//   STACKING  each day it builds a tower: day n -> stones. Sequences:
//             arithmetic, geometric, squares, triangular, Fibonacci.
//   FLOCKING  flock size (1-24): divisibility ("joins flocks that split
//             evenly into groups of 4"), remainders, primes.
//   COURTSHIP each suitor dances 3 steps: it prefers the dance that is an
//             arithmetic progression, the symmetric one, the bigger sum...
import { RNG } from '../rng.js';

const INK = '#1d2b26';
export const PUZZLE_VERSION = 2;

const weighted = (r, w) => {
  let total = 0;
  for (const k in w) total += w[k];
  let x = r.next() * total;
  for (const k in w) { x -= w[k]; if (x <= 0) return k; }
  return Object.keys(w)[0];
};
const isPrime = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
const isSquare = (n) => Number.isInteger(Math.sqrt(n));
const TRI = new Set([1, 3, 6, 10, 15, 21, 28]);
const FIB = new Set([1, 2, 3, 5, 8, 13, 21]);

// ---------------------------------------------------------------- FEEDING (number properties)
const SEED_MAX = 30;
const PROP = {
  even: (n) => n % 2 === 0, odd: (n) => n % 2 === 1, prime: isPrime, composite: (n) => n > 1 && !isPrime(n), square: isSquare,
  mult3: (n) => n % 3 === 0, mult4: (n) => n % 4 === 0, mult5: (n) => n % 5 === 0, div24: (n) => 24 % n === 0, div30: (n) => 30 % n === 0,
  tri: (n) => TRI.has(n), fib: (n) => FIB.has(n), big: (n) => n > 15, small: (n) => n <= 10,
};
const NOUN = {
  even: 'even numbers', odd: 'odd numbers', prime: 'prime numbers', composite: 'composite numbers (not prime, not 1)', square: 'perfect squares',
  mult3: 'multiples of 3', mult4: 'multiples of 4', mult5: 'multiples of 5', div24: 'divisors of 24', div30: 'divisors of 30',
  tri: 'triangular numbers (1, 3, 6, 10...)', fib: 'Fibonacci numbers', big: 'numbers above 15', small: 'numbers up to 10',
};
const ADJ = {
  even: 'are even', odd: 'are odd', prime: 'are prime', composite: 'are composite', square: 'are perfect squares',
  mult3: 'are multiples of 3', mult4: 'are multiples of 4', mult5: 'are multiples of 5', div24: 'divide 24', div30: 'divide 30',
  tri: 'are triangular', fib: 'are Fibonacci numbers', big: 'are above 15', small: 'are 10 or less',
};
const W0 = { even: 3, odd: 3, mult3: 2, mult5: 2, prime: 2, square: 1 };
const W1 = { even: 2, odd: 2, prime: 3, composite: 1, square: 2, mult3: 2, mult4: 2, mult5: 2, div24: 2, div30: 1, tri: 1, fib: 1 };
const test = (rule, n) => (rule.k === 'and' ? test(rule.a, n) && test(rule.b, n) : rule.k === 'or' ? test(rule.a, n) || test(rule.b, n) : rule.k === 'not' ? !test(rule.a, n) : !!PROP[rule.k]?.(n));
const NUMS = Array.from({ length: SEED_MAX }, (_, i) => i + 1);
const feed = {
  key: 'feed',
  pv: PUZZLE_VERSION,
  label: () => 'FEEDING',
  verb: () => 'picking numbered seeds',
  makeRule(r, sp, tier) {
    for (let k = 0; k < 100; k++) {
      let rule;
      if (tier >= 2 && r.next() < 0.6) {
        const a = { k: weighted(r, W1) }, b = { k: weighted(r, { ...W1, big: 1, small: 1 }) };
        if (a.k === b.k) continue;
        rule = { k: r.next() < 0.6 ? 'and' : 'or', a, b };
      } else rule = { k: weighted(r, tier === 0 ? W0 : W1) };
      const p = NUMS.filter((n) => test(rule, n)).length;
      if (p >= 4 && p <= 20) return rule;
    }
    return { k: 'even' };
  },
  outcome: (rule, i) => test(rule, i.n),
  sig: (rule) => NUMS.map((n) => (test(rule, n) ? 1 : 0)).join(''),
  inputs: () => NUMS.map((n) => ({ n })),
  randomInput(r, sp, truth) {
    for (let k = 0; k < 4; k++) { const n = r.int(1, SEED_MAX); if (!truth || k >= 2 || test(truth, n) || r.next() < 0.5) return { n }; }
    return { n: 1 };
  },
  initInput: () => ({ n: 12 }),
  dims: [(i) => i.n],
  rows: () => [{ label: 'SEED NUMBER', get: (i) => String(i.n), step: (i, d) => { i.n = ((i.n - 1 + d + SEED_MAX) % SEED_MAX) + 1; } }],
  ruleText(sp, rule) {
    if (rule.k === 'and') { const adj = ADJ[rule.b.k]; return `Eats ${NOUN[rule.a.k]} that ${adj.startsWith('are ') ? `are also ${adj.slice(4)}` : `also ${adj}`}`; }
    if (rule.k === 'or') return `Eats ${NOUN[rule.a.k]}, and also ${NOUN[rule.b.k]}`;
    return `Eats ${NOUN[rule.k] || '?'}`;
  },
  obsText: (sp, o) => [`seed ${o.i.n}`, o.o ? 'EATS' : 'NO', o.o],
  outText: (sp, o) => (o.o ? 'EATS' : 'NO'),
  narrate: (sp, o) => `It finds a seed marked ${o.i.n}. ${o.o ? 'It eats it!' : 'It pushes it away.'}`,
  testNarrate: (sp, o) => `You offer a seed marked ${o.i.n}. ${sp.name} ${o.o ? 'eats it!' : 'pushes it away.'}`,
  testHint: () => 'A: offer',
  draw(g, sp, i) {
    g.fillStyle = '#c89858'; g.beginPath(); g.ellipse(143, 72, 10, 7, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = INK; g.lineWidth = 1; g.stroke();
  },
  drawUI(ui, sp, shown) { ui.text(String(shown.i.n), 143, 69, { size: 7, align: 'center' }); },
};

// ---------------------------------------------------------------- STACKING (sequences)
const DAY_MAX = 7;
function term(rule, n) {
  switch (rule.k) {
    case 'arith': return rule.a + rule.d * (n - 1);
    case 'geom': return rule.a * rule.q ** (n - 1);
    case 'square': return n * n + rule.b;
    case 'tri': return (n * (n + 1)) / 2;
    case 'fib': { let x = rule.a, y = rule.a; for (let i = 2; i < n; i++) [x, y] = [y, x + y]; return n === 1 ? x : y; }
    case 'alt': return n % 2 ? rule.a : rule.b; // alternates
    case 'prop': return rule.m * n; // rival: proportional (the illusion of linearity)
    default: return n;
  }
}
const hunt = {
  key: 'hunt',
  pv: PUZZLE_VERSION,
  label: () => 'STACKING',
  verb: () => 'building its stone tower',
  makeRule(r, sp, tier) {
    const k = tier === 0 ? r.pick(['arith', 'arith', 'arith', 'square']) : weighted(r, { arith: 3, geom: 2, square: 2, tri: 1, fib: 1, ...(tier >= 2 ? { alt: 1 } : {}) });
    if (k === 'arith') return { k, a: r.int(1, 5), d: tier === 0 ? r.int(1, 3) : r.int(2, 5) };
    if (k === 'geom') return { k, a: r.int(1, 3), q: 2 };
    if (k === 'square') return { k, b: tier === 0 ? 0 : r.int(0, 2) };
    if (k === 'fib') return { k, a: r.int(1, 2) };
    if (k === 'alt') { const a = r.int(1, 6); return { k, a, b: a + r.int(2, 5) }; }
    return { k };
  },
  // The illusion of linearity (Van Dooren, De Bock, Janssens & Verschaffel
  // 2008): students extend a straight-line pattern where the growth is not
  // linear. The rival is a proportional or linear rule through the notes so far.
  wrongRule(r, sp, known) {
    if (!known.length) return null;
    const pts = [...known].sort((x, y) => x.i.n - y.i.n);
    const tries = [];
    const o = r.pick(pts);
    if (o.o % o.i.n === 0) tries.push({ k: 'prop', m: o.o / o.i.n, wrong: 1 });
    if (pts.length >= 2) {
      const [p, q] = [pts[0], pts[pts.length - 1]];
      const d = (q.o - p.o) / (q.i.n - p.i.n);
      if (q.i.n !== p.i.n && Number.isInteger(d) && d > 0) { const a = p.o - d * (p.i.n - 1); if (a >= 1) tries.push({ k: 'arith', a, d, wrong: 1 }); }
    }
    return tries.find((t) => known.every((x) => term(t, x.i.n) === x.o)) || null;
  },
  refuteTip: (sp, hyp) => (hyp && (hyp.k === 'arith' || hyp.k === 'prop')
    ? ['TIP: put your notes in day order and look at how much the tower GROWS each day. If the growth itself grows, the pattern is not a straight line (think squares, triangles or doubling).']
    : []),
  outcome: (rule, i) => term(rule, i.n),
  sig: (rule) => Array.from({ length: DAY_MAX }, (_, n) => term(rule, n + 1)).join(','),
  inputs: () => Array.from({ length: DAY_MAX }, (_, n) => ({ n: n + 1 })),
  randomInput: (r) => ({ n: r.int(1, DAY_MAX) }),
  initInput: () => ({ n: 4 }),
  rows: () => [{ label: 'DAY', get: (i) => String(i.n), step: (i, d) => { i.n = ((i.n - 1 + d + DAY_MAX) % DAY_MAX) + 1; } }],
  ruleText(sp, rule) {
    switch (rule.k) {
      case 'arith': return `Arithmetic: ${rule.a} stone${rule.a > 1 ? 's' : ''} on day 1, ${rule.d} more each day (${rule.a}, ${rule.a + rule.d}, ${rule.a + 2 * rule.d}...)`;
      case 'geom': return `Geometric: ${rule.a} stone${rule.a > 1 ? 's' : ''} on day 1, doubling each day (${rule.a}, ${rule.a * 2}, ${rule.a * 4}...)`;
      case 'square': return rule.b ? `Day squared plus ${rule.b} (n x n + ${rule.b})` : 'Day squared (1, 4, 9, 16...)';
      case 'tri': return 'Triangular: 1, 3, 6, 10... (adds one more stone than the day before)';
      case 'fib': return `Fibonacci: ${rule.a}, ${rule.a}, then each day the sum of the two days before`;
      case 'alt': return `Alternates: ${rule.a} stones on odd days, ${rule.b} on even days`;
      case 'prop': return `Proportional: ${rule.m} stone${rule.m > 1 ? 's' : ''} per day (twice the days, twice the stones)`;
      default: return '?';
    }
  },
  obsText: (sp, o) => [`day ${o.i.n}`, `${o.o} stones`, true],
  outText: (sp, o) => `${o.o} stones`,
  narrate: (sp, o) => `On day ${o.i.n} of its tower it stacks ${o.o} stone${o.o === 1 ? '' : 's'}.`,
  testNarrate: (sp, o) => `You count its stones on day ${o.i.n}: ${o.o}!`,
  testHint: () => 'A: count',
  draw(g, sp, i) {
    g.fillStyle = '#9a9488';
    const h = Math.min(i.n, 7);
    for (let k = 0; k < h; k++) g.fillRect(138 - k % 2, 78 - k * 3, 8, 2);
  },
};

// ---------------------------------------------------------------- FLOCKING (divisibility)
const FLOCK_MAX = 24;
function joins(rule, v) {
  switch (rule.k) {
    case 'mult': return v % rule.m === 0;
    case 'rem': return v % rule.m === rule.r;
    case 'div': return rule.m % v === 0;
    case 'prime': return isPrime(v);
    case 'square': return isSquare(v);
    case 'multRange': return v % rule.m === 0 && v <= rule.hi;
    default: return false;
  }
}
const habitat = {
  key: 'habitat',
  pv: PUZZLE_VERSION,
  max: FLOCK_MAX,
  label: () => 'FLOCKING',
  verb: () => 'looking for a flock',
  makeRule(r, sp, tier) {
    const k = tier === 0 ? r.pick(['mult', 'mult', 'div']) : weighted(r, { mult: 3, rem: 2, div: 2, prime: 1, square: 1, ...(tier >= 2 ? { multRange: 2 } : {}) });
    if (k === 'mult') return { k, m: r.int(tier === 0 ? 2 : 3, tier === 0 ? 4 : 6) };
    if (k === 'rem') { const m = r.int(3, 5); return { k, m, r: r.int(1, m - 1) }; }
    if (k === 'div') return { k, m: r.pick([12, 18, 20, 24]) };
    if (k === 'multRange') return { k, m: r.int(2, 4), hi: r.int(10, 18) };
    return { k };
  },
  outcome: (rule, i) => joins(rule, i.v),
  sig: (rule) => Array.from({ length: FLOCK_MAX }, (_, v) => (joins(rule, v + 1) ? 1 : 0)).join(''),
  inputs: () => Array.from({ length: FLOCK_MAX }, (_, v) => ({ v: v + 1 })),
  randomInput: (r) => ({ v: r.int(1, FLOCK_MAX) }),
  initInput: () => ({ v: 6 }),
  rows: () => [{ label: 'FLOCK SIZE', get: (i) => String(i.v), step: (i, d) => { i.v = ((i.v - 1 + d + FLOCK_MAX) % FLOCK_MAX) + 1; } }],
  ruleText(sp, rule) {
    switch (rule.k) {
      case 'mult': return `Joins flocks that split evenly into groups of ${rule.m} (multiples of ${rule.m})`;
      case 'rem': return `Joins flocks that leave ${rule.r} over when split into groups of ${rule.m}`;
      case 'div': return `Joins flocks whose size divides ${rule.m} exactly`;
      case 'prime': return 'Joins only flocks of a prime size';
      case 'square': return 'Joins only flocks that form a square (1, 4, 9, 16)';
      case 'multRange': return `Joins flocks that are multiples of ${rule.m}, up to ${rule.hi} birds`;
      default: return '?';
    }
  },
  obsText: (sp, o) => [`flock of ${o.i.v}`, o.o ? 'JOINS' : 'KEEPS AWAY', o.o],
  outText: (sp, o) => (o.o ? 'JOINS' : 'KEEPS AWAY'),
  narrate: (sp, o) => `A flock of ${o.i.v} passes by. It ${o.o ? 'joins them' : 'keeps away'}.`,
  testNarrate: (sp, o) => `You gather a flock of ${o.i.v} decoys. ${sp.name} ${o.o ? 'joins them!' : 'keeps away.'}`,
  testHint: () => 'A: gather',
  draw(g, sp, i) {
    g.fillStyle = INK;
    for (let k = 0; k < i.v; k++) g.fillRect(120 + (k % 8) * 6, 62 + Math.floor(k / 8) * 6, 3, 2);
  },
};

// ---------------------------------------------------------------- COURTSHIP (dance patterns)
// a dance is 3 steps, each 1-5
const dance = (t) => `${t[0]}-${t[1]}-${t[2]}`;
const randT = (r) => [r.int(1, 5), r.int(1, 5), r.int(1, 5)];
const FEAT = {
  arith: (t) => (t[1] - t[0] === t[2] - t[1] ? 1 : 0), // constant step
  sym: (t) => (t[0] === t[2] ? 1 : 0), // palindrome
  rise: (t) => (t[0] < t[1] && t[1] < t[2] ? 1 : 0),
  sum: (t) => t[0] + t[1] + t[2],
  evenSum: (t) => ((t[0] + t[1] + t[2]) % 2 === 0 ? 1 : 0),
  prod: (t) => t[0] * t[1] * t[2],
};
const FEAT_TEXT = {
  arith: 'the dance whose steps change by the same amount (an arithmetic pattern)', sym: 'the symmetric dance (first step = last step)',
  rise: 'the dance that keeps rising', sum: 'the dance with the bigger total', evenSum: 'a dance with an even total', prod: 'the dance with the bigger product',
};
const TIE_TEXT = {
  arith: 'the evenly changing dance', sym: 'the symmetric dance', rise: 'the rising dance',
  sum: 'the bigger total', evenSum: 'an even total', prod: 'the bigger product',
};
function score(rule, t) { const x = FEAT[rule.f](t); return rule.min ? -x : x; }
function pick(rule, a, b) {
  const sa = score(rule, a), sb = score(rule, b);
  if (sa !== sb) return sa > sb ? 0 : 1;
  if (rule.tie) { const ta = score(rule.tie, a), tb = score(rule.tie, b); if (ta !== tb) return ta > tb ? 0 : 1; }
  return -1;
}
let sample = null;
function sampleInputs() {
  if (sample) return sample;
  const r = new RNG(781);
  sample = [];
  for (let i = 0; i < 240; i++) {
    const a = randT(r), b = randT(r);
    if (i % 4 === 0) { const s = r.int(1, 2), x = r.int(1, 5 - 2 * s); b.splice(0, 3, x, x + s, x + 2 * s); }
    if (i % 4 === 1) b[2] = b[0];
    sample.push({ a, b });
  }
  return sample;
}
let all = null;
const allInputs = () => {
  if (all) return all;
  all = [];
  for (let i = 0; i < 15625; i++) { const d = []; let x = i; for (let k = 0; k < 6; k++) { d.push((x % 5) + 1); x = Math.floor(x / 5); } all.push({ a: d.slice(0, 3), b: d.slice(3) }); }
  return all;
};
const court = {
  key: 'court',
  pv: PUZZLE_VERSION,
  label: () => 'COURTSHIP',
  verb: () => 'watching dances',
  legend: 'dance steps',
  makeRule(r, sp, tier) {
    const f = tier === 0 ? r.pick(['arith', 'sym', 'sum']) : r.pick(Object.keys(FEAT));
    const rule = { f, min: false, tie: null };
    if (tier >= 2 && r.next() < 0.55) rule.tie = { f: r.pick(['sum', 'prod'].filter((x) => x !== f)), min: false };
    return rule;
  },
  outcome: (rule, i) => pick(rule, i.a, i.b),
  sig: (rule) => sampleInputs().map((i) => pick(rule, i.a, i.b) + 1).join(''),
  inputs: allInputs,
  randomInput(r) {
    const a = randT(r), b = randT(r);
    if (r.next() < 0.3) { const s = r.int(0, 2), x = r.int(1, 5 - 2 * s); (r.next() < 0.5 ? a : b).splice(0, 3, x, x + s, x + 2 * s); }
    else if (r.next() < 0.3) { const t = r.next() < 0.5 ? a : b; t[2] = t[0]; }
    return { a, b };
  },
  initInput: (r) => ({ a: randT(r), b: [1, 2, 3] }),
  dims: [0, 1, 2].map((k) => (x) => x.b[k]),
  rows: () => [1, 2, 3].map((n, t) => ({
    label: `DECOY STEP ${n}`, get: (i) => String(i.b[t]), step: (i, d) => { i.b[t] = ((i.b[t] - 1 + d + 5) % 5) + 1; },
  })),
  suitorText: dance,
  ruleText(sp, rule) {
    let s = `Chooses ${FEAT_TEXT[rule.f]}`;
    // the tie-breaker is said briefly, without the bracketed explanation
    if (rule.tie) s = `Chooses ${rule.f === 'arith' ? 'the evenly changing dance (steps change by the same amount)' : FEAT_TEXT[rule.f].replace(/ \([^)]*\)/, '')}; if tied, ${TIE_TEXT[rule.tie.f]}`;
    return s;
  },
  obsText: (sp, o) => [`${dance(o.i.a)} vs ${dance(o.i.b)}`, o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE', o.o >= 0],
  outText: (sp, o) => (o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE'),
  narrate: (sp, o) => `Two suitors dance: ${dance(o.i.a)} and ${dance(o.i.b)}. ${o.o === 0 ? 'It chooses the one on the left.' : o.o === 1 ? 'It chooses the one on the right.' : 'It ignores both.'}`,
  testNarrate: (sp, o) => (o.o === 1 ? `${sp.name} chooses your decoy's dance (${dance(o.i.b)})!` : o.o === 0 ? `${sp.name} prefers the rival's dance (${dance(o.i.a)}).` : `${sp.name} ignores both dances.`),
  testHint: () => 'A: dance',
};

export const MATH = { feed, hunt, habitat, court };
