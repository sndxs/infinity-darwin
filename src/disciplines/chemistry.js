// CHEMISTRY puzzles. Each behaviour rests on a real chemical idea, so that
// knowing chemistry helps: you can read what you see (HCl is an acid), rule
// out impossible ideas and pick the tests that tell rival ideas apart.
//
//   FEEDING  which compounds it absorbs: acids, bases, organic compounds,
//            ionic compounds, those with oxygen... Only the FORMULA is shown.
//   BREWING  drops of acid onto scoops of chalk -> bubbles of gas: reaction
//            ratios, the limiting reagent (the chalk runs out), neutralisation.
//            Rivals: student conceptions (only the acid matters...).
//   SOAKING  the pH of the water it settles in (1-14): acidic, neutral, basic.
//   COURTSHIP the scent molecules of two suitors: chain length (volatility),
//            functional group, strength.
//
// Every behaviour has the same interface as the ones in behaviours.js.
import { RNG } from '../rng.js';

const INK = '#1d2b26';
export const PUZZLE_VERSION = 2; // records made with the old (generic) puzzles are reset

const weighted = (r, w) => {
  let total = 0;
  for (const k in w) total += w[k];
  let x = r.next() * total;
  for (const k in w) { x -= w[k]; if (x <= 0) return k; }
  return Object.keys(w)[0];
};

// ---------------------------------------------------------------- compounds
// ph: acid / base / neutral (in water). org: organic (C-H bonds; CO and
// carbonates are inorganic). ion: ionic (a metal ion). el: elements. n: atoms.
export const COMPOUNDS = [
  { f: 'HCl', ph: 'acid', org: 0, ion: 0, el: 'H Cl', n: 2 },
  { f: 'H2SO4', ph: 'acid', org: 0, ion: 0, el: 'H S O', n: 7 },
  { f: 'HNO3', ph: 'acid', org: 0, ion: 0, el: 'H N O', n: 5 },
  { f: 'CH3COOH', ph: 'acid', org: 1, ion: 0, el: 'C H O', n: 8 },
  { f: 'NaOH', ph: 'base', org: 0, ion: 1, el: 'Na O H', n: 3 },
  { f: 'Ca(OH)2', ph: 'base', org: 0, ion: 1, el: 'Ca O H', n: 5 },
  { f: 'NH3', ph: 'base', org: 0, ion: 0, el: 'N H', n: 4 },
  { f: 'NaHCO3', ph: 'base', org: 0, ion: 1, el: 'Na H C O', n: 6 },
  { f: 'NaCl', ph: 'neutral', org: 0, ion: 1, el: 'Na Cl', n: 2 },
  { f: 'KNO3', ph: 'neutral', org: 0, ion: 1, el: 'K N O', n: 5 },
  { f: 'MgSO4', ph: 'neutral', org: 0, ion: 1, el: 'Mg S O', n: 6 },
  { f: 'C6H12O6', ph: 'neutral', org: 1, ion: 0, el: 'C H O', n: 24 },
  { f: 'C2H5OH', ph: 'neutral', org: 1, ion: 0, el: 'C H O', n: 9 },
  { f: 'CH4', ph: 'neutral', org: 1, ion: 0, el: 'C H', n: 5 },
  { f: 'H2O', ph: 'neutral', org: 0, ion: 0, el: 'H O', n: 3 },
  { f: 'CO', ph: 'neutral', org: 0, ion: 0, el: 'C O', n: 2 },
];
const has = (c, e) => c.el.split(' ').includes(e);
const formula = (i) => COMPOUNDS[i?.x]?.f ?? '?';

const TEST = {
  acid: (c) => c.ph === 'acid', base: (c) => c.ph === 'base', neutral: (c) => c.ph === 'neutral',
  notAcid: (c) => c.ph !== 'acid', notBase: (c) => c.ph !== 'base',
  organic: (c) => !!c.org, inorganic: (c) => !c.org,
  ionic: (c) => !!c.ion, molecular: (c) => !c.ion,
  hasO: (c) => has(c, 'O'), hasN: (c) => has(c, 'N'), hasC: (c) => has(c, 'C'), hasCl: (c) => has(c, 'Cl'),
  small: (c) => c.n <= 3, big: (c) => c.n >= 6,
};
const SHORT = {
  acid: 'acids', base: 'bases', neutral: 'neutral compounds', notAcid: 'non-acids', notBase: 'non-bases',
  organic: 'organic compounds', inorganic: 'inorganic compounds', ionic: 'ionic compounds', molecular: 'covalent compounds',
  hasO: 'compounds with oxygen', hasN: 'compounds with nitrogen', hasC: 'compounds with carbon', hasCl: 'compounds with chlorine',
  small: 'small molecules (3 atoms max)', big: 'big molecules (6+ atoms)',
};
const ADJ = {
  acid: 'are acids', base: 'are bases', neutral: 'are neutral', notAcid: 'are not acids', notBase: 'are not bases',
  organic: 'are organic', inorganic: 'are inorganic', ionic: 'are ionic', molecular: 'are molecular',
  hasO: 'contain oxygen', hasN: 'contain nitrogen', hasC: 'contain carbon', hasCl: 'contain chlorine',
  small: 'have 3 atoms or fewer', big: 'have 6 atoms or more',
};
const W_FEED = [
  { acid: 4, base: 4, organic: 3, ionic: 2, molecular: 1 },
  { acid: 3, base: 3, neutral: 2, organic: 3, inorganic: 1, ionic: 2, molecular: 1, hasO: 1, hasN: 2, hasC: 2, small: 1, big: 1, notAcid: 1 },
];
const testChem = (rule, c) => (rule.k === 'and' ? testChem(rule.a, c) && testChem(rule.b, c) : rule.k === 'or' ? testChem(rule.a, c) || testChem(rule.b, c) : !!TEST[rule.k]?.(c));
const feedPositives = (rule) => COMPOUNDS.filter((c) => testChem(rule, c)).length;

const feed = {
  key: 'feed',
  pv: PUZZLE_VERSION,
  label: () => 'FEEDING',
  verb: () => 'tasting what it finds',
  makeRule(r, sp, tier) {
    for (let k = 0; k < 100; k++) {
      let rule;
      if (tier >= 2 && r.next() < 0.6) {
        const a = { k: weighted(r, W_FEED[1]) }, b = { k: weighted(r, W_FEED[1]) };
        if (a.k === b.k) continue;
        rule = { k: r.next() < 0.65 ? 'and' : 'or', a, b };
      } else rule = { k: weighted(r, W_FEED[Math.min(tier, 1)]) };
      const p = feedPositives(rule);
      if (p >= 3 && p <= 12) return rule;
    }
    return { k: 'acid' };
  },
  outcome: (rule, i) => testChem(rule, COMPOUNDS[i.x]),
  sig: (rule) => COMPOUNDS.map((c) => (testChem(rule, c) ? 1 : 0)).join(''),
  inputs: () => COMPOUNDS.map((_, x) => ({ x })),
  randomInput(r, sp, truth) {
    const pool = COMPOUNDS.map((_, x) => ({ x })).filter((i) => !truth || r.next() < 0.5 || testChem(truth, COMPOUNDS[i.x]));
    return { ...r.pick(pool.length ? pool : [{ x: 0 }]) };
  },
  initInput: () => ({ x: 0 }),
  dims: [(i) => i.x],
  rows: () => [{ label: 'COMPOUND', get: (i) => formula(i), step: (i, d) => { i.x = (i.x + d + COMPOUNDS.length) % COMPOUNDS.length; } }],
  ruleText(sp, rule) {
    if (rule.k === 'and') return `Absorbs ${SHORT[rule.a.k]} that ${ADJ[rule.b.k]}`;
    if (rule.k === 'or') return `Absorbs ${SHORT[rule.a.k]}, and also ${SHORT[rule.b.k]}`;
    return `Absorbs ${SHORT[rule.k] || '?'}`;
  },
  obsText: (sp, o) => [formula(o.i), o.o ? 'ABSORBS' : 'NO', o.o],
  outText: (sp, o) => (o.o ? 'ABSORBS' : 'NO'),
  narrate: (sp, o) => `It finds a little pool of ${formula(o.i)}. ${o.o ? 'It absorbs it, bubbling happily!' : 'It hisses and pulls back.'}`,
  testNarrate: (sp, o) => `You offer it some ${formula(o.i)}. ${sp.name} ${o.o ? 'absorbs it, bubbling happily!' : 'hisses and pulls back.'}`,
  testHint: () => 'A: offer',
  draw(g, sp, i) {
    // a flask; the liquid colour never gives the answer away
    g.fillStyle = INK;
    g.fillRect(140, 60, 6, 2); g.fillRect(141, 62, 4, 6);
    g.fillRect(137, 68, 12, 1); g.fillRect(136, 69, 1, 7); g.fillRect(149, 69, 1, 7); g.fillRect(136, 76, 14, 1);
    g.fillStyle = '#9ad0e8';
    g.fillRect(137, 71, 12, 5);
  },
  drawUI(ui, sp, shown) { ui.text(formula(shown.i), 143, 80, { size: 6, align: 'center' }); },
};

// ---------------------------------------------------------------- BREWING (stoichiometry)
// Acid drops onto the chalk in its brew make bubbles of gas (like
// CaCO3 + 2 HCl -> CO2). Two reagents, so the LIMITING REAGENT shows: once the
// chalk is used up, more acid makes no more gas. Rivals are the conceptions
// students hold (Gauchon & Meheut 2007): only the acid matters, everything turns
// into gas whatever the proportions, or "the one you add less of runs out".
const BREW_MAX = 9, SCOOP_MAX = 3;
function brew(rule, n, s = 2) {
  switch (rule.k) {
    case 'react': return Math.min(Math.floor(n / rule.m), rule.q * s);
    case 'excess': return Math.min(Math.floor(Math.max(0, n - rule.c) / rule.m), rule.q * s);
    case 'endless': return Math.floor(n / rule.m); // rival: only the acid matters
    case 'both': return Math.floor((n + s) / rule.m); // rival: everything turns into gas
    case 'fewer': return rule.q * Math.min(n, s); // rival: the smaller amount runs out, ignoring the ratio
    default: return n;
  }
}
const ALL_BREW = [];
for (let s = 1; s <= SCOOP_MAX; s++) for (let n = 1; n <= BREW_MAX; n++) ALL_BREW.push({ n, s });
const hunt = {
  key: 'hunt',
  pv: 3,
  label: () => 'BREWING',
  verb: () => 'brewing',
  makeRule(r, sp, tier) {
    if (tier >= 1 && r.next() < 0.35) return { k: 'excess', c: r.int(1, 3), m: 1, q: r.int(2, 3) };
    return { k: 'react', m: tier === 0 ? 1 : r.int(1, 2), q: r.int(2, 3) };
  },
  wrongRule(r, sp, known) {
    for (let t = 0; t < 16; t++) {
      const k = r.pick(['endless', 'endless', 'both', 'fewer']);
      const rule = k === 'fewer' ? { k, q: r.int(1, 3), wrong: 1 } : { k, m: r.int(1, 2), wrong: 1 };
      if (known.every((o) => brew(rule, o.i.n, o.i.s) === o.o)) return rule;
    }
    return null;
  },
  outcome: (rule, i) => brew(rule, i.n, i.s),
  sig: (rule) => ALL_BREW.map((i) => brew(rule, i.n, i.s)).join(','),
  inputs: () => ALL_BREW,
  randomInput: (r) => ({ n: r.int(1, BREW_MAX), s: r.int(1, SCOOP_MAX) }),
  initInput: () => ({ n: 3, s: 1 }),
  rows: () => [
    { label: 'ACID DROPS', get: (i) => String(i.n), step: (i, d) => { i.n = ((i.n - 1 + d + BREW_MAX) % BREW_MAX) + 1; } },
    { label: 'CHALK SCOOPS', get: (i) => String(i.s ?? 2), step: (i, d) => { i.s = (((i.s ?? 2) - 1 + d + SCOOP_MAX) % SCOOP_MAX) + 1; } },
  ],
  ruleText(sp, rule) {
    const per = rule.m > 1 ? `every ${rule.m} drops of acid make 1 bubble` : '1 drop of acid makes 1 bubble';
    switch (rule.k) {
      case 'react': return `${per[0].toUpperCase()}${per.slice(1)}, but each scoop of chalk can make only ${rule.q}: then the chalk is used up (limiting reagent)`;
      case 'excess': return `The first ${rule.c} drop${rule.c > 1 ? 's are' : ' is'} neutralised; then ${per}, up to ${rule.q} per scoop of chalk`;
      case 'endless': return `${per[0].toUpperCase()}${per.slice(1)}, however little chalk: more acid always makes more gas`;
      case 'both': return `Acid and chalk all turn into gas: bubbles = (drops + scoops)${rule.m > 1 ? ` / ${rule.m}` : ''}`;
      case 'fewer': return `Whatever you add less of runs out: bubbles = ${rule.q > 1 ? `${rule.q} x ` : ''}the smaller of drops and scoops`;
      default: return '?';
    }
  },
  obsText: (sp, o) => [`${o.i.n} drop${o.i.n > 1 ? 's' : ''}, ${o.i.s ?? 2} chalk`, `${o.o} bubble${o.o === 1 ? '' : 's'}`, true],
  outText: (sp, o) => `${o.o} bubble${o.o === 1 ? '' : 's'}`,
  narrate: (sp, o) => `It adds ${o.i.n} drop${o.i.n > 1 ? 's' : ''} of acid to a brew with ${o.i.s ?? 2} scoop${(o.i.s ?? 2) > 1 ? 's' : ''} of chalk: ${o.o ? `${o.o} bubble${o.o > 1 ? 's' : ''} of gas rise` : 'nothing fizzes'}.`,
  testNarrate: (sp, o) => `You put ${o.i.s ?? 2} scoop${(o.i.s ?? 2) > 1 ? 's' : ''} of chalk in its brew and add ${o.i.n} drop${o.i.n > 1 ? 's' : ''} of acid. ${o.o ? `${o.o} bubble${o.o > 1 ? 's' : ''} of gas rise!` : 'Not a single bubble.'}`,
  testHint: () => 'A: add drops',
  prey: () => 1, // droplets
};

// ---------------------------------------------------------------- SOAKING (pH)
const PH_MAX = 14;
const phWord = (lo, hi) => (hi < 7 ? 'acidic water' : lo > 7 ? 'basic (alkaline) water' : 'water near neutral');
const habitat = {
  key: 'habitat',
  pv: PUZZLE_VERSION,
  max: PH_MAX,
  label: () => 'SOAKING',
  verb: () => 'looking for a pool (pH)',
  makeRule(r, sp, tier) {
    const kind = r.pick(['acid', 'neutral', 'base']);
    let lo, hi;
    if (kind === 'acid') { lo = r.int(1, 3); hi = r.int(lo + (tier === 0 ? 2 : 1), 6); }
    else if (kind === 'base') { hi = r.int(11, 14); lo = r.int(8, hi - (tier === 0 ? 2 : 1)); }
    else { lo = r.int(5, 7); hi = r.int(Math.max(lo + (tier === 0 ? 2 : 1), 7), 9); }
    return { lo, hi, inv: tier >= 2 && r.next() < 0.3 };
  },
  outcome: (rule, i) => (i.v >= rule.lo && i.v <= rule.hi) !== rule.inv,
  sig: (rule) => Array.from({ length: PH_MAX }, (_, v) => ((v + 1 >= rule.lo && v + 1 <= rule.hi) !== rule.inv ? 1 : 0)).join(''),
  inputs: () => Array.from({ length: PH_MAX }, (_, v) => ({ v: v + 1 })),
  randomInput: (r) => ({ v: r.int(1, PH_MAX) }),
  initInput: () => ({ v: 7 }),
  rows: () => [{ label: 'pH', get: (i) => String(i.v), step: (i, d) => { i.v = ((i.v - 1 + d + PH_MAX) % PH_MAX) + 1; } }],
  ruleText: (sp, rule) => (rule.inv
    ? `Avoids ${phWord(rule.lo, rule.hi)} (pH ${rule.lo}-${rule.hi}); soaks at any other pH`
    : `Soaks only in ${phWord(rule.lo, rule.hi)} (pH ${rule.lo}-${rule.hi})`),
  obsText: (sp, o) => [`pH ${o.i.v}`, o.o ? 'STAYS' : 'LEAVES', o.o],
  outText: (sp, o) => (o.o ? 'STAYS' : 'LEAVES'),
  narrate: (sp, o) => `The pool here is at pH ${o.i.v}. It ${o.o ? 'soaks contentedly' : 'climbs out'}.`,
  testNarrate: (sp, o) => `You bring the pool to pH ${o.i.v}. ${sp.name} ${o.o ? 'soaks contentedly!' : 'climbs out.'}`,
  testHint: () => 'A: adjust',
  draw(g, sp, i) {
    // a universal-indicator strip: red (acid), green (neutral), purple (base)
    for (let k = 0; k < PH_MAX; k++) {
      g.fillStyle = k < i.v ? `hsl(${Math.round((k / (PH_MAX - 1)) * 280)},70%,52%)` : '#d8d0c0';
      g.fillRect(118 + k * 4, 72, 3, 8);
    }
    g.fillStyle = INK;
    const mx = 118 + (i.v - 1) * 4 + 1;
    g.fillRect(mx - 1, 68, 3, 1); g.fillRect(mx, 69, 1, 2);
  },
};

// ---------------------------------------------------------------- COURTSHIP (scent molecules)
// traits: [carbon chain length C1-C5, functional group 1-5, strength 1-5]
export const GROUPS = ['-OH', '-CHO', '-COOH', '-COO-', '-CO-'];
const GROUP_NAMES = ['an alcohol (-OH)', 'an aldehyde (-CHO)', 'a carboxylic acid (-COOH)', 'an ester (-COO-, fruity)', 'a ketone (-CO-)'];
const scent = (t) => `C${t[0]}${GROUPS[t[1] - 1]} x${t[2]}`;
const randT = (r) => [r.int(1, 5), r.int(1, 5), r.int(1, 5)];
function score(rule, t) {
  const x = t[rule.t];
  return rule.k === 'max' ? x : rule.k === 'min' ? -x : rule.k === 'eq' ? (x === rule.v ? 1 : 0) : -Math.abs(x - rule.v);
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
  const r = new RNG(778);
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
function atomText(rule) {
  if (rule.t === 0) return rule.k === 'min' ? 'the more volatile scent (shorter carbon chain)' : rule.k === 'max' ? 'the longer-lasting scent (longer carbon chain)' : rule.k === 'near' ? `the chain closest to C${rule.v}` : `a C${rule.v} chain`;
  if (rule.t === 1) return rule.k === 'eq' ? `a scent that is ${GROUP_NAMES[rule.v - 1]}` : '?';
  return rule.k === 'max' ? 'the stronger scent' : rule.k === 'min' ? 'the fainter scent' : `the strength closest to ${rule.v}`;
}
const court = {
  key: 'court',
  pv: PUZZLE_VERSION,
  label: () => 'COURTSHIP',
  verb: () => 'sniffing out a mate',
  legend: 'chain/group/strength',
  makeRule(r, sp, tier) {
    const opts = [
      () => ({ k: 'min', t: 0 }), () => ({ k: 'max', t: 0 }), () => ({ k: 'eq', t: 1, v: r.int(1, 5) }), () => ({ k: 'max', t: 2 }),
      ...(tier >= 1 ? [() => ({ k: 'near', t: 0, v: r.int(2, 4) }), () => ({ k: 'eq', t: 1, v: r.int(1, 5) })] : []),
    ];
    const rule = { ...r.pick(opts)(), tie: null };
    if (tier >= 2 && r.next() < 0.55) {
      const t2 = rule.t === 0 ? 2 : 0;
      rule.tie = { k: r.pick(['min', 'max']), t: t2 };
    }
    return rule;
  },
  outcome: (rule, i) => pick(rule, i.a, i.b),
  sig: (rule) => sampleInputs().map((i) => pick(rule, i.a, i.b) + 1).join(''),
  inputs: allInputs,
  randomInput: (r) => ({ a: randT(r), b: randT(r) }),
  initInput: (r) => ({ a: randT(r), b: [3, 1, 3] }),
  dims: [0, 1, 2].map((k) => (x) => x.b[k]),
  rows: () => [
    { label: 'DECOY CHAIN', get: (i) => `C${i.b[0]}`, step: (i, d) => { i.b[0] = ((i.b[0] - 1 + d + 5) % 5) + 1; } },
    { label: 'DECOY GROUP', get: (i) => GROUPS[i.b[1] - 1], step: (i, d) => { i.b[1] = ((i.b[1] - 1 + d + 5) % 5) + 1; } },
    { label: 'DECOY STRENGTH', get: (i) => String(i.b[2]), step: (i, d) => { i.b[2] = ((i.b[2] - 1 + d + 5) % 5) + 1; } },
  ],
  suitorText: scent,
  ruleText(sp, rule) {
    let s = `Chooses ${atomText(rule)}`;
    if (rule.tie) s += `; if tied, ${atomText({ ...rule.tie })}`;
    return s;
  },
  obsText: (sp, o) => [`${scent(o.i.a)} vs ${scent(o.i.b)}`, o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE', o.o >= 0],
  outText: (sp, o) => (o.o === 0 ? 'LEFT' : o.o === 1 ? 'RIGHT' : 'NONE'),
  narrate: (sp, o) => `Two suitors release their scents: ${scent(o.i.a)} and ${scent(o.i.b)}. ${o.o === 0 ? 'It follows the one on the left.' : o.o === 1 ? 'It follows the one on the right.' : 'It cannot decide and ignores both.'}`,
  testNarrate: (sp, o) => (o.o === 1 ? `${sp.name} follows your decoy scent (${scent(o.i.b)})!` : o.o === 0 ? `${sp.name} prefers the rival scent (${scent(o.i.a)}).` : `${sp.name} hesitates and ignores both scents.`),
  testHint: () => 'A: release',
};

export const CHEMISTRY = { feed, hunt, habitat, court };
