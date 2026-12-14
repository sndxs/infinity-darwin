// Task model for the Testing Station: short diagnostic items, generated
// procedurally, each built to elicit evidence about one construct.
// An item is { construct, prompt, options[], answer, explain }.
import { RNG } from '../rng.js';
import { ALL_STIMULI, COLORS, DISC_INFO, describeStimulus, getSpecies, makeRule, ruleText, signature, testRule, MAX_N } from '../species.js';
import { BEHAVIOURS } from '../behaviours.js';

function shuffleItem(r, prompt, correct, wrongs, construct, explain) {
  const options = [correct, ...wrongs.slice(0, 3)];
  for (let i = options.length - 1; i > 0; i--) { const j = r.int(0, i); [options[i], options[j]] = [options[j], options[i]]; }
  return { construct, prompt, options, answer: options.indexOf(correct), explain };
}

function randomSpecies(r, seed) {
  return getSpecies(seed, r.int(0, 23), r.int(0, 2));
}

const ATTR = [
  { k: 'n', name: 'AMOUNT', step: (s, r) => ({ ...s, n: ((s.n + r.int(0, MAX_N - 2)) % MAX_N) + 1 }) },
  { k: 'c', name: 'COLOUR', step: (s, r) => ({ ...s, c: (s.c + r.int(1, 2)) % 3 }) },
  { k: 'f', name: 'FORM', step: (s, r) => ({ ...s, f: (s.f + r.int(1, 2)) % 3 }) },
];

// Experimental design: control of variables.
function itemEXP(r, seed) {
  const sp = randomSpecies(r, seed);
  const s = { ...r.pick(ALL_STIMULI) };
  const target = r.int(0, 2), other = (target + r.int(1, 2)) % 3;
  const d = (x) => describeStimulus(sp.disc, x);
  const only = ATTR[target].step(s, r);
  const both = ATTR[other].step(ATTR[target].step(s, r), r);
  const wrongAttr = ATTR[other].step(s, r);
  return shuffleItem(r,
    `A ${sp.name} accepted ${d(s)}. You want to know whether ${ATTR[target].name} matters. Which offer is the best next test?`,
    `Offer ${d(only)}`, [`Offer ${d(both)}`, `Offer ${d(wrongAttr)}`, `Offer ${d(s)} again`], 'EXP',
    `Change ONLY the ${ATTR[target].name.toLowerCase()}. If you change two things at once you cannot tell which one caused the reaction.`);
}

// Falsification: find the test that separates two hypotheses.
function itemEVI(r, seed) {
  const sp = randomSpecies(r, seed);
  let a, b;
  for (let i = 0; i < 50; i++) {
    a = makeRule(r, sp.disc, r.int(0, 1)); b = makeRule(r, sp.disc, r.int(0, 1));
    if (signature(a) !== signature(b)) break;
  }
  const differ = ALL_STIMULI.filter((s) => testRule(a, s) !== testRule(b, s));
  const agree = ALL_STIMULI.filter((s) => testRule(a, s) === testRule(b, s));
  const d = (x) => describeStimulus(sp.disc, x);
  const wr = [];
  while (wr.length < 3 && agree.length) wr.push(`Offer ${d(agree.splice(r.int(0, agree.length - 1), 1)[0])}`);
  return shuffleItem(r,
    `Two ideas about the ${sp.name}. A: "${ruleText(sp.disc, a)}". B: "${ruleText(sp.disc, b)}". Which test could prove one of them WRONG?`,
    `Offer ${d(r.pick(differ))}`, wr, 'EVI',
    'Only a test where A and B predict DIFFERENT reactions can rule one out. Tests where they agree cannot tell them apart.');
}

// Hypothesis forming: which rule fits all the data?
function itemHYP(r, seed) {
  let sp;
  do { sp = randomSpecies(r, seed); } while (!sp);
  const B = BEHAVIOURS.hunt;
  const truth = B.makeRule(r, sp, r.int(0, 2));
  const ns = [];
  while (ns.length < 3) { const n = r.int(1, 9); if (!ns.includes(n)) ns.push(n); }
  ns.sort((x, y) => x - y);
  const data = ns.map((n) => ({ i: { n }, o: B.outcome(truth, { n }) }));
  const fits = (rule) => data.every((o) => B.outcome(rule, o.i) === o.o);
  const wr = [];
  const seen = new Set([B.sig(truth)]);
  for (let i = 0; i < 300 && wr.length < 3; i++) {
    const c = B.makeRule(r, sp, r.int(0, 4));
    if (seen.has(B.sig(c)) || fits(c)) continue;
    // good distractors fit some of the data
    if (i < 200 && !data.some((o) => B.outcome(c, o.i) === o.o)) continue;
    seen.add(B.sig(c));
    wr.push(B.ruleText(sp, c));
  }
  const unit = B.outText(sp, { o: 2 }).replace(/^\d+ /, '');
  return shuffleItem(r,
    `A ${sp.name} was tested 3 times: ${data.map((o) => `${o.i.n} -> ${o.o}`).join(', ')} (${unit}). Which rule fits ALL the data?`,
    B.ruleText(sp, truth), wr, 'HYP',
    'Check every data point against each rule. A rule that fits only some of the data is not good enough.');
}

// Belief revision: after a refutation, pick the idea that explains every note.
function itemREV(r, seed) {
  const sp = randomSpecies(r, seed);
  for (let tries = 0; tries < 80; tries++) {
    const truth = makeRule(r, sp.disc, 1);
    const notes = [];
    const pool = ALL_STIMULI.slice();
    while (notes.length < 4) { const s = pool.splice(r.int(0, pool.length - 1), 1)[0]; notes.push({ s, yes: testRule(truth, s) }); }
    if (!notes.some((o) => o.yes) || notes.every((o) => o.yes)) continue;
    const wrong = [];
    const seen = new Set([signature(truth)]);
    for (let i = 0; i < 300 && wrong.length < 3; i++) {
      const c = makeRule(r, sp.disc, r.int(0, 2));
      const sig = signature(c);
      if (seen.has(sig)) continue;
      const bad = notes.filter((o) => testRule(c, o.s) !== o.yes).length;
      if (bad === 0 || bad > 2) continue;
      seen.add(sig);
      wrong.push(c);
    }
    if (wrong.length < 3) continue;
    const old = wrong[0];
    const list = notes.map((o) => `${describeStimulus(sp.disc, o.s)} ${o.yes ? 'YES' : 'NO'}`).join('; ');
    return shuffleItem(r,
      `Your idea "${ruleText(sp.disc, old)}" was refuted. Your notes: ${list}. Which new idea fits ALL notes?`,
      ruleText(sp.disc, truth), wrong.map((w) => ruleText(sp.disc, w)), 'REV',
      'A revised idea must explain every note, especially the one that refuted your old idea.');
  }
  return itemEXP(r, seed);
}

// Sampling and replication.
function itemSAMP(r, seed) {
  const sp = randomSpecies(r, seed);
  if (r.next() < 0.5) {
    const names = ['Ada', 'Bo', 'Cy'];
    const k = r.int(5, 9);
    return shuffleItem(r,
      `Three researchers claim the ${sp.name} "${ruleText(sp.disc, sp.rule)}". Whose claim is best supported?`,
      `${names[2]}: ${k} tests on 3 different individuals, some could have failed`,
      [`${names[0]}: 1 test on 1 individual`, `${names[1]}: ${k} tests, all on the same individual`, 'All three are equally strong'], 'SAMP',
      'More tests help, but tests on DIFFERENT individuals tell you about the species, not about one animal.');
  }
  const k = r.int(5, 8);
  return shuffleItem(r,
    `All ${k} confirmations of your ${sp.name} hypothesis come from ONE individual. What is the main risk?`,
    'It may be a quirk of that individual, not the species',
    ['There is no risk: more tests is always enough', `You need at least ${k * 10} tests`, 'Its DNA must be sequenced first'], 'SAMP',
    'Individuals vary. Replicating with other individuals shows the pattern belongs to the species.');
}

// Evolution & genetics.
function itemEVO(r, seed) {
  const sp = randomSpecies(r, seed);
  const v = r.int(0, 2);
  if (v === 0) {
    const sims = [r.int(55, 70), r.int(71, 82), r.int(88, 97), r.int(40, 54)];
    const names = [0, 1, 2, 3].map((i) => getSpecies(seed, (sp.family + 4 * (i + 1)) % 24, sp.tier).name);
    names[2] = getSpecies(seed, sp.family, sp.tier + 1).name;
    return shuffleItem(r,
      `The DNA of ${sp.name} is ${sims[0]}% identical to ${names[0]}, ${sims[1]}% to ${names[1]}, ${sims[2]}% to ${names[2]} and ${sims[3]}% to ${names[3]}. Which is most likely its closest relative?`,
      names[2], [names[0], names[1], names[3]], 'EVO',
      'The more DNA two species share, the more recently they shared an ancestor.');
  }
  if (v === 1) {
    const n = r.int(8, 15) * 2;
    return shuffleItem(r,
      `An ancestor has 2n = ${n} chromosomes. Its descendant has 2n = ${n - 2} and one chromosome is about twice as long. What most likely happened?`,
      'Two chromosomes fused into one', ['A chromosome split in two (fission)', 'The species became triploid', 'Nothing changed in the DNA'], 'EVO',
      'One pair fewer plus an extra-long chromosome is the signature of a chromosome fusion.');
  }
  return shuffleItem(r,
    `You want to find the evolved descendants of the ${sp.name}. Where should you look?`,
    'Farther away from the first outpost', ['Closer to the first outpost', 'Only inside field stations', 'In the same patch of grass'], 'EVO',
    'In this world each generation lives farther from the first outpost than its ancestor.');
}

// Game understanding.
const GAME_Q = [
  ['Where are your hypotheses peer reviewed?', 'At a Field Station (teal roof)', ['At any house', 'In the tall grass', 'At the Testing Station only'], 'Field stations sequence DNA and run peer review.'],
  ['What does BAIT do in an encounter?', 'Gives the specimen +3 patience', ['Rules out a wrong hypothesis', 'Collects a DNA sample', 'Reveals the hidden rule'], 'BAIT buys time; a LENS rules out a wrong idea.'],
  ['When is a hypothesis ready for peer review?', 'After enough confirmed predictions from 2+ individuals', ['As soon as you propose it', 'After one confirmation', 'When the specimen falls asleep'], 'You need several confirmations, from at least two individuals.'],
  ['Which observations count as evidence for your hypothesis?', 'Only those made AFTER you proposed it', ['All your notes, old and new', 'Only the first one', 'Only DNA samples'], 'Evidence must be a prediction that could have failed.'],
  ['How do you collect DNA?', 'Choose SAMPLE in an encounter (needs a swab)', ['Talk to a resident', 'Read a book', 'Use BAIT twice'], 'Swab during an encounter, then sequence at a field station.'],
  ['Near the first outpost, what happens when one prediction fails?', 'The hypothesis is refuted and you need a new one', ['Nothing, if most predictions worked', 'The specimen evolves', 'You lose all your notes'], 'One clear counterexample is enough to reject a hypothesis.'],
];
function itemGAME(r) {
  const [q, a, w, ex] = r.pick(GAME_Q);
  return shuffleItem(r, q, a, w, 'GAME', ex);
}

// Reasoning with variation.
function itemSTAT(r) {
  const a = r.int(15, 19), n = 20, b = r.int(9, a - 4);
  const Q = [
    [`In a far lineage some individuals carry a variant. Your idea fits ${a} of ${n} notes; a rival fits ${b} of ${n}. What do you do?`,
      `Keep the idea that fits ${a} of ${n} and keep testing it`, ['Drop both: each one has misses', 'Keep the rival', 'Stop: no idea can be tested here'],
      'With variants, no idea fits every note. The best idea is the one that fits the most, and more data will tell.'],
    ['How can you tell whether one individual of a far lineage carries the variant?', 'Take a DNA sample of it', ['Watch it once more', 'Offer it bait', 'Ask a resident'],
      'Its DNA shows whether it carries the variant; its notes can then be set apart.'],
    ['A typical individual (checked by DNA) does the opposite of what your idea predicts. What does that mean?', 'The idea is refuted: a variant cannot explain it', ['Nothing: it is just noise', 'The individual must be a variant', 'You need a bigger bait'],
      'Variants explain misses only in variant individuals. A typical one that breaks the idea refutes it.'],
  ];
  const [q, ans, w, ex] = r.pick(Q);
  return shuffleItem(r, q, ans, w, 'STAT', ex);
}

const MAKERS = { STAT: itemSTAT, EXP: itemEXP, EVI: itemEVI, HYP: itemHYP, REV: itemREV, SAMP: itemSAMP, EVO: itemEVO, GAME: itemGAME };

// One item per construct, in random order.
export function buildTest(seed) {
  const r = new RNG((Math.random() * 4294967296) >>> 0);
  const ids = Object.keys(MAKERS);
  for (let i = ids.length - 1; i > 0; i--) { const j = r.int(0, i); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.map((id) => MAKERS[id](r, seed));
}

export { COLORS, DISC_INFO };
