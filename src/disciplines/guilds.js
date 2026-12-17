// PUZZLES OF THE SECRET PROFESSIONS (v4, the guilds). Each guild studies its
// own branch of life with a puzzle drawn from its real science. The behaviour
// interface is the usual one (see behaviours.js).
//
//   chirp     ENTOMOLOGY   Dolbear (1897): a cricket's chirp rate rises in a
//                          straight line with temperature (insects are
//                          ectotherms) and stops below a threshold. Rivals:
//                          "proportional" (no threshold), "always the same",
//                          "more when colder".
//   strata    GEOLOGY      Steno's superposition: deeper layers are older, at a
//                          steady rate, except where layers are missing (an
//                          unconformity). Rivals: "deeper is younger" and "the
//                          whole rock is one age" (Dodick & Orion 2003).
//   glow      MARINE BIO   Light halves with every 100 m of water; deep animals
//                          glow when the light falls below their threshold, so
//                          depth AND night matter. Rivals: "depth only",
//                          "night only", "always".
//   dose      VETERINARY   Doses go by body mass (mg per kg) and have a window:
//                          too little does nothing, too much poisons. Rivals:
//                          "same dose for every size" and "more is better".
//   outbreak  MEDICINE     John Snow (1855): find what the sick share; the cure
//                          is the intervention (boiling). Rivals: "the well,
//                          boiled or not" and "the market food".
//   growth    MICROBIOLOGY Microbes double at a steady pace until the food runs
//                          out; cold slows them. Rivals: "adds the same number
//                          each time" (linear) and "temperature does not matter".

const pick = (r, a) => a[r.int(0, a.length - 1)];
const fits = (B, c, known) => known.every((o) => B.outcome(c, o.i) === o.o);
// a random rival that fits the notes (shuffled, so it is not always the same)
function firstFit(B, cands, known, r) {
  const ok = cands.filter((c) => fits(B, c, known));
  return ok.length ? ok[r.int(0, ok.length - 1)] : null;
}

// ---------------------------------------------------------------- chirp
const TEMPS = [];
for (let t = 6; t <= 34; t += 2) TEMPS.push(t);
function chirps(rule, i) {
  const T = i.T;
  if (rule.k === 'lin') return T <= rule.t0 ? 0 : rule.a * (T - rule.t0);
  if (rule.k === 'prop') return Math.round((rule.a * T) / 2);
  if (rule.k === 'const') return T <= rule.t0 ? 0 : rule.n;
  return T >= rule.t1 ? 0 : rule.a * (rule.t1 - T); // cold
}
export const CHIRP = {
  key: 'chirp', pv: 1,
  label: () => 'CHIRP RATE',
  verb: () => 'chirping in the leaves',
  makeRule(r, sp, tier) {
    return { k: 'lin', a: tier <= 0 ? pick(r, [1, 2]) : pick(r, [1, 2, 3]), t0: tier <= 0 ? pick(r, [10, 14]) : pick(r, [8, 10, 12, 14, 16]) };
  },
  wrongRule(r, sp, known) {
    const c = [];
    for (const a of [1, 2, 3, 4]) c.push({ k: 'prop', a, wrong: 1 });
    for (const t0 of [8, 10, 12, 14, 16]) for (const n of [4, 6, 8, 10, 12, 16, 20]) c.push({ k: 'const', t0, n, wrong: 1 });
    for (const a of [1, 2]) for (const t1 of [24, 28, 32, 36]) c.push({ k: 'cold', a, t1, wrong: 1 });
    return firstFit(this, c, known, r);
  },
  outcome: chirps,
  vary: (o) => o + 2,
  sig: (rule) => TEMPS.map((T) => chirps(rule, { T })).join(','),
  inputs: () => TEMPS.map((T) => ({ T })),
  randomInput: (r) => ({ T: pick(r, TEMPS) }),
  initInput: () => ({ T: 20 }),
  rows: () => [{ label: 'TEMP', get: (i) => `${i.T}C`, step: (i, d = 1) => { i.T = 6 + ((((i.T - 6) / 2 + d) % 15 + 15) % 15) * 2; } }],
  ruleText(sp, rule) {
    if (rule.k === 'lin') return `Silent at ${rule.t0}C or colder; above that, ${rule.a} more chirp${rule.a > 1 ? 's' : ''} for every degree warmer`;
    if (rule.k === 'prop') return `Chirps in proportion to the temperature: double the degrees, double the chirps (${rule.a} per 2 degrees)`;
    if (rule.k === 'const') return `Chirps ${rule.n} times whenever it is warmer than ${rule.t0}C, however warm`;
    return `Chirps MORE when it is colder: silent at ${rule.t1}C and above`;
  },
  obsText: (sp, o) => [`${o.i.T}C`, `${o.o} chirps`, true],
  outText: (sp, o) => `${o.o} chirps`,
  narrate: (sp, o) => `The air is ${o.i.T}C. You count its chirps for 15 seconds: ${o.o}.`,
  testNarrate: (sp, o) => `You warm the leaf to ${o.i.T}C and count: ${o.o} chirps in 15 seconds!`,
  testHint: () => 'A: count chirps',
  refuteTip: () => ['TIP: an insect is as warm as the air around it. Try a cold day and a warm day: does doubling the degrees double the chirps, or is there a temperature where it falls silent?'],
  draw(g, sp, i) {
    g.fillStyle = '#f4f4ee'; g.fillRect(128, 50, 5, 34);
    g.fillStyle = '#d04040'; const h = Math.round((i.T / 34) * 30); g.fillRect(129, 83 - h, 3, h); g.fillRect(127, 82, 7, 5);
  },
};

// ---------------------------------------------------------------- strata
const DEPTHS = [];
for (let d = 0; d <= 100; d += 10) DEPTHS.push(d);
function age(rule, i) {
  const d = i.d;
  if (rule.k === 'same') return rule.n;
  if (rule.k === 'inv') return (100 - d) * rule.rate;
  return d * rule.rate + (rule.gap && d > rule.gap.at ? rule.gap.add : 0);
}
export const STRATA = {
  key: 'strata', pv: 1,
  label: () => 'LAYER AGE',
  verb: () => 'locked in layered rock',
  makeRule(r, sp, tier) {
    const rate = pick(r, [1, 2, 3, 5]);
    const gap = tier >= 1 && r.next() < 0.7 ? { at: pick(r, [30, 40, 50, 60, 70]), add: pick(r, [100, 200, 300]) } : null;
    return { k: 'sup', rate, gap };
  },
  wrongRule(r, sp, known) {
    const c = [];
    for (const rate of [1, 2, 3, 5]) { c.push({ k: 'inv', rate, wrong: 1 }); c.push({ k: 'sup', rate, gap: null, wrong: 1 }); }
    for (const n of [50, 100, 200, 300, 500]) c.push({ k: 'same', n, wrong: 1 });
    return firstFit(this, c, known, r);
  },
  outcome: age,
  vary: (o) => o + 10,
  sig: (rule) => DEPTHS.map((d) => age(rule, { d })).join(','),
  inputs: () => DEPTHS.map((d) => ({ d })),
  randomInput: (r) => ({ d: pick(r, DEPTHS) }),
  initInput: () => ({ d: 20 }),
  rows: () => [{ label: 'DEPTH', get: (i) => `${i.d}m`, step: (i, d = 1) => { i.d = ((((i.d / 10 + d) % 11) + 11) % 11) * 10; } }],
  ruleText(sp, rule) {
    if (rule.k === 'same') return `The whole rock formed at once: every layer is ${rule.n} thousand years old`;
    if (rule.k === 'inv') return `Deeper layers are YOUNGER: ${rule.rate} thousand years less for every metre down`;
    const g = rule.gap ? `; below ${rule.gap.at} m, ${rule.gap.add} thousand years of layers are MISSING (a gap)` : '';
    return `Each metre down is ${rule.rate} thousand years older${g}`;
  },
  obsText: (sp, o) => [`${o.i.d} m down`, `${o.o} ka`, true],
  outText: (sp, o) => `${o.o} thousand years`,
  narrate: (sp, o) => `A fossil sits in the layer ${o.i.d} m down. Its tiny radioactive clock reads: ${o.o} thousand years.`,
  testNarrate: (sp, o) => `You dig to ${o.i.d} m and date the layer: ${o.o} thousand years old!`,
  testHint: () => 'A: date the layer',
  refuteTip: () => ['TIP: layers settle one on top of another, so the bottom ones came first. Compare neighbouring depths: does the age always grow by the same amount, or is there a jump where layers are missing?'],
  draw(g, sp, i) {
    const cols = ['#c8b088', '#a88a60', '#d8c8a0', '#8a7050', '#b89868'];
    for (let k = 0; k < 11; k++) { g.fillStyle = cols[k % 5]; g.fillRect(122, 44 + k * 4, 14, 4); }
    g.fillStyle = '#d04040'; g.fillRect(118, 44 + (i.d / 10) * 4 + 1, 3, 2);
  },
};

// ---------------------------------------------------------------- glow
const GDEPTH = [0, 100, 200, 300, 400, 500, 600];
const lightAt = (i) => (i.night ? 1 : 100) * Math.pow(0.5, i.d / 100);
function glows(rule, i) {
  if (rule.k === 'light') return lightAt(i) < rule.T ? 1 : 0;
  if (rule.k === 'depth') return i.d >= rule.D ? 1 : 0;
  if (rule.k === 'night') return i.night ? 1 : 0;
  return 1;
}
const GIN = [];
for (const d of GDEPTH) for (const night of [0, 1]) GIN.push({ d, night });
export const GLOW = {
  key: 'glow', pv: 1,
  label: () => 'GLOWING',
  verb: () => 'drifting in the dark water',
  makeRule(r, sp, tier) { return { k: 'light', T: tier <= 0 ? pick(r, [20, 40]) : pick(r, [2, 5, 10, 20, 40]) }; },
  wrongRule(r, sp, known) {
    const c = [{ k: 'night', wrong: 1 }, { k: 'always', wrong: 1 }];
    for (const D of [100, 200, 300, 400, 500, 600]) c.push({ k: 'depth', D, wrong: 1 });
    return firstFit(this, c, known, r);
  },
  outcome: glows,
  vary: (o) => 1 - o,
  sig: (rule) => GIN.map((i) => glows(rule, i)).join(''),
  inputs: () => GIN,
  randomInput: (r) => ({ d: pick(r, GDEPTH), night: r.int(0, 1) }),
  initInput: () => ({ d: 100, night: 0 }),
  rows: () => [
    { label: 'DEPTH', get: (i) => `${i.d}m`, step: (i, d = 1) => { i.d = ((((i.d / 100 + d) % 7) + 7) % 7) * 100; } },
    { label: 'TIME', get: (i) => (i.night ? 'NIGHT' : 'DAY'), step: (i) => { i.night = 1 - i.night; } },
  ],
  ruleText(sp, rule) {
    if (rule.k === 'light') return `It glows when less than ${rule.T}% of the surface daylight reaches it (light halves every 100 m; night is about 1%)`;
    if (rule.k === 'depth') return `It glows whenever it is ${rule.D} m deep or more, day or night`;
    if (rule.k === 'night') return 'It glows at night, at any depth, and never by day';
    return 'It glows all the time';
  },
  obsText: (sp, o) => [`${o.i.d} m, ${o.i.night ? 'night' : 'day'}`, o.o ? 'GLOWS' : 'dark', true],
  outText: (sp, o) => (o.o ? 'it glows' : 'it stays dark'),
  narrate: (sp, o) => `At ${o.i.d} m, by ${o.i.night ? 'night' : 'day'}, ${o.o ? 'its body lights up with cold blue light' : 'it stays dark'}.`,
  testNarrate: (sp, o) => `You lower the bathysphere to ${o.i.d} m by ${o.i.night ? 'night' : 'day'}: ${o.o ? 'it GLOWS!' : 'it stays dark.'}`,
  testHint: () => 'A: dive there',
  refuteTip: () => ['TIP: what the creature senses is LIGHT, not depth itself. Light halves every 100 m, and the night sky is 100 times dimmer than day: try the same depth by day and by night.'],
  draw(g, sp, i) {
    const k = Math.min(1, lightAt(i) / 100);
    g.fillStyle = `rgb(${Math.round(20 + 60 * k)},${Math.round(40 + 120 * k)},${Math.round(90 + 140 * k)})`;
    g.fillRect(122, 48, 16, 36);
  },
};

// ---------------------------------------------------------------- dose
const DIN = [];
for (let m = 1; m <= 6; m++) for (let dose = 1; dose <= 12; dose++) DIN.push({ m, dose });
function doseOut(rule, i) {
  if (rule.k === 'perkg') return i.dose < rule.lo * i.m ? 0 : i.dose > rule.hi * i.m ? 2 : 1;
  if (rule.k === 'fixed') return i.dose < rule.lo ? 0 : i.dose > rule.hi ? 2 : 1;
  return i.dose < rule.lo ? 0 : 1; // more is better
}
const DOSE_OUT = ['still sick', 'CURED', 'POISONED'];
export const DOSE = {
  key: 'dose', pv: 1,
  label: () => 'TREATMENT DOSE',
  verb: () => 'living inside its host',
  makeRule(r, sp, tier) { const lo = tier <= 0 ? 1 : pick(r, [1, 1, 2]); return { k: 'perkg', lo, hi: lo * pick(r, [2, 3]) }; },
  wrongRule(r, sp, known) {
    const c = [];
    for (let lo = 1; lo <= 6; lo++) { c.push({ k: 'more', lo, wrong: 1 }); for (let hi = lo; hi <= 12; hi++) c.push({ k: 'fixed', lo, hi, wrong: 1 }); }
    return firstFit(this, c, known, r);
  },
  outcome: doseOut,
  vary: (o) => (o === 1 ? 0 : 1),
  sig: (rule) => DIN.map((i) => doseOut(rule, i)).join(''),
  inputs: () => DIN,
  randomInput: (r) => ({ m: r.int(1, 6), dose: r.int(1, 12) }),
  initInput: () => ({ m: 2, dose: 2 }),
  rows: () => [
    { label: 'HOST', get: (i) => `${i.m}kg`, step: (i, d = 1) => { i.m = ((i.m - 1 + d + 60) % 6) + 1; } },
    { label: 'DOSE', get: (i) => `${i.dose}mg`, step: (i, d = 1) => { i.dose = ((i.dose - 1 + d + 120) % 12) + 1; } },
  ],
  ruleText(sp, rule) {
    if (rule.k === 'perkg') return `It needs at least ${rule.lo} mg per kg of the host's body; more than ${rule.hi} mg per kg poisons the host`;
    if (rule.k === 'fixed') return `The same dose for every host, big or small: ${rule.lo} to ${rule.hi} mg cures, more poisons`;
    return `More is always better: ${rule.lo} mg or more cures any host, and no dose is too much`;
  },
  obsText: (sp, o) => [`${o.i.m} kg, ${o.i.dose} mg`, DOSE_OUT[o.o], o.o === 1],
  outText: (sp, o) => DOSE_OUT[o.o].toLowerCase(),
  narrate: (sp, o) => `A ${o.i.m} kg patient was given ${o.i.dose} mg: ${DOSE_OUT[o.o].toLowerCase()}.`,
  testNarrate: (sp, o) => `On a tissue model of a ${o.i.m} kg host (no animal is harmed) you try ${o.i.dose} mg: ${DOSE_OUT[o.o]}!`,
  testHint: () => 'A: try the dose',
  refuteTip: () => ['TIP: a big body dilutes a medicine. Try the same dose on a small host and a big one, then try doubling the dose for the big one.'],
  draw(g, sp, i) {
    g.fillStyle = '#f4f4ee'; g.fillRect(124, 60, 4, 22); g.fillStyle = '#50a0d0';
    const h = Math.round((i.dose / 12) * 20); g.fillRect(125, 81 - h, 2, h);
  },
};

// ---------------------------------------------------------------- outbreak
const WELLS = ['NORTH', 'EAST', 'RIVER'];
const OIN = [];
for (let w = 0; w < 3; w++) for (const boil of [0, 1]) for (const mkt of [0, 1]) OIN.push({ w, boil, mkt });
function sick(rule, i) {
  if (rule.k === 'water') return i.w === rule.w && !i.boil ? 1 : 0;
  if (rule.k === 'well') return i.w === rule.w ? 1 : 0;
  return i.mkt ? 1 : 0; // food
}
export const OUTBREAK = {
  key: 'outbreak', pv: 1,
  label: () => 'WHO FALLS ILL',
  verb: () => 'spreading through the town',
  makeRule(r, sp, tier) { return tier <= 0 || r.next() < 0.7 ? { k: 'water', w: r.int(0, 2) } : { k: 'food' }; },
  wrongRule(r, sp, known) {
    const c = [{ k: 'food', wrong: 1 }];
    for (let w = 0; w < 3; w++) { c.push({ k: 'well', w, wrong: 1 }); c.push({ k: 'water', w, wrong: 1 }); }
    return firstFit(this, c, known, r);
  },
  outcome: sick,
  vary: (o) => 1 - o,
  sig: (rule) => OIN.map((i) => sick(rule, i)).join(''),
  inputs: () => OIN,
  randomInput: (r) => ({ w: r.int(0, 2), boil: r.int(0, 1), mkt: r.int(0, 1) }),
  initInput: () => ({ w: 0, boil: 0, mkt: 0 }),
  rows: () => [
    { label: 'WELL', get: (i) => WELLS[i.w], step: (i, d = 1) => { i.w = (i.w + d + 30) % 3; } },
    { label: 'BOILS', get: (i) => (i.boil ? 'YES' : 'NO'), step: (i) => { i.boil = 1 - i.boil; } },
    { label: 'MARKET', get: (i) => (i.mkt ? 'YES' : 'NO'), step: (i) => { i.mkt = 1 - i.mkt; } },
  ],
  ruleText(sp, rule) {
    if (rule.k === 'water') return `It travels in the ${WELLS[rule.w]} well's water; boiling the water kills it`;
    if (rule.k === 'well') return `Everyone who drinks from the ${WELLS[rule.w]} well falls ill, boiled or not`;
    return 'It travels in the market food; the water is safe';
  },
  obsText: (sp, o) => [`${WELLS[o.i.w]} well${o.i.boil ? ', boiled' : ''}${o.i.mkt ? ', market' : ''}`, o.o ? 'ILL' : 'healthy', !o.o],
  outText: (sp, o) => (o.o ? 'ill' : 'healthy'),
  narrate: (sp, o) => `A villager who drinks from the ${WELLS[o.i.w]} well${o.i.boil ? ' (boiled)' : ''}${o.i.mkt ? ' and eats at the market' : ''} is ${o.o ? 'ILL' : 'healthy'}.`,
  testNarrate: (sp, o) => `You find a household: ${WELLS[o.i.w]} well, ${o.i.boil ? 'they boil' : 'no boiling'}, ${o.i.mkt ? 'market food' : 'home food'}. They are ${o.o ? 'ILL' : 'healthy'}.`,
  testHint: () => 'A: visit them',
  refuteTip: () => ['TIP: like John Snow in 1854, compare households that differ in ONE thing. Same well, boiled or not? Same food, different well?'],
  draw(g, sp, i) {
    g.fillStyle = '#8a8a90'; g.fillRect(122, 66, 14, 14); g.fillStyle = '#3060c0'; g.fillRect(124, 68, 10, 6);
    if (i.boil) { g.fillStyle = '#e0e0e0'; g.fillRect(126, 60, 2, 4); g.fillRect(130, 58, 2, 5); }
  },
};

// ---------------------------------------------------------------- growth
const HOURS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const GRIN = [];
for (const h of HOURS) for (const warm of [0, 1]) GRIN.push({ h, warm });
function cells(rule, i) {
  if (rule.k === 'linear') return 1 + rule.n * Math.floor(i.h / rule.d);
  let d = rule.d;
  if (!i.warm && !rule.nocold) { if (rule.cold === 'stop') return 1; d *= 2; }
  const n = Math.pow(2, Math.floor(i.h / d));
  return rule.K ? Math.min(rule.K, n) : n;
}
export const GROWTH = {
  key: 'growth', pv: 1,
  label: () => 'COLONY GROWTH',
  verb: () => 'swimming in the drop',
  makeRule(r, sp, tier) {
    return { k: 'double', d: tier <= 0 ? pick(r, [1, 2]) : pick(r, [1, 2, 3]), K: pick(r, [32, 64, 256]), cold: tier <= 0 ? 'slow' : pick(r, ['slow', 'stop']) };
  },
  wrongRule(r, sp, known) {
    const c = [];
    for (const d of [1, 2, 3]) {
      for (const n of [1, 2, 4, 8]) c.push({ k: 'linear', n, d, wrong: 1 });
      for (const K of [32, 64, 256]) c.push({ k: 'double', d, K, nocold: 1, wrong: 1 });
      c.push({ k: 'double', d, K: 0, cold: 'slow', wrong: 1 });
    }
    return firstFit(this, c, known, r);
  },
  outcome: cells,
  vary: (o) => o + 1,
  sig: (rule) => GRIN.map((i) => cells(rule, i)).join(','),
  inputs: () => GRIN,
  randomInput: (r) => ({ h: pick(r, HOURS), warm: r.int(0, 1) }),
  initInput: () => ({ h: 2, warm: 1 }),
  rows: () => [
    { label: 'HOURS', get: (i) => `${i.h}h`, step: (i, d = 1) => { i.h = (i.h + d + 130) % 13; } },
    { label: 'DISH', get: (i) => (i.warm ? 'WARM' : 'COLD'), step: (i) => { i.warm = 1 - i.warm; } },
  ],
  ruleText(sp, rule) {
    if (rule.k === 'linear') return `It adds ${rule.n} new cell${rule.n > 1 ? 's' : ''} every ${rule.d} h, warm or cold`;
    const cold = rule.nocold ? ', warm or cold' : rule.cold === 'stop' ? '; in the cold it does not grow at all' : '; in the cold it doubles half as fast';
    const cap = rule.K ? `, until ${rule.K} cells fill the dish (the food runs out)` : ', without limit';
    return `Starting from 1 cell, it doubles every ${rule.d} h when warm${cap}${cold}`;
  },
  obsText: (sp, o) => [`${o.i.h} h, ${o.i.warm ? 'warm' : 'cold'}`, `${o.o} cells`, true],
  outText: (sp, o) => `${o.o} cells`,
  narrate: (sp, o) => `One cell left ${o.i.h} h in a ${o.i.warm ? 'warm' : 'cold'} dish became ${o.o} cell${o.o > 1 ? 's' : ''}.`,
  testNarrate: (sp, o) => `You seed one cell, keep the dish ${o.i.warm ? 'warm' : 'cold'} for ${o.i.h} h and count: ${o.o} cell${o.o > 1 ? 's' : ''}!`,
  testHint: () => 'A: grow it',
  noContrast: true,
  refuteTip: () => ['TIP: compare the count after 1, 2, 3, 4 hours. Does it grow by the same NUMBER each time, or by the same FACTOR? And what happens when the dish is full?'],
  draw(g, sp, i) {
    g.fillStyle = '#e8f0e8'; g.fillRect(120, 62, 18, 14);
    g.fillStyle = i.warm ? '#e0a040' : '#80b0e0'; g.fillRect(120, 76, 18, 2);
  },
};

export const GUILD_PUZZLES = { chirp: CHIRP, strata: STRATA, glow: GLOW, dose: DOSE, outbreak: OUTBREAK, growth: GROWTH };

export function selfTest() {
  const out = {};
  for (const [k, B] of Object.entries(GUILD_PUZZLES)) {
    const sigs = new Set();
    const r = { s: 1, next() { this.s = (this.s * 16807) % 2147483647; return this.s / 2147483647; }, int(a, b) { return a + Math.floor(this.next() * (b - a + 1)); } };
    for (let n = 0; n < 60; n++) sigs.add(B.sig(B.makeRule(r, {}, n % 4)));
    out[k] = sigs.size;
  }
  return out;
}
