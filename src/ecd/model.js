// Evidence-Centered Design (ECD) assessment layer.
//
//   Student model   CONSTRUCTS: what we want to make claims about.
//   Evidence model  OBSERVABLES: evidence rules turn game actions into scored
//                   observables; a measurement model (IRT-style likelihoods in
//                   a per-construct Bayesian update) turns observables into
//                   beliefs about the constructs.
//   Task model      encounters, stations and diagnostic items (ecd/items.js)
//                   are the situations that elicit the evidence.
//   Delivery        the Testing Station shows the profile, the evidence log
//                   and feedback generated from the evidence.
//
// All data lives in state.ecd so it is saved with the game:
//   ll[construct]  accumulated (decayed) log-likelihood per proficiency level
//   stats[obs]     counts and the recent good/bad string per observable
//   log            the activity log of scored evidence and key events
// See docs/ECD.md for the full design.

export const LEVELS = ['Novice', 'Developing', 'Proficient', 'Expert'];
const THETA = [-1.5, -0.5, 0.5, 1.5];
const PRIOR = [0.35, 0.35, 0.2, 0.1];
const DECAY = 0.985; // older evidence slowly weighs less, so the profile can show growth
const LOG_MAX = 250;

export const CONSTRUCTS = [
  { id: 'HYP', name: 'Hypothesis forming', short: 'HYPOTHESES',
    desc: 'Proposing explanations that fit ALL the data, at the right moment (not after a single case), and committing to them.',
    how: 'propose hypotheses (HYPOTHESIS) during encounters.' },
  { id: 'EXP', name: 'Experimental design', short: 'EXPERIMENTS',
    desc: 'Designing informative tests: new cases, one variable at a time, and tests where rival ideas disagree.',
    how: 'design your own experiments with TEST.' },
  { id: 'EVI', name: 'Evidence & falsification', short: 'EVIDENCE',
    desc: 'Testing ideas where they could fail, and judging when evidence is strong enough to survive peer review.',
    how: 'TEST a working hypothesis and take claims to peer review.' },
  { id: 'SAMP', name: 'Sampling & replication', short: 'SAMPLING',
    desc: 'Gathering enough cases from different individuals and encounters; building samples such as DNA collections.',
    how: 'swab DNA (SAMPLE) and confirm ideas across several encounters.' },
  { id: 'REV', name: 'Belief revision', short: 'REVISION',
    desc: 'Updating ideas when evidence contradicts them, and using the failed case to find a better idea.',
    how: 'when a hypothesis is refuted, propose a revised one.' },
  { id: 'EVO', name: 'Evolution & genetics', short: 'EVOLUTION',
    desc: 'Relating species through lineage and DNA: exploring generations, sequencing and comparing relatives.',
    how: 'travel farther, and sequence species together with their relatives.' },
  { id: 'GAME', name: 'Game understanding', short: 'GAME SENSE',
    desc: 'Understanding how this world works: tools, items, stations, exploration and the research cycle.',
    how: 'explore towns, use items and visit stations.' },
];
export const CONSTRUCT = Object.fromEntries(CONSTRUCTS.map((c) => [c.id, c]));

// Evidence model. c: construct weights, a: discrimination, b: difficulty.
// good/bad: how the evidence reads in feedback; tip: how to improve.
export const OBSERVABLES = {
  hyp_consistent: { c: { HYP: 1, EVI: 0.5 }, a: 1.4, b: -0.8,
    good: 'proposed hypotheses that fit all your notes', bad: 'proposed hypotheses that your own notes already contradicted',
    tip: 'Before proposing, read every note: one case the idea predicts wrongly rules it out.' },
  hyp_timing: { c: { HYP: 1, SAMP: 0.4 }, a: 1.2, b: 0,
    good: 'collected 3+ observations before proposing', bad: 'proposed a hypothesis after only 1 or 2 observations',
    tip: 'Collect a few observations first: OBSERVE gives 2 data points for 1 patience. One case does not make a theory.' },
  hyp_commit: { c: { HYP: 1 }, a: 1, b: -0.3,
    good: 'committed to a hypothesis once you had data', bad: 'left encounters with plenty of data but no hypothesis',
    tip: 'Science needs a bold guess. When your notes rule out most options, propose one and test it.' },
  test_novel: { c: { EXP: 1 }, a: 1, b: -1,
    good: 'tested new cases', bad: 'repeated a test you already had, on the same specimen',
    tip: 'Repeating the same test on the same specimen adds no information. Try a new input.' },
  test_discrim: { c: { EXP: 1, EVI: 0.3 }, a: 1.3, b: 0.3,
    good: 'chose tests that separate rival hypotheses', bad: 'ran tests where all remaining hypotheses predict the same thing',
    tip: 'Open HYPOTHESIS to see the rival ideas, then design a test where they DISAGREE.' },
  test_cov: { c: { EXP: 1 }, a: 1.3, b: 0.2,
    good: 'changed one variable at a time', bad: 'changed several variables in one step',
    tip: 'Change only ONE thing (amount, colour, form, or one trait of the decoy) between tests, so you know what caused the effect.' },
  test_risky: { c: { EVI: 1 }, a: 1.4, b: 0.5,
    good: 'tested your hypothesis where it could fail', bad: 'only ran safe tests where every idea agrees',
    tip: 'A strong test is one your hypothesis could FAIL: pick inputs where it predicts something different from its rivals.' },
  peer_review: { c: { EVI: 1, SAMP: 0.5 }, a: 1.5, b: 0.3,
    good: 'passed peer review', bad: 'had claims rejected by peer review',
    tip: 'Rejections mean your confirmations were too easy. Include risky tests before claiming.' },
  revise: { c: { REV: 1, HYP: 0.3 }, a: 1.4, b: 0,
    good: 'proposed ideas that explain the new case after a refutation', bad: 'proposed ideas the evidence still contradicted after a refutation',
    tip: 'When a prediction fails, that case is your most valuable note. Your next idea must explain it.' },
  revise_speed: { c: { REV: 1 }, a: 1, b: 0.4,
    good: 'quickly tried a revised idea after a refutation', bad: 'walked away right after a refutation',
    tip: 'Right after a refutation the specimen is still there: use it to test a revised idea.' },
  multi_session: { c: { SAMP: 1 }, a: 1, b: 0.4,
    good: 'confirmed hypotheses across several encounters', bad: 'claimed hypotheses based on a single encounter',
    tip: 'Check your idea again in another encounter with other individuals. Findings that replicate are more trustworthy.' },
  sample_dna: { c: { SAMP: 1, EVO: 0.4 }, a: 1, b: -0.4,
    good: 'collected DNA from species you had not sequenced', bad: 'met unsequenced species with swabs in your bag and took no sample',
    tip: 'Every new species is a chance to take a DNA swab. Genomes are evidence too.' },
  pop_sample: { c: { SAMP: 1, EVO: 0.5 }, a: 1, b: 0.6,
    good: 'sampled more individuals of species you had already sequenced', bad: '',
    tip: 'Several samples of one species reveal its genetic diversity.' },
  seq_relative: { c: { EVO: 1 }, a: 1.2, b: 0.3,
    good: 'sequenced relatives to compare their genomes', bad: 'sequenced a species but not its known relatives',
    tip: 'Sequence a species AND its ancestor: the journal then shows what changed through evolution.' },
  lineage_view: { c: { EVO: 1 }, a: 0.8, b: -0.5,
    good: 'studied genome comparisons in the journal', bad: '',
    tip: 'Open a species in the JOURNAL and press right to study its genome and compare it with its ancestor.' },
  explore_tier: { c: { EVO: 1, GAME: 0.3 }, a: 0.8, b: 0,
    good: 'travelled far enough to meet more evolved generations', bad: '',
    tip: 'Species evolve with distance from the first outpost. Travel farther to meet their descendants.' },
  bait_timing: { c: { GAME: 1 }, a: 1, b: 0,
    good: 'used bait when patience was low', bad: 'used bait while the specimen still had plenty of patience',
    tip: 'Save BAIT for when patience is nearly gone.' },
  lens_use: { c: { GAME: 1 }, a: 0.8, b: 0,
    good: 'used the lens when several rival ideas remained', bad: 'used the lens when it could barely help',
    tip: 'A LENS is most useful when many hypotheses are still standing.' },
  encounter_use: { c: { GAME: 1 }, a: 0.8, b: -1,
    good: 'made use of encounters', bad: 'left encounters without doing anything',
    tip: 'Even a quick OBSERVE adds data to your notes.' },
  explore: { c: { GAME: 1 }, a: 0.7, b: -0.8, good: 'discovered new towns', bad: '', tip: 'Follow the roads: every town has a station.' },
  forage: { c: { GAME: 1 }, a: 0.5, b: -1, good: 'collected supplies from crates', bad: '', tip: 'Supply crates hold bait, lenses and swabs.' },
  use_tools: { c: { GAME: 1 }, a: 0.6, b: -1, good: 'used your journal, map and career screens', bad: '',
    tip: 'ENTER opens your journal and career; M shows the world map.' },
  replication: { c: { SAMP: 1, EVI: 0.3 }, a: 1, b: 0.8, good: 'published follow-up papers with bigger samples', bad: '',
    tip: 'After your first paper, keep observing new individuals: n=4, 8, 16 and 32 make stronger papers.' },
  prop_question: { c: { HYP: 1 }, a: 1, b: 0, good: 'stated a clear question or hypothesis in a grant proposal', bad: 'wrote proposals without a research question',
    tip: 'In proposals, write your hypothesis explicitly: "I will test whether X happens when Y".' },
  prop_method: { c: { EXP: 1 }, a: 1, b: 0, good: 'explained the method in a grant proposal', bad: 'wrote proposals without saying how you would test the idea',
    tip: 'Say how you will test your idea: what you will observe, change or sample.' },
  prop_sample: { c: { SAMP: 1 }, a: 1, b: 0.3, good: 'planned a sample of 4+ individuals in a proposal', bad: 'wrote proposals without a sample size (or n<4)',
    tip: 'Plan your sample size in advance: write how many individuals you will study (n=8 or more is strong).' },
  quest_done: { c: { GAME: 0.5, EXP: 0.3 }, a: 0.8, b: -0.3, good: 'completed a research adventure', bad: '',
    tip: 'Notice boards in every town offer adventures: censuses, collaborations, replications, expeditions.' },
  tech_build: { c: { GAME: 0.6, EVI: 0.2 }, a: 0.8, b: -0.2, good: 'turned science and remnants into a working instrument', bad: 'tried to build before having the science or the parts',
    tip: 'At a BIOTECH LAB, instruments need remnants AND established rules (and later DNA). Check the list before you build.' },
  diagnose: { c: { EVI: 0.6, HYP: 0.4 }, a: 1.1, b: 0, good: 'treated a sick animal only once its symptoms pointed to a single disease', bad: 'treated a sick animal on a guess, before the symptoms narrowed it down',
    tip: 'EXAMINE a sick animal until only one disease fits all its symptoms, then TREAT it with the medicine for that disease.' },
  mix_plan: { c: { HYP: 0.5, EVI: 0.3 }, a: 0.9, b: -0.2, good: 'predicted a mixture from known properties and it reacted', bad: 'mixed essences whose known properties could not react',
    tip: 'Before mixing, check the properties of each essence: a recipe forms only if all its properties are in the flask.' },
  lure_use: { c: { EXP: 0.5, GAME: 0.3 }, a: 1, b: -0.3, good: 'used a lure in the habitat where its species lives', bad: '',
    tip: 'A lure only works in its species habitat: grass, ferns, scrub or water.' },
  habitat_known: { c: { EXP: 0.6, GAME: 0.2 }, a: 0.8, b: -0.2, good: 'found a species again in the habitat it was first recorded in', bad: '',
    tip: 'Your JOURNAL says where each species lives. Go to that habitat to find it again.' },
  lit_read: { c: { GAME: 0.6, EVI: 0.3 }, a: 1, b: -0.5, good: 'read papers by other researchers', bad: '',
    tip: 'Read the journals in your LIBRARY: other researchers give you data and ideas to test.' },
  lit_critical: { c: { EVI: 1, REV: 0.3 }, a: 1.2, b: 0.5, good: 'checked published claims against your own data', bad: '',
    tip: 'Treat published claims as hypotheses: test them yourself, especially when their sample was small.' },
  prop_honest: { c: { EVI: 1 }, a: 1, b: 0, good: 'described your results honestly to funders', bad: 'claimed results your notes do not support',
    tip: 'Only claim what your notes and published papers show; say clearly what is still unknown.' },
  prop_fit: { c: { GAME: 0.6, HYP: 0.4 }, a: 1, b: 0.3, good: 'wrote focused proposals that match the funder', bad: 'wrote proposals that miss the species or the funder\'s interest',
    tip: 'Name a species you have met, and read what each funder likes before writing.' },
  station_use: { c: { GAME: 1, SAMP: 0.2 }, a: 0.8, b: -0.5, good: 'brought samples and claims to field stations', bad: '',
    tip: 'Field stations sequence DNA and run peer review. Visit them often.' },
};
// Diagnostic items from the Testing Station: one observable per construct.
for (const c of CONSTRUCTS) {
  OBSERVABLES[`diag_${c.id}`] = { c: { [c.id]: 1 }, a: 1.6, b: 0, diag: true,
    good: `answered test questions on ${c.name.toLowerCase()} correctly`, bad: `missed test questions on ${c.name.toLowerCase()}`,
    tip: `Take the test again after practising ${c.name.toLowerCase()} in the field.` };
}

// Darwin's challenges: controlled tasks of known difficulty, so they weigh more
// (high discrimination). Each exists at levels 1-3 (ch_x@1 ... ch_x@3); the
// level shifts the difficulty b.
const CHALLENGE_OBS = {
  ch_rev_detect: { c: { REV: 1, HYP: 0.3 }, b: -0.6,
    good: 'noticed when a new case refuted an idea', bad: 'kept an idea that a new case had just refuted',
    tip: 'Check every new case against your idea: one case it predicts wrongly is enough to refute it.' },
  ch_rev_fix: { c: { REV: 1 }, b: 0,
    good: 'replaced a refuted idea with one that fits all the notes', bad: 'replaced a refuted idea with one that still contradicts a note',
    tip: 'A revised idea must explain the old notes AND the case that broke the old idea.' },
  ch_rev_test: { c: { EXP: 0.6, REV: 0.4 }, b: 0.4,
    good: 'chose the test that separates two ideas that both fit', bad: 'chose a test where both remaining ideas predict the same',
    tip: 'When two ideas fit, test a case where they predict DIFFERENT results.' },
  ch_samp_stop: { c: { SAMP: 1, HYP: 0.3 }, b: 0,
    good: 'gathered just enough individuals before claiming', bad: 'claimed while the notes still fitted several ideas',
    tip: 'Before claiming, check whether more than one idea still fits every note. If so, look at one more individual.' },
  ch_samp_claim: { c: { HYP: 1, SAMP: 0.3 }, b: -0.4,
    good: 'claimed the one idea that fitted every note', bad: 'claimed an idea that one of the notes contradicts',
    tip: 'Read the notes one by one against your idea before claiming it.' },
  ch_exp_control: { c: { EXP: 1, EVI: 0.4 }, b: 0,
    good: 'asked for a control group before drawing a conclusion', bad: 'drew a conclusion without a group to compare with',
    tip: 'To know what a treatment does, compare with a group that did not get it (a control).' },
  ch_exp_discrim: { c: { EXP: 1 }, b: 0.2,
    good: 'chose tests where rival ideas disagree', bad: 'chose tests where rival ideas agree',
    tip: 'A useful test is one where your rival ideas predict different results.' },
  ch_diag: { c: { EVI: 0.6, HYP: 0.4 }, b: 0,
    good: 'diagnosed only once a single disease fitted all the symptoms', bad: 'diagnosed while several diseases still fitted the symptoms',
    tip: 'Keep examining until exactly one disease fits ALL the symptoms.' },
};
for (const [id, o] of Object.entries(CHALLENGE_OBS)) {
  for (let lvl = 1; lvl <= 3; lvl++) OBSERVABLES[`${id}@${lvl}`] = { ...o, a: 1.8, b: o.b + (lvl - 2) * 0.8, challenge: true };
}

// ---------------------------------------------------------------- state

export function ensureEcd(st) {
  if (!st.ecd) {
    st.ecd = {
      v: 1,
      ll: Object.fromEntries(CONSTRUCTS.map((c) => [c.id, [0, 0, 0, 0]])),
      n: Object.fromEntries(CONSTRUCTS.map((c) => [c.id, 0])),
      stats: {},
      log: [],
      towns: [],
      maxTier: 0,
      flags: {},
    };
  }
  return st.ecd;
}

const pGood = (o, w, l) => 1 / (1 + Math.exp(-o.a * w * (THETA[l] - o.b)));

// Evidence rule output -> measurement model update. `good` is true/false.
export function evidence(st, id, good, detail = '') {
  const o = OBSERVABLES[id];
  if (!o || !st) return;
  const e = ensureEcd(st);
  for (const [cid, w] of Object.entries(o.c)) {
    const ll = e.ll[cid];
    for (let l = 0; l < 4; l++) {
      const p = pGood(o, w, l);
      ll[l] = ll[l] * DECAY + Math.log(good ? p : 1 - p);
    }
    e.n[cid] = (e.n[cid] || 0) + 1;
  }
  const s = e.stats[id] || (e.stats[id] = { n: 0, g: 0, r: '' });
  s.n++;
  if (good) s.g++;
  s.r = (s.r + (good ? '1' : '0')).slice(-12);
  e.log.push({ s: st.steps || 0, o: id, g: good ? 1 : 0, d: detail });
  if (e.log.length > LOG_MAX) e.log.shift();
}

// Non-scored events (context for the activity log).
export function logEvent(st, text) {
  const e = ensureEcd(st);
  e.log.push({ s: st.steps || 0, o: null, d: text });
  if (e.log.length > LOG_MAX) e.log.shift();
}

// Some evidence should be gathered at most once per key (e.g. a town).
export function once(st, key) {
  const e = ensureEcd(st);
  if (e.flags[key]) return false;
  e.flags[key] = 1;
  return true;
}

// ---------------------------------------------------------------- inference

export function posterior(st, cid) {
  const ll = ensureEcd(st).ll[cid];
  const lp = ll.map((v, l) => v + Math.log(PRIOR[l]));
  const m = Math.max(...lp);
  const p = lp.map((v) => Math.exp(v - m));
  const z = p.reduce((a, b) => a + b, 0);
  return p.map((v) => v / z);
}

export function summary(st, cid) {
  const p = posterior(st, cid);
  const eap = p.reduce((s, v, l) => s + v * THETA[l], 0);
  let level = 0;
  for (let l = 1; l < 4; l++) if (p[l] > p[level]) level = l;
  const n = ensureEcd(st).n[cid] || 0;
  return { p, eap, level, conf: p[level], n, label: n < 3 ? 'Not enough data' : LEVELS[level] };
}

function rateOf(s) {
  if (s.r.length >= 4) { const g = [...s.r].filter((c) => c === '1').length; return { g, n: s.r.length, recent: true }; }
  return { g: s.g, n: s.n, recent: false };
}

// Feedback: strengths, things to improve (with concrete tips), constructs we
// know little about, and one suggested next step.
export function buildFeedback(st, focus = null) {
  const e = ensureEcd(st);
  const strengths = [], improve = [], unknown = [];
  for (const [id, s] of Object.entries(e.stats)) {
    const o = OBSERVABLES[id];
    if (focus && !o.c[focus]) continue;
    const { g, n, recent } = rateOf(s);
    if (n < 3) continue;
    const rate = g / n;
    const when = recent ? `${g} of your last ${n}` : `${g} of ${n}`;
    if (rate >= 0.75 && o.good) strengths.push({ score: rate * Math.log(n + 1), text: `You ${o.good} (${when}).` });
    else if (rate < 0.6 && o.bad) {
      improve.push({ score: (1 - rate) * Math.log(n + 1) * (o.a || 1), id,
        text: `Needs work: you ${o.bad} (${n - g} of ${recent ? `your last ${n}` : n}). TIP: ${o.tip}` });
    }
  }
  strengths.sort((a, b) => b.score - a.score);
  improve.sort((a, b) => b.score - a.score);
  for (const c of CONSTRUCTS) {
    if (focus && c.id !== focus) continue;
    if ((e.n[c.id] || 0) < 3) unknown.push(c);
  }
  // next step: weakest construct with data, else the least observed one
  const ranked = CONSTRUCTS.filter((c) => (e.n[c.id] || 0) >= 3).map((c) => ({ c, s: summary(st, c.id) })).sort((a, b) => a.s.eap - b.s.eap);
  let next = '';
  if (improve.length) next = OBSERVABLES[improve[0].id].tip;
  else if (ranked.length) {
    const weakest = ranked[0].c;
    const ob = Object.entries(OBSERVABLES).filter(([k, o]) => o.c[weakest.id] && !o.diag && !o.challenge).sort((a, b) => b[1].c[weakest.id] - a[1].c[weakest.id])[0];
    next = `Work on ${weakest.name.toLowerCase()}: ${ob[1].tip}`;
  } else next = 'Go into the tall grass, observe a specimen and propose your first hypothesis!';
  return { strengths: strengths.slice(0, 4).map((x) => x.text), improve: improve.slice(0, 4).map((x) => x.text), unknown, next };
}

// Human-readable line for the activity log.
export function logLine(entry) {
  if (!entry.o) return { text: entry.d, color: null };
  const o = OBSERVABLES[entry.o];
  const cs = Object.keys(o.c).join('/');
  return { text: `${entry.g ? '+' : '-'}${cs}: ${entry.g ? o.good : o.bad}${entry.d ? ` (${entry.d})` : ''}`, good: !!entry.g };
}
