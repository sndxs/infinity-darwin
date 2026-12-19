// Darwin's challenges, played on a page of his notebook. Each challenge is a
// short script: Darwin talks (dialog boxes), the notebook shows the notes and
// ideas, and the player answers questions at the bottom of the page.
// The puzzles come from gen/challenges.js; results feed the evidence model.
import { RNG } from '../rng.js';
import { T as tr } from '../i18n.js';
import { INK, MUTED, PAPER } from '../ui.js';
import { audio } from '../audio.js';
import { speak } from '../prefs.js';
import { evidence, logEvent } from '../ecd/model.js';
import { BEHAVIOURS, behaviourFor } from '../behaviours.js';
import { describeStimulus, getSpecies, speciesById, FAMILIES_PER_DISC } from '../species.js';
import { DISEASES } from '../gen/techdata.js';
import { CHALLENGES, makeRev, makeSamp, makeExp, makeDiag, standing, fitting } from '../gen/challenges.js';

let FEED = BEHAVIOURS.feed; // the feeding puzzle of this challenge's species
const YES = '#2e8a46', NO = '#c03838', BLUE = '#2a6e9a';
const LETTERS = ['A', 'B', 'C', 'D', 'E', 'F'];
const fits = (rule, obs) => obs.every((o) => FEED.outcome(rule, o.i) === o.o);

// ------------------------------------------------------------ the notebook page

export class NotebookScene {
  constructor(game, title) {
    this.game = game;
    this.opaque = true;
    this.title = title;
    this.sections = []; // [{ label, cols, rows: [{ tag, text, right, rc, strike, color, hi }] }]
    this.q = null;
  }
  ask(prompt, options, cb) { this.q = { prompt, options, cursor: 0, cb }; }
  // READ ALOUD (cycle 100): the notebook page in words, then the question;
  // moving the cursor says the option (and the idea a letter stands for)
  page() {
    return this.sections.map((s) => [s.label, ...s.rows.map((r) => [r.tag, r.text, r.right].filter(Boolean).join(' ') + (r.strike ? ', crossed out' : ''))]
      .filter(Boolean).join('. ')).join('. ');
  }
  option(o) {
    const row = this.sections.flatMap((s) => s.rows).find((r) => r.tag === o);
    return row ? `${o}: ${row.text}` : o;
  }
  update() {
    const q = this.q;
    if (!q) return;
    if (this.saidQ !== q) { this.saidQ = q; this.saidC = q.cursor; speak(`${this.title}. ${this.page()}. ${q.prompt} ${this.option(q.options[q.cursor])}`); }
    else if (this.saidC !== q.cursor) { this.saidC = q.cursor; speak(this.option(q.options[q.cursor])); }
    const inp = this.game.input, n = q.options.length;
    if (inp.pressed('left') || inp.pressed('up')) { q.cursor = (q.cursor + n - 1) % n; audio.sfx('blip'); }
    if (inp.pressed('right') || inp.pressed('down')) { q.cursor = (q.cursor + 1) % n; audio.sfx('blip'); }
    if (inp.pressed('a')) { this.q = null; audio.sfx('confirm'); q.cb(q.cursor); }
  }
  drawUI(ui) {
    ui.rect(0, 0, 176, 144, PAPER);
    for (let y = 22; y < 96; y += 8) ui.rect(4, y, 168, 1, '#ece4d0');
    ui.text(this.title, 6, 4, { size: 6, color: INK });
    ui.rect(4, 12, 168, 1, MUTED);
    let y = 15;
    for (const s of this.sections) {
      if (s.label) { ui.text(s.label, 6, y, { size: 4.5, color: MUTED }); y += 6; }
      const cols = s.cols || 1, w = 168 / cols;
      s.rows.forEach((r, k) => {
        const x = 6 + (k % cols) * w, yy = y + Math.floor(k / cols) * 7;
        if (r.hi) ui.rect(x - 2, yy - 1, w - 2, 7, '#f3e3a8');
        let tx = x;
        if (r.tag) { ui.text(r.tag, x, yy, { size: 5, color: MUTED }); tx = x + ui.measure(r.tag, 5) + 3; }
        // long rules (chemistry, physics) shrink to fit the page
        const room = x + w - 4 - tx - (r.right ? ui.measure(r.right, 5) + 4 : 0);
        const size = Math.max(3.5, Math.min(5, (5 * room) / Math.max(1, ui.measure(r.text, 5))));
        ui.text(r.text, tx, yy + (5 - size) / 2, { size, color: r.strike ? MUTED : r.color || INK });
        if (r.strike) ui.rect(tx, yy + 3, ui.measure(r.text, size), 1, MUTED);
        if (r.right) ui.text(r.right, x + w - 6, yy, { size: 5, align: 'right', color: r.rc || INK });
      });
      y += Math.ceil(s.rows.length / cols) * 7 + 2;
    }
    const q = this.q;
    if (!q) return;
    ui.box(0, 96, 176, 48);
    ui.wrap(q.prompt, 160, 6).slice(0, 3).forEach((l, k) => ui.text(l, 8, 101 + k * 8, { size: 6 }));
    const n = q.options.length, step = 160 / n;
    q.options.forEach((o, i) => {
      const x = 16 + i * step;
      ui.text(o, x, 129, { size: 6, color: i === q.cursor ? BLUE : INK });
      if (i === q.cursor) ui.cursor(x - 7, 130);
    });
  }
}

// ------------------------------------------------------------ helpers

function challengeSpecies(st, r) {
  const known = Object.keys(st.journal || {}).map((id) => speciesById(st.seed, id)).filter((sp) => sp.kind === 'animal');
  if (known.length) return r.pick(known);
  return getSpecies(st.seed, r.int(0, 4 * FAMILIES_PER_DISC - 1), 0);
}

const noteRow = (sp, o, k, hi = false) => {
  const [text, res, ok] = FEED.obsText(sp, o);
  return { tag: `#${k + 1}`, text, right: res, rc: ok ? YES : NO, hi };
};
const rule = (sp, d) => FEED.ruleText(sp, d);
const outWord = (sp, yes) => FEED.outText(sp, { o: yes });
// what a test case looks like: the discipline's own words (a formula, a colour of light...)
const describe = (sp, i) => (FEED === BEHAVIOURS.feed ? describe(sp, i) : FEED.obsText(sp, { i, o: false })[0]);

// ------------------------------------------------------------ REV

async function rev({ game, st, nb, sp, lvl, r, say, ask }) {
  const P = makeRev(r, sp, lvl);
  if (!P) return null;
  const all = [...P.notes, P.newNote];
  nb.title = `${sp.name.toUpperCase()}: ${tr(FEED.label(sp))}`;
  await say([
    'Did I ever tell you about my earthworms? I played the piano to them, even the bassoon, to see whether they could hear.',
    'They could not! I was disappointed... but a negative result is still a result. It tells you which idea was wrong.',
    `Here is a puzzle of that kind. These are my notes on a ${sp.name}: what it ate and what it refused.`,
  ]);
  nb.sections = [{ label: 'NOTES', cols: 2, rows: P.notes.map((o, k) => noteRow(sp, o, k)) },
    { label: "DARWIN'S IDEA", rows: [{ text: rule(sp, P.wrong), color: BLUE }] }];
  await say([`I am quite sure of my idea: "${rule(sp, P.wrong)}". It fits all three notes!`,
    `But this morning I saw something new. ${FEED.narrate(sp, P.newNote, r)}`]);
  nb.sections[0].rows.push(noteRow(sp, P.newNote, 3, true));
  const a = await ask(`Does note #4 fit my idea "${rule(sp, P.wrong)}"?`, ['YES', 'NO']);
  const detect = a === 1;
  evidence(st, `ch_rev_detect@${lvl}`, detect, sp.name);
  const predicted = outWord(sp, FEED.outcome(P.wrong, P.newNote.i));
  await say(detect
    ? ['Exactly. My idea predicted ' + predicted + ', and that is not what happened. One case like that is enough: the idea is refuted.']
    : [`Look again. My idea predicts ${predicted} for note #4, but the answer was ${outWord(sp, P.newNote.o)}. One case like that is enough to refute an idea, however much I liked it.`]);
  nb.sections[1] = { label: 'NEW IDEAS', rows: P.ideas.map((d, k) => ({ tag: LETTERS[k], text: rule(sp, d) })) };
  const k = await ask('So which idea fits ALL four notes?', P.ideas.map((_, k) => LETTERS[k]));
  const pick = P.ideas[k];
  const fixOk = fits(pick, all);
  evidence(st, `ch_rev_fix@${lvl}`, fixOk, sp.name);
  nb.sections[1].rows.forEach((row, j) => { row.strike = !fits(P.ideas[j], all); });
  if (!fixOk) {
    const bad = all.findIndex((o) => FEED.outcome(pick, o.i) !== o.o);
    await say([`Not quite: idea ${LETTERS[k]} predicts ${outWord(sp, FEED.outcome(pick, all[bad].i))} for note #${bad + 1}, but the answer was ${outWord(sp, all[bad].o)}.`,
      'I have crossed out every idea that a note contradicts. A revised idea must explain the old notes AND the case that broke the old one.']);
  }
  let testOk = true;
  if (P.rival) {
    const [x, y] = P.ideas.map((d, j) => (fits(d, all) ? LETTERS[j] : null)).filter(Boolean);
    await say([`${fixOk ? 'Good! ' : ''}But look: ideas ${x} and ${y} BOTH fit every note. We need a test to tell them apart.`]);
    nb.sections[0] = { label: 'TESTS WE COULD RUN', rows: P.tests.opts.map((i, j) => ({ tag: `${j + 1}`, text: describe(sp, i) })) };
    const t = await ask('Which test would tell the two ideas apart?', P.tests.opts.map((_, j) => `${j + 1}`));
    testOk = t === P.tests.answer;
    evidence(st, `ch_rev_test@${lvl}`, testOk, sp.name);
    const best = P.tests.opts[P.tests.answer];
    const res = FEED.outcome(P.truth, best);
    await say([testOk ? 'Yes! The two ideas disagree on that one.' : `On that test both ideas predict the same thing, so it cannot separate them. Test ${P.tests.answer + 1} can.`,
      `We try ${describe(sp, best)}: ${outWord(sp, res)}. That leaves "${rule(sp, P.truth)}".`]);
  } else if (fixOk) {
    await say([`Yes! "${rule(sp, P.truth)}" explains every note, including the one that broke my idea.`]);
  }
  return detect && fixOk && testOk;
}

// ------------------------------------------------------------ SAMP

async function samp({ st, nb, sp, lvl, r, say, ask }) {
  const P = makeSamp(r, sp, lvl);
  if (!P) return null;
  nb.title = `${sp.name.toUpperCase()}: ${tr(FEED.label(sp))}`;
  await say([
    'I once spent eight years studying barnacles. Eight years! My friends joked I would never finish.',
    'But one barnacle tells you very little. Each individual is a little different, and only many of them show the pattern.',
  ]);
  const ideas = { label: 'IDEAS', rows: P.ideas.map((d, k) => ({ tag: LETTERS[k], text: rule(sp, d) })) };
  const notes = { label: 'NOTES (one individual each)', cols: 2, rows: [] };
  nb.sections = [notes, ideas];
  await say([
    `Let us watch ${sp.name} together, one individual a day. Here are ${P.ideas.length === 3 ? 'three' : 'four'} ideas about what it eats.`,
    `Tell me when we have seen ENOUGH individuals to know which idea is right. Not before... but do not waste days either!`,
  ]);
  let k = 1;
  for (;;) {
    notes.rows = P.notes.slice(0, k).map((o, j) => noteRow(sp, o, j, j === k - 1));
    if (P.strike) ideas.rows.forEach((row, j) => { row.strike = !fits(P.ideas[j], P.notes.slice(0, k)); });
    const last = k >= P.notes.length;
    const a = last ? 0 : await ask(`Day ${k}: ${k} individual${k > 1 ? 's' : ''} so far. Do we know enough?`, ['CLAIM', 'ONE MORE']);
    if (a === 1) { k++; continue; }
    const pick = await ask('Which idea do you claim?', P.ideas.map((_, j) => LETTERS[j]));
    const left = standing(P.ideas, P.notes, k);
    const claimOk = fits(P.ideas[pick], P.notes.slice(0, k));
    evidence(st, `ch_samp_claim@${lvl}`, claimOk, sp.name);
    const early = left.length > 1, late = k - P.enough > 1;
    if (early) evidence(st, `ch_samp_stop@${lvl}`, false, `${k} of ${P.enough}`);
    else if (!late) evidence(st, `ch_samp_stop@${lvl}`, true, `${k} of ${P.enough}`);
    const names = left.map((d) => LETTERS[P.ideas.indexOf(d)]).join(' and ');
    const lines = [];
    if (early) lines.push(`Hmm. After ${k} individual${k > 1 ? 's' : ''}, ideas ${names} still fit every note. Choosing between them now would be a guess.`, 'Let us look at a few more...');
    else if (!claimOk) lines.push(`Careful: idea ${LETTERS[pick]} is contradicted by one of the notes. Only idea ${names} fits them all.`);
    else if (late) lines.push(`Right idea! Though after ${P.enough} individuals only that idea was left standing: the last ${k - P.enough} days told us nothing new.`);
    else lines.push(`Splendid! ${k} individuals, and only one idea fits them all. Just enough, and not a day wasted.`);
    await say(lines);
    if (early) {
      notes.rows = P.notes.slice(0, P.enough).map((o, j) => noteRow(sp, o, j, j >= k));
      ideas.rows.forEach((row, j) => { row.strike = !fits(P.ideas[j], P.notes.slice(0, P.enough)); });
      await say([`By individual ${P.enough} only "${rule(sp, P.truth)}" was left. That is when we could be sure.`]);
    }
    return claimOk && !early && !late;
  }
}

// ------------------------------------------------------------ EXP

async function exp({ st, nb, sp, lvl, r, say, ask }) {
  const P = makeExp(r, sp, lvl);
  if (!P) return null;
  nb.title = 'SEEDS IN SALT WATER';
  await say([
    'Can seeds cross an ocean? If they float to an island and still grow, that would explain the plants on faraway islands.',
    `So I soaked 10 seeds in salt water for ${P.days} days, then planted them. ${P.salt} of the 10 sprouted.`,
  ]);
  const opts = [
    'Salt water does not harm seeds: many sprouted.',
    `Salt water killed ${10 - P.salt} of the seeds.`,
    'Too soon: we need unsalted seeds to compare.',
  ];
  const order = [0, 1, 2];
  for (let i = 2; i > 0; i--) { const j = r.int(0, i); [order[i], order[j]] = [order[j], order[i]]; }
  nb.sections = [{ label: `RESULT: ${P.salt} OF 10 SPROUTED AFTER SALT WATER`, rows: [] },
    { label: 'WHAT CAN WE CONCLUDE?', rows: order.map((o, k) => ({ tag: LETTERS[k], text: opts[o] })) }];
  const a = await ask('What can we conclude from this?', order.map((_, k) => LETTERS[k]));
  const controlOk = order[a] === 2;
  evidence(st, `ch_exp_control@${lvl}`, controlOk, 'seeds');
  await say([
    controlOk ? 'Just what I thought! Some seeds never sprout, salt or no salt. We need a control group.' : `Ah, but we do not know how many would sprout WITHOUT salt. Some seeds never sprout anyway. We need a control group to compare.`,
    `So I planted 10 seeds that had stayed dry. ${P.fresh} of 10 sprouted. Salt cost us ${P.fresh - P.salt} seed${P.fresh - P.salt === 1 ? '' : 's'}, but most survived: they CAN cross the sea!`,
  ]);
  // part 2: a test that separates two rival ideas
  nb.title = `${sp.name.toUpperCase()}: ${tr(FEED.label(sp))}`;
  nb.sections = [
    { label: 'NOTES', cols: 2, rows: P.notes.map((o, k) => noteRow(sp, o, k)) },
    { label: 'TWO RIVAL IDEAS', rows: P.ideas.map((d, k) => ({ tag: LETTERS[k], text: rule(sp, d), color: BLUE })) },
    { label: 'TESTS WE COULD RUN', rows: P.tests.opts.map((i, j) => ({ tag: `${j + 1}`, text: describe(sp, i) })) },
  ];
  await say([`One more. My friend and I disagree about this ${sp.name}. Both our ideas fit the notes.`, 'Which test should we run to settle it?']);
  const t = await ask('Which test tells idea A from idea B?', P.tests.opts.map((_, j) => `${j + 1}`));
  const discOk = t === P.tests.answer;
  evidence(st, `ch_exp_discrim@${lvl}`, discOk, sp.name);
  const best = P.tests.opts[P.tests.answer];
  const res = FEED.outcome(P.truth, best);
  const win = LETTERS[P.ideas.indexOf(P.truth)];
  nb.sections[1].rows.forEach((row, j) => { row.strike = P.ideas[j] !== P.truth; });
  await say([
    discOk ? 'Yes! On that test the two ideas predict different results.' : `On test ${t + 1} both ideas predict the same result, so whatever happens, we learn nothing. Test ${P.tests.answer + 1} is where they disagree.`,
    `We offer ${describe(sp, best)}: ${outWord(sp, res)}. Idea ${win} wins.`,
  ]);
  return controlOk && discOk;
}

// ------------------------------------------------------------ DIAG

async function diag({ st, nb, sp, lvl, r, say, ask }) {
  const P = makeDiag(r, lvl);
  const D = DISEASES[P.disease];
  nb.title = `PATIENT: A SICK ${sp.name.toUpperCase()}`;
  await say([
    'For most of my life I was unwell: tired, dizzy, with a bad stomach. Doctor after doctor tried, and none agreed on why.',
    'Diagnosis is hard: many illnesses share symptoms. Look at this poor creature with me.',
  ]);
  const seen = [P.order[0]];
  const table = { label: 'DISEASES AND THEIR SYMPTOMS', rows: P.diseases.map((k) => ({ text: `${tr(DISEASES[k].name)}: ${DISEASES[k].symptoms.map((s) => tr(s)).join(', ')}` })) }; // translated in pieces: a list is no key
  const symptoms = { label: 'SYMPTOMS SEEN', cols: 2, rows: [] };
  nb.sections = [symptoms, table];
  await say([`The first thing you notice: it is ${seen[0]}.`]);
  for (;;) {
    symptoms.rows = seen.map((s, j) => ({ tag: `${j + 1}.`, text: s, hi: j === seen.length - 1 }));
    if (P.strike) table.rows.forEach((row, j) => { row.strike = !fitting(seen).includes(P.diseases[j]); });
    const more = seen.length < P.order.length;
    const a = more ? await ask(`${seen.length} symptom${seen.length > 1 ? 's' : ''} so far. Examine more, or diagnose?`, ['EXAMINE', 'DIAGNOSE']) : 1;
    if (a === 0) {
      const s = P.order[seen.length];
      seen.push(s);
      await say([`You examine it closely: it is also ${s}.`]);
      continue;
    }
    const pick = await ask('What does it have?', P.diseases.map((k) => DISEASES[k].name));
    const fit = fitting(seen);
    const sure = fit.length === 1;
    const right = P.diseases[pick] === P.disease;
    const ok = sure && right;
    evidence(st, `ch_diag@${lvl}`, ok, D.name);
    const names = fit.map((k) => DISEASES[k].name).join(' and ');
    await say([
      ok ? `Yes: only ${D.name} has all these symptoms.`
        : !sure ? `${right ? 'You are right, but it was a guess: ' : 'Hmm, too soon: '}these symptoms fit ${names}. One more symptom would have told them apart.`
          : `Look at the table: only ${names} has every symptom we saw.`,
      `It has ${D.name}, caused by ${D.cause}. ${D.symptoms.length > seen.length ? `Its other symptom${D.symptoms.length - seen.length > 1 ? 's are' : ' is'} ${D.symptoms.filter((s) => !seen.includes(s)).join(' and ')}. ` : ''}With the right medicine it will recover.`,
    ]);
    return ok;
  }
}

const SCRIPTS = { rev, samp, exp, diag };

// Runs one challenge; resolves to true/false (did it go well).
export function runChallenge(game, id, lvl) {
  const st = game.state;
  const r = new RNG((Math.random() * 4294967296) >>> 0);
  const sp = challengeSpecies(st, r);
  FEED = behaviourFor(sp, 'feed');
  const nb = new NotebookScene(game, "DARWIN'S NOTEBOOK");
  const say = (pages) => new Promise((res) => game.say(pages, res));
  const ask = (prompt, options) => new Promise((res) => nb.ask(prompt, options, res));
  game.push(nb);
  logEvent(st, `Darwin's challenge: ${CHALLENGES[id].name} (level ${lvl})`);
  return SCRIPTS[id]({ game, st, nb, sp, lvl, r, say, ask })
    .catch((err) => { console.error(err); return null; })
    .then((ok) => {
      const i = game.scenes.lastIndexOf(nb);
      if (i >= 0) game.scenes.splice(i, 1);
      if (ok === null) return null;
      logEvent(st, `Challenge ${ok ? 'solved' : 'tried'}: ${CHALLENGES[id].name}`);
      return ok;
    });
}
