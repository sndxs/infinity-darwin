import { activityOf, isMigrant, ACTIVITY_TEXT, advance, timeOf, darkness } from '../clock.js';
import { petMoment } from '../pet.js';
import { isMember } from '../gen/professions.js';
import { canScript } from './guild.js';
import { CodeScene, creatureCode, editScript, runScript, DEFAULT_SCRIPT } from './code.js';
import { goalTick } from '../gen/goals.js';
import { addSlide } from './microscope.js';
import { rollRemnant } from '../remnants.js';
import { openClaims, judgeClaims, citeOf } from '../gen/literature.js';
import { questEvent } from '../gen/quests.js';
import { fx as techFx, patienceBonus, recipeById, lineOfSp } from '../gen/gadgets.js';
import { rollSickness, diagnoses, healsDisease, medicinesHeld, catchStatus, hasStatus, medRank, DISEASES } from '../gen/medicine.js';
import { RECIPES } from '../gen/techdata.js';
import { regionSpecies, dominantIndex } from '../species.js';
import { HABITATS } from '../species.js';
import { REGION } from '../config.js';
import { T as tr } from '../i18n.js';
// The core mechanic. A specimen (or a small group) is busy with one of its
// behaviours. You collect observations, propose a hypothesis, and then test
// its predictions. A hypothesis needs several confirmed predictions from at
// least two individuals before it can go to peer review at a field station.
import { RNG } from '../rng.js';
import { COLOR_HEX, DISC_INFO } from '../species.js';
import {
  behaviourFor, INDIVIDUALS_NEEDED, behaviourRecord, buildCandidates, evidenceNeeded, consistent, nextSample, paperTier, SAMPLE_TIERS,
  makeIndividual, individualFromTraits, ruleOf, sameRule, speciesBehaviours, HABITAT_MAX,
} from '../behaviours.js';
import { individualSprite, sizeScale, drawStimulus, drawForm } from '../sprites.js';
import { ChoiceScene, paginate, LOOK } from './dialog.js';
import { nearestTown } from '../gen/wanderers.js';
import { INK, MUTED, PAPER } from '../ui.js';
import { speak } from '../prefs.js';
import { audio } from '../audio.js';
import { evidence, logEvent, ensureEcd, once, discSummary, setTask } from '../ecd/model.js';
import { difficultyOf, taskShift, flowEncounter, flowSolved } from '../ecd/flow.js';
import { variantFreq, isVariant, outcomeFor, allowedMiss, fitOf, noiseWord, evidenceGoal } from '../noise.js';

const MENU = ['OBSERVE', 'TEST', 'SAMPLE', 'HYPOTHESIS', 'BAG', 'LEAVE'];
// colour-blind safe pair (Okabe & Ito): bluish green and vermillion, and
// every result also SAYS what happened in words (cycle 56)
const YES = '#00805a', NO = '#bb4900';
const clone = (o) => JSON.parse(JSON.stringify(o));
const MAX_OBS = 40;

// After a puzzle is solved: effort-and-challenge framing (Dweck). A puzzle
// solved at first try did not stretch you, so the flow model will raise the
// challenge; one that took many visits is credited to persistence.
function solvedNote(encounters) {
  if (encounters <= 1) return ['That one did not make you struggle much. The next puzzles will stretch you more.'];
  if (encounters >= 4) return [`It took ${encounters} encounters of patient work. Your persistence paid off.`];
  return [];
}

export class EncounterScene {
  constructor(game, sp, where, onEnd, opts = {}) {
    this.game = game;
    this.opaque = true;
    this.music = `encounter|${sp.family ?? sp.disc}`;
    this.sp = sp;
    this.info = DISC_INFO[sp.disc];
    this.where = where;
    this.onEnd = onEnd;
    const r = (this.r = new RNG((Math.random() * 4294967296) >>> 0));
    const st = game.state;
    // the player's ECD level in this discipline (not points): Developing+ gives
    // a little more patience, Proficient+ the automatic strike, and so on
    this.degree = discSummary(st, sp.disc).level;
    const F = (this.fx = techFx(st));
    this.habitat = opts.habitat || sp.habitat || 'grass';
    this.techPatience = patienceBonus(F, sp, this.habitat);
    this.illPatience = (hasStatus(st, 'poison') ? 2 : 0) + (hasStatus(st, 'chill') ? 1 : 0);
    this.patience = Math.max(2, 6 + Math.min(4, Math.max(0, this.degree - 1)) + this.techPatience - this.illPatience);
    this.next = st.next || {};
    if (this.next.calm) this.patience += 2; // a botanist's calming tea
    // one-encounter boosts are used up now (a net waits for an encounter whose
    // group size it can change)
    st.next = opts.group && this.next.net ? { net: this.next.net } : {};
    this.freeTests = F.freeTest + (this.next.gum ? 3 : 0);
    this.freeWatches = F.freeWatch;
    this.autoStrike = this.degree >= 2;
    this.entry = st.journal[sp.id] || (st.journal[sp.id] = { seen: 0, documented: false, inds: 0 });
    this.revisit = !!opts.revisit;
    if (!this.revisit) this.entry.seen++;
    // field notes on where it lives: the habitat and the nearest town
    if (sp.kind !== 'plant' && HABITATS[this.habitat]) {
      if (this.entry.habitats?.[this.habitat] && this.entry.seen > 1) evidence(st, 'habitat_known', true, this.habitat);
      this.entry.habitats ||= {};
      this.entry.habitats[this.habitat] = 1;
      const near = game.world?.node(Math.floor(where.x / REGION), Math.floor(where.y / REGION))?.town;
      if (near) { this.entry.places ||= []; if (!this.entry.places.includes(near.name)) { this.entry.places.push(near.name); if (this.entry.places.length > 6) this.entry.places.shift(); } }
    }

    // a lone specimen or a small group of individuals that all look a little different
    this.plant = sp.kind === 'plant';
    const x = r.next();
    let n = opts.group ? opts.group.length : x < 0.55 ? 1 : x < 0.87 ? 2 : 3;
    if (!opts.group && (this.next.net || (n < 3 && Math.random() < F.group))) n = this.next.net ? 3 : n + 1;
    this.group = opts.group || Array.from({ length: n }, () => makeIndividual(r));
    // some individuals are sick (more in outbreak regions)
    for (const ind of this.group) {
      if (opts.group && !opts.sickOk) break;
      if (sp.human || sp.automaton) break; // volunteers and programs are not patients here
      const d = rollSickness(st.seed, where, sp);
      if (d) { ind.sick = d; ind.symptoms = []; }
    }
    if (this.group.length > 1 && this.group[0].sick) { const k = this.group.findIndex((i) => !i.sick); if (k > 0) [this.group[0], this.group[k]] = [this.group[k], this.group[0]]; }
    if (!this.revisit) { this.entry.inds = (this.entry.inds || 0) + n; questEvent(st, 'seen', { sp, inds: this.group }); }
    this.focus = 0;
    this.sampled = new Set();

    // ECD bookkeeping for this encounter (a task in the task model)
    const ecd = ensureEcd(st);
    if (sp.tier > ecd.maxTier) { ecd.maxTier = sp.tier; evidence(st, 'explore_tier', true, `gen ${sp.tier}`); }
    this.encId = Math.floor(Math.random() * 1e9);
    this.acts = 0;
    this.proposedHere = false;
    this.refutedHere = false;
    this.sampledAny = false;
    this.lastTest = null;
    this.swabsAtStart = st.bag.swab || 0;
    this.hadDna = !!this.entry.dna?.inds?.length || (st.samples || []).some((x) => x.sp === sp.id);

    this.key = this.pickBehaviour();
    this.B = behaviourFor(sp, this.key);
    this.truth = ruleOf(sp, this.key);
    this.rec = behaviourRecord(this.entry, this.key, this.B.pv);
    this.need = evidenceNeeded(sp, this.degree);
    // flow model: this puzzle's difficulty, and the ECD task context it sets
    this.d = difficultyOf(sp);
    setTask(st, { disc: sp.disc, shift: taskShift(this.d), d: this.d });
    this.flowStart = { conf: this.rec.conf, status: this.rec.status, obs: this.rec.obs.length };
    // individual variation: far lineages carry a variant; DNA tells who has it
    this.v = variantFreq(sp);
    ({ need: this.need, inds: this.indsNeeded } = evidenceGoal(sp, this.need, INDIVIDUALS_NEEDED));
    this.knownIds = new Set([...(this.entry.dna?.inds || []), ...(st.samples || []).filter((x) => x.sp === sp.id).map((x) => x.ind)]);
    this.label = this.B.label(sp);
    logEvent(st, `Met ${n > 1 ? `${n} ` : 'a '}${sp.name} (${this.label.toLowerCase()})`);

    const tag = String(this.group[0].id || 0).slice(-4);
    const intro = this.plant
      ? (this.revisit
        ? [`The same ${sp.name} you tagged here before (plant #${tag}). Same individual: it does not grow your sample.`, `It is ${this.B.verb(sp)}...`]
        : [`You kneel by a wild ${sp.name} and tie a small tag on it (#${tag}).`, this.entry.seen === 1 ? 'Each plant is one individual and always grows in the same spot: study different plants to build a sample.' : `It is ${this.B.verb(sp)}...`])
      : sp.human ? [`${n > 1 ? `${n} volunteers` : 'A volunteer'} from ${this.where?.name || 'town'} sit${n > 1 ? '' : 's'} down at the table. ${this.B.verb(sp)}...`]
      : [`${opts.lured ? `Your lure worked: a ${sp.name}!` : n > 1 ? `${n} wild ${sp.name}, each a little different!` : `A wild ${sp.name}!`} It is ${this.B.verb(sp)}...`];
    // cycle 48: why this species differs from its relatives near home
    if (sp.tier > 0 && !sp.human && !sp.automaton && once(st, 'split:explain')) intro.push(`SPLIT ${sp.tier}: on the way out from the first town this family split ${sp.tier} time${sp.tier === 1 ? '' : 's'}. Groups that spread into new land stop meeting the ones at home and change in their own way, so the farther you go, the more its species differ from their relatives at home.`);
    if (this.v > 0) {
      // the full explanation once per species; after that a short reminder
      if (once(st, `variants:${sp.id}`)) intro.push(`In this species ${noiseWord(this.v)} individuals carry a genetic VARIANT and do not follow the species' rule. One odd case proves little here: look at the proportions, and SAMPLE their DNA to tell variants from typical ones.`);
      else intro.push(`(${noiseWord(this.v)[0].toUpperCase()}${noiseWord(this.v).slice(1)} ${sp.name}s are VARIANTS: one odd case proves little.)`);
      if (once(st, 'variants:first')) intro.push('(A DNA sample of an individual shows whether it carries the variant. Its notes are then set apart, and a typical individual that breaks your idea refutes it for good.)');
    }
    // its hours and its travels (clock.js), told the first time
    if (once(st, `hours:${sp.id}`)) {
      const act = ACTIVITY_TEXT[activityOf(sp)];
      const mig = isMigrant(sp);
      if (act || mig) intro.push(`Field note: the ${sp.name} is ${[act, mig ? 'a MIGRANT that leaves in the lean season (winter, or the dry season in warm lands)' : ''].filter(Boolean).join(', and ')}.`);
    }
    if (this.techPatience) intro.push(`Your technology keeps it calm: patience +${this.techPatience}.`);
    if (this.illPatience) intro.push(`You feel ill, and it notices: patience -${this.illPatience}.`);
    const sick = this.group.filter((i) => i.sick).length;
    if (sick) intro.push(`${sick === this.group.length && sick === 1 ? 'It looks' : sick > 1 ? `${sick} of them look` : 'One of them looks'} sick. Use BAG > EXAMINE to find out what it has, then TREAT it.`);
    if (F.sense && HABITATS[this.habitat] && !this.plant) {
      const list = regionSpecies(st.seed, where.x, where.y, this.habitat, game.world.origin);
      const dom = list[dominantIndex(st.seed, where.x, where.y, this.habitat)];
      intro.push(`Your sensors: here in the ${HABITATS[this.habitat].name} live ${list.map((s) => s.name).join(', ')} (mostly ${dom.name}).`);
    }
    // HYPERCORRECTION (cycle 77): an error made with high confidence is
    // corrected best when it is met again after feedback (Butterfield &
    // Metcalfe 2001; Metcalfe 2017, Annual Review of Psychology). The case
    // that broke a FAIRLY or VERY SURE claim comes back once, as a question
    // on one page and the answer on the next: think before you press A.
    if (this.rec.retest) {
      const t = this.rec.retest;
      try {
        const [l, right] = this.B.obsText(sp, { i: t.i, o: t.o });
        const [, wrong] = this.B.obsText(sp, { i: t.i, o: t.w });
        intro.push(`REMEMBER? Last time you were sure, but a reviewer found this case: ${l}. What did the ${sp.name} do? (Think first, then press A.)`,
          `It was: ${right}. Your old idea said: ${wrong}. A case that surprised you is worth remembering.`);
        logEvent(st, `Retest of a confident error: ${sp.name}`);
      } catch { /* an old save with a different puzzle version */ }
      delete this.rec.retest;
    }
    intro.push(...petMoment(this, 'intro'));
    const first = this.observe(this.naturalInput(), 'natural');
    this.seedObs = [this.shown];
    intro.push(...first);
    const extra = (this.degree >= 4 ? 1 : 0) + F.extraObs + (this.next.focus ? 2 : 0);
    for (let k = 0; k < extra; k++) {
      intro.push(k ? 'And another:' : 'You catch more details:', ...this.observe(this.B.randomInput(r, sp, this.truth), 'natural'));
      this.seedObs.push(this.shown);
    }
    if (this.rec.status === 'done') {
      // one message: the rule you know, and (unless the observation just said it) the sample size
      const goal = nextSample(this.rec), told = intro.some((m) => /New individual|Sample size/.test(m));
      const known = `Already established: "${this.B.ruleText(sp, this.truth)}".`;
      if (goal && this.rec.inds.length >= goal) intro.push(told ? known : `${known} Your n=${goal} follow-up paper is ready for ${this.stationHint()}.`);
      else intro.push(goal && !told ? `${known} Every new individual grows your sample (${this.rec.inds.length}/${goal}).` : known);
    }
    else if (this.rec.status === 'claim') intro.push(`Your hypothesis "${this.B.ruleText(sp, this.rec.hyp)}" is ready: take it to ${this.stationHint()}.`);
    else if (this.rec.hyp) intro.push(`Your working hypothesis: "${this.B.ruleText(sp, this.rec.hyp)}". Test it!`);
    this.candidates = buildCandidates(this.B, sp, this.truth, this.seedObs, r, 4, this.rec.hyp);
    // published claims from journals you own appear among the hypotheses
    this.litTags = new Map();
    if (this.rec.status !== 'done') {
      for (const p of openClaims(st, sp.id, this.key).slice(0, 2)) {
        let k = this.candidates.findIndex((c) => sameRule(this.B, c, p.claim));
        if (k < 0) {
          k = this.candidates.findIndex((c) => !sameRule(this.B, c, this.truth) && !(this.rec.hyp && sameRule(this.B, c, this.rec.hyp)) && !this.litTags.has(this.candidates.indexOf(c)));
          if (k < 0) { this.candidates.push(p.claim); k = this.candidates.length - 1; } else this.candidates[k] = p.claim;
        }
        this.litTags.set(k, `${citeOf(p)} n=${p.n}`);
        intro.push(`${citeOf(p)} (${p.journal}, n=${p.n}) claims: "${this.B.ruleText(sp, p.claim)}". Does it hold?`);
      }
    }
    // v4 anthropology: what townsfolk told you about THIS species is one of your ideas
    for (const f of (st.folk || []).filter((f) => f.sp === sp.id && f.key === this.key)) {
      if (this.rec.status === 'done') { f.tested = sameRule(this.B, f.rule, this.truth) ? 'right' : 'wrong'; continue; }
      let k = this.candidates.findIndex((c) => sameRule(this.B, c, f.rule));
      if (k < 0) {
        k = this.candidates.findIndex((c, j) => !sameRule(this.B, c, this.truth) && !(this.rec.hyp && sameRule(this.B, c, this.rec.hyp)) && !this.litTags.has(j));
        if (k < 0) { this.candidates.push(f.rule); k = this.candidates.length - 1; } else this.candidates[k] = f.rule;
      }
      this.litTags.set(k, `told by ${f.who}`);
      intro.push(`${f.who} of ${f.town} told you: "${this.B.ruleText(sp, f.rule)}". Local knowledge: does it hold here?`);
    }
    // Worked example, faded backward (Renkl & Atkinson 2003): a new scientist
    // first SEES the key move (find ideas that disagree, test where they do),
    // then gets the same example with the last step left for them, then none.
    const W = st.worked || 0;
    if (this.rec.status === 'open' && !this.rec.hyp && this.degree === 0 && W < 2 && this.candidates.length >= 2) {
      const [c1, c2] = this.candidates, B = this.B;
      let inp = null;
      for (let t = 0; t < 80 && !inp; t++) { const x = B.randomInput(r, sp, this.truth); if (B.outcome(c1, x) !== B.outcome(c2, x)) inp = x; }
      if (inp) {
        st.worked = W + 1;
        const say = (c) => B.obsText(sp, { i: inp, o: B.outcome(c, inp) })[1];
        const what = B.obsText(sp, { i: inp, o: B.outcome(c1, inp) })[0];
        intro.push(`${W ? 'EXAMPLE, YOUR TURN' : 'WORKED EXAMPLE'}: how a scientist starts. 1) Two ideas fit what you saw: "${B.ruleText(sp, c1)}" and "${B.ruleText(sp, c2)}".`);
        if (W) intro.push('2) Your turn: find a case where these two ideas DISAGREE, and TEST it. Whatever happens, one of them is out.');
        else intro.push(`2) They disagree on ${what}: the first says ${say(c1)}, the second says ${say(c2)}.`,
          `3) So a scientist tests ${what}: whatever happens, one idea is out. Choose a hypothesis, then try it.`);
      }
    }
    this.lensStruck = new Set();
    // technology that rules out wrong hypotheses before you start
    // cycle 50: never by magic. The technology records a real case that one
    // wrong idea gets wrong; that observation is what rules the idea out.
    if (F.strike && this.rec.status !== 'done') {
      const wrong = this.candidates.map((c, k) => k).filter((k) => !sameRule(this.B, this.candidates[k], this.truth));
      let n = 0;
      for (let k = 0; k < F.strike && wrong.length; k++) { const lines = this.caseAgainst(wrong.splice(r.int(0, wrong.length - 1), 1)[0], r); if (lines) { n++; intro.push(...lines); } }
      if (n) intro.push(`Your technology recorded ${n} case${n > 1 ? 's' : ''} that break${n > 1 ? '' : 's'} a wrong idea.`);
    }
    if (this.freeTests) intro.push(`Your first ${this.freeTests} TEST${this.freeTests > 1 ? 'S' : ''} cost no patience.`);

    this.testInput = this.B.initInput(r);
    this.row = 0;
    this.menuIdx = 0;
    this.theoryIdx = 0;
    this.time = 0;
    this.introT = 0.7;
    this.mode = 'intro';
    this.react = null;
    this.pending = intro;
  }

  // Prefer behaviours you are working on; established ones show up less.
  pickBehaviour() {
    const keys = speciesBehaviours(this.sp);
    const w = keys.map((k) => {
      const rec = this.entry.beh?.[k];
      if (!rec) return 5; // one you have never seen comes first
      if (rec.status === 'done') return nextSample(rec) ? 1.2 : 0.3;
      if (rec.status === 'claim') return 1;
      return rec.hyp ? 3 : 2;
    }).map((v, i) => (v >= 1 && (this.game.state.folk || []).some((f) => f.sp === this.sp.id && f.key === keys[i]) ? v * 3 : v)); // what people told you draws your eye
    let x = this.r.next() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < keys.length; i++) { x -= w[i]; if (x <= 0) return keys[i]; }
    return keys[0];
  }

  naturalInput() {
    const i = this.B.randomInput(this.r, this.sp, this.truth);
    return i;
  }

  get ind() { return this.group[this.focus]; }

  // ---------------------------------------------------------- messages
  // Messages are wrapped and split into pages of up to 3 lines, all the same size.
  say(lines, then) {
    if (this.goalLines?.length) { lines = [...[].concat(lines), ...this.goalLines]; this.goalLines = []; }
    this.look = LOOK(); // LARGE TEXT reaches the encounter too (cycle 98)
    this.msgQueue = paginate(this.game.ui, lines, 158, this.look.rows, this.look.size);
    this.after = then || (() => { if (this.pendingExplain) this.askExplain(); else this.mode = 'menu'; });
    this.nextMsg();
  }
  nextMsg() {
    if (!this.msgQueue.length) { const f = this.after; this.after = null; f(); return; }
    this.lines = this.msgQueue.shift();
    this.msg = this.lines.join(' ');
    speak(this.msg); // READ ALOUD reaches the encounter too (cycle 91)
    this.chars = 0;
    this.mode = 'msg';
  }
  // Growth-mindset feedback (O'Rourke et al., CHI 2014, "Brain Points"):
  // notice and name good research PROCESS (new cases, risky tests, one change
  // at a time, revising after a refutation), never talent. No points: titles
  // stay with the ECD model.
  // Focused self-explanation (McLaren et al., ICLS 2022; Johnson & Mayer 2010):
  // right after a claim, the player picks which of THEIR OWN tests could have
  // proved the idea wrong, then reads why. Taught, not scored.
  explainQuestion() {
    const { rec } = this;
    const hk = this.B.ruleText(this.sp, rec.hyp);
    const tests = rec.obs.filter((o) => o.r != null && o.hk === hk);
    const risky = tests.filter((o) => o.r && o.rv);
    const safe = tests.filter((o) => !o.r);
    if (!risky.length || !safe.length) return null;
    const r = new RNG(rec.obs.length * 7919 + 17);
    const shuffle = (a) => { for (let k = a.length - 1; k > 0; k--) { const j = Math.floor(r.next() * (k + 1)); [a[k], a[j]] = [a[j], a[k]]; } return a; };
    return shuffle([r.pick(risky), ...shuffle([...safe]).slice(0, 2)]);
  }
  askExplain() {
    const opts = this.pendingExplain;
    this.pendingExplain = null;
    const { B, sp, rec } = this, st = this.game.state;
    const text = (o) => B.obsText(sp, o).slice(0, 2).join(' -> ');
    this.lines = []; this.msg = '';
    this.game.push(new ChoiceScene(this.game, {
      x: 4, y: 60, w: 168, size: 5.5, lineH: 12, cancelable: false,
      options: opts.map((o) => tr(text(o)).slice(0, 40)), // translate, then cut
      drawExtra: (ui) => {
        ui.box(4, 4, 168, 52);
        ui.text('EXPLAIN IT TO YOURSELF', 10, 8, { size: 5, color: '#3a6ec8' });
        ui.wrap('Which of your tests could have proved your idea WRONG? (The others could not fail: every idea still standing agreed.)', 156, 5.5).slice(0, 4).forEach((l, k) => ui.text(l, 10, 18 + k * 8, { size: 5.5, color: INK }));
      },
      onSelect: (i) => {
        const o = opts[i], best = opts.find((x) => x.r);
        const ok = !!o.r;
        logEvent(st, `Self-explanation (${sp.name}): ${ok ? 'picked a risky test' : 'picked a safe test'}`);
        audio.sfx(ok ? 'confirm' : 'blip');
        const rival = B.ruleText(sp, best.rv), mine = B.ruleText(sp, rec.hyp);
        this.say([
          ok ? 'Yes! That test could have failed.' : 'Not that one: there, every idea still standing predicted the same result, so it could not fail.',
          `In "${text(best)}", your idea ("${mine}") and the rival "${rival}" predicted different things. Only a test like that can tell ideas apart.`,
        ]);
      },
    }));
  }

  habit(kind) {
    (this.habits ||= {})[kind] = (this.habits[kind] || 0) + 1;
    const g = goalTick(this.game.state, kind);
    if (g) (this.goalLines ||= []).push(g);
  }
  habitLine() {
    const h = this.habits || {};
    const parts = [];
    if (h.novel) parts.push(`${h.novel} new case${h.novel > 1 ? 's' : ''}`);
    if (h.cov) parts.push(`${h.cov} test${h.cov > 1 ? 's' : ''} changing one thing`);
    if (h.risky) parts.push(`${h.risky} risky test${h.risky > 1 ? 's' : ''}`);
    if (h.revise) parts.push('a revised idea');
    // like Brain Points, it takes two kinds of good moves, so mashing one button does not count
    if (Object.keys(h).length < 2) return null;
    const praise = h.revise ? 'You kept going after being wrong: that is how ideas get better.'
      : h.risky ? 'You gave your idea a real chance to fail. That is what makes a test worth it.'
        : 'Careful, varied tests: that is what makes the evidence strong.';
    return `GOOD PROCESS: ${parts.join(', ')}. ${praise}`;
  }

  end(result) {
    // evidence rules that look at the encounter as a whole
    const st = this.game.state, rec = this.rec;
    if (this.acts === 0 && rec.status !== 'done') evidence(st, 'encounter_use', false);
    else if (this.acts >= 2) evidence(st, 'encounter_use', true);
    if (this.swabsAtStart > 0 && !this.hadDna && !this.sampledAny && !this.sp.human && !this.sp.automaton) evidence(st, 'sample_dna', false, this.sp.name);
    if (!rec.hyp && rec.status === 'open' && rec.obs.length >= 4 && !this.proposedHere) evidence(st, 'hyp_commit', false, `${rec.obs.length} obs`);
    else if (this.proposedHere && rec.hyp && rec.obs.length >= 4) evidence(st, 'hyp_commit', true, `${rec.obs.length} obs`);
    if (this.refutedHere && rec.justRefuted) evidence(st, 'revise_speed', false);
    if (this.ended) return;
    this.ended = true;
    // flow model: did this encounter move the puzzle forward?
    const f0 = this.flowStart;
    if (f0 && f0.status === 'open') {
      const progress = rec.conf > f0.conf || rec.status !== 'open' || this.proposedHere || (this.refutedHere && !!rec.hyp);
      flowEncounter(st, this.sp, progress);
    }
    setTask(st, null);
    const finish = () => { this.game.pop(); this.onEnd?.(result); };
    // sometimes the creature leaves something behind
    const found = rollRemnant(st, this.sp, this.group, { force: this.healedHere ? 'essence' : null });
    const habit = this.habitLine();
    if (habit) logEvent(st, habit);
    if (found) {
      audio.sfx('item');
      logEvent(st, `Found a remnant of ${this.sp.name}`);
      this.say([...(habit ? [habit] : []), ...found], finish);
    } else if (habit) this.say([habit], finish);
    else finish();
  }

  // ---------------------------------------------------------- science
  // Records one observation on the focused individual and checks it against
  // the working hypothesis. Returns the lines to show.
  // A prediction is RISKY when a rival idea that still fits the notes predicts
  // something different: only then can the test tell the ideas apart. If no
  // rival is left, every test is risky. (Confirming only where all ideas agree
  // is confirmation bias.)
  // "the FIELD STATION in Rookport, 140 steps north-east"
  stationHint() {
    const n = nearestTown(this.game.world, this.where.x, this.where.y);
    if (!n) return 'the FIELD STATION of any town (press M for the map)';
    return n.d < 12 ? `the FIELD STATION here in ${n.town.name}` : `the FIELD STATION in ${n.town.name}, about ${n.d} steps ${n.dir}`;
  }

  isRisky(input) {
    const { B, rec } = this;
    if (!rec.hyp) return false;
    const alts = this.candidates.filter((c) => !sameRule(B, c, rec.hyp) && this.fit(c).ok);
    return !alts.length || alts.some((c) => B.outcome(c, input) !== B.outcome(rec.hyp, input));
  }

  observe(input, kind) {
    const { B, sp } = this;
    const ind = this.ind;
    this.riskyNow = this.candidates ? this.isRisky(input) : false;
    const o = { i: clone(input), o: outcomeFor(B, this.truth, input, isVariant(sp, ind.id)), ind: ind.id };
    // for the self-explanation after a claim: was this a test of the idea, and could it have failed?
    if (this.rec.hyp && this.candidates) {
      o.r = this.riskyNow ? 1 : 0;
      o.hk = B.ruleText(sp, this.rec.hyp);
      const rival = this.candidates.find((c) => !sameRule(B, c, this.rec.hyp) && this.fit(c).ok && B.outcome(c, input) !== B.outcome(this.rec.hyp, input));
      if (rival) o.rv = clone(rival);
    }
    this.rec.obs.push(o);
    if (this.rec.obs.length > MAX_OBS) this.rec.obs.shift();
    this.shown = o;
    const lines = [kind === 'test' ? B.testNarrate(sp, o, this.r) : B.narrate(sp, o, this.r)];
    lines.push(...this.evidence(o, ind));
    lines.push(...this.contrast(o));
    const lit = judgeClaims(this.game.state, sp, this.key, this.rec);
    if (lit.length) { lines.push(...lit); evidence(this.game.state, 'lit_critical', true, sp.name); questEvent(this.game.state, 'verdict', {}); }
    if (this.group.length > 1) this.focus = (this.focus + 1) % this.group.length;
    return lines;
  }

  // Contrasting cases (Schwartz & Bransford 1998): two cases that differ in ONE
  // feature but end differently make that feature visible. Point out the first
  // such pair in each puzzle while the player is new (not in noisy lineages,
  // where a variant could be the reason).
  contrast(o) {
    const { B, sp, rec } = this, st = this.game.state;
    if (rec.status === 'done' || this.v > 0 || rec.contrasted || this.degree > 2 || (st.contrasts || 0) >= 4) return [];
    const rows = B.rows ? B.rows(sp) : [];
    // courtship also changes the rival outside the rows: no clean one-feature pairs there
    if (rows.length < 2 || this.key === 'court' || this.B.noContrast) return [];
    for (const p of rec.obs) {
      if (p === o || p.o === o.o) continue;
      const diff = rows.filter((rw) => rw.get(p.i) !== rw.get(o.i));
      if (diff.length !== 1) continue;
      rec.contrasted = true;
      st.contrasts = (st.contrasts || 0) + 1;
      const t = (x) => B.obsText(sp, x).slice(0, 2).join(' -> ');
      return [`CONTRAST: "${t(p)}" and "${t(o)}" differ ONLY in ${diff[0].label.toLowerCase()}, and the result changed. So ${diff[0].label.toLowerCase()} matters here. Does your idea say why?`];
    }
    return [];
  }

  evidence(o, ind) {
    const rec = this.rec, B = this.B, sp = this.sp;
    if (rec.status === 'done') {
      // growing the sample for a follow-up paper: every new individual counts
      const goal = nextSample(rec);
      if (!goal || rec.inds.includes(ind.id)) return [];
      rec.inds.push(ind.id);
      if (rec.inds.length === goal) {
        this.sfxLater = 'confirm';
        return [`Sample size n=${goal} reached! A follow-up paper is ready for a FIELD STATION.`];
      }
      if (rec.inds.length > goal) {
        const later = SAMPLE_TIERS.find((t) => t > rec.inds.length);
        return [`New individual added: n=${rec.inds.length}. (n=${goal} paper ready${later ? `; next milestone n=${later}` : ''}.)`];
      }
      return [`New individual added to your sample: ${rec.inds.length}/${goal}.`];
    }
    if (!rec.hyp) return [];
    const kv = this.known(o);
    if (this.v > 0 && kv === true) return ['This individual carries the variant (you have its DNA), so this note is set apart from your evidence.'];
    const predicted = B.outcome(rec.hyp, o.i);
    if (predicted === o.o) {
      // the very same case on the very same individual adds nothing new
      const caseKey = `${ind.id}|${JSON.stringify(o.i)}`;
      rec.cases ||= [];
      if (rec.cases.includes(caseKey)) return [`Same result as before: you already tried exactly this with this ${sp.name}. A repeat on the same individual is not new evidence: try another case, or another individual.`];
      rec.cases.push(caseKey);
      if (rec.cases.length > 60) rec.cases.shift();
      rec.conf++;
      if (this.riskyNow) rec.risky = (rec.risky || 0) + 1;
      if (!rec.inds.includes(ind.id)) rec.inds.push(ind.id);
      rec.encs = rec.encs || [];
      if (!rec.encs.includes(this.encId)) rec.encs.push(this.encId);
      if (rec.status === 'open' && rec.conf >= this.need && rec.inds.length >= this.indsNeeded && (rec.risky || 0) >= 1) {
        rec.status = 'claim';
        const took = flowSolved(this.game.state, sp);
        this.pendingExplain = this.explainQuestion();
        evidence(this.game.state, 'multi_session', rec.encs.length >= 2, `${rec.encs.length} encounter${rec.encs.length > 1 ? 's' : ''}`);
        logEvent(this.game.state, `Hypothesis ready for review: ${sp.name} ${this.label.toLowerCase()}`);
        this.sfxLater = 'confirm';
        return [`Prediction confirmed! That makes ${rec.conf} confirmations from ${rec.inds.length} individuals.`,
          `That is enough evidence! Take your hypothesis to ${this.stationHint()} for peer review.`,
          ...solvedNote(took)];
      }
      if (rec.status === 'claim') return ['As predicted.'];
      const more = [];
      if (rec.conf < this.need) more.push(`${this.need - rec.conf} more`);
      if (rec.inds.length < this.indsNeeded) more.push('another individual');
      if (!(rec.risky >= 1)) more.push('a RISKY test');
      if (!(rec.risky >= 1) && rec.conf >= this.need && rec.inds.length >= this.indsNeeded) {
        if (this.riskyHinted) return ['Confirmed again, but still no RISKY test: one where your rival ideas predict something different.'];
        this.riskyHinted = true;
        return [`Prediction confirmed (${rec.conf} so far)... but every test was one where your rival ideas predict the SAME thing.`,
          'That cannot tell them apart. Test a case where your hypothesis predicts something DIFFERENT from the other ideas in the HYPOTHESIS list.'];
      }
      return [`Prediction confirmed! Evidence ${Math.min(rec.conf, this.need)}/${this.need}, individuals ${rec.inds.length}/${this.indsNeeded}. Still needed: ${more.join(' and ')}.`];
    }
    let why = null;
    if (this.v > 0) {
      const said = `Your hypothesis predicted "${B.outText(sp, { i: o.i, o: predicted })}", but it did otherwise.`;
      // a variant is an individual: count each contrary individual once
      const caseKey = `${ind.id}|${JSON.stringify(o.i)}`;
      rec.missCases ||= []; rec.missInds ||= [];
      if (kv !== false && rec.missCases.includes(caseKey)) return [said, `You already saw this ${sp.name} do exactly this. A repeat on the same individual is not new evidence.`];
      rec.missCases.push(caseKey);
      if (rec.missCases.length > 60) rec.missCases.shift();
      if (kv !== false && rec.missInds.includes(ind.id)) return [said, 'This individual already went against your idea. If it is a variant it will do so every time, so it still counts as ONE possible variant. Test other individuals.'];
      if (!rec.missInds.includes(ind.id)) rec.missInds.push(ind.id);
      rec.miss = rec.missInds.length;
      const n = new Set([...rec.inds, ...rec.missInds]).size;
      if (kv === false) why = [said, 'Its DNA shows this individual is TYPICAL, not a variant: the miss counts in full.'];
      else if (rec.miss <= allowedMiss(n, this.v)) {
        return [said, `In this lineage ${noiseWord(this.v)} individuals are variants, so one contrary individual is not a refutation. Individuals that fit so far: ${n - rec.miss} of ${n}. A DNA sample would tell whether this one is a variant.`];
      } else why = [said, `${rec.miss} of ${n} individuals went against it: more than the variants can explain.`];
    }
    const hypText = B.ruleText(sp, rec.hyp), oldHyp = rec.hyp;
    rec.hyp = null; rec.conf = 0; rec.miss = 0; rec.missInds = []; rec.missCases = []; rec.inds = []; rec.status = 'open'; rec.risky = 0;
    rec.justRefuted = true;
    this.refutedHere = true;
    const st = this.game.state;
    logEvent(st, `Refuted: "${hypText}"`);
    st.notes[sp.disc] = (st.notes[sp.disc] || 0) + 2;
    this.sfxLater = 'refute';
    return [...(why || [`Your hypothesis predicted "${B.outText(sp, { i: o.i, o: predicted })}", but that is not what happened!`]),
      `REFUTED: "${hypText}". A refutation is still knowledge.`,
      ...(B.refuteTip ? B.refuteTip(sp, oldHyp, rec.obs) : []),
      // feed-forward (Hattie & Timperley 2007): not only how it went, but where to next
      'NEXT STEP: pick an idea that also fits this new case (check your notes), then test where it differs from the one that just failed.'];
  }

  // HINT on demand (cycle 86), in three steps that say a little more each
  // time: a question, then two ideas to compare, then a test that splits
  // them. Help that grows only as far as needed (Wood & Wood 1999,
  // contingent tutoring; Aleven, Stahl, Schworm, Fischer & Wallace 2003,
  // help seeking in learning environments). Never counted against you.
  hint() {
    const { sp, B } = this;
    const alive = this.candidates.filter((c, i) => !this.struck(i));
    this.hintStep = Math.min(3, (this.hintStep || 0) + 1);
    if (alive.length <= 1) return this.say(alive.length ? 'HINT: only one idea still fits all your notes. Now test it where the crossed-out ideas would have said something else, on new individuals.' : 'HINT: no idea on this list fits every note. Are some notes from VARIANTS? A DNA sample tells.');
    const [a, b] = alive;
    if (this.hintStep === 1) return this.say(`HINT: ${alive.length} ideas still fit all your notes. Which test would make them DISAGREE? (START again for more help.)`);
    if (this.hintStep === 2) return this.say([`HINT: compare these two. "${B.ruleText(sp, a)}"`, `and "${B.ruleText(sp, b)}". Think of a case where one says one thing and the other says another. (START again for more help.)`]);
    const split = B.inputs().find((i) => B.outcome(a, i) !== B.outcome(b, i));
    if (!split) return this.say('HINT: these ideas agree on every case: either one will do.');
    const [l, ra] = B.obsText(sp, { i: split, o: B.outcome(a, split) });
    const [, rb] = B.obsText(sp, { i: split, o: B.outcome(b, split) });
    return this.say(`HINT: try ${l}. The first idea says ${ra}, the second says ${rb}. Whatever happens, one of them falls.`);
  }

  struck(i) {
    if (this.lensStruck.has(i)) return true;
    if (!this.autoStrike) return false;
    return !this.fit(this.candidates[i]).ok;
  }

  // Variant status of a note's individual, if its DNA is known (true = variant).
  known(o) {
    if (this.v <= 0 || o.ind == null || !this.knownIds.has(o.ind)) return null;
    return isVariant(this.sp, o.ind);
  }
  fit(rule) { return fitOf(this.B, rule, this.rec.obs, this.v, (o) => this.known(o)); }
  // difficulty of statistical evidence grows with the variant frequency, without limit
  statB() { return { b: 0.6 + 0.12 * (this.d - 5) }; }

  tired(kind) {
    if (kind === 'test' && this.freeTests > 0) return false;
    if (kind === 'watch' && this.freeWatches > 0) return false;
    if (this.patience > 0) return false;
    this.say(this.plant ? 'You have handled this plant enough for one visit: any more and you would damage it. You can still choose a HYPOTHESIS, or LEAVE.' : (this.sp.human ? 'The volunteers have to get home now: thank them for their time. You can still choose a HYPOTHESIS, or LEAVE.' : `${this.sp.name} won't sit still any longer. You can still choose a HYPOTHESIS, or LEAVE.`));
    return true;
  }

  lowPatience(lines) {
    if (this.patience === 1) lines.push(this.plant ? 'The plant is wilting a little from all the handling...' : (this.sp.human ? 'The volunteers glance at the clock...' : `${this.sp.name} is getting restless...`));
    if (this.patience === 0) lines.push(this.plant ? 'The sun is going down!' : `${this.sp.name} is losing interest!`);
    return lines;
  }

  showReaction(o, lines) {
    const good = this.B.obsText(this.sp, o)[2];
    this.react = { yes: !!good, t: 0.9 };
    audio.sfx(good ? 'yes' : 'no');
    this.mode = 'react';
    this.afterReact = () => {
      if (this.sfxLater) { audio.sfx(this.sfxLater); this.sfxLater = null; }
      this.say(this.lowPatience(lines));
    };
  }

  // Evidence rules for a designed experiment (scored before the result is known).
  scoreTest(input) {
    const { B, rec } = this, st = this.game.state;
    if (rec.status === 'done') return;
    const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
    const seenBefore = rec.obs.some((o) => same(o.i, input));
    const sameInd = (this.testedHere || []).some((t) => same(t.i, input) && t.ind === this.ind.id);
    if (this.v > 0 && seenBefore && !sameInd) evidence(st, 'stat_replicate', true, this.sp.name, this.statB());
    else if (sameInd || (seenBefore && !rec.hyp)) evidence(st, 'test_novel', false, 'repeated test');
    else if (!seenBefore) { evidence(st, 'test_novel', true); this.habit('novel'); }
    (this.testedHere = this.testedHere || []).push({ i: clone(input), ind: this.ind.id });

    const live = this.candidates.filter((c) => this.fit(c).ok);
    if (!rec.hyp) {
      if (live.length >= 2) evidence(st, 'test_discrim', new Set(live.map((c) => B.outcome(c, input))).size > 1);
    } else {
      const alts = live.filter((c) => !sameRule(B, c, rec.hyp));
      if (alts.length) { const risky = alts.some((c) => B.outcome(c, input) !== B.outcome(rec.hyp, input)); evidence(st, 'test_risky', risky); if (risky) this.habit('risky'); }
    }
    // control of variables: compare with the previous experiment in this encounter
    // the test's own rows are the variables the player can set (their keys differ by discipline)
    const rows = this.B.rows ? this.B.rows(this.sp) : null;
    const dims = rows && rows.length >= 2 ? rows.map((rw) => (x) => rw.get(x)) : null;
    if (dims && this.lastTest) {
      const changed = dims.filter((f) => f(this.lastTest) !== f(input)).length;
      this.multiChange = changed >= 2 ? dims.map((f, k) => f(this.lastTest) !== f(input) ? rows[k].label.toLowerCase() : null).filter(Boolean) : null;
      if (changed >= 1) { evidence(st, 'test_cov', changed === 1, `${changed} change${changed > 1 ? 's' : ''}`); if (changed === 1) this.habit('cov'); }
    }
    this.lastTest = clone(input);
  }

  runTest() {
    if (this.tired('test')) return;
    // Predict before you see (Brod, Hasselhorn & Bunge 2018): the first test of
    // a working hypothesis in each encounter asks for YOUR prediction first. A
    // prediction made beforehand can be violated: that surprise drives learning.
    const { rec, B } = this;
    if (rec.hyp && rec.status === 'open' && !this.predictedHere) {
      this.predictedHere = true;
      const input = clone(this.testInput);
      const vals = [...new Set([this.truth, ...this.candidates].map((c) => B.outcome(c, input)))];
      const label = (v) => B.outText(this.sp, { i: input, o: v });
      if (vals.length < 2) {
        // every idea agrees: offer another outcome this behaviour really has
        // (one that reads differently), never a copy of the first
        const seen = new Set([this.truth, ...this.candidates].flatMap((c) => (B.inputs(this.sp) || []).slice(0, 400).map((x) => JSON.stringify(B.outcome(c, x)))));
        const pool = [...seen].map((j) => JSON.parse(j));
        const alt = [typeof vals[0] === 'boolean' ? !vals[0] : null, B.vary ? B.vary(vals[0], input) : null, ...pool, typeof vals[0] === 'number' ? vals[0] + 1 : null]
          .find((v) => v != null && JSON.stringify(v) !== JSON.stringify(vals[0]) && label(v) !== label(vals[0]));
        if (alt != null) vals.push(alt);
      }
      vals.sort((x, y) => String(x).localeCompare(String(y)));
      this.game.push(new ChoiceScene(this.game, {
        x: 60, y: 46, w: 112, size: 6, lineH: 12, cancelable: false,
        options: vals.map(label),
        drawExtra: (ui) => {
          ui.box(4, 4, 168, 38);
          ui.text('PREDICT FIRST', 10, 8, { size: 5, color: '#3a6ec8' });
          ui.wrap(`Before you look: what does YOUR idea predict? "${B.ruleText(this.sp, rec.hyp)}"`, 156, 5).slice(0, 4).forEach((l, k) => ui.text(l, 10, 16 + k * 6.5, { size: 5 }));
        },
        onSelect: (i) => this.doTest(vals[i]),
      }));
      return;
    }
    this.doTest();
  }
  doTest(guess) {
    const hasGuess = guess !== undefined;
    const hypSays = hasGuess ? this.B.outcome(this.rec.hyp, this.testInput) : null;
    const said = (v) => this.B.outText(this.sp, { i: this.testInput, o: v });
    if (this.freeTests > 0) this.freeTests--; else this.patience--;
    advance(this.game.state, 3); // fieldwork takes time: each test about 12 minutes
    this.acts++;
    this.scoreTest(this.testInput);
    const lines = this.observe(this.testInput, 'test');
    const o = this.shown;
    // Control of variables, probed (Chen & Klahr 1999): when two or more things
    // changed at once AND the result changed, ask whether you can tell which
    // one did it. Faded: only the first few times, while the skill is new.
    const st = this.game.state, prev = this.prevOut;
    this.prevOut = o.o;
    if (this.multiChange && prev !== undefined && prev !== o.o && !lines.some((l) => l.startsWith('REFUTED')) && (st.covProbes || 0) < 3 && this.degree <= 2) {
      st.covProbes = (st.covProbes || 0) + 1;
      const what = Array.isArray(this.multiChange) ? this.multiChange.join(' and ') : `${this.multiChange} things`;
      lines.push(`THINK: since your last test you changed ${what} at once, and the result changed. Can you tell for sure WHICH change did it? Change one thing at a time and the answer is clear.`);
    }
    if (hasGuess) {
      const pre = [];
      // one message, not two (coherence: Mayer 2009). Misreading your own idea
      // is the thing to fix first, so it wins over the surprise.
      if (guess !== hypSays) pre.push(`Careful: you predicted "${said(guess)}", but your own idea says "${said(hypSays)}" here. Work out what your idea predicts before testing it.`);
      else if (o.o !== guess) pre.push(`SURPRISE! You expected "${said(guess)}". A broken expectation is the moment to learn something.`);
      else pre.push('Just as you predicted.');
      logEvent(this.game.state, `Predicted before testing: ${guess === hypSays ? 'matched own idea' : 'did not match own idea'}, ${o.o === guess ? 'came true' : 'surprise'}`);
      lines.splice(1, 0, ...pre);
    }
    if (this.key === 'court') this.testInput.a = this.B.randomInput(this.r).a; // a new rival turns up
    this.showReaction(o, lines);
  }

  watch() {
    if (this.tired('watch')) return;
    if (this.freeWatches > 0) this.freeWatches--; else this.patience--;
    advance(this.game.state, 3);
    this.acts++;
    const lines = ['You watch quietly from behind a bush...'];
    for (let i = 0; i < 2; i++) lines.push(...this.observe(this.naturalInput(), 'natural'));
    lines.push(...petMoment(this, 'watch'));
    // some technology collects cells while you watch
    const ind = this.ind;
    if (this.fx.autoDna && !this.sp.human && !this.sp.automaton && !ind.sick && !this.sampled.has(ind.id) && Math.random() < this.fx.autoDna) {
      this.sampled.add(ind.id);
      this.sampledAny = true;
      (this.game.state.samples ||= []).push({ sp: this.sp.id, ind: ind.id });
      lines.push('Your technology picked up some shed cells: a free DNA sample!');
    }
    if (this.sfxLater) { audio.sfx(this.sfxLater); this.sfxLater = null; }
    this.say(this.lowPatience(lines));
  }

  sample() {
    const st = this.game.state, bag = st.bag;
    if ((bag.swab || 0) <= 0) return this.say('You have no DNA swabs left. Supply crates hold them (the radar shows the nearest), MARKETS sell them for 15 cr, and grants send them.');
    if (this.tired()) return;
    const ind = this.ind;
    if (this.sp.automaton) return this.say('It has no DNA to swab: it is a program. Its "genome" is its rule, written in code.');
    if (this.sp.human) return this.say('A swab of a person\'s DNA is medical data: it needs its own consent and a clinic, not a field swab. Not today.');
    if (hasStatus(st, 'rash')) return this.say('Your hands itch too much with that RASH to take a sample. Cure it or wait.');
    if (ind.sick) return this.say('It is too weak to be sampled. TREAT it first (BAG > TREAT).');
    if (this.sampled.has(ind.id)) {
      if (this.group.length > 1) this.focus = (this.focus + 1) % this.group.length;
      return this.say('You already sampled this one.');
    }
    this.patience--;
    this.acts++;
    if (this.hadDna || this.sampledAny) evidence(st, 'pop_sample', true, this.sp.name);
    else evidence(st, 'sample_dna', true, this.sp.name);
    this.sampledAny = true;
    if (Math.random() < this.fx.swabSave) this.brushSaved = true; else bag.swab--;
    const line = lineOfSp(this.sp);
    const ill = line.venomous ? catchStatus(st, 'poison', 0.6) : line.toxic ? catchStatus(st, 'rash', 0.6) : null;
    this.sampled.add(ind.id);
    st.samples = st.samples || [];
    st.samples.push({ sp: this.sp.id, ind: ind.id });
    if (st.samples.length > 60) st.samples.shift();
    const geno = [];
    if (this.v > 0) {
      this.knownIds.add(ind.id);
      const variant = isVariant(this.sp, ind.id);
      evidence(st, 'stat_genotype', true, this.sp.name, this.statB());
      geno.push(variant ? 'Your field kit reads the key gene: this one carries the VARIANT. Its notes are set apart.' : 'Your field kit reads the key gene: this one is TYPICAL. Its notes count in full.');
      if (variant && !this.entry.variantFound) {
        this.entry.variantFound = true;
        const evo = (st.evo ||= {});
        evo.variants = (evo.variants || 0) + 1;
        st.notes.Biology = (st.notes.Biology || 0) + 6 + this.sp.tier;
        logEvent(st, `Discovered a genetic variant in ${this.sp.name}`);
        geno.push(`DISCOVERY! A genetic variant in ${this.sp.name} explains why some individuals break the rule.`);
      }
    }
    if (this.sp.disc === 'Biology') {
      const n = addSlide(st, this.sp, this.plant);
      geno.push(`You also smear a few cells on a glass slide (${n} slide${n > 1 ? 's' : ''}). Look at them under a MICROSCOPE at a field station.`);
    }
    if (this.group.length > 1) this.focus = (this.focus + 1) % this.group.length;
    audio.sfx('item');
    this.say(this.lowPatience([(this.plant ? `You snip a tiny leaf from the ${ind.sex === 'F' ? 'female' : 'male'}-flowered ${this.sp.name}.` : `You gently swab a few cells from the ${ind.sex === 'F' ? 'female' : 'male'} ${this.sp.name}.`),
      this.brushSaved ? 'Your technology picked up the cells: no swab used!' : `DNA sample stored (${bag.swab} swab${bag.swab === 1 ? '' : 's'} left). Analyse it at a FIELD STATION.${bag.swab === 0 ? ' That was your last swab: crates and MARKETS have more.' : ''}`, ...geno, ...(ill ? [line.venomous ? `Ouch! It is venomous. ${ill}` : `Ouch! It stings. ${ill}`] : [])]));
    this.brushSaved = false;
  }

  theorize(i) {
    const { B, sp, rec } = this;
    const c = this.candidates[i];
    if (rec.hyp && sameRule(B, c, rec.hyp)) return this.say('That is already your working hypothesis. Go test it!');
    const f = this.fit(c);
    const bad = !f.ok && rec.obs.find((o) => this.known(o) !== true && B.outcome(c, o.i) !== o.o);
    const st = this.game.state;
    this.acts++;
    if (bad) {
      evidence(st, 'hyp_consistent', false);
      if (rec.justRefuted) evidence(st, 'revise', false);
      if (this.v > 0) evidence(st, 'stat_bestfit', false, sp.name, this.statB());
      const [left, right] = B.obsText(sp, bad);
      audio.sfx('no');
      if (this.v > 0) return this.say([`Wait... that idea is contradicted by ${f.miss} of the ${f.n} individuals in your notes, for example ${left} -> ${right}.`, 'Variants explain a few misses, not that many.']);
      return this.say([`Wait... your own notes contradict that: ${left} -> ${right}.`, 'A good hypothesis must fit ALL of your observations.']);
    }
    if (this.v > 0) {
      // with variants around, the best idea is the one that fits the most notes
      // only a real choice counts: two or more ideas still compatible with the notes
      const live = this.candidates.map((x) => this.fit(x)).filter((g) => g.ok);
      if (live.length >= 2) {
        const best = Math.max(...live.map((g) => (g.n ? g.hit / g.n : 1)));
        evidence(st, 'stat_bestfit', (f.n ? f.hit / f.n : 1) >= best - 0.02, `${f.hit}/${f.n}`, this.statB());
      }
      evidence(st, 'stat_n', f.n >= 6, `${f.n} notes`);
    }
    const had = !!rec.hyp;
    evidence(st, 'hyp_consistent', true);
    evidence(st, 'hyp_timing', rec.obs.length >= 3, `${rec.obs.length} obs`);
    if (rec.justRefuted) {
      evidence(st, 'revise', true);
      this.habit('revise');
      if (this.refutedHere) evidence(st, 'revise_speed', true);
      rec.justRefuted = false;
    }
    this.proposedHere = true;
    logEvent(st, `Proposed: "${B.ruleText(sp, c)}"`);
    rec.hyp = c; rec.conf = 0; rec.miss = 0; rec.missInds = []; rec.missCases = []; rec.inds = []; rec.status = 'open'; rec.encs = []; rec.risky = 0;
    audio.sfx('confirm');
    const out = this.patience <= 0 && !this.plant ? () => this.say(`${sp.name} wanders off. Test your idea next time you meet one.`, () => this.end('left')) : undefined;
    this.say([
      `${had ? 'You drop your old idea. ' : ''}New working hypothesis: "${B.ruleText(sp, c)}".`,
      `To establish it you need ${this.need} confirmed predictions from at least ${this.indsNeeded} individuals. You also need at least one RISKY test: a case where your idea predicts something different from the rival ideas.`,
      'Only observations made AFTER proposing it count as evidence. Use TEST and OBSERVE!',
    ], out);
  }

  openBag() {
    const st = this.game.state, bag = st.bag, items = st.items || {};
    const sick = this.group.some((i) => i.sick);
    const opts = [
      { label: `BAIT  x${bag.bait}`, run: () => this.useBait() },
      { label: `LENS  x${bag.lens}`, run: () => this.useLens() },
    ];
    if (items.superBait) opts.push({ label: `SUPER BAIT x${items.superBait}`, run: () => this.useSuperBait() });
    if (sick) opts.push({ label: 'EXAMINE', run: () => this.examine() }, { label: 'TREAT', run: () => this.treatMenu() });
    if (isMember(st, 'cs')) opts.push({ label: 'READ ITS CODE', run: () => this.game.push(new CodeScene(this.game, `${this.B.key}.js`, this.sp.name, creatureCode(this.B, this.sp))) });
    if (canScript(st)) opts.push({ label: 'SCRIPT', run: () => editScript(this.game, st.scripts?.last || DEFAULT_SCRIPT, (code) => this.say(runScript(this, code))) });
    opts.push({ label: 'BACK', run: () => {} });
    this.game.push(new ChoiceScene(this.game, {
      x: 64, y: 20, w: 112, size: 7, lineH: 12,
      options: opts.map((o) => o.label),
      onSelect: (i) => opts[i].run(),
    }));
  }

  useBait() {
    const bag = this.game.state.bag;
    if (bag.bait <= 0) return this.say("You don't have any bait.");
    evidence(this.game.state, 'bait_timing', this.patience <= 2, `patience ${this.patience}`);
    bag.bait--;
    this.patience += 3;
    // cycle 47: people are volunteers, not animals: you offer them tea, not bait
    this.say(this.sp.human ? ['You put the kettle on and share some snacks. The volunteers are happy to stay a little longer.', 'Patience +3!'] : [`You toss some bait. ${this.sp.name} settles down.`, 'Patience +3!']);
  }

  useSuperBait() {
    const st = this.game.state;
    st.items.superBait--;
    this.patience += 6;
    audio.sfx('item');
    this.say(this.sp.human ? ['You bring out a proper lunch for everyone. The volunteers are delighted.', 'Patience +6!'] : [`You open the SUPER BAIT. ${this.sp.name} is delighted.`, 'Patience +6!']);
  }

  useLens() {
    const bag = this.game.state.bag;
    if (bag.lens <= 0) return this.say("You don't have a lens.");
    const wrong = this.candidates.map((c, k) => k).filter((k) => !sameRule(this.B, this.candidates[k], this.truth) && !this.struck(k));
    if (!wrong.length) return this.say('Your lens shows nothing new.');
    evidence(this.game.state, 'lens_use', wrong.length >= 2);
    bag.lens--;
    const lines = this.caseAgainst(this.r.pick(wrong), this.r);
    this.say(['You study it closely through the lens...', ...(lines || ['You see nothing that settles anything this time.'])]);
  }

  // cycle 50: a real observation of a case where idea k and the creature's
  // true rule disagree. If what it did contradicts k (a variant may not), k is
  // ruled out BY that observation, which goes into your notes like any other.
  caseAgainst(k, r) {
    const { B, sp } = this, c = this.candidates[k];
    let inp = null;
    for (let t = 0; t < 80 && !inp; t++) { const x = B.randomInput(r, sp, this.truth); if (B.outcome(c, x) !== B.outcome(this.truth, x)) inp = x; }
    if (!inp) return null;
    const seen = this.observe(inp, 'natural');
    const last = this.rec.obs[this.rec.obs.length - 1];
    if (!last || JSON.stringify(last.o) === JSON.stringify(B.outcome(c, inp))) return seen;
    this.lensStruck.add(k);
    return [...seen, `That case breaks "${B.ruleText(sp, c)}": ruled out by what you saw.`];
  }

  // The sick individual you are looking at (or the first sick one).
  sickOne() {
    if (this.ind.sick) return this.ind;
    const k = this.group.findIndex((i) => i.sick);
    if (k >= 0) this.focus = k;
    return this.group[k];
  }

  // EXAMINE: reveals symptoms; the diagnosis narrows as symptoms add up.
  examine() {
    const st = this.game.state, ind = this.sickOne();
    if (!ind) return this.say('Nobody here is sick any more.');
    const rank = medRank(st);
    if (rank < 1) { if (this.tired()) return; this.patience--; }
    const all = DISEASES[ind.sick].symptoms.filter((s) => !ind.symptoms.includes(s));
    const n = Math.max(this.fx.examine, rank >= 2 ? 2 : 1);
    const found = [];
    for (let k = 0; k < n && all.length; k++) found.push(all.splice(Math.floor(Math.random() * all.length), 1)[0]);
    ind.symptoms.push(...found);
    this.acts++;
    const fits = diagnoses(ind.symptoms);
    const lines = [found.length ? `You examine it closely: ${found.join(' and ')}.` : 'You find no new symptoms.',
      `Symptoms so far: ${ind.symptoms.join(', ')}.`,
      fits.length === 1 ? `Only one disease fits: ${DISEASES[fits[0]].name} (${DISEASES[fits[0]].cause}).` : `Could be: ${fits.map((k) => DISEASES[k].name).join(', ')}. Examine more to be sure.`];
    if (DISEASES[ind.sick].contagious) { const ill = catchStatus(st, 'fever', 0.15); if (ill) lines.push(`It is contagious! ${ill}`); }
    this.say(this.lowPatience(lines));
  }

  treatMenu() {
    const st = this.game.state, ind = this.sickOne();
    if (!ind) return this.say('Nobody here is sick any more.');
    const meds = medicinesHeld(st).filter((m) => m.heals); // medicines for animals, not your own
    if (!meds.length) return this.say(['You have no medicines for animals.', 'Mix ESSENCES from different species at a BIOTECH LAB to make them.']);
    this.game.push(new ChoiceScene(this.game, {
      x: 52, y: 20, w: 124, size: 6, lineH: 11,
      options: [...meds.map((m) => `${m.name} x${st.items[m.id]}`), 'BACK'],
      onSelect: (i) => { if (meds[i]) this.treat(ind, meds[i]); },
    }));
  }

  treat(ind, med) {
    const st = this.game.state;
    const fits = diagnoses(ind.symptoms);
    const sure = fits.length === 1;
    const saved = Math.random() < Math.max(this.fx.vet, medRank(st) >= 3 ? 0.4 : 0);
    if (!saved) st.items[med.id]--;
    this.acts++;
    st.medicine ||= { cured: 0, failed: 0 };
    if (healsDisease(med, ind.sick)) {
      // a panacea cures without a diagnosis: it says nothing about diagnosing
      if (sure || med.heals !== '*') evidence(st, 'diagnose', sure, `${DISEASES[ind.sick].name}${sure ? '' : ' (guessed)'}`);
      const name = DISEASES[ind.sick].name;
      delete ind.sick;
      st.medicine.cured++;
      this.healedHere = true;
      this.patience += 3;
      audio.sfx('fanfare');
      logEvent(st, `Cured ${this.sp.name} of ${name}`);
      questEvent(st, 'cured', { sp: this.sp });
      this.say([`You give it the ${med.name}... it works! The ${this.sp.name} is cured of ${name}.`, 'Grateful and calm: patience +3. It will leave you an ESSENCE.',
        ...(saved ? ['Your technique saved the medicine.'] : [])]);
    } else {
      st.medicine.failed++;
      evidence(st, 'diagnose', false, `gave ${med.name} for ${DISEASES[ind.sick].name}`);
      this.say([`You give it the ${med.name}... nothing changes. That was not the right medicine.`, sure ? 'Your diagnosis pointed elsewhere.' : 'Examine it more before treating: which disease fits all the symptoms?']);
    }
  }

  // ---------------------------------------------------------- update
  update(dt) {
    this.time += dt;
    const inp = this.game.input;
    if (this.mode === 'intro') {
      this.introT -= dt;
      if (this.introT <= 0) {
        if (this.sfxLater) { audio.sfx(this.sfxLater); this.sfxLater = null; }
        this.say(this.pending);
      }
      return;
    }
    if (this.mode === 'react') {
      this.react.t -= dt;
      if (this.react.t <= 0) { const f = this.afterReact; this.react = null; f(); }
      return;
    }
    if (this.mode === 'msg') {
      const total = this.lines.join('').length;
      if (this.chars < total) {
        this.chars += dt * 55;
        if (inp.pressed('a') || inp.pressed('b')) this.chars = total;
      } else if (inp.pressed('a') || inp.pressed('b')) { audio.sfx('blip'); this.nextMsg(); }
      return;
    }
    if (this.mode === 'menu') {
      // out of patience: only HYPOTHESIS and LEAVE are left, so the cursor jumps to LEAVE
      if (this.patience <= 0 && this.freeTests <= 0 && this.freeWatches <= 0 && !this.zeroCursor) { this.zeroCursor = true; this.menuIdx = 5; }
      const i = this.menuIdx;
      if (inp.pressed('left') || inp.pressed('right')) this.menuIdx = i ^ 1;
      if (inp.pressed('up')) this.menuIdx = (i + 4) % 6;
      if (inp.pressed('down')) this.menuIdx = (i + 2) % 6;
      if (this.menuIdx !== i) audio.sfx('blip');
      // READ ALOUD (cycle 93): the action under the cursor, and the patience left
      if (this.saidMenu !== this.menuIdx) { speak(`${this.saidMenu === undefined ? `Patience ${Math.max(0, this.patience)}. ` : ''}${MENU[this.menuIdx]}`); this.saidMenu = this.menuIdx; }
      if (inp.pressed('a')) { this.saidMenu = undefined; this.choose(MENU[this.menuIdx]); }
      return;
    }
    if (this.mode === 'test') {
      const rows = this.B.rows(this.sp);
      if (inp.pressed('up')) this.row = (this.row + rows.length - 1) % rows.length;
      if (inp.pressed('down')) this.row = (this.row + 1) % rows.length;
      const d = inp.pressed('left') ? -1 : inp.pressed('right') ? 1 : 0;
      if (d) { rows[this.row].step(this.testInput, d); audio.sfx('blip'); }
      this.shown = { i: this.testInput };
      // READ ALOUD (cycle 94): the setting under the cursor and its value
      const r = rows[this.row], said = `${r.label}: ${r.get?.(this.testInput) ?? ''}`;
      if (this.saidTest !== said) { speak(this.saidTest === undefined ? `Design your test. ${said}` : said); this.saidTest = said; }
      if (inp.pressed('a') || inp.pressed('b')) this.saidTest = undefined;
      if (inp.pressed('a')) this.runTest();
      else if (inp.pressed('b')) this.mode = 'menu';
      return;
    }
    if (this.mode === 'theory') {
      const n = this.candidates.length;
      if (inp.pressed('up')) this.theoryIdx = (this.theoryIdx + n - 1) % n;
      if (inp.pressed('down')) this.theoryIdx = (this.theoryIdx + 1) % n;
      if (inp.pressed('left') || inp.pressed('right')) this.notesTable = !this.notesTable; // cycle 83
      if (this.saidIdea !== this.theoryIdx) { const c = this.candidates[this.theoryIdx]; speak(`${this.struck(this.theoryIdx) ? 'Crossed out: ' : ''}${this.B.ruleText(this.sp, c)}`); this.saidIdea = this.theoryIdx; } // cycle 93
      if (inp.pressed('start')) return this.hint(); // cycle 86
      if (inp.pressed('a')) this.theorize(this.theoryIdx);
      else if (inp.pressed('b')) this.mode = 'menu';
    }
  }

  choose(opt) {
    audio.sfx('blip');
    if (opt === 'TEST') {
      if (this.tired('test')) return;
      this.mode = 'test'; this.row = 0;
    } else if (opt === 'OBSERVE') this.watch();
    else if (opt === 'SAMPLE') this.sample();
    else if (opt === 'HYPOTHESIS') {
      if (this.rec.status === 'done') this.say(`You already established this: "${this.B.ruleText(this.sp, this.truth)}".`);
      else { this.mode = 'theory'; this.theoryIdx = 0; this.saidIdea = undefined; }
    } else if (opt === 'BAG') this.openBag();
    else if (opt === 'LEAVE') this.say('You quietly step away.', () => this.end('left'));
  }

  // ---------------------------------------------------------- drawing
  draw(g) {
    if (this.mode === 'intro') {
      const on = Math.floor(this.introT * 10) % 2 === 0;
      g.fillStyle = on ? INK : '#f8f4e8';
      g.fillRect(0, 0, 176, 144);
      return;
    }
    const hb = HABITATS[this.habitat] || { bg: '#eef3dc', ground: '#c8dca0' };
    g.fillStyle = hb.bg;
    g.fillRect(0, 0, 176, 144);
    g.fillStyle = hb.ground;
    for (let y = -5; y <= 5; y++) {
      const w = Math.round(30 * Math.sqrt(1 - (y * y) / 25));
      g.fillRect(146 - w, 56 + y, w * 2, 1);
    }
    // the time of day reaches the encounter too (cycle 46): dusk, dawn and
    // night darken the scene a little (the creature stays easy to see)
    { const f = timeOf(this.game.state).f, dk = darkness(f); if (dk > 0) { g.fillStyle = f < 0.08 || f < 0.64 ? `rgba(90,40,90,${(0.18 * dk).toFixed(3)})` : `rgba(20,28,80,${(0.3 * dk).toFixed(3)})`; g.fillRect(0, 0, 176, 144); } }
    if (this.mode === 'theory' || !this.shown) return;
    const sp = this.sp, i = this.shown.i;
    if (this.B.draw) this.B.draw(g, sp, i);
    else if (this.key === 'feed') drawStimulus(g, sp.disc, i, COLOR_HEX[i.c], 131, 68);
    else if (this.key === 'hunt') {
      for (let k = 0; k < i.n; k++) drawForm(g, sp.disc, this.B.prey(sp), INK, 131 + (k % 3) * 9, 64 + Math.floor(k / 3) * 9);
    } else if (this.key === 'habitat') {
      for (let k = 0; k < HABITAT_MAX; k++) {
        const t = k / (HABITAT_MAX - 1);
        g.fillStyle = k < i.v ? `hsl(${220 - t * 220},70%,55%)` : '#d8d0c0';
        g.fillRect(122 + k * 4, 72, 3, 8);
      }
      g.fillStyle = INK;
      const mx = 122 + (i.v - 1) * 4 + 1;
      g.fillRect(mx - 1, 68, 3, 1); g.fillRect(mx, 69, 1, 2);
    }
  }

  drawUI(ui) {
    if (this.mode === 'intro') return;
    const sp = this.sp;
    const theory = this.mode === 'theory';

    if (!theory) this.drawCreatures(ui);

    // header
    if (!theory) {
      ui.text(sp.name, 4, 3);
      ui.text(`${sp.disc.toUpperCase()}  SPLIT ${sp.tier}  ·  CHALLENGE ${this.d}`, 4, 13, { size: 5, color: this.info.color });
      const ind = this.ind;
      const who = `${ind.sex === 'F' ? 'F' : 'M'} size${ind.size} shade${ind.shade} marks${ind.marks}`;
      ui.text(this.group.length > 1 ? `#${this.focus + 1}/${this.group.length} ${who}` : who, 4, 20, { size: 5, color: MUTED });
      ui.text(this.plant ? 'DAYLIGHT' : 'PATIENCE', 4, 27, { size: 5 });
      for (let k = 0; k < Math.max(this.patience, 1); k++) ui.rect(32 + k * 5, 27, 4, 4, k < this.patience ? '#e0a030' : '#d8d0c0');
      this.drawNotes(ui);
    }

    if (this.react) {
      ui.box(158, 0, 16, 16);
      ui.text(this.react.yes ? '!' : '?', 166, 4, { align: 'center', color: this.react.yes ? YES : NO });
    }

    if (this.mode === 'msg') {
      ui.box(0, 96, 176, 48);
      let rem = Math.floor(this.chars);
      const L = this.look || LOOK();
      this.lines.forEach((l, k) => { ui.text(l.slice(0, Math.max(0, rem)), 8, L.y + k * L.lineH, { size: L.size }); rem -= l.length; });
    } else if (this.mode === 'menu' || this.mode === 'react') {
      ui.box(0, 96, 176, 48);
      if (this.degree <= 1 && !this.plant) this.drawGuide(ui);
      else { ui.text('What will', 8, 104, { size: 7 }); ui.text('you do?', 8, 116, { size: 7 }); }
      ui.box(66, 96, 110, 48);
      MENU.forEach((m, i) => {
        const x = 80 + (i & 1) * 46, y = 103 + (i >> 1) * 12;
        const dim = (m === 'TEST' || m === 'OBSERVE' || m === 'SAMPLE') && this.patience <= 0;
        ui.text(m, x, y, { size: 7, color: dim ? MUTED : INK });
        if (i === this.menuIdx && this.mode === 'menu') ui.cursor(x - 8, y + 1);
      });
    } else if (this.mode === 'test') {
      ui.box(0, 96, 176, 48);
      const rows = this.B.rows(sp);
      const lh = rows.length > 3 ? 10 : 12; // four settings still fit the box
      rows.forEach((row, i) => {
        const y = (rows.length > 3 ? 100 : 102) + i * lh;
        ui.text(row.label, 14, y, { size: 6 });
        ui.text(`< ${row.get(this.testInput)} >`, 76, y, { size: 7, color: row.color ? COLOR_HEX[row.color(this.testInput)] : INK });
        if (i === this.row) ui.cursor(6, y);
      });
      if (this.key === 'court') ui.text(`rival: ${this.B.suitorText ? this.B.suitorText(this.testInput.a) : this.testInput.a.join('/')}`, 14, 102 + rows.length * 12, { size: 5, color: MUTED });
      ui.text(this.B.testHint(this.sp), 168, 104, { size: 6, align: 'right' });
      ui.text('B: back', 168, 116, { size: 6, align: 'right' });
      ui.text('costs 1 patience', 168, 128, { size: 5, align: 'right', color: MUTED });
    } else if (theory) this.drawTheory(ui);
  }

  // Status overview + heuristic (Lazonder & Harmsen 2016: guidance in inquiry
  // learning, d = 0.50 on outcomes; support matched to the learner). Novices see
  // the inquiry cycle with the current step and a short "what next"; at the next
  // level only the steps; from then on the plain prompt (the scaffold fades).
  guideStep() {
    const { rec } = this;
    if (rec.status === 'claim' || rec.status === 'done') return [3, rec.status === 'claim' ? 'Take it to a FIELD STATION' : 'Add individuals: bigger n'];
    if (!rec.hyp) return rec.obs.length < 3 ? [0, 'OBSERVE: 3+ notes first'] : [1, 'HYPOTHESIS: pick one that fits ALL notes'];
    if (!(rec.risky >= 1)) return [2, 'TEST where rivals disagree'];
    if (rec.inds.length < this.indsNeeded) return [2, 'TEST another individual'];
    return [2, 'TEST: more confirmations'];
  }
  drawGuide(ui) {
    const [cur, hint] = this.guideStep();
    ['OBSERVE', 'IDEA', 'TEST', 'REVIEW'].forEach((s, k) => {
      const y = 100 + k * 7.5;
      const color = k === cur ? '#2e7a4a' : k < cur ? MUTED : '#b8b0a0';
      ui.text(`${k < cur ? '+' : k === cur ? '>' : ' '} ${k + 1} ${s}`, 6, y, { size: 5, color });
    });
    if (this.degree <= 0) ui.wrap(hint, 58, 4).slice(0, 2).forEach((l, k) => ui.text(l, 6, 131 + k * 5, { size: 4, color: '#2e7a4a' }));
  }

  drawCreatures(ui) {
    const sp = this.sp;
    let ox = 0, oy = 0;
    if (this.react) {
      if (this.react.yes) oy = -Math.round(Math.abs(Math.sin(this.time * 14)) * 5);
      else ox = Math.floor(this.time * 30) % 2 ? 2 : -2;
    }
    // other members of the group, behind
    const others = this.group.map((ind, k) => k).filter((k) => k !== this.focus);
    others.forEach((k, n) => ui.sprite(individualSprite(sp, this.group[k]), 124, n ? 58 : 36, 22 * sizeScale(this.group[k])));
    const bob = this.react ? 0 : Math.round(Math.sin(this.time * 2.2));
    ui.sprite(individualSprite(sp, this.ind), 148 + ox, 58 + oy + bob, 44 * sizeScale(this.ind), this.ind.id % 2 === 0);
    if (this.ind.sick) ui.text(`SICK${this.ind.symptoms.length ? ': ' + this.ind.symptoms.slice(-1)[0] : ''}`, 148, 8, { size: 5, align: 'center', color: '#b04030' });

    if (!this.shown) return;
    if (this.key === 'court') {
      const i = this.shown.i;
      [i.a, i.b].forEach((t, k) => {
        const x = 128 + k * 32;
        ui.sprite(individualSprite(sp, individualFromTraits(t, 1000 + k)), x, 88, 26 * sizeScale(individualFromTraits(t)), k === 0);
        ui.text(this.B.suitorText ? this.B.suitorText(t) : t.join('/'), x, 89, { size: this.B.suitorText ? 4 : 5, align: 'center', color: this.shown.o === k ? YES : INK });
        if (this.shown.o === k) ui.text('\u25b2', x, 95, { size: 5, align: 'center', color: YES }); // a mark, not only a colour
      });
      if (this.mode === 'test') ui.text('DECOY', 160, 63, { size: 5, align: 'center', color: MUTED });
    }
    this.B.drawUI?.(ui, sp, this.shown);
    if (this.shown.o !== undefined && this.mode !== 'test') {
      // fit long outcomes (a 16-note song) between x 116 and the screen edge
      let t = this.B.outText(sp, this.shown), sz = 5;
      if (ui.measure(t, sz) > 56) t = t.replace(/ /g, '');
      while (sz > 3 && ui.measure(t, sz) > 56) sz--;
      ui.text(t, 146, 60, { size: sz, align: 'center', color: this.B.obsText(sp, this.shown)[2] ? YES : NO });
    }
    if (this.key === 'habitat' && this.mode === 'test') { const rw = this.B.rows(sp)[0]; ui.text(`${rw.label} ${rw.get(this.shown.i)}`, 146, 83, { size: 5, align: 'center' }); }
  }

  drawNotes(ui) {
    const { sp, B, rec } = this;
    ui.box(0, 33, 114, 63);
    ui.text(`${this.label} NOTES`, 6, 37, { size: 5, color: MUTED });
    ui.text(`${rec.obs.length} obs`, 108, 37, { size: 5, align: 'right', color: MUTED });
    if (this.key === 'court') ui.text(B.legend || 'size/shade/marks', 6, 43, { size: 4, color: MUTED });
    rec.obs.slice(-3).forEach((o, k) => {
      const y = 48 + k * 8;
      const [l, r, good] = B.obsText(sp, o);
      const kv = this.known(o);
      ui.text(kv === true ? `${l} (VAR)` : l, 6, y, { size: 5, color: kv === true ? MUTED : INK });
      ui.text(r, 108, y, { size: 5, align: 'right', color: good ? YES : NO });
    });
    ui.rect(6, 73, 102, 0.5, MUTED);
    let status, color = INK, detail = '';
    if (rec.status === 'done') {
      const goal = nextSample(rec), have = SAMPLE_TIERS[paperTier(rec)];
      status = goal ? (rec.inds.length >= goal ? `n=${have} PAPER · n=${goal} READY!` : `n=${have} PAPER · next n=${goal}: ${rec.inds.length}/${goal}`) : `ESTABLISHED · n=${have}`;
      color = YES; detail = B.ruleText(sp, this.truth);
    }
    else if (rec.status === 'claim') { status = 'READY FOR PEER REVIEW'; color = YES; detail = B.ruleText(sp, rec.hyp); }
    else if (rec.hyp) {
      status = `HYP  evid ${Math.min(rec.conf, this.need)}/${this.need}  inds ${rec.inds.length}/${this.indsNeeded}${this.v > 0 && rec.miss ? `  miss ${rec.miss}` : ''}`;
      detail = B.ruleText(sp, rec.hyp);
    } else { status = 'NO HYPOTHESIS YET'; color = MUTED; detail = 'Collect data, then pick one under HYPOTHESIS.'; }
    ui.text(status, 6, 76, { size: 5, color });
    // long rules (far generations combine two conditions) shrink to fit the box
    // (first without the explanations in brackets, then smaller)
    // translate first: the shortened sentence is not a dictionary key (zh uses full-width brackets)
    detail = tr(detail);
    const bare = detail.replace(/ ?[(（][^)）]*[)）]/g, '');
    let size = 5, lines = ui.wrap(detail, 102, size);
    for (const [t, s2] of [[detail, 4.5], [bare, 5], [bare, 4.5]]) if (lines.length > 2) { size = s2; lines = ui.wrap(t, 102, size); }
    lines.slice(0, 2).forEach((l, k) => ui.text(l, 6, 83 + k * 6, { size }));
  }

  drawNotesTable(ui) {
    const { sp, B, rec } = this;
    const rows = new Map();
    for (const o of rec.obs) {
      if (this.known(o) === true) continue; // variants are set apart
      const [l, r, good] = B.obsText(sp, o);
      const row = rows.get(l) || rows.set(l, { l, outs: new Map() }).get(l);
      const c = row.outs.get(r) || row.outs.set(r, { n: 0, good }).get(r);
      c.n++;
    }
    ui.rect(6, 3, 120, 7, PAPER);
    ui.text(`NOTES (${rec.obs.length}) · ${rows.size} CASES${rows.size > 10 ? ', 10 SHOWN' : ''}`, 6, 4, { size: 5, color: MUTED });
    const list = [...rows.values()].sort((a, b) => b.outs.size - a.outs.size || a.l.localeCompare(b.l)).slice(0, 10);
    list.forEach((row, k) => {
      const col = k % 2, y = 11 + Math.floor(k / 2) * 7, x = 6 + col * 84;
      const outs = [...row.outs.entries()];
      const outW = outs.reduce((w, [r, c]) => w + ui.measure(`${r}${c.n > 1 ? ` x${c.n}` : ''}`, 5) + 3, 0);
      ui.text(row.l, x, y, { size: ui.measure(row.l, 5) + outW > 80 ? 4 : 5 });
      let rx = x + 78;
      for (let j = outs.length - 1; j >= 0; j--) {
        const [r, c] = outs[j];
        const s = `${r}${c.n > 1 ? ` x${c.n}` : ''}`;
        ui.text(s, rx, y, { size: 5, align: 'right', color: c.good ? YES : NO });
        rx -= ui.measure(s, 5) + 3;
      }
    });
  }

  drawTheory(ui) {
    const { sp, B, rec } = this;
    ui.box(0, 0, 176, 48);
    ui.text(`${this.label} NOTES (${rec.obs.length})${this.notesTable ? ' · TABLE' : ''}`, 6, 4, { size: 5, color: MUTED });
    ui.text(this.key === 'court' && !this.notesTable ? (B.legend || 'size/shade/marks') : `<>: ${this.notesTable ? 'list' : 'table'}`, 170, 4, { size: 5, align: 'right', color: MUTED });
    // a second view of the same evidence (cycle 83): every note, grouped by
    // case with a count, so repeats, conflicts and gaps stand out (Ainsworth
    // 2006, multiple representations; Tabak & Reiser on data tables)
    if (this.notesTable) return this.drawNotesTable(ui);
    const recent = rec.obs.slice(-10);
    recent.forEach((o, k) => {
      const col = k % 2, y = 11 + Math.floor(k / 2) * 7, x = 6 + col * 84;
      const [l, r, good] = B.obsText(sp, o);
      const kv = this.known(o);
      ui.text(kv === true ? `${l} (VAR)` : l, x, y, { size: 5, color: kv === true ? MUTED : INK });
      ui.text(r, x + 78, y, { size: 5, align: 'right', color: good ? YES : NO });
    });
    ui.box(0, 48, 176, 96);
    ui.text('PICK A HYPOTHESIS   A: propose  B: back  START: hint', 88, 53, { size: 5, align: 'center', color: MUTED });
    let y = 62;
    this.candidates.forEach((c, i) => {
      const lines = ui.wrap(B.ruleText(sp, c), this.v > 0 ? 126 : 148, 6);
      const struck = this.struck(i);
      const mine = rec.hyp && sameRule(B, c, rec.hyp);
      lines.forEach((l, k) => {
        ui.text(l, 16, y + k * 8, { size: 6, color: struck ? MUTED : mine ? '#2a6dc6' : INK });
        if (struck) ui.rect(16, y + k * 8 + 3, ui.measure(l, 6), 0.5, MUTED);
      });
      if (mine) ui.text('*', 170, y, { size: 6, align: 'right', color: '#2a6dc6' });
      if (this.v > 0) { const f = this.fit(c); ui.text(`fits ${f.hit}/${f.n}`, 170, y + 7, { size: 4, align: 'right', color: MUTED }); }
      if (this.litTags.has(i)) ui.text(`[${this.litTags.get(i)}]`, 170, y + lines.length * 8 - 2, { size: 4, align: 'right', color: '#97640f' });
      if (i === this.theoryIdx) ui.cursor(7, y);
      y += lines.length * 8 + 4;
    });
  }
}

