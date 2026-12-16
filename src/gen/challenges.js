// Darwin's challenges: when he appears, and which challenge he brings.
//
// The game starts with a stretch of free play (from the first meeting with
// Darwin). After that, Darwin turns up every 25-35 minutes of play with a short
// challenge aimed at the part of the learning progression the evidence model
// knows least about, or where the player is weakest. See docs/desafios-darwin.md.
//
// This file is pure logic (no scenes): scheduling, selection and the
// generation of each challenge's puzzle.
import { CONSTRUCTS, summary, ensureEcd } from '../ecd/model.js';
import { BEHAVIOURS, behaviourFor } from '../behaviours.js';
import { DISEASES } from './medicine.js';

export const FREE_MIN = 30 * 60;   // free play lasts at least this long after meeting Darwin...
export const FREE_MAX = 60 * 60;   // ...and at most this long
export const GAP_MIN = 25 * 60, GAP_MAX = 35 * 60; // between challenges
export const POSTPONE = 10 * 60;   // "later" moves him this far
export const MAX_LEVEL = 3;

// The challenges that exist so far and the construct each one trains.
export const CHALLENGES = {
  rev: { c: 'REV', name: 'The worms and the piano' },
  samp: { c: 'SAMP', name: 'Eight years of barnacles' },
  exp: { c: 'EXP', name: 'Seeds in salt water' },
  diag: { c: 'EVI', name: 'The mysterious patient' },
};

// ------------------------------------------------------------ state

export function challengeState(D) {
  D.ch ||= { started: false, count: 0, last: null, lastAt: {}, lvl: {}, wins: {}, retry: {}, postponed: false, hist: [] };
  return D.ch;
}

const constructsWithData = (st) => {
  const n = ensureEcd(st).n;
  return CONSTRUCTS.filter((c) => (n[c.id] || 0) >= 3).length;
};

// Is it time for Darwin to show up with a challenge?
export function challengeDue(st, D) {
  if (!D.met || D.at) return false;
  const C = challengeState(D), t = st.playTime || 0;
  if (!C.started) {
    const since = t - (D.metAt || 0);
    return (since >= FREE_MIN && constructsWithData(st) >= 3) || since >= FREE_MAX;
  }
  return t >= (D.nextAt || 0);
}

export const freePlayLeft = (st, D) => Math.max(0, FREE_MAX - ((st.playTime || 0) - (D.metAt || 0)));

// ------------------------------------------------------------ selection

// How much each construct needs a challenge now (higher = more need).
export function needs(st, D) {
  const C = challengeState(D), t = st.playTime || 0, ecd = ensureEcd(st);
  const review = (C.count + 1) % 4 === 0; // every fourth challenge revisits old ground
  const out = [];
  for (const [id, ch] of Object.entries(CHALLENGES)) {
    const s = summary(st, ch.c);
    if (id === 'rev' && (ecd.n.HYP || 0) < 2) continue; // revising needs a first idea to revise
    const unc = s.n < 3 ? 1 : 1 - s.conf;
    const dist = Math.max(0, 2 - s.level) / 2; // goal: Proficient
    const last = C.lastAt[id];
    const forgot = last == null ? 1 : Math.min(1, (t - last) / (2 * 3600));
    const retry = C.retry[id] != null && C.count >= C.retry[id] ? 0.3 : 0;
    let need = review
      ? (last == null ? 0 : 0.2 * unc + 0.1 * dist + 0.7 * forgot)
      : 0.4 * unc + 0.3 * dist + 0.2 * forgot + retry;
    if (id === C.last) need = -1; // never the same challenge twice in a row
    out.push({ id, c: ch.c, need, n: s.n, level: s.level });
  }
  // ties: the construct with the least data wins
  return out.sort((a, b) => (b.need - a.need) || (a.n - b.n));
}

export function levelFor(st, D, id) {
  const C = challengeState(D), s = summary(st, CHALLENGES[id].c);
  const est = s.n < 3 ? 1 : s.level + 1; // one step above the estimate
  return Math.max(1, Math.min(MAX_LEVEL, Math.max(est, C.lvl[id] || 1)));
}

export function pickChallenge(st, D) {
  const best = needs(st, D)[0];
  return { id: best.id, lvl: levelFor(st, D, best.id) };
}

// Records how a challenge went and schedules the next one.
export function finishChallenge(st, D, id, lvl, ok, rand = Math.random) {
  const C = challengeState(D), t = st.playTime || 0;
  C.started = true;
  C.count++;
  C.last = id;
  C.lastAt[id] = t;
  C.postponed = false;
  if (ok) {
    C.wins[id] = (C.wins[id] || 0) + 1;
    delete C.retry[id];
    if (C.wins[id] >= 2 && lvl >= (C.lvl[id] || 1)) { C.lvl[id] = Math.min(MAX_LEVEL, lvl + 1); C.wins[id] = 0; }
  } else {
    C.retry[id] = C.count + 2; // comes back two challenges later, with more help
  }
  C.hist.push({ id, lvl, ok: ok ? 1 : 0, t: Math.round(t) });
  if (C.hist.length > 40) C.hist.shift();
  D.nextAt = t + GAP_MIN + rand() * (GAP_MAX - GAP_MIN);
}

export function postponeChallenge(st, D) {
  const C = challengeState(D), t = st.playTime || 0;
  if (C.postponed) { C.started = true; C.postponed = false; D.nextAt = t + GAP_MIN; return 'skip'; }
  C.postponed = true;
  C.started = true;
  D.nextAt = t + POSTPONE;
  return 'later';
}

// ------------------------------------------------------------ puzzles

// The feeding puzzle of the species' discipline (set by each generator).
let FEED = BEHAVIOURS.feed;
const inKey = (i) => JSON.stringify(i);
const sig = (r) => FEED.sig(r);
const fits = (rule, obs) => obs.every((o) => FEED.outcome(rule, o.i) === o.o);
const note = (truth, i) => ({ i, o: FEED.outcome(truth, i) });
const shuffle = (r, a) => { for (let i = a.length - 1; i > 0; i--) { const j = r.int(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ruleTier = (lvl) => [0, 0, 1, 2][lvl] ?? 2;

// Rules unlike `avoid` that satisfy `ok`.
function findRules(r, sp, tier, count, avoid, ok) {
  const out = [];
  for (let k = 0; k < 600 && out.length < count; k++) {
    const d = FEED.makeRule(r, sp, tier + (k > 300 ? 1 : 0));
    const s = sig(d);
    if (avoid.has(s) || !ok(d)) continue;
    avoid.add(s);
    out.push(d);
  }
  return out;
}

// REV: Darwin's favourite idea fits his notes; a new case refutes it.
// The player has to notice the refutation and pick an idea that fits ALL notes.
// At level 3 a rival also fits, and the player picks the test that separates them.
export function makeRev(r, sp, lvl) {
  FEED = behaviourFor(sp, 'feed');
  const tier = ruleTier(lvl);
  for (let tries = 0; tries < 200; tries++) {
    const truth = FEED.makeRule(r, sp, tier);
    const notes = [];
    const used = new Set();
    for (let k = 0; k < 80 && notes.length < 3; k++) {
      const i = FEED.randomInput(r, sp, truth);
      const key = inKey(i);
      if (!used.has(key)) { used.add(key); notes.push(note(truth, i)); }
    }
    const avoid = new Set([sig(truth)]);
    const [wrong] = findRules(r, sp, tier, 1, avoid, (d) => fits(d, notes));
    if (!wrong) continue;
    const splits = FEED.inputs().filter((i) => FEED.outcome(wrong, i) !== FEED.outcome(truth, i));
    const x = r.pick(splits);
    const all = [...notes, note(truth, x)];
    // distractors fit the old notes but not the new one
    const extra = findRules(r, sp, tier, lvl >= 2 ? 2 : 1, avoid, (d) => fits(d, notes) && !fits(d, all));
    if (extra.length < (lvl >= 2 ? 2 : 1)) continue;
    let rival = null, tests = null;
    if (lvl >= 3) {
      [rival] = findRules(r, sp, tier + 1, 1, avoid, (d) => fits(d, all));
      if (!rival) continue;
      tests = testOptions(r, truth, rival, 3);
      if (!tests) continue;
    }
    const ideas = shuffle(r, [truth, wrong, ...extra, ...(rival ? [rival] : [])]);
    return { truth, wrong, rival, notes, newNote: all[3], ideas, tests };
  }
  return null;
}

// Test inputs: exactly one where rules a and b disagree.
function testOptions(r, a, b, n) {
  const ins = FEED.inputs();
  const split = ins.filter((i) => FEED.outcome(a, i) !== FEED.outcome(b, i));
  const same = ins.filter((i) => FEED.outcome(a, i) === FEED.outcome(b, i));
  if (!split.length || same.length < n - 1) return null;
  const good = r.pick(split);
  const rest = shuffle(r, same.slice()).slice(0, n - 1);
  const opts = shuffle(r, [good, ...rest]);
  return { opts, answer: opts.indexOf(good) };
}

// SAMP: notes arrive one individual at a time. Claim when the notes leave a
// single idea standing (not before: that is a guess; not much later: wasted days).
export function makeSamp(r, sp, lvl) {
  FEED = behaviourFor(sp, 'feed');
  const tier = ruleTier(lvl);
  const nIdeas = lvl >= 2 ? 4 : 3;
  for (let tries = 0; tries < 200; tries++) {
    const truth = FEED.makeRule(r, sp, tier);
    const first = note(truth, FEED.randomInput(r, sp, truth));
    const avoid = new Set([sig(truth)]);
    const wrong = findRules(r, sp, tier, nIdeas - 1, avoid, (d) => fits(d, [first]));
    if (wrong.length < nIdeas - 1) continue;
    // later notes rule out at most one idea each, so it takes a few individuals
    const notes = [first];
    let alive = wrong.slice();
    const used = new Set([inKey(first.i)]);
    for (let k = 0; k < 40 && alive.length && notes.length < 8; k++) {
      const i = FEED.inputs()[r.int(0, FEED.inputs().length - 1)];
      const key = inKey(i);
      if (used.has(key)) continue;
      const nt = note(truth, i);
      const killed = alive.filter((d) => !fits(d, [nt])).length;
      if (killed > 1 || (killed === 0 && r.next() < 0.6)) continue;
      used.add(key);
      notes.push(nt);
      alive = alive.filter((d) => fits(d, [nt]));
    }
    if (alive.length || notes.length < 3) continue;
    const enough = notes.length; // after this many notes one idea is left
    for (let k = 0; k < 40 && notes.length < enough + 2; k++) {
      const i = FEED.inputs()[r.int(0, FEED.inputs().length - 1)];
      const key = inKey(i);
      if (!used.has(key)) { used.add(key); notes.push(note(truth, i)); }
    }
    return { truth, ideas: shuffle(r, [truth, ...wrong]), notes, enough, strike: lvl === 1 };
  }
  return null;
}

// How many ideas still fit the first k notes.
export const standing = (ideas, notes, k) => ideas.filter((d) => fits(d, notes.slice(0, k)));

// EXP: (1) a control group; (2) the test that separates two rival ideas.
export function makeExp(r, sp, lvl) {
  FEED = behaviourFor(sp, 'feed');
  const salt = r.int(5, 7), fresh = r.int(8, 10), days = [14, 21, 28, 42][r.int(0, 3)];
  const tier = ruleTier(lvl);
  for (let tries = 0; tries < 200; tries++) {
    const truth = FEED.makeRule(r, sp, tier);
    const notes = [note(truth, FEED.randomInput(r, sp, truth)), note(truth, FEED.randomInput(r, sp, truth))];
    const avoid = new Set([sig(truth)]);
    const [rival] = findRules(r, sp, tier, 1, avoid, (d) => fits(d, notes));
    if (!rival) continue;
    const tests = testOptions(r, truth, rival, 2 + lvl);
    if (!tests) continue;
    const pair = r.next() < 0.5 ? [truth, rival] : [rival, truth];
    return { salt, fresh, days, truth, rival, ideas: pair, notes, tests };
  }
  return null;
}

// DIAG: symptoms appear one at a time, most ambiguous first.
const DIS = Object.keys(DISEASES);
export const fitting = (seen) => DIS.filter((k) => seen.every((s) => DISEASES[k].symptoms.includes(s)));
export function makeDiag(r, lvl) {
  const pool = DIS.filter((k) => k !== 'blight' || lvl >= 2);
  const d = r.pick(pool);
  const spread = (s) => DIS.filter((k) => DISEASES[k].symptoms.includes(s)).length;
  const order = shuffle(r, DISEASES[d].symptoms.slice()).sort((a, b) => spread(b) - spread(a));
  return { disease: d, order, diseases: DIS, strike: lvl === 1 };
}
