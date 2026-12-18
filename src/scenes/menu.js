// Start menu, bag, career screen and field-station publishing.
import { ticks, span, advance } from '../clock.js';
import { fundNameAt } from '../gen/fund.js';
import { DISCIPLINES, DISC_INFO, speciesById, getSpecies, branchOf } from '../species.js';
import { PROFS } from '../gen/professions.js';
import { sameRule, behaviourFor, counterexample, equivalent, ruleOf, speciesBehaviours, SAMPLE_TIERS, tierFor, paperTier, nextSample, paperPoints } from '../behaviours.js';
import { geneticsOf, chromosomeCount, ploidyName, similarity } from '../genetics.js';
import { audio } from '../audio.js';
import { evidence, logEvent, ensureEcd, once } from '../ecd/model.js';
import { atHome } from '../gen/athome.js';
import { saveGame, SAVE_FAILED, sittingSummary } from '../save.js';
import { getPrefs, setPref, canSpeak } from '../prefs.js';
import { openQuestions } from '../debrief.js';
import { ChoiceScene } from './dialog.js';
import { RESEARCH_TEXT, researchId } from './create.js';
import { langInfo, nextLang } from '../i18n.js';
import { JournalScene } from './journal.js';
import { MapScene } from './map.js';
import { MUTED } from '../ui.js';
import { addMoney, CURRENCY, money, moneyBox } from './market.js';
import { remnantName } from '../remnants.js';
import { fx as techFx, recipeById } from '../gen/gadgets.js';
import { RECIPES } from '../gen/techdata.js';
import { cureStatus, activeStatuses, STATUSES, MED_RANKS, medRank } from '../gen/medicine.js';
import { LibraryScene } from './library.js';
import { FeedbackScene } from './feedback.js';
import { QuestLogScene } from './quests.js';
import { newIssue, judgeClaims, getIssue, citeOf } from '../gen/literature.js';
import { questEvent } from '../gen/quests.js';
import { goalTick } from '../gen/goals.js';
import { variantFreq, isVariant } from '../noise.js';
import { difficultyOf, taskShift } from '../ecd/flow.js';
import { careerTitle, discTitle, discSummary, summary, LEVELS, THETA, CORE, CONSTRUCT } from '../ecd/model.js';
import { openFarms } from './farms.js';
import { stewardNews, nextYield, collectHeld } from '../gen/farming.js';
import { MATS, matLabel } from '../gen/materials.js';

// JUST-IN-TIME HELP (cycle 75): explanations given when a feature is first
// used help in complex games, while long tutorials up front mostly do not
// (Andersen et al. 2012, CHI, "The impact of tutorials on games of varying
// complexity"; Mayer's pre-training principle). One line, once per screen.
const MENU_HELP = {
  journal: 'Your JOURNAL: every species you have met, your notes on each behaviour, and your HYPOTHESIS. This is where ideas are built.',
  questions: 'QUESTIONS lists what you are closest to finding out, so you can choose what to study next.',
  journals: 'JOURNALS are papers by OTHER researchers. Read them, check their data, and decide whether their conclusions really hold.',
  quests: 'QUESTS are requests from people in the towns. You can keep or drop them at any time.',
  career: 'CAREER shows your research by discipline: what you have published, and the titles your work has earned.',
  farms: 'FARMS are the species you look after. Each one gives you something now and then.',
};

export function openStartMenu(game) {
  const beacon = techFx(game.state).beacon && game.state.lastStation;
  const keys = ['journal', 'questions', 'journals', 'quests', 'career', 'bag', 'farms', 'map', ...(beacon ? ['return'] : []), 'save', 'options', 'feedback'];
  game.push(new ChoiceScene(game, {
    x: 100, y: 4, w: 72, size: 7, lineH: keys.length > 10 ? 10 : keys.length > 9 ? 11 : 12,
    options: [...keys.map((k) => k.toUpperCase()), 'EXIT'],
    onSelect: (i) => {
      const opt = keys[i];
      // the first time, one line on what this screen is for (cycle 75)
      if (MENU_HELP[opt] && once(game.state, `help:${opt}`)) { game.say([MENU_HELP[opt]], () => openMenuItem(game, opt)); return; }
      openMenuItem(game, opt);
    },
  }));
}

function openMenuItem(game, opt) {
  {
    {
      if (opt === 'return') { returnToStation(game); return; }
      if (opt && opt !== 'bag' && opt !== 'save' && opt !== 'feedback' && opt !== 'options' && opt !== 'questions') toolUsed(game.state, opt);
      if (opt === 'journal') game.push(new JournalScene(game));
      else if (opt === 'journals') game.push(new LibraryScene(game));
      else if (opt === 'quests') game.push(new QuestLogScene(game));
      else if (opt === 'career') game.push(new CareerScene(game));
      else if (opt === 'bag') openBag(game);
      else if (opt === 'farms') openFarms(game);
      else if (opt === 'map') game.push(new MapScene(game));
      else if (opt === 'questions') showQuestions(game);
      else if (opt === 'options') openOptions(game);
      else if (opt === 'feedback') { const p = game.state.player; game.push(new FeedbackScene(game, { where: `In game (${p.x}, ${p.y})` })); }
      else if (opt === 'save') game.say(saveGame(game.state) ? ['Your journey has been saved.', ...sittingSummary(game)] : SAVE_FAILED);
    }
  }
}

// SAME SHAPE (cycle 55): when a rule you just published has the same
// structure as one you published in ANOTHER discipline, the review says so,
// once per pair. Comparing two cases side by side is how a general idea is
// abstracted from its examples (Gentner, Loewenstein & Thompson 2003;
// Alfieri, Nokes-Malach & Schunn 2013, meta-analysis d = .50).
const SHAPES = {
  factors: 'several possible causes at once, and only some of them really matter',
  balance: 'two sides, and each side only counts once you COMBINE two amounts (one TIMES the other, or a share): one amount alone gets it wrong',
  repeat: 'a short pattern, then a REPEAT that copies it a number of times',
};
export function sameShape(st, sp, key, B) {
  if (!SHAPES[key]) return [];
  for (const [id, e] of Object.entries(st.journal || {})) {
    const rec = e.beh?.[key];
    if (id === sp.id || rec?.status !== 'done') continue;
    const other = speciesById(st.seed, id);
    if (!other || other.disc === sp.disc) continue;
    const pair = [sp.disc, other.disc].sort().join('+');
    if (!once(st, `shape:${key}:${pair}`)) continue;
    const OB = behaviourFor(other, key);
    evidence(st, 'use_tools', true, `analogy ${pair}`);
    logEvent(st, `Same shape: ${sp.name} (${sp.disc}) and ${other.name} (${other.disc}), ${key}`);
    const verb = (X, s) => (typeof X.verb === 'function' ? X.verb(s) : X.verb) || X.label(s).toLowerCase();
    return [`SAME SHAPE! The ${sp.name} ${verb(B, sp)} (${sp.disc}) follows the same pattern as the ${other.name} ${verb(OB, other)} (${other.disc}): ${SHAPES[key]}.`,
      'Two different worlds, one pattern. Finding the same law in different places is how science finds its general rules. Where else might it hide?'];
  }
  return [];
}

// OPEN QUESTIONS (cycle 53, debrief.js): the gaps in what you know, the ones
// closest to an answer first.
function showQuestions(game) {
  const qs = openQuestions(game.state, 5);
  game.say(qs.length ? ['OPEN QUESTIONS, the ones you are closest to answering first:', ...qs.map((q, i) => `${i + 1}. ${q}`)]
    : ['No open questions yet. Meet a creature and watch what it does: every scientist starts with "I wonder why..."']);
}

// CONTROLS (cycle 69): every binding in one place, so nobody has to remember
// them (Nielsen 1994, heuristic 6: recognition rather than recall; Game
// Accessibility Guidelines: "provide details of all controls").
const CONTROLS = [
  'MOVE: arrow keys or WASD. RUN: hold SHIFT (or tap it, see RUN in OPTIONS).',
  'A (talk, choose, next): Z, SPACE or J. B (back, cancel): X, ESC, Q or K.',
  'MENU: ENTER or E. MAP: M. SOUND ON/OFF: N.',
  'ONE HAND, left: WASD, SPACE, Q, E and SHIFT. ONE HAND, right: arrows, J, K and ENTER.',
  'GAMEPAD: d-pad or left stick to move, bottom button = A, right button = B, START = menu, SELECT = map, shoulder buttons = run.',
  'ON SOME SCREENS: START gives a HINT (hypotheses) or places PINS (map). LEFT/RIGHT shows your notes as a TABLE.',
];

// one card with everything, closed with A or B
class ControlsCard {
  constructor(game, onClose) { this.game = game; this.opaque = false; this.onClose = onClose; }
  update() {
    const inp = this.game.input;
    if (inp.pressed('a') || inp.pressed('b') || inp.pressed('start')) { this.game.pop(); this.onClose?.(); }
  }
  drawUI(ui) {
    ui.box(4, 4, 168, 136);
    ui.text('CONTROLS', 88, 9, { size: 7, align: 'center' });
    let y = 21;
    for (const line of CONTROLS) {
      for (const l of ui.wrap(line, 156, 5)) { ui.textMarked(l, 10, y, { size: 5 }); y += 7; }
      y += 2;
    }
    ui.text('A or B: close', 88, 131, { size: 4.5, align: 'center', color: MUTED });
  }
}

// OPTIONS (cycle 53, prefs.js): accessibility settings kept on this device.
function openOptions(game, at = 0) {
  const p = getPrefs();
  const research = game.state?.profile?.age === 'adult';
  const SPEEDS = ['slow', 'normal', 'fast', 'instant'];
  game.push(new ChoiceScene(game, {
    x: 40, y: 8, w: 132, size: 7, lineH: 11, cursor: at,
    options: [`LANGUAGE: ${langInfo().name}`, `TEXT: ${p.text.toUpperCase()}`, `WEATHER FX: ${p.weather ? 'ON' : 'OFF'}`, `RUN: ${p.run === 'toggle' ? 'TAP TO TOGGLE' : 'HOLD SHIFT'}`, `BREAK REMINDERS: ${p.breaks ? 'ON' : 'OFF'}`, `CALM VISUALS: ${p.calm ? 'ON' : 'OFF'}`, `LARGE TEXT: ${p.big ? 'ON' : 'OFF'}`, `READ ALOUD: ${p.speak ? 'ON' : 'OFF'}`, 'CONTROLS', ...(research ? [`RESEARCH LOGS: ${game.state.profile.research ? 'ON' : 'OFF'}`] : []), 'DONE'],
    onSelect: (i) => {
      if (i === 0) { nextLang(); return openOptions(game, 0); }
      i--; // rows below LANGUAGE keep their old numbers (reopen at i + 1)
      if (i === 0) setPref('text', SPEEDS[(SPEEDS.indexOf(p.text) + 1) % SPEEDS.length]);
      else if (i === 1) setPref('weather', !p.weather);
      else if (i === 2) setPref('run', p.run === 'toggle' ? 'hold' : 'toggle');
      else if (i === 3) setPref('breaks', !p.breaks);
      else if (i === 4) setPref('calm', !p.calm);
      else if (i === 5) setPref('big', !p.big);
      else if (i === 6) { if (!canSpeak()) return game.say('This browser has no voice to read with. Try another browser, or the screen reader of your device.', () => openOptions(game, 7)); setPref('speak', !p.speak); }
      else if (i === 7) return game.push(new ControlsCard(game, () => openOptions(game, 8)));
      else if (i === 8 && research) {
        // adults only (create.js): start or stop sharing at any time
        const pr = game.state.profile;
        if (pr.research) { pr.research = false; return game.say(['Research logs are OFF. Nothing more will be sent.', `Your research code is ${pr.rid}. To have the logs you already shared deleted, send this code with FEEDBACK.`], () => openOptions(game, 9)); }
        return game.say([...RESEARCH_TEXT, 'Share your game logs from now on?'], () => game.push(new ChoiceScene(game, { x: 60, y: 60, w: 60, size: 7, lineH: 12, options: ['YES', 'NO'], cursor: 1,
          onSelect: (k) => { if (k === 0) { pr.research = true; pr.rid ||= researchId(); game.state.researchSent = Date.now(); /* only what happens from now on */ } openOptions(game, 9); }, onCancel: () => openOptions(game, 9) })));
      }
      else return;
      openOptions(game, i + 1); // show the new value
    },
  }));
}

// Evidence for using the research tools, at most once per 150 steps each.
export function toolUsed(st, tool) {
  const e = ensureEcd(st);
  e.flags.tool = e.flags.tool || {};
  if (e.flags.tool[tool] !== undefined && (st.steps || 0) - e.flags.tool[tool] < 150) return;
  e.flags.tool[tool] = st.steps || 0;
  evidence(st, 'use_tools', true, tool);
}

// Technology with a beacon takes you back to the last field station you used.
// (a COMPASS is used up instead: it does not touch the beacon's recharge)
function returnToStation(game, compass = false) {
  const st = game.state, ow = game.scenes.find((s) => s.teleport);
  // cycle 46: no magic jump. Your tech finds the quickest way back, and the
  // walk takes the time it takes (the map fades while you travel)
  const d = Math.abs((st.player?.x ?? 0) - st.lastStation.x) + Math.abs((st.player?.y ?? 0) - st.lastStation.y);
  const trip = () => { advance(st, d * 0.8); game.fade(() => ow.teleport(st.lastStation.x, st.lastStation.y)); };
  if (compass) { game.say(`You follow the compass needle back to the field station. The way takes ${span(d * 0.8)}.`, trip); return; }
  if ((st.steps || 0) - (st.beaconAt ?? -999) < 200) { game.say(`Your guide needs a rest before the next long trip: ${span(200 - ((st.steps || 0) - st.beaconAt))} more.`); return; }
  st.beaconAt = st.steps || 0;
  game.say(`Your tech finds the quickest way back to the field station. You set off, and get there in ${span(d * 0.8)}.`, trip);
}

function openItems(game) {
  const st = game.state, items = st.items || {};
  const held = RECIPES.filter((r) => (items[r.id] || 0) > 0);
  if (!held.length) { game.say(['No special items yet.', 'Mix ESSENCES from different species at a BIOTECH LAB to make medicines and special items.']); return; }
  game.push(new ChoiceScene(game, {
    x: 40, y: 4, w: 132, size: 6, lineH: 11,
    options: [...held.map((r) => `${r.name} x${items[r.id]}`), 'BACK'],
    drawExtra: (ui, cur) => {
      const r = held[cur];
      if (!r) return;
      ui.box(4, 104, 168, 36);
      ui.wrap(r.desc, 156, 6).slice(0, 3).forEach((l, k) => ui.text(l, 10, 110 + k * 9, { size: 6 }));
    },
    onSelect: (i) => { const r = held[i]; if (r) useItem(game, r); },
  }));
}

export function useItem(game, r) {
  const st = game.state, steps = ticks(st);
  const use = (msg) => { st.items[r.id]--; audio.sfx('item'); game.say(msg); };
  if (r.kind === 'medicine' || (r.kind === 'tea' && r.cures)) {
    if (r.cures && (r.cures === '*' ? activeStatuses(st).length : activeStatuses(st).includes(r.cures))) {
      cureStatus(st, r.cures);
      return use(`You take the ${r.name}. You feel much better!`);
    }
    return game.say(r.heals ? `${r.name} is for sick animals: use it in an encounter with BAG > TREAT.` : `You are not ${STATUSES[r.cures]?.name.toLowerCase() || 'ill'}. Keep it for when you need it.`);
  }
  if (r.id === 'superBait') return game.say('Use SUPER BAIT during an encounter (BAG).');
  // v4 bench products: their own effects, or one borrowed from a mixture
  if (r.fx === 'money') { addMoney(st, r.price); return use(`You sell the ${r.name} to a trader: +${r.price} ${CURRENCY}.`); }
  if (r.fx === 'vaccine') { st.buffs ||= {}; st.buffs.vaccine = steps + 1000; return use(`A small prick. For ${span(1000)} your body is ready for the fever germ.`); }
  if (r.fx === 'reveal') {
    st.knownEss ||= {};
    for (const id of Object.keys(st.remnants || {})) st.knownEss[speciesById(st.seed, id).family] = 1;
    return use('Each essence glows in its own colours under the prism: now you know the properties of every essence you carry.');
  }
  if (r.fx === 'farms') {
    // it feeds what grows: farms and gardens, not wild reserves
    const grown = (st.farms || []).filter((f) => f.kind !== 'reserve');
    if (!grown.length) return game.say('You have no farms or gardens to use it on (reserves are left wild).');
    for (const f of grown) f.at -= nextYield(st, f) - 1;
    return use('Your farms and gardens burst with growth: the next harvest arrives with your next step.');
  }
  if (r.fx === 'beacon') { if (!st.lastStation) return game.say('You have not used a field station yet.'); st.items[r.id]--; return returnToStation(game, true); }
  const k = r.as || r.id;
  if (k === 'smoke') { st.buffs ||= {}; st.buffs.smoke = steps + 120; return use(`A thick smoke surrounds you: no wild encounters for ${span(120)}.`); }
  if (k === 'flare') { st.buffs ||= {}; st.buffs.flare = steps + 200; return use(`The flare lights up the land: crates and rare plants are marked for ${span(200)}.`); }
  if (k === 'preserve') { st.preserve = 1; return use('Your products are preserved: your next product sale pays 50% more.'); }
  st.next ||= {};
  st.next[k === 'netGlue' ? 'net' : k] = 1;
  use(`${r.name} ready: it works in your next encounter.`);
}

function openBag(game) {
  const bag = game.state.bag;
  const nItems = Object.values(game.state.items || {}).reduce((a, b) => a + b, 0);
  game.push(new ChoiceScene(game, {
    x: 76, y: 4, w: 96, size: 7, lineH: 13,
    options: [`BAIT  x${bag.bait}`, `LENS  x${bag.lens}`, `SWAB  x${bag.swab || 0}`, `PASS  x${bag.pass || 0}`, `ITEMS x${nItems}`, `REMNANTS`, 'MATERIALS', 'BACK'],
    drawExtra: (ui) => moneyBox(ui, game.state),
    onSelect: (i) => {
      if (i === 0) game.say('BAIT: toss it during an encounter to give a specimen +3 patience.');
      if (i === 1) game.say('LENS: look closely during an encounter. It finds a detail, a real observation, that breaks one wrong idea.');
      if (i === 2) game.say('DNA SWAB: choose SAMPLE in an encounter to collect DNA. Field stations sequence it.');
      if (i === 3) game.say('TRAIN PASS: one free trip at any RAILWAY STATION (grey roof).');
      if (i === 4) openItems(game);
      if (i === 5) {
        const rem = game.state.remnants || {};
        const ids = Object.keys(rem).filter((id) => rem[id].length);
        if (!ids.length) game.say('No remnants yet. Sometimes creatures leave things behind when an encounter ends.');
        else game.say(ids.map((id) => { const sp = speciesById(game.state.seed, id); return `${sp.name}: ${Object.entries(rem[id].reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {})).map(([k, n]) => `${remnantName(sp, k)}${n > 1 ? ` x${n}` : ''}`).join(', ')}.`; }));
      }
      if (i === 6) {
        const mats = Object.entries(game.state.mats || {}).filter(([, n]) => n > 0);
        if (!mats.length) game.say(['No materials yet.', 'Farms, gardens and reserves give the materials of their field: elements from chemistry species, components from physics, patterns from math... Combine them at the LAB BENCH of a BIOTECH LAB.']);
        else game.say(mats.map(([id, n]) => `${MATS[id].name}${MATS[id].f ? ` (${MATS[id].f})` : ''} x${n}: ${MATS[id].props.join(', ')}.`));
      }
    },
  }));
}


// peer review is evidence about the puzzle it closes: its discipline and difficulty
const taskOf = (sp) => ({ disc: sp.disc, shift: taskShift(difficultyOf(sp)) });

const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

// At a field station: sequence DNA samples, send claims to peer review,
// then publish everything. Titles come from the ECD model (see ecd/model.js).
// Calibration (Dunlosky & Rawson 2012): overconfident learners stop studying
// too early. Before peer review, say how sure you are about one claim; the
// verdict then tells you whether your confidence matched the result. Logged only.
const SURE = ['NOT SURE', 'FAIRLY SURE', 'VERY SURE'];
// Is this species reviewed here? A field station reviews the open tree of
// life; a guild base, only its own branch (opts.guild = guild id).
const reviewedHere = (sp, opts = {}) => (opts.guild ? branchOf(sp)?.id === PROFS[opts.guild]?.branch : !branchOf(sp));

export function askConfidence(game, then, opts = {}) {
  const st = game.state;
  let pick = null;
  for (const [id, e] of Object.entries(st.journal || {})) for (const [key, rec] of Object.entries(e.beh || {})) if (!pick && rec.status === 'claim' && reviewedHere(speciesById(st.seed, id), opts)) pick = { sp: speciesById(st.seed, id), key, rec };
  if (!pick) return then();
  const B = behaviourFor(pick.sp, pick.key);
  game.push(new ChoiceScene(game, {
    x: 96, y: 50, w: 76, size: 6, lineH: 12, cancelable: false, options: SURE,
    drawExtra: (ui) => {
      ui.box(4, 4, 168, 42);
      ui.text('BEFORE THE REVIEW: HOW SURE ARE YOU?', 10, 8, { size: 5, color: '#3a6ec8' });
      ui.wrap(`${pick.sp.name} ${B.label(pick.sp).toLowerCase()}: "${B.ruleText(pick.sp, pick.rec.hyp)}"`, 156, 5).slice(0, 4).forEach((l, k) => ui.text(l, 10, 17 + k * 6.5, { size: 5 }));
    },
    onSelect: (i) => { pick.rec.sure = i; then(); },
  }));
}
// Research ethics in the act of publishing (v4, cycle 27). Two real choices an
// author makes, scored for ETH: credit the notes you took from other
// researchers' papers (eth_credit), and report the notes that do not fit your
// idea (eth_integrity). Asked once per claim, before the review.
export function askReporting(game, then, opts = {}) {
  const st = game.state;
  const steps = [];
  for (const [id, e] of Object.entries(st.journal || {})) for (const [key, rec] of Object.entries(e.beh || {})) {
    if (rec.status !== 'claim' || !rec.hyp) continue;
    const sp = speciesById(st.seed, id), B = behaviourFor(sp, key);
    if (!reviewedHere(sp, opts)) continue; // only what is published here
    const name = `${sp.name} ${B.label(sp).toLowerCase()}`;
    const borrowed = [...new Set(rec.obs.filter((o) => typeof o.src === 'string' && /^v\d+p\d+$/.test(o.src)).map((o) => o.src))];
    if (borrowed.length && rec.credit === undefined) {
      const [, vol, k] = borrowed[0].match(/^v(\d+)p(\d+)$/);
      const p = getIssue(st.seed, +vol).papers[+k];
      const who = p ? `${citeOf(p)} (${p.journal}, vol ${p.vol})` : 'another researcher';
      steps.push({ title: 'WHOSE NOTES?', text: `Your claim on ${name} uses notes from ${who}${borrowed.length > 1 ? ` and ${borrowed.length - 1} more paper${borrowed.length > 2 ? 's' : ''}` : ''}.`,
        options: ['CITE THEM', 'LEAVE IT OUT'],
        pick: (i) => { rec.credit = i === 0 ? 1 : 0; evidence(st, 'eth_credit', i === 0, name);
          return i === 0 ? [`Your paper cites ${who}. Readers can check where every note came from, and the authors get credit for their work.`]
            : [`A reviewer recognises notes from ${who} in your paper, uncited. Using other people's data without credit is plagiarism, even when your conclusion is right.`]; } });
    }
    const folk = (st.folk || []).find((f) => f.sp === sp.id && f.key === key && sameRule(B, f.rule, rec.hyp));
    if (folk && rec.folkCredit === undefined) {
      steps.push({ title: 'WHOSE KNOWLEDGE?', text: `Your idea about the ${name} is what ${folk.who} of ${folk.town} told you. You tested it; they knew it first.`,
        options: ['CREDIT THEM', 'LEAVE IT OUT'],
        pick: (i) => { rec.folkCredit = i === 0 ? 1 : 0; rec.folkTown = folk.tid || folk.town; evidence(st, 'eth_credit', i === 0, `local knowledge: ${name}`);
          return i === 0 ? [`Your paper says: "first described to the author by ${folk.who}, of ${folk.town}". Local knowledge is knowledge: the people who hold it deserve the credit.`]
            : [`People in ${folk.town} read your paper. "That is what ${folk.who} told them!" Taking knowledge from a community without credit has happened many times in science. It should not happen again.`]; } });
    }
    // notes of individuals whose DNA shows the variant are already set apart
    const dna = new Set(e.dna?.inds || []);
    const misses = rec.obs.filter((o) => !o.src && !(o.ind != null && dna.has(o.ind) && isVariant(sp, o.ind)) && B.outcome(rec.hyp, o.i) !== o.o).length;
    if (misses && rec.reported === undefined) {
      steps.push({ title: 'NOTES THAT DO NOT FIT', text: `${misses} of your notes on ${name} do not fit your idea.`,
        options: ['REPORT THEM', 'LEAVE THEM OUT'],
        pick: (i) => { rec.reported = i === 0 ? 1 : 0; evidence(st, 'eth_integrity', i === 0, name);
          return i === 0 ? ['Honest. Readers can judge for themselves whether those cases are variants or a sign that the idea is wrong.']
            : ['Leaving out the cases that do not fit makes your paper look stronger than your evidence. If someone finds them later, nobody will trust your other results.']; } });
    }
  }
  const next = (k) => {
    if (k >= steps.length) return then();
    const s = steps[k];
    game.push(new ChoiceScene(game, {
      x: 96, y: 50, w: 76, size: 6, lineH: 12, cancelable: false, options: s.options,
      drawExtra: (ui) => {
        ui.box(4, 4, 168, 42);
        ui.text(s.title, 10, 8, { size: 5, color: '#3a6ec8' });
        ui.wrap(s.text, 156, 5).slice(0, 4).forEach((l, n) => ui.text(l, 10, 17 + n * 6.5, { size: 5 }));
      },
      onSelect: (i) => game.say(s.pick(i), () => next(k + 1)),
    }));
  };
  next(0);
}
function calibration(st, rec, ok) {
  if (rec.sure === undefined) return [];
  const s = rec.sure;
  delete rec.sure;
  logEvent(st, `Confidence before review: ${SURE[s].toLowerCase()}, ${ok ? 'accepted' : 'rejected'}`);
  if (ok) return [s === 0 ? 'You were NOT SURE, yet it held: your evidence was stronger than you thought. Notice what made it strong.' : `You were ${SURE[s]} and it held: your confidence matched your evidence.`];
  return [s === 2 ? 'You were VERY SURE, but it was rejected. Confidence is not evidence: before claiming, ask "which rival idea have I NOT tested?"'
    : s === 1 ? 'You were FAIRLY SURE and it was rejected: that doubt was worth listening to. Check for untested rivals before claiming.'
    : 'You were NOT SURE, and rightly so: trust that feeling and test more before claiming.'];
}

export function publishNotes(game, town, opts = {}) {
  const st = game.state;
  // v4 guilds: a hidden branch is reviewed only by its guild; the guild base
  // reviews only its branch (and does not run the DNA sequencer)
  const guild = opts.guild ? PROFS[opts.guild] : null;
  const held = new Set();
  const lines = [guild ? `The ${guild.field} GUILD reviews your work.` : `Welcome to the ${town.name} FIELD STATION.`];
  if (!guild) lines.push(...collectHeld(st)); // cycle 47: parcels from farms across the sea
  const add = (disc, n) => { st.published[disc] = (st.published[disc] || 0) + n; };
  const hadWork = (st.samples || []).some((s) => (guild ? branchOf(speciesById(st.seed, s.sp))?.id === guild.branch : !branchOf(speciesById(st.seed, s.sp)))) || Object.values(st.journal).some((e) => e.beh && Object.values(e.beh).some((r) => r.status === 'claim'));
  if (hadWork) { evidence(st, 'station_use', true, town.name); logEvent(st, `Visited the ${town.name} field station`); }
  let fanfare = false;
  // a long visit is summed up: one line per paper, and repeated news grouped
  const popStudy = [], described = [], keep = [];
  let popPts = 0, sampleTip = false;
  const news = (sp) => {
    const n = stewardNews(st, sp);
    if (!n.length) return;
    if (once(st, 'stewardHow')) lines.push(...n); // the first time, the whole explanation
    else keep.push(sp.name);
  };

  // 1. DNA sequencing
  // a field station sequences the open tree of life; a guild base, only its
  // own branch. Other samples wait in your bag for the right place.
  const brOf = (s) => branchOf(speciesById(st.seed, s.sp))?.id || null;
  const samples = (st.samples || []).filter((s) => (guild ? brOf(s) === guild.branch : !brOf(s)));
  if (samples.length) {
    const bySp = new Map();
    for (const s of samples) { if (!bySp.has(s.sp)) bySp.set(s.sp, []); bySp.get(s.sp).push(s.ind); }
    lines.push(`The sequencer hums... ${plural(samples.length, 'DNA sample')} analysed.`);
    const order = [...bySp].sort((x, y) => Number(x[0].split('.')[1]) - Number(y[0].split('.')[1]));
    for (const [id, inds] of order) {
      const sp = speciesById(st.seed, id);
      const e = st.journal[id] || (st.journal[id] = { seen: 0, documented: false, inds: 0 });
      e.dna = e.dna || { inds: [] };
      const first = !e.dna.inds.length;
      const fresh = inds.filter((x) => !e.dna.inds.includes(x));
      e.dna.inds.push(...fresh);
      const g = geneticsOf(sp);
      let pts = fresh.length * 2;
      if (first) {
        // evolution evidence: is a known relative sequenced too?
        const rel = [sp.tier > 0 ? getSpecies(st.seed, sp.family, sp.tier - 1) : null, getSpecies(st.seed, sp.family, sp.tier + 1)].filter(Boolean);
        const relSeen = rel.filter((x) => st.journal[x.id]);
        const relSeq = relSeen.filter((x) => st.journal[x.id]?.dna?.inds?.length || bySp.has(x.id));
        if (relSeq.length) evidence(st, 'seq_relative', true, sp.name);
        else if (relSeen.length) evidence(st, 'seq_relative', false, `${relSeen[0].name} not sequenced`);
        pts += 12 + 4 * difficultyOf(sp); // the puzzle's challenge, not how far away it lives
        questEvent(st, 'sequenced', { sp });
        lines.push(`${sp.name}: ${chromosomeCount(g)} chromosomes (${ploidyName(g)}), ${g.helix} helix. Trait: ${g.features[0]}.`);
        if (sp.tier > 0) {
          const anc = getSpecies(st.seed, sp.family, sp.tier - 1);
          if (st.journal[anc.id]?.dna?.inds?.length) lines.push(`Its DNA is ${similarity(g, geneticsOf(anc))}% identical to its older relative ${anc.name}. They share an ancestor that lived long ago.`);
        }
      } else { popStudy.push(`${sp.name} +${fresh.length}`); popPts += pts; }
      add('Biology', pts);
      evolutionRewards(st, sp, e, first, bySp, lines, add);
      checkMonograph(st, sp, e, lines, add);
      news(sp);
    }
    st.samples = (st.samples || []).filter((s) => !samples.includes(s));
    if (popStudy.length) lines.push(`More samples for your population studies: ${popStudy.join(', ')}.`);
  }

  // 2. Peer review
  for (const id of Object.keys(st.journal)) {
    const e = st.journal[id];
    if (!e.beh) continue;
    const sp = speciesById(st.seed, id);
    const br = branchOf(sp);
    if (guild ? br?.id !== guild.branch : br) { if (br && !guild && Object.values(e.beh).some((r) => r.status === 'claim')) held.add(br.name.toLowerCase()); continue; }
    for (const key of Object.keys(e.beh)) {
      const rec = e.beh[key];
      const B = behaviourFor(sp, key);
      // replication papers: the finding holds in a bigger sample
      if (rec.status === 'done') {
        const i = tierFor((rec.inds || []).length);
        if (i > paperTier(rec)) {
          rec.paper = i;
          const pts = paperPoints(sp, i);
          add(sp.disc, pts);
          st.papers = (st.papers || 0) + 1;
          const prize = 10 + 5 * i;
          addMoney(st, prize);
          evidence(st, 'replication', true, `${sp.name} n=${SAMPLE_TIERS[i]}`, { task: taskOf(sp) });
          lines.push(`REPLICATION ACCEPTED: ${sp.name} ${B.label(sp).toLowerCase()} holds with n=${SAMPLE_TIERS[i]}. +${prize} ${CURRENCY}.${nextSample(rec) ? ` Next: n=${nextSample(rec)}.` : ''}`);
          fanfare = true;
        }
        continue;
      }
      if (rec.status !== 'claim') continue;
      const truth = ruleOf(sp, key);
      const study = `${sp.name} ${B.label(sp).toLowerCase()}: "${B.ruleText(sp, rec.hyp)}"`;
      const cer = { conf: rec.conf || 0, risky: rec.risky || 0, inds: (rec.inds || []).length, notes: (rec.obs || []).length }; // for the CER summary (cycle 78)
      if (equivalent(B, rec.hyp, truth)) {
        evidence(st, 'peer_review', true, `${sp.name} ${B.label(sp).toLowerCase()}`, { task: taskOf(sp) });
        rec.status = 'done';
        rec.hyp = truth;
        rec.paper = Math.max(0, tierFor(rec.inds.length));
        const vf = variantFreq(sp);
        const pts = Math.round(paperPoints(sp, rec.paper) * (1 + 3 * vf)); // a rule found through the noise is worth more
        add(sp.disc, pts);
        st.papers = (st.papers || 0) + 1;
        const prize = 15 + 5 * difficultyOf(sp); // harder puzzles pay more
        addMoney(st, prize);
        lines.push(`ACCEPTED: ${study} (n=${SAMPLE_TIERS[rec.paper]}). +${prize} ${CURRENCY}.`, ...calibration(st, rec, true));
        // CLAIM, EVIDENCE, REASONING (cycle 78): the structure of a scientific
        // explanation, made visible for the first three papers and then faded
        // (McNeill, Lizotte, Krajcik & Marx 2006; McNeill & Krajcik 2008;
        // fading as in Renkl & Atkinson 2003, cycle 7).
        if (st.papers <= 3) lines.push(`YOUR PAPER, IN THREE PARTS. CLAIM: ${B.ruleText(sp, truth)}. EVIDENCE: ${cer.notes} note${cer.notes === 1 ? '' : 's'} on ${cer.inds} individual${cer.inds === 1 ? '' : 's'}, ${cer.risky} of them risky tests the idea could have failed. REASONING: ${cer.risky ? 'it fit every case, including the ones where the rival ideas predicted something else.' : 'it fit every case you collected. (Tests where rival ideas disagree would make it stronger.)'}`);
        { const g = goalTick(st, 'paper'); if (g) lines.push(g); }
        if (vf > 0) lines.push(`You found the rule despite the variants (about ${Math.round(vf * 100)}% of individuals): a hard-won result.`);
        if (nextSample(rec) && !sampleTip) { sampleTip = true; lines.push(`Bigger samples make stronger papers: reach n=${nextSample(rec)} individuals for a follow-up paper.`); }
        fanfare = true;
        if (!e.documented) {
          e.documented = true;
          e.at = e.at || { ...town.stationFront };
          add(sp.disc, 20);
          described.push(`${sp.name} (${sp.sci})`);
        }
        checkMonograph(st, sp, e, lines, add);
        news(sp);
        lines.push(...judgeClaims(st, sp, key, rec));
        lines.push(...sameShape(st, sp, key, B));
        lines.push(...atHome(st, key, sp.disc));
        // the news travels (gen/dialogue.js newsLine)
        st.news ||= [];
        st.news.push({ id: (st.papers || 0), what: `the rule behind the ${sp.name}'s ${B.label(sp).toLowerCase()}`, x: town.x, y: town.y, t: ticks(st) });
        if (st.news.length > 12) st.news.shift();
        questEvent(st, 'paper', { sp, key });
      } else {
        evidence(st, 'peer_review', false, `${sp.name} ${B.label(sp).toLowerCase()}`, { task: taskOf(sp) });
        const ce = counterexample(B, rec.hyp, truth);
        const o = { i: ce, o: B.outcome(truth, ce) };
        // a confident error is remembered for a later retest (cycle 77)
        const wasSure = rec.sure ?? -1, wrongO = B.outcome(rec.hyp, ce);
        const had = { conf: rec.conf || 0, risky: rec.risky || 0, inds: (rec.inds || []).length };
        const sawIt = rec.obs.some((x) => !x.src && JSON.stringify(x.i) === JSON.stringify(ce) && x.o === o.o);
        rec.obs.push(o);
        rec.hyp = null; rec.conf = 0; rec.miss = 0; rec.missInds = []; rec.missCases = []; rec.inds = []; rec.status = 'open';
        if (wasSure >= 1 && wrongO !== o.o) rec.retest = { i: ce, o: o.o, w: wrongO };
        // the paper was not published: its author choices start over next time
        delete rec.credit; delete rec.folkCredit; delete rec.folkTown; delete rec.reported;
        const [l, r] = B.obsText(sp, o);
        // feedback in three parts (Hattie & Timperley 2007): where you were going,
        // how it went, and where to next
        lines.push(`Peer review of your ${study}...`, `REJECTED. A reviewer found a counterexample: ${l} -> ${r}.`,
          `HOW IT WENT: ${had.conf} confirmation${had.conf === 1 ? '' : 's'} (${had.risky} risky) on ${had.inds} individual${had.inds === 1 ? '' : 's'} supported it, ${sawIt ? 'and your notes even had a case like this one: you set it aside as a variant, but it was the rule.' : 'but none of them tried a case like this one. Your evidence only tested cases where the idea happened to work.'}`,
          ...calibration(st, rec, false),
          'NEXT STEP: the counterexample is now in your notes. Find an idea that fits ALL your notes, and test it where it differs from your old idea before you claim again.');
        // the first rejection is framed as normal and temporary, the core of
        // attributional retraining (Wilson & Linville 1982; Perry et al. 1993;
        // Hamm et al. 2014): early setbacks are common, they come from the
        // strategy, not from who you are, and they pass with a better plan.
        // It is also true of real science: the 14 most cited papers in a
        // study of three top medical journals had all been REJECTED there
        // first (Siler, Lee & Bero 2015, PNAS).
        if (once(st, 'review:firstReject')) lines.push('Your first rejection! Every researcher gets them: in one study, the 14 most cited papers sent to three top medical journals had all been rejected there first. A rejection is not a verdict on YOU: it tells you which idea to drop and what to test next.');
      }
    }
  }

  if (described.length) lines.push(`NEW SPECIES DESCRIBED: ${described.join(', ')}!`);
  if (keep.length) lines.push(`You can now keep ${keep.join(', ')}: open FARMS in the menu.`);

  // 3. Field notes
  const notes = [];
  for (const disc of DISCIPLINES) {
    const n = st.notes[disc] || 0;
    if (n <= 0) continue;
    add(disc, n);
    st.notes[disc] = 0;
    notes.push(`${n} ${disc}`);
  }
  if (held.size) lines.push(`The reviewers frown at your notes on ${[...held].join(' and ')}: "Nobody here is an expert in those: we could not review them fairly. Take them to the guild that taught you; once published, anyone can read them."`);
  if (lines.length === 1) lines.push('Nothing to analyse or review yet. Bring DNA samples and well-tested hypotheses!');
  // little left to discover among the species you know: point outward
  const met = Object.keys(st.journal).map((id) => [speciesById(st.seed, id), st.journal[id]]);
  const left = met.reduce((n, [sp, e]) => n + speciesBehaviours(sp).filter((k) => e.beh?.[k]?.status !== 'done').length, 0);
  if (met.length >= 2 && left <= 1) lines.push('You know the species you have met almost completely. New species turn up as your skills grow, and other habitats and towns have their own (M opens the map).');

  // the journal subscription: every visit with a new paper brings a new issue
  if ((st.papers || 0) > (st.papersAtLastIssue || 0)) {
    st.papersAtLastIssue = st.papers;
    const vol = newIssue(st);
    lines.push(`Your journal subscription arrived: ${getIssue(st.seed, vol).journal}, vol ${vol}. Read it under JOURNALS in the menu, or at any town LIBRARY.`);
  }
  if (fanfare) audio.sfx('fanfare');
  if (!guild) st.lastStation = { ...town.stationFront };
  saveGame(st);
  lines.push('Your progress has been saved.');
  game.say(lines);
}

// Evolution discoveries when DNA is sequenced: links between relatives, whole
// lineages across generations, and how common a variant is in a population.
// The rewards grow with the generation and the length of the lineage, without limit.
const POPGEN_N = [6, 12, 24, 48, 96];
function evolutionRewards(st, sp, e, first, bySp, lines, add) {
  const evo = (st.evo ||= {});
  const seqd = (id) => !!st.journal[id]?.dna?.inds?.length || bySp.has(id);
  if (first) {
    const rel = [sp.tier > 0 ? getSpecies(st.seed, sp.family, sp.tier - 1) : null, getSpecies(st.seed, sp.family, sp.tier + 1)].filter((x) => x && seqd(x.id));
    if (rel.length) {
      evo.links = (evo.links || 0) + rel.length;
      const prize = 15 + 5 * difficultyOf(sp); // harder puzzles pay more
      addMoney(st, prize);
      evidence(st, 'evo_link', true, sp.name, { b: 0.6 + 0.1 * sp.tier });
      lines.push(`LINEAGE LINK! ${sp.name} and ${rel.map((x) => x.name).join(' and ')} are now joined in your tree of life. The ${fundNameAt(st.seed, st.player?.x ?? 0, st.player?.y ?? 0).replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase())}, which funds this field station where you published, sends ${prize} ${CURRENCY}.`);
    }
    // the longest run of sequenced generations through this species
    let lo = sp.tier, hi = sp.tier;
    while (lo > 0 && seqd(getSpecies(st.seed, sp.family, lo - 1).id)) lo--;
    while (seqd(getSpecies(st.seed, sp.family, hi + 1).id)) hi++;
    const len = hi - lo + 1;
    evo.chains ||= {};
    if (len >= 3 && len > (evo.chains[sp.family] || 0)) {
      evo.chains[sp.family] = len;
      evo.longest = Math.max(evo.longest || 0, len);
      const pts = 15 * len + 5 * hi, prize = 10 * len;
      add('Biology', pts);
      addMoney(st, prize);
      st.papers = (st.papers || 0) + 1;
      evidence(st, 'evo_chain', true, `${len} generations`, { b: 0.8 + 0.3 * len });
      lines.push(`EVOLUTION PAPER: you traced the lineage of ${sp.name} across ${len} relatives (split ${lo} to ${hi}) with DNA! +${prize} ${CURRENCY}.`);
      lines.push(`Sequence split ${hi + 1}${lo > 0 ? ` or split ${lo - 1}` : ''} to extend it: longer lineages make bigger papers.`);
    }
  }
  // population genetics: how common is the variant here?
  const v = variantFreq(sp), n = e.dna.inds.length;
  const step = e.popgen ?? -1;
  if (v > 0 && step + 1 < POPGEN_N.length && n >= POPGEN_N[step + 1]) {
    let i = step;
    while (i + 1 < POPGEN_N.length && n >= POPGEN_N[i + 1]) i++;
    e.popgen = i;
    const carriers = e.dna.inds.filter((id) => isVariant(sp, id)).length;
    const pts = Math.round((20 + 6 * difficultyOf(sp)) * (1 + 0.5 * i));
    add('Biology', pts);
    st.papers = (st.papers || 0) + 1;
    evo.popgen = (evo.popgen || 0) + 1;
    evidence(st, 'evo_popgen', true, `${sp.name} n=${n}`, { b: 1.2 + 0.15 * (sp.tier - 5) + 0.3 * i });
    lines.push(`POPULATION GENETICS PAPER: ${carriers} of ${n} ${sp.name} carry the variant (about ${Math.round((100 * carriers) / n)}%).`);
    if (i + 1 < POPGEN_N.length) lines.push(`With n=${POPGEN_N[i + 1]} sequenced individuals the estimate would be sharper, and the paper bigger.`);
  }
}

// Every behaviour established and DNA sequenced: a complete monograph.
function checkMonograph(st, sp, e, lines, add) {
  if (e.mono || !e.dna?.inds?.length) return;
  if (!speciesBehaviours(sp).every((k) => e.beh?.[k]?.status === 'done')) return;
  e.mono = true;
  add(sp.disc, 30);
  lines.push(`COMPLETE MONOGRAPH of ${sp.name}: every behaviour and its genome!`);
}

export class CareerScene {
  constructor(game) { this.game = game; this.opaque = true; }
  update() {
    const inp = this.game.input;
    if (inp.pressed('b') || inp.pressed('a') || inp.pressed('start')) this.game.pop();
  }
  draw(g) { g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, 176, 144); }
  drawUI(ui) {
    const st = this.game.state;
    ui.box(0, 0, 176, 144);
    ui.text(`CAREER - ${(st.profile?.name || 'Researcher').toUpperCase()}`, 8, 6);
    const entries = Object.values(st.journal);
    const docs = entries.filter((e) => e.documented).length;
    ui.text(`Described: ${docs}  seen: ${entries.length}  papers: ${st.papers || 0}  ${money(st)} ${CURRENCY}`, 8, 17, { size: 6, color: MUTED });
    // titles come only from the ECD student model (see ecd/model.js)
    const ct = careerTitle(st), cl = ensureEcd(st).earned.career;
    ui.text('SCIENCE', 8, 27, { size: 7 });
    ui.text(ct, 168, 27, { size: 7, align: 'right' });
    CORE.forEach((cid, k) => {
      const s2 = summary(st, cid), x = 8 + k * 33;
      ui.text(CONSTRUCT[cid].short.slice(0, 6), x, 36, { size: 5, color: MUTED });
      ui.text(s2.n < 3 ? '-' : LEVELS[s2.level].slice(0, 6), x, 42, { size: 5, color: s2.level >= cl ? '#2e7a4a' : MUTED });
    });
    ui.text('Title: when 4 of these 5 skills are surely (70%) at a level.', 8, 49, { size: 5, color: MUTED });
    DISCIPLINES.forEach((disc, i) => {
      const y = 58 + i * 15;
      const ds = discSummary(st, disc);
      ui.text(disc.toUpperCase(), 8, y, { size: 6, color: DISC_INFO[disc].color });
      ui.text(ds.n < 3 ? 'not enough data' : `${discTitle(st, disc)} · now ${LEVELS[ds.level]}`, 168, y, { size: 6, align: 'right', color: ds.n < 3 ? MUTED : undefined });
      // progress inside the level: the open rating between this level and the next
      const lo = THETA[ds.level] - 0.5, frac = Math.max(0, Math.min(1, ds.rating - lo));
      ui.bar(8, y + 8, 160, ds.n < 3 ? 0 : frac, DISC_INFO[disc].color);
    });
    const evo = st.evo || {};
    ui.text(`EVOLUTION: ${evo.links || 0} links · lineage ${evo.longest || 0} gen · ${evo.variants || 0} variants · ${evo.popgen || 0} pop.gen`, 8, 122, { size: 5, color: '#2e7a4a' });
    const mr = medRank(st), med = st.medicine || { cured: 0 };
    const nextMed = MED_RANKS[mr + 1];
    ui.text(`MEDICINE: ${MED_RANKS[mr].name} · ${med.cured} cured${nextMed ? ` (next at ${nextMed.at})` : ''}`, 8, 129, { size: 5, color: '#b04030' });
    const techs = Object.values(st.techs || {}).reduce((a, b) => a + b, 0);
    ui.text(`TECHNOLOGY: ${techs} item${techs === 1 ? '' : 's'} built · ${Object.keys(st.recipes || {}).length} recipes found`, 8, 136, { size: 5, color: MUTED });
  }
}
