// PHYSICS puzzles. Each behaviour follows a real physical law, so knowing
// physics helps: some rival ideas break a law (a ball cannot bounce higher
// than it fell) and can be ruled out before any test.
//
//   ABSORBING  light of a colour (frequency) and a brightness: the
//              photoelectric threshold (frequency matters, brightness does
//              not), a resonance band. The classical idea "bright enough
//              light always works" turns up as a rival.
//   BOUNCING   drop height -> bounce height: restitution (a fixed fraction),
//              a fixed energy loss, perfectly elastic. Never higher than the drop.
//   FLOATING   liquid density and a load of pebbles -> floats or sinks: it
//              floats when the liquid is at least as dense as its body,
//              and each pebble makes the body denser. Rival: heavy things sink.
//   COURTSHIP  calls of two suitors: frequency (resonance with its own),
//              amplitude, tempo.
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

// ---------------------------------------------------------------- ABSORBING (light)
// colours in order of frequency (and photon energy)
export const LIGHT = ['red', 'orange', 'yellow', 'green', 'blue', 'violet', 'ultraviolet'];
const LIGHT_HEX = ['#e04848', '#f08a30', '#e8c830', '#3fae48', '#4070e0', '#8a4ad8', '#c8a8f8'];
const BRIGHT = 6;
function absorbs(rule, i) {
  switch (rule.k) {
    case 'photo': return i.c >= rule.f; // above the threshold frequency, any brightness
    case 'band': return Math.abs(i.c - rule.f) <= rule.w; // a resonance band
    case 'photoBright': return i.c >= rule.f && i.b >= rule.b; // threshold + enough photons to notice
    case 'heat': return i.b >= rule.b; // classical: bright enough light (a rival idea only)
    case 'heatRed': return i.c <= rule.f; // "redder light carries more energy" (a misconception)
    default: return false;
  }
}
const light = (c) => (c === 6 ? 'ultraviolet' : `${LIGHT[c]} light`);
const feed = {
  key: 'feed',
  pv: PUZZLE_VERSION,
  label: () => 'ABSORBING',
  verb: () => 'soaking up light',
  makeRule(r, sp, tier) {
    const k = tier === 0 ? r.pick(['photo', 'photo', 'band']) : tier === 1 ? r.pick(['photo', 'band', 'band']) : r.pick(['photo', 'band', 'photoBright']);
    if (k === 'photo') return { k, f: r.int(2, 5) };
    if (k === 'band') return { k, f: r.int(1, 5), w: tier === 0 ? 1 : r.int(0, 1) };
    return { k, f: r.int(2, 4), b: r.int(2, 4) };
  },
  // rivals that fit the notes so far but contradict how light works
  wrongRule(r, sp, known) {
    const k = r.pick(['heat', 'heatRed']);
    for (let t = 0; t < 12; t++) {
      const rule = k === 'heat' ? { k, b: r.int(2, 5), wrong: 1 } : { k, f: r.int(1, 4), wrong: 1 };
      if (known.every((o) => absorbs(rule, o.i) === o.o)) return rule;
    }
    return null;
  },
  outcome: absorbs,
  sig: (rule) => LIGHT.flatMap((_, c) => Array.from({ length: BRIGHT }, (_, b) => (absorbs(rule, { c, b: b + 1 }) ? 1 : 0))).join(''),
  inputs: () => LIGHT.flatMap((_, c) => Array.from({ length: BRIGHT }, (_, b) => ({ c, b: b + 1 }))),
  randomInput: (r) => ({ c: r.int(0, LIGHT.length - 1), b: r.int(1, BRIGHT) }),
  initInput: () => ({ c: 3, b: 3 }),
  dims: [(i) => i.c, (i) => i.b],
  rows: () => [
    { label: 'COLOUR', get: (i) => LIGHT[i.c].toUpperCase(), step: (i, d) => { i.c = (i.c + d + LIGHT.length) % LIGHT.length; } },
    { label: 'BRIGHTNESS', get: (i) => String(i.b), step: (i, d) => { i.b = ((i.b - 1 + d + BRIGHT) % BRIGHT) + 1; } },
  ],
  ruleText(sp, rule) {
    switch (rule.k) {
      case 'photo': return `Absorbs light from ${LIGHT[rule.f]} up (a frequency threshold), however dim`;
      case 'band': return rule.w ? `Absorbs only ${LIGHT[rule.f - 1] || LIGHT[0]} to ${LIGHT[Math.min(rule.f + 1, 6)]} light (resonance band), any brightness` : `Absorbs only ${light(rule.f)} (resonance), any brightness`;
      case 'photoBright': return `Absorbs light from ${LIGHT[rule.f]} up, but only at brightness ${rule.b} or more`;
      case 'heat': return `Absorbs any light of brightness ${rule.b} or more, whatever the colour`;
      case 'heatRed': return `Absorbs light from ${LIGHT[rule.f]} down (redder light has more energy)`;
      default: return '?';
    }
  },
  obsText: (sp, o) => [`${LIGHT[o.i.c] || '?'} x${o.i.b}`, o.o ? 'ABSORBS' : 'NO', o.o],
  outText: (sp, o) => (o.o ? 'ABSORBS' : 'NO'),
  narrate: (sp, o) => `A ray of ${light(o.i.c)} (brightness ${o.i.b}) falls on it. ${o.o ? 'It glows, charged with energy!' : 'Nothing happens.'}`,
  testNarrate: (sp, o) => `You shine ${light(o.i.c)} at brightness ${o.i.b}. ${o.o ? `${sp.name} glows, charged with energy!` : 'Nothing happens.'}`,
  testHint: () => 'A: shine',
  draw(g, sp, i) {
    g.fillStyle = LIGHT_HEX[i.c];
    for (let k = 0; k < i.b; k++) g.fillRect(118 + k * 2, 56 + k * 3, 14, 1);
    g.fillRect(120, 54, 3, 3);
  },
};

// ---------------------------------------------------------------- BOUNCING (restitution)
const DROP_MAX = 9;
function bounce(rule, h) {
  switch (rule.k) {
    case 'frac': return Math.floor((h * rule.p) / rule.q);
    case 'loss': return Math.max(0, h - rule.c);
    case 'elastic': return h;
    case 'fracLoss': return Math.max(0, Math.floor((h * rule.p) / rule.q) - 1);
    case 'lin': return Math.max(0, rule.a * h + rule.b); // a rival only: breaks energy conservation
    default: return h;
  }
}
const FRACS = [[1, 2], [2, 3], [3, 4], [1, 3]];
const hunt = {
  key: 'hunt',
  pv: PUZZLE_VERSION,
  label: () => 'BOUNCING',
  verb: () => 'bouncing',
  makeRule(r, sp, tier) {
    const k = tier === 0 ? r.pick(['frac', 'frac', 'loss']) : weighted(r, { frac: 4, loss: 3, elastic: 1, ...(tier >= 2 ? { fracLoss: 2 } : {}) });
    if (k === 'frac' || k === 'fracLoss') { const [p, q] = r.pick(tier === 0 ? FRACS.slice(0, 2) : FRACS); return { k, p, q }; }
    if (k === 'loss') return { k, c: r.int(1, 3) };
    return { k };
  },
  // a rival that fits one note but makes big drops bounce HIGHER than they fell
  wrongRule(r, sp, known) {
    const a = r.int(2, 3);
    const o = known.length ? r.pick(known) : null;
    const b = o ? o.o - a * o.i.n : -r.int(1, 4);
    const rule = { k: 'lin', a, b, wrong: 1 };
    const breaksLaw = Array.from({ length: DROP_MAX }, (_, n) => n + 1).some((h) => bounce(rule, h) > h);
    return breaksLaw && known.every((x) => bounce(rule, x.i.n) === x.o) ? rule : null;
  },
  outcome: (rule, i) => bounce(rule, i.n),
  sig: (rule) => Array.from({ length: DROP_MAX }, (_, n) => bounce(rule, n + 1)).join(','),
  inputs: () => Array.from({ length: DROP_MAX }, (_, n) => ({ n: n + 1 })),
  randomInput: (r) => ({ n: r.int(1, DROP_MAX) }),
  initInput: () => ({ n: 4 }),
  rows: () => [{ label: 'DROP HEIGHT', get: (i) => String(i.n), step: (i, d) => { i.n = ((i.n - 1 + d + DROP_MAX) % DROP_MAX) + 1; } }],
  ruleText(sp, rule) {
    switch (rule.k) {
      case 'frac': return `Bounces back to ${rule.p}/${rule.q} of the drop height, rounded down (it keeps that share of its energy)`;
      case 'loss': return `Bounces ${rule.c} lower than it fell (a fixed energy loss)`;
      case 'elastic': return 'Bounces back to the same height (perfectly elastic)';
      case 'fracLoss': return `Bounces to ${rule.p}/${rule.q} of the drop height, rounded down, minus 1`;
      case 'lin': return `Bounce = ${rule.a} x drop ${rule.b >= 0 ? '+' : '-'} ${Math.abs(rule.b)}`;
      default: return '?';
    }
  },
  obsText: (sp, o) => [`drop ${o.i.n}`, `bounce ${o.o}`, true],
  outText: (sp, o) => `bounce ${o.o}`,
  narrate: (sp, o) => `It drops from height ${o.i.n} and bounces back up to ${o.o}.`,
  testNarrate: (sp, o) => `You lift it to height ${o.i.n} and let go. ${sp.name} bounces back up to ${o.o}!`,
  testHint: () => 'A: drop',
  draw(g, sp, i) {
    // the drop (dotted) and a ruler
    g.fillStyle = '#9a9488';
    for (let k = 0; k <= DROP_MAX; k++) g.fillRect(118, 80 - k * 3, 3, 1);
    g.fillStyle = INK;
    for (let y = 80 - i.n * 3; y < 80; y += 2) g.fillRect(124, y, 1, 1);
    g.fillRect(123, 79 - i.n * 3, 3, 3);
  },
};

// ---------------------------------------------------------------- FLOATING (density)
// Weight is not density (Smith, Carey & Wiser 1985): children think heavy
// things sink. Here the creature can carry pebbles: each one makes its body
// denser (same volume, more mass), so it needs a denser liquid to float. The
// rival "heavy things sink, whatever the liquid" fits some notes; the risky
// test is a heavy load in very dense brine.
const DENS_MAX = 12, LOAD_MAX = 3, PEBBLE = 2; // a pebble adds 2 steps (0.04 g/mL)
const dens = (v) => (1 + (v - 1) * 0.02).toFixed(2); // fresh water 1.00 to brine 1.22 g/mL
const pebbles = (l) => (l === 0 ? 'no pebbles' : l === 1 ? '1 pebble' : `${l} pebbles`);
function floats(rule, i) {
  const l = i.l || 0;
  switch (rule.k) {
    case 'float': return i.v >= rule.v + PEBBLE * l;
    case 'hover': return i.v >= rule.lo + PEBBLE * l && i.v <= rule.hi + PEBBLE * l;
    case 'sinkWrong': return i.v <= rule.v; // "denser liquid pulls it down"
    case 'weight': return l <= rule.w; // "heavy things sink", whatever the liquid
    case 'liquid': return i.v >= rule.v; // "only the liquid matters", the load changes nothing
    default: return false;
  }
}
const habitat = {
  key: 'habitat',
  pv: 3,
  max: DENS_MAX,
  label: () => 'FLOATING',
  verb: () => 'looking for water to float in',
  makeRule(r, sp, tier) {
    if (tier >= 2 && r.next() < 0.35) { const v = r.int(2, 6); return { k: 'hover', lo: v - 1, hi: v + 1 }; }
    return { k: 'float', v: r.int(tier === 0 ? 2 : 1, tier === 0 ? 6 : 8) };
  },
  // rivals that fit the notes but break the idea of density
  wrongRule(r, sp, known) {
    for (let t = 0; t < 16; t++) {
      const k = r.pick(['weight', 'weight', 'liquid', 'sinkWrong']);
      const rule = k === 'weight' ? { k, w: r.int(0, 2), wrong: 1 } : { k, v: r.int(2, 11), wrong: 1 };
      if (known.every((o) => floats(rule, o.i) === o.o)) return rule;
    }
    return null;
  },
  outcome: floats,
  sig: (rule) => habitat.inputs().map((i) => (floats(rule, i) ? 1 : 0)).join(''),
  inputs: () => Array.from({ length: (LOAD_MAX + 1) * DENS_MAX }, (_, k) => ({ v: (k % DENS_MAX) + 1, l: Math.floor(k / DENS_MAX) })),
  randomInput: (r) => ({ v: r.int(1, DENS_MAX), l: r.int(0, LOAD_MAX) }),
  initInput: () => ({ v: 1, l: 0 }),
  rows: () => [
    { label: 'DENSITY', get: (i) => dens(i.v), step: (i, d) => { i.v = ((i.v - 1 + d + DENS_MAX) % DENS_MAX) + 1; } },
    { label: 'PEBBLES', get: (i) => String(i.l || 0), step: (i, d) => { i.l = ((i.l || 0) + d + LOAD_MAX + 1) % (LOAD_MAX + 1); } },
  ],
  ruleText(sp, rule) {
    const per = 'each pebble it carries makes it 0.04 g/mL denser';
    if (rule.k === 'float') return `Body ${dens(rule.v)} g/mL: floats in liquid at least as dense as its body; ${per}`;
    if (rule.k === 'hover') return `Hovers only in liquid ${dens(rule.lo)}-${dens(rule.hi)} g/mL; ${per}`;
    if (rule.k === 'weight') return rule.w === 0 ? 'Floats only when it carries nothing: heavy things sink, whatever the liquid' : `Floats only with ${rule.w} pebble${rule.w > 1 ? 's' : ''} or fewer: heavy things sink, whatever the liquid`;
    if (rule.k === 'liquid') return `Floats in liquid of ${dens(rule.v)} g/mL or more; the pebbles change nothing`;
    return `Floats only in liquids lighter than ${dens(rule.v + 1)} g/mL (denser liquid pulls it down)`;
  },
  obsText: (sp, o) => [`${dens(o.i.v)} g/mL, ${o.i.l || 0} peb`, o.o ? 'FLOATS' : 'SINKS', o.o],
  outText: (sp, o) => (o.o ? 'FLOATS' : 'SINKS'),
  narrate: (sp, o) => `The pond here is ${o.i.v === 1 ? 'fresh water' : 'salty'} (${dens(o.i.v)} g/mL), and it carries ${pebbles(o.i.l || 0)} in its pouch. It ${o.o ? 'floats happily' : 'sinks and climbs out'}.`,
  testNarrate: (sp, o) => `You make the water ${dens(o.i.v)} g/mL and give it ${pebbles(o.i.l || 0)} to carry. ${sp.name} ${o.o ? 'floats happily!' : 'sinks and climbs out.'}`,
  testHint: () => 'A: try it',
  draw(g, sp, i) {
    g.fillStyle = '#d8d0c0';
    g.fillRect(122, 66, 46, 14);
    g.fillStyle = `hsl(200,60%,${78 - i.v * 3}%)`;
    g.fillRect(123, 67, 44, 12);
    g.fillStyle = '#7a7468';
    for (let k = 0; k < (i.l || 0); k++) g.fillRect(126 + k * 5, 62, 3, 3);
  },
};

// ---------------------------------------------------------------- COURTSHIP (calls)
// traits: [frequency 1-5, amplitude 1-5, tempo 1-5]
const call = (t) => `f${t[0]} a${t[1]} t${t[2]}`;
const randT = (r) => [r.int(1, 5), r.int(1, 5), r.int(1, 5)];
function score(rule, t) {
  const x = t[rule.t];
  return rule.k === 'max' ? x : rule.k === 'min' ? -x : -Math.abs(x - rule.v);
}
function pick(rule, a, b) {
  const sa = score(rule, a), sb = score(rule, b);
  if (sa !== sb) return sa > sb ? 0 : 1;
  if (rule.tie) { const ta = score(rule.tie, a), tb = score(rule.tie, b); if (ta !== tb) return ta > tb ? 0 : 1; }
  return -1;
}
let sample = null;
function sampleInputs() {
  if (sample) return sample;
  const r = new RNG(779);
  sample = [];
  for (let i = 0; i < 240; i++) {
    const a = randT(r), b = randT(r);
    if (i % 3 === 0) b[r.int(0, 2)] = a[r.int(0, 2)];
    if (i % 5 === 0) { const t = r.int(0, 2); b[t] = a[t]; }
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
const NAMES = ['frequency', 'amplitude (loudness)', 'tempo'];
function atomText(rule) {
  if (rule.k === 'near') return rule.t === 0 ? `the call closest to its own frequency, f${rule.v} (resonance)` : `the ${NAMES[rule.t]} closest to ${rule.v}`;
  if (rule.t === 0) return rule.k === 'max' ? 'the higher-pitched call' : 'the lower-pitched call';
  if (rule.t === 1) return rule.k === 'max' ? 'the louder call (bigger amplitude)' : 'the softer call';
  return rule.k === 'max' ? 'the faster call' : 'the slower call';
}
const court = {
  key: 'court',
  pv: PUZZLE_VERSION,
  label: () => 'COURTSHIP',
  verb: () => 'listening for a mate',
  legend: 'freq/amp/tempo',
  makeRule(r, sp, tier) {
    const opts = [
      () => ({ k: 'near', t: 0, v: r.int(2, 4) }), () => ({ k: 'near', t: 0, v: r.int(2, 4) }), () => ({ k: 'max', t: 1 }),
      () => ({ k: r.pick(['min', 'max']), t: 0 }), ...(tier >= 1 ? [() => ({ k: r.pick(['min', 'max']), t: 2 })] : []),
    ];
    const rule = { ...r.pick(opts)(), tie: null };
    if (tier >= 2 && r.next() < 0.55) rule.tie = { k: r.pick(['min', 'max']), t: rule.t === 1 ? 2 : 1 };
    return rule;
  },
  outcome: (rule, i) => pick(rule, i.a, i.b),
  sig: (rule) => sampleInputs().map((i) => pick(rule, i.a, i.b) + 1).join(''),
  inputs: allInputs,
  randomInput: (r) => ({ a: randT(r), b: randT(r) }),
  initInput: (r) => ({ a: randT(r), b: [3, 3, 3] }),
  dims: [0, 1, 2].map((k) => (x) => x.b[k]),
  rows: () => ['FREQUENCY', 'AMPLITUDE', 'TEMPO'].map((label, t) => ({
    label: `DECOY ${label}`, get: (i) => String(i.b[t]), step: (i, d) => { i.b[t] = ((i.b[t] - 1 + d + 5) % 5) + 1; },
  })),
  suitorText: call,
  ruleText(sp, rule) {
    let s = `Chooses ${atomText(rule)}`;
    if (rule.tie) s += `; if tied, ${atomText(rule.tie)}`;
    return s;
  },
  obsText: (sp, o) => [`${call(o.i.a)} vs ${call(o.i.b)}`, o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE', o.o >= 0],
  outText: (sp, o) => (o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE'),
  narrate: (sp, o) => `Two suitors call: ${call(o.i.a)} and ${call(o.i.b)} (frequency, amplitude, tempo). ${o.o === 0 ? 'It answers the one on the left.' : o.o === 1 ? 'It answers the one on the right.' : 'It answers neither.'}`,
  testNarrate: (sp, o) => (o.o === 1 ? `${sp.name} answers your decoy call (${call(o.i.b)})!` : o.o === 0 ? `${sp.name} answers the rival (${call(o.i.a)}).` : `${sp.name} answers neither call.`),
  testHint: () => 'A: play call',
};

export const PHYSICS = { feed, hunt, habitat, court };
