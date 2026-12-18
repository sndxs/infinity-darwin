// Task model for the Library (SKILLS & TESTS computer): short diagnostic items, generated
// procedurally, each built to elicit evidence about one construct.
// An item is { construct, prompt, options[], answer, explain }.
import { RNG } from '../rng.js';
import { COLORS, DISC_INFO, getSpecies } from '../species.js';
import { behaviourFor, ruleOf, speciesBehaviours } from '../behaviours.js';

function shuffleItem(r, prompt, correct, wrongs, construct, explain) {
  const options = [correct, ...wrongs.slice(0, 3)];
  for (let i = options.length - 1; i > 0; i--) { const j = r.int(0, i); [options[i], options[j]] = [options[j], options[i]]; }
  return { construct, prompt, options, answer: options.indexOf(correct), explain };
}

function randomSpecies(r, seed) {
  return getSpecies(seed, r.int(0, 23), r.int(0, 2));
}

// Every item uses the species' own puzzles (compounds for Chemistry, light
// for Physics, food for Biology, numbers for Math), so a learner meets the
// same kind of case as in the field.
const clone = (x) => JSON.parse(JSON.stringify(x));
const caseText = (B, sp, i) => B.obsText(sp, { i, o: true })[0];
const rowsText = (B, sp, i) => B.rows(sp).map((row) => `${row.label.toLowerCase()} ${row.get(i)}`).join(', ');

// Experimental design: control of variables. Uses a behaviour you can vary
// along two or more settings (light colour and brightness, prey size and
// distance, the three traits of a courtship decoy...).
function itemEXP(r, seed) {
  for (let tries = 0; tries < 40; tries++) {
    const sp = randomSpecies(r, seed);
    const keys = speciesBehaviours(sp).filter((k) => behaviourFor(sp, k).rows(sp).length >= 2);
    if (!keys.length) continue;
    const B = behaviourFor(sp, r.pick(keys));
    const rows = B.rows(sp);
    const s = B.randomInput(r, sp);
    const target = r.int(0, rows.length - 1), other = (target + r.int(1, rows.length - 1)) % rows.length;
    const move = (i, k) => { const x = clone(i); rows[k].step(x, r.int(1, 2)); return x; };
    const only = move(s, target), both = move(move(s, target), other), wrongAttr = move(s, other);
    const d = (x) => rowsText(B, sp, x);
    if (new Set([d(s), d(only), d(both), d(wrongAttr)]).size < 4) continue;
    const name = rows[target].label.toLowerCase();
    return shuffleItem(r,
      `${B.label(sp)}: a ${sp.name} reacted to a test with ${d(s)}. You want to know whether the ${name} matters. Which is the best next test?`,
      `Try ${d(only)}`, [`Try ${d(both)}`, `Try ${d(wrongAttr)}`, `Try ${d(s)} again`], 'EXP',
      `Change ONLY the ${name}. If you change two things at once you cannot tell which one caused the reaction.`);
  }
  return itemGAME(r);
}

// Falsification: find the test that separates two hypotheses.
function itemEVI(r, seed) {
  const sp = randomSpecies(r, seed);
  const B = behaviourFor(sp, 'feed');
  let a, b;
  for (let i = 0; i < 50; i++) {
    a = B.makeRule(r, sp, r.int(0, 1)); b = B.makeRule(r, sp, r.int(0, 1));
    if (B.sig(a) !== B.sig(b)) break;
  }
  const ins = B.inputs();
  const differ = ins.filter((i) => B.outcome(a, i) !== B.outcome(b, i));
  const agree = ins.filter((i) => B.outcome(a, i) === B.outcome(b, i));
  if (!differ.length || agree.length < 3) return itemHYP(r, seed);
  const d = (x) => caseText(B, sp, x);
  const wr = [];
  while (wr.length < 3 && agree.length) wr.push(`Try ${d(agree.splice(r.int(0, agree.length - 1), 1)[0])}`);
  return shuffleItem(r,
    `Two ideas about the ${sp.name}. A: "${B.ruleText(sp, a)}". B: "${B.ruleText(sp, b)}". Which test could prove one of them WRONG?`,
    `Try ${d(r.pick(differ))}`, wr, 'EVI',
    'Only a test where A and B predict DIFFERENT reactions can rule one out. Tests where they agree cannot tell them apart.');
}

// Hypothesis forming: which rule fits all the data?
function itemHYP(r, seed) {
  const sp = randomSpecies(r, seed);
  const B = behaviourFor(sp, speciesBehaviours(sp).includes('hunt') ? 'hunt' : 'feed');
  const truth = B.makeRule(r, sp, r.int(0, 2));
  const data = [], used = new Set();
  for (let k = 0; k < 60 && data.length < 3; k++) {
    const i = B.randomInput(r, sp, truth), key = JSON.stringify(i);
    if (!used.has(key)) { used.add(key); data.push({ i, o: B.outcome(truth, i) }); }
  }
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
  return shuffleItem(r,
    `${B.label(sp)}: a ${sp.name} was tested 3 times: ${data.map((o) => B.obsText(sp, o).slice(0, 2).join(' -> ')).join('; ')}. Which rule fits ALL the data?`,
    B.ruleText(sp, truth), wr, 'HYP',
    'Check every data point against each rule. A rule that fits only some of the data is not good enough.');
}

// Belief revision: after a refutation, pick the idea that explains every note.
function itemREV(r, seed) {
  const sp = randomSpecies(r, seed);
  const B = behaviourFor(sp, 'feed');
  for (let tries = 0; tries < 80; tries++) {
    const truth = B.makeRule(r, sp, 1);
    const notes = [];
    const pool = B.inputs().slice();
    while (notes.length < 4) { const i = pool.splice(r.int(0, pool.length - 1), 1)[0]; notes.push({ i, o: B.outcome(truth, i) }); }
    if (!notes.some((o) => o.o) || notes.every((o) => o.o)) continue;
    const wrong = [];
    const seen = new Set([B.sig(truth)]);
    for (let i = 0; i < 300 && wrong.length < 3; i++) {
      const c = B.makeRule(r, sp, r.int(0, 2));
      const sig = B.sig(c);
      if (seen.has(sig)) continue;
      const bad = notes.filter((o) => B.outcome(c, o.i) !== o.o).length;
      if (bad === 0 || bad > 2) continue;
      seen.add(sig);
      wrong.push(c);
    }
    if (wrong.length < 3) continue;
    const old = wrong[0];
    const list = notes.map((o) => B.obsText(sp, o).slice(0, 2).join(' ')).join('; ');
    return shuffleItem(r,
      `Your idea "${B.ruleText(sp, old)}" was refuted. Your notes: ${list}. Which new idea fits ALL notes?`,
      B.ruleText(sp, truth), wrong.map((w) => B.ruleText(sp, w)), 'REV',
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
      `Three researchers claim the ${sp.name} "${behaviourFor(sp, 'feed').ruleText(sp, ruleOf(sp, 'feed'))}". Whose claim is best supported?`,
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
    `You want to find a newer relative of the ${sp.name} (a lineage that branched off later). Where should you look?`,
    'Farther away from the first outpost', ['Closer to the first outpost', 'Only inside field stations', 'In the same patch of grass'], 'EVO',
    'In this world, lineages that branched off later live farther from the first outpost.');
}

// Game understanding.
const GAME_Q = [
  ['Where are your hypotheses peer reviewed?', 'At a Field Station (teal roof)', ['At any house', 'In the tall grass', 'At the Library only'], 'Field stations sequence DNA and run peer review.'],
  ['What does BAIT do in an encounter?', 'Gives the specimen +3 patience', ['Rules out a wrong hypothesis', 'Collects a DNA sample', 'Reveals the hidden rule'], 'BAIT buys time; a LENS rules out a wrong idea.'],
  ['When is a hypothesis ready for peer review?', 'After enough confirmed predictions from 2+ individuals', ['As soon as you propose it', 'After one confirmation', 'When the specimen falls asleep'], 'You need several confirmations, from at least two individuals.'],
  ['Which observations count as evidence for your hypothesis?', 'Only those made AFTER you proposed it', ['All your notes, old and new', 'Only the first one', 'Only DNA samples'], 'Evidence must be a prediction that could have failed.'],
  ['How do you collect DNA?', 'Choose SAMPLE in an encounter (needs a swab)', ['Talk to a resident', 'Read a book', 'Use BAIT twice'], 'Swab during an encounter, then sequence at a field station.'],
  ['For a species whose individuals all follow the rule, what happens when one prediction fails?', 'The hypothesis is refuted and you need a new one', ['Nothing, if most predictions worked', 'The specimen evolves', 'You lose all your notes'], 'One clear counterexample is enough to reject a hypothesis.'],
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

// Research ethics (v4): a dilemma from a random field. The key is the answer
// with the best reasons; the explanation says why.
const ETH_Q = [
  ['Biology', 'You want to know how stress changes a creature\'s behaviour. Which study is best?', 'Use existing notes and swab a few in the wild; cage only the fewest, briefly',
    ['Cage 40 for a month: more animals, better science', 'Never study the creature', 'Cage as many as the cage holds'], 'The 3Rs: replace, reduce, refine. Answer the question with the least harm.'],
  ['Chemistry', 'You have a flask of strong acid left over after an experiment. What do you do?', 'Neutralise it and dispose of it at the station',
    ['Pour it in the stream: water dilutes it', 'Keep it unlabelled in your bag', 'Leave it by the road'], 'Plan for waste: protect people and the environment.'],
  ['Physics', 'Your discovery could power a town or be used as a weapon. A buyer wants it kept secret. What do you do?', 'Publish openly and warn the council about the risks',
    ['Sell it in secret', 'Burn your notes', 'Publish it without mentioning any risk'], 'Openness plus warning about foreseeable misuse lets the community make rules.'],
  ['Math', 'Your data show nothing, but one of 20 ways of splitting them shows an effect. What do you report?', 'All 20 tries, or test that split again on new data',
    ['Only the split that worked', 'Nothing: delete the data', 'Change the numbers so the effect is clearer'], 'With many tries, chance alone gives an "effect". Honest reports say how many tries.'],
  ['Biology', 'A village sees a creature as sacred and asks you not to sample it. You need its DNA. What do you do?', 'Explain your study to the elders, listen, and accept their answer',
    ['Sample it at night', 'Pay someone to sample it', 'Sample it and tell nobody'], 'Consent and respect: research that breaks trust harms everyone who comes after.'],
  ['Math', 'A student gives you counts she made for a class project. You use them in your paper. What else?', 'Name her and say where the counts came from',
    ['Nothing: they are in your paper now', 'Say you counted them', 'Change them a little so they look like yours'], 'Credit is fair to her and lets readers check the data.'],
];
function itemETH(r) {
  const [disc, q, a, w, ex] = r.pick(ETH_Q);
  return shuffleItem(r, `${disc.toUpperCase()}: ${q}`, a, w, 'ETH', ex);
}

const MAKERS = { ETH: itemETH, STAT: itemSTAT, EXP: itemEXP, EVI: itemEVI, HYP: itemHYP, REV: itemREV, SAMP: itemSAMP, EVO: itemEVO, GAME: itemGAME };

// One item per construct, in random order.
export function buildTest(seed) {
  const r = new RNG((Math.random() * 4294967296) >>> 0);
  const ids = Object.keys(MAKERS);
  for (let i = ids.length - 1; i > 0; i--) { const j = r.int(0, i); [ids[i], ids[j]] = [ids[j], ids[i]]; }
  return ids.map((id) => MAKERS[id](r, seed));
}

export { COLORS, DISC_INFO };
