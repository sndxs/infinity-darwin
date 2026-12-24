// AN ENCOUNTER: a few minutes with one individual, and one question.
import { WIDTH, HEIGHT, MUTED, GOOD, BAD, GOLD, PAPER, INK } from '../view/brush.js';
import { creatureLarge, creature } from '../view/creature.js';
import { drawBackdrop } from '../view/backdrop.js';
import { shadow } from '../view/props.js';
import { phenomenon } from '../inquiry/phenomena.js';
import { changedKnobs } from '../inquiry/law.js';
import { titleOf, sceneOf, lawText, outcomeText, noteText, knobText, valueText } from '../inquiry/say.js';
import { page, observe, propose, missing } from '../life/notebook.js';
import { patience, clock } from '../life/game-state.js';
import { show, showStudy } from '../life/skills.js';
import { Commands } from './commands.js';
import { Exam } from './exam.js';
import { hasCoats, paleShare, noDna, dnaOf, isKnown, meeting, pairKey, relativeOf, DNA } from '../life/kinship.js';
import { differences } from '../inquiry/evolution.js';
import { meetWild } from '../life/species.js';
import { has, use, BAIT_GIVES } from '../life/bag.js';
import { bagRows } from '../services/bag.js';
import { sequence } from '../services/genetics.js';
import { isKin, KIN_TRUST } from '../life/friend.js';
import { owns } from '../life/workshop.js';
import { SUBJECT_COLOURS } from '../inquiry/subjects.js';
import { msg, name } from '../text/message.js';

class Meeting {
  constructor(game, sp) {
    Object.assign(this, { game, sp, opaque: true, t: 0, left: patience(game.state), full: patience(game.state), individual: game.dice.int(1, 1e9), lastGiven: null, hop: 0, night: clock(game.state).night, pale: hasCoats(sp) ? game.dice.chance(paleShare(sp)) : null, guest: null, examined: false, swabbed: false });
    this.study(sp.phenomena.find((id) => game.state.journal[sp.id]?.studies[id]?.status !== 'published') ?? sp.phenomena[0]);
  }
  study(id) { this.ph = phenomenon(id); this.page = page(this.game.state, this.sp, this.ph); this.lastGiven = null; }
  update() {}
  // What is known so far, for reading below the screen.
  notes() { const { ph, page: p } = this; return [msg('meet.notes', { study: titleOf(ph), n: p.notes.length }), ...(p.idea ? [lawText(ph, p.idea)] : []), ...p.notes.slice(-4).reverse().map((n) => noteText(ph, n))]; }
  draw(brush) {
    this.t += 0.016;
    const { sp, ph, page: p } = this, shift = brush.panel ? 74 : 0, x = 160 - shift, blink = this.t % 3.4 > 3.28;
    this.hop = Math.max(0, this.hop - 0.045);
    brush.picture((g) => {
      drawBackdrop(g, sp.habitat, this.night, this.t, shift);
      const jump = Math.round(Math.sin(this.hop * Math.PI) * 9), breath = !brush.calm && Math.sin(this.t * 2.4) > 0 ? 1 : 0, body = creatureLarge(sp, blink, this.pale), y = 22 - jump;
      shadow(g, x + 34, 86, 25 - jump, 5);
      // it breathes: the upper half rises by one pixel
      g.drawImage(body, 0, 34, 68, 34, x, y + 34, 68, 34); g.drawImage(body, 0, 0, 68, 34 + breath, x, y - breath, 68, 34 + breath);
      if (this.guest) { const gx = Math.round((shift ? 12 : 78) + Math.sin(this.t * 1.5) * 3); shadow(g, gx + 17, 86, 13, 3.5); g.save(); g.translate(gx + 34, 53); g.scale(-1, 1); g.drawImage(creature(this.guest), 0, 0); g.restore(); }
    });
    const title = name(sp.name), size = shift ? 9 : 7, w = Math.min(90, brush.width(title, size) + 10);
    brush.plate(x + 34 - w / 2, 2, w, size + 5); brush.text(title, x + 34, 4, { size, align: 'center', fit: 86, colour: GOLD });
    brush.rect(x - 9, 87, 86, 10, INK); brush.rect(x - 8, 88, 84, 8, SUBJECT_COLOURS[sp.subject]); brush.text(msg(`subject.${sp.subject}`), x + 34, 89, { size: 6, align: 'center', colour: '#ffffff', fit: 80 });
    const by = shift ? 108 : 88; brush.plate(2, by - 1, shift ? 190 : 146, shift ? 12 : 10); brush.bar(5, by + 2, 60, this.left / this.full, '#f0a838'); brush.text(msg('meet.patience'), 69, by + (shift ? 1 : 1), { size: shift ? 8 : 6, fit: shift ? 118 : 76, colour: PAPER });
    if (shift || this.guest) return; // the notes are in the panel
    brush.box(2, 2, 148, 84);
    brush.text(msg('meet.notes', { study: titleOf(ph), n: p.notes.length }), 8, 7, { size: 7, fit: 136 });
    let y = 17;
    const idea = p.idea ? brush.lines(lawText(ph, p.idea), 136, 6) : [], floor = 83 - idea.length * 7 - (idea.length ? 3 : 0);
    for (const n of [...p.notes].reverse()) {
      const lines = brush.lines(noteText(ph, n), 136, 5.5);
      if (y + lines.length * 7 > floor) break;
      for (const l of lines) { brush.line(l, 8, y, { colour: n === p.notes.at(-1) ? undefined : MUTED, mark: false }); y += 7; }
    }
    idea.forEach((l, i) => brush.line(l, 8, floor + 3 + i * 7, { colour: p.status === 'open' ? '#2458a8' : GOOD, mark: false }));
  }
}

export async function encounter(game, sp) {
  const { state } = game, entry = (game.state.journal[sp.id] ??= { met: 0, studies: {} });
  const m = new Meeting(game, sp), first = entry.met++ === 0;
  game.brush.veil = 1; game.sound.music('meeting'); game.sound.play('meet');
  const over = game.play(m);
  await game.say(msg(first ? 'meet.first' : 'meet.again', { sp: name(sp.name) }));
  if (first) await game.say(msg('meet.subject', { subject: msg(`subject.${sp.subject}`) }));
  if (isKin(state, sp)) { m.left += KIN_TRUST; m.full += KIN_TRUST; await game.say(msg('friend.kin')); }
  if (owns(state, 'camera') && m.page.status !== 'published') await lookAt(game, m, game.dice.pick(unseen(m)), true, true);
  await company(game, m);
  let at = 0;
  while (m.left > 0) {
    const can = ['observe', 'examine', 'experiment', 'swab', 'idea', ...(sp.phenomena.length > 1 ? ['switch'] : []), 'bag', 'leave'];
    const words = { n: state.bag.swab ?? 0, study: titleOf(m.ph) }, options = can.map((id) => ({ value: id === 'leave' ? null : id, label: msg(`do.${id}`, words), help: msg(`do.${id}.help`, words), faded: (id === 'swab' && (m.swabbed || !has(state, 'swab') || noDna(sp))) || (id === 'examine' && m.examined) }));
    const act = await game.play(new Commands(options, { start: at, aside: m.notes() }));
    at = Math.max(0, options.findIndex((o) => o.value === act));
    if (act === null) break;
    if (act === 'observe') await lookAt(game, m, game.dice.pick(unseen(m)), true);
    if (act === 'experiment') { const given = await game.play(new Bench(m)); if (given) await lookAt(game, m, given, false); }
    if (act === 'idea') await think(game, m);
    if (act === 'examine') await examine(game, m);
    if (act === 'swab') await swab(game, m);
    if (act === 'bag') await openBag(game, m);
    if (act === 'switch') { const id = await game.choose(sp.phenomena.map((p) => ({ value: p, label: msg('meet.study', { study: titleOf(phenomenon(p)), status: msg(`status.${entry.studies[p]?.status ?? 'open'}`) }) })), { y: 98, height: 62 }); if (id) m.study(id); }
  }
  if (m.left <= 0) await game.say(msg('meet.gone', { sp: name(sp.name) }));
  if (m.page.idea && m.page.status === 'open') await game.say(msg(`missing.${missing(m.page)[0]}`));
  game.brush.veil = 0.7;
  m.leave(); await over;
  if (owns(state, 'reader') && state.tubes.length) await sequence(game);
  game.save();
}

const unseen = ({ ph, page: p }) => { const fresh = ph.cases.filter((c) => !p.notes.some((n) => Object.keys(c).every((k) => n.given[k] === c[k]))); return fresh.length ? fresh : ph.cases; };

async function lookAt(game, m, given, byChance, free = false) {
  const { sp, ph, page: p } = m, { state } = game;
  if (!free) m.left--;
  m.hop = 1;
  const standing = p.idea ? p.rivals : p.notes.length ? ph.rivals(sp.laws[ph.id], p.notes, game.dice) : null;
  if (!byChance) {
    if (m.lastGiven && Object.keys(given).length > 1) show(state, 'oneKnob', changedKnobs(m.lastGiven, given).length === 1);
    if (standing?.length > 1) show(state, p.idea ? 'riskyTest' : 'decidingTest', ph.deciding(standing).some((c) => Object.keys(c).every((k) => c[k] === given[k])));
  }
  m.lastGiven = given;
  const before = new Set(p.confirmed), was = p.status;
  const { seen, verdict } = observe(sp, ph, p, given, m.individual);
  await game.say([sceneOf(ph), msg('meet.seen', { given: noteText(ph, { given, seen }) })]);
  if (verdict === 'refuted') { m.refuted = true; await game.say(msg('verdict.refuted')); } else if (verdict !== 'noted') {
    if (before.size && !before.has(m.individual)) show(state, 'replicated', true);
    await game.say(msg(was !== 'ready' && p.status === 'ready' ? 'verdict.ready' : `verdict.${verdict}`));
  }
}

async function think(game, m) {
  const { sp, ph, page: p } = m;
  if (p.status === 'published') return game.say(msg('idea.published', { law: lawText(ph, p.idea) }));
  if (p.notes.length === 0) return game.say(msg('idea.noNotes'));
  const rivals = ph.rivals(sp.laws[ph.id], p.notes, game.dice);
  if (p.idea && ph.explains(p.idea, p.notes) && !rivals.some((r) => ph.agree(r, p.idea))) rivals.push(p.idea);
  const offer = ph.offer(rivals, p.notes, game.dice);
  const i = await game.choose(offer.map((r, k) => ({ value: k, label: lawText(ph, r) })), { title: msg('idea.which'), body: p.notes.slice(-5).map((n) => noteText(ph, n)), y: 0, height: HEIGHT, size: 7.5 });
  if (i === null) return undefined;
  const idea = offer[i], against = p.notes.find((n) => ph.predict(idea, n.given) !== n.seen);
  showStudy(game.state, 'ideaFits', !against, ph);
  if (against) return game.say([msg('idea.against', { note: noteText(ph, against) }), msg('idea.againstWhy', { seen: outcomeText(ph, ph.predict(idea, against.given)) })]);
  if (p.idea && ph.agree(p.idea, idea)) return undefined;
  show(game.state, 'ideaTimed', p.notes.length >= 3);
  if (m.refuted) { show(game.state, 'revised', true); m.refuted = false; }
  propose(p, idea, rivals);
  return game.say(msg(rivals.length > 1 ? 'idea.taken' : 'idea.alone'));
}

// A look at its body. You ask people instead.
async function examine(game, m) {
  const { sp } = m, { state } = game;
  if (sp.person) return game.say(msg('exam.person'));
  if (m.examined) return game.say(msg('exam.again'));
  m.examined = true; m.left--;
  if (m.pale !== null) { const c = (state.coats[sp.id] ??= { pale: 0, dark: 0 }); c[m.pale ? 'pale' : 'dark']++; }
  return game.play(new Exam(game, sp, m.pale));
}
async function swab(game, m) {
  const { sp } = m, { state } = game, why = noDna(sp);
  if (why) return game.say(msg(`swab.${why}`));
  if (m.swabbed) return game.say(msg('swab.again'));
  if (!use(state, 'swab')) return game.say(msg('swab.none'));
  m.swabbed = true; m.left--; m.hop = 0.6;
  state.tubes.push(sp.id);
  return game.say(msg(sp.plant ? 'swab.leaf' : 'swab.taken'));
}
async function openBag(game, m) {
  const { sp, ph, page: p } = m, { state } = game;
  const item = await game.choose([...bagRows(state, ['bait', 'lens']), { value: null, label: msg('ui.back') }], { title: msg('bag.title', { money: state.money }), body: [msg('item.bait.what'), msg('item.lens.what')], y: 82, height: 78, size: 7.5 });
  if (!item) return undefined;
  if (!has(state, item)) return game.say(msg('bag.empty'));
  if (item === 'bait') { show(state, 'toolUse', m.left <= m.full - BAIT_GIVES); use(state, 'bait'); m.left = Math.min(m.full + BAIT_GIVES, m.left + BAIT_GIVES); m.hop = 1; return game.say(msg('bag.bait')); }
  // the lens finds a case that some idea still standing gets wrong
  const standing = p.idea ? p.rivals : ph.rivals(sp.laws[ph.id], p.notes, game.dice), telling = ph.deciding(standing);
  show(state, 'toolUse', telling.length > 0);
  if (!telling.length) return game.say(msg('bag.lensIdle'));
  use(state, 'lens');
  await game.say(msg('bag.lens'));
  return lookAt(game, m, game.dice.pick(telling), true, true);
}
// Now and then another species comes near: a relative from afar, or a neighbour.
const COMPANY = 0.28;
async function company(game, m) {
  const { sp } = m, { state, dice } = game;
  if (sp.guild || !dice.chance(COMPANY)) return;
  const guest = dice.chance(0.5) ? relativeOf(sp, dice) : meetWild(state.seed, game.world.geography, state.x, state.y, sp.habitat, dice);
  if (guest.id === sp.id) return;
  const kin = guest.family === sp.family && guest.subject === sp.subject, how = meeting(sp, guest), words = { a: name(sp.name), b: name(guest.name) };
  m.guest = guest; m.hop = 1;
  await game.say(msg(guest.plant ? (kin ? 'pair.kinGrows' : 'pair.grows') : kin ? 'pair.kin' : 'pair.comes', { sp: name(guest.name) }));
  // Whoever has read both genomes has what it takes to foresee it.
  if (kin && isKnown(state, sp.id) && isKnown(state, guest.id) && !state.pairs[pairKey(sp, guest)]) {
    const guess = await game.choose(['mix', 'apart'].map((value) => ({ value, label: msg(`pair.ask.${value}`) })), { title: msg('pair.ask'), body: [msg('pair.letters', { n: differences(dnaOf(sp), dnaOf(guest)), all: DNA })], cancel: false });
    show(state, 'young', guess === how);
    await game.say(msg(guess === how ? 'pair.right' : 'pair.wrong'));
  }
  await game.say(msg(`pair.${how}`, words));
  state.pairs[pairKey(sp, guest)] = how === 'hunted' ? 'hunts' : how;
  m.guest = null;
}

// The experiment bench: set each knob, then run it.
class Bench {
  constructor(m) { this.m = m; this.knobs = Object.entries(m.ph.knobs); this.given = { ...(m.lastGiven ?? m.ph.cases[0]) }; this.at = 0; }
  turn(i, d) { const [knob, values] = this.knobs[i], n = values.length; this.given[knob] = values[(values.indexOf(this.given[knob]) + d + n) % n]; }
  update(_, input) {
    if (input.pressed('up')) this.at = (this.at + this.knobs.length - 1) % this.knobs.length;
    if (input.pressed('down')) this.at = (this.at + 1) % this.knobs.length;
    if (input.pressed('left')) this.turn(this.at, -1);
    if (input.pressed('right')) this.turn(this.at, 1);
    if (input.pressed('a')) this.leave({ ...this.given });
    if (input.pressed('b')) this.leave(null);
  }
  // What the notes, or the idea, say about the case being set.
  get hint() {
    const { ph, page: p } = this.m, known = p.notes.find((n) => Object.keys(n.given).every((k) => n.given[k] === this.given[k]));
    return { known, words: known ? msg('bench.known', { seen: outcomeText(ph, known.seen) }) : p.idea ? msg('bench.predict', { seen: outcomeText(ph, ph.predict(p.idea, this.given)) }) : msg('bench.new') };
  }
  sheet() {
    return {
      title: titleOf(this.m.ph), knobs: this.knobs.map(([knob], i) => ({ label: knobText(this.m.ph, knob), value: valueText2(this.given[knob]), turn: (d) => this.turn(i, d) })),
      body: [this.hint.words, ...this.m.notes().slice(1)], actions: [{ label: msg('bench.try'), press: 'a', main: true }, { label: msg('ui.back'), press: 'b' }],
    };
  }
  draw(brush) {
    if (brush.panel) return;
    const { ph } = this.m, { known, words } = this.hint;
    brush.box(0, 98, WIDTH, 62);
    this.knobs.forEach(([knob], i) => {
      const y = 104 + i * 12;
      if (i === this.at) { brush.cursor(7, y); brush.text(name('◀'), 122, y + 1, { size: 6 }); brush.text(name('▶'), 224, y + 1, { size: 6 }); }
      brush.text(knobText(ph, knob), 14, y, { fit: 104 }); brush.text(valueText2(this.given[knob]), 176, y, { align: 'center', fit: 84 });
    });
    brush.text(words, 8, 141, { size: 6.5, colour: known ? BAD : GOOD, fit: 224 });
    brush.text(msg('bench.keys'), 8, 150, { size: 6, colour: MUTED, fit: 224 });
  }
}
const valueText2 = (v) => (typeof v === 'number' ? name(v) : valueText(v));
