// THE DUEL on the screen: two creatures face each other while two people think.
import { WIDTH, HEIGHT, MUTED, INK, GOOD, BAD, GOLD, PAPER } from '../view/brush.js';
import { creatureLarge } from '../view/creature.js';
import { drawBackdrop } from '../view/backdrop.js';
import { shadow } from '../view/props.js';
import { species } from '../life/species.js';
import { clock } from '../life/game-state.js';
import { unpack } from '../life/exchange.js';
import { ENERGY, ROUNDS, TOPICS, SLIP, STEAL, side, poolOf, ask, strike, tire, outcome, TEN, tenQuestions, packDuel, unpackDuel } from '../services/duel.js';
import { exchange, TREE_KEYS } from './exchange.js';
import { msg, name } from '../text/message.js';

const topicText = (topic, one) => (topic === 'own' ? msg('duel.topic.own', { subject: msg(`subject.${one.sp.subject}`) }) : msg(`duel.topic.${topic}`));

class Arena {
  constructor(game, sides) { Object.assign(this, { game, sides, opaque: true, t: 0, round: 1, turn: 0 }); sides.forEach((s) => { s.hurt = 0; s.leap = 0; s.shown = s.energy; }); }
  update() {}
  draw(brush) {
    this.t += 0.016;
    const { sides, t } = this, low = brush.panel ? 34 : 0;
    brush.picture((g) => {
      drawBackdrop(g, sides[0].sp.habitat, clock(this.game.state).night, t, 0);
      sides.forEach((s, i) => {
        s.hurt = Math.max(0, s.hurt - 0.03); s.leap = Math.max(0, s.leap - 0.04); s.shown += (s.energy - s.shown) * 0.08;
        const x = (i ? 152 : 20) + Math.round(Math.sin(s.hurt * 30) * s.hurt * 5) + (i ? -1 : 1) * Math.round(Math.sin(s.leap * Math.PI) * 26), tired = s.energy <= 0, y = 26 + low + (tired ? 8 : 0), breath = !tired && !brush.calm && Math.sin(t * 2.4 + i) > 0 ? 1 : 0, body = creatureLarge(s.sp, tired || (t + i) % 3.4 > 3.28);
        shadow(g, x + 34, 90 + low, 25, 5); g.save();
        if (i === 0) { g.translate(x + 68, 0); g.scale(-1, 1); } else g.translate(x, 0);
        if (s.hurt > 0.5) g.globalAlpha = 0.55;
        if (tired) g.drawImage(body, 0, 0, 68, 68, -3, y + 6, 74, 62); else { g.drawImage(body, 0, 34, 68, 34, 0, y + 34, 68, 34); g.drawImage(body, 0, 0, 68, 34 + breath, 0, y - breath, 68, 34 + breath); }
        g.restore();
      });
    });
    sides.forEach((s, i) => {
      const x = i ? 130 : 3, on = i === this.turn;
      brush.plate(x, 2, 107, 22); if (on) brush.rect(x, 2, 107, 1.4, '#ffc040');
      brush.text(s.who, x + 4, 5, { size: 7, colour: on ? GOLD : PAPER, fit: 46 }); brush.text(name(s.sp.name), x + 103, 5, { size: 6.5, colour: PAPER, align: 'right', fit: 52 });
      brush.bar(x + 4, 16, 84, s.shown / ENERGY, s.energy > 4 ? '#6cc864' : '#e85a50'); brush.text(msg('duel.energy', { n: s.energy }), x + 103, 14, { size: 7, colour: PAPER, align: 'right' });
    });
    const words = msg('duel.round', { i: this.round, n: ROUNDS }), w = brush.width(words, 6) + 10; brush.plate(120 - w / 2, 26, w, 10); brush.text(words, 120, 28, { size: 6, align: 'center', colour: PAPER });
  }
}

// ---- before it starts: who comes along
const creatures = (seed, tree) => [...new Map((tree.length ? tree.map((t) => species(seed, t.id)) : poolOf(seed).filter((sp) => !sp.plant).slice(0, 6)).map((sp) => [sp.name, sp])).values()].slice(-8);
async function bring(game, who, seed, tree) {
  const sp = await game.choose(creatures(seed, tree).map((value) => ({ value, label: msg('duel.creature', { sp: name(value.name), subject: msg(`subject.${value.subject}`) }) })), { title: msg('duel.champion', { who }) });
  return sp && { ...side(sp, poolOf(seed, tree)), who };
}
async function visitor(game, who) {
  const own = await game.choose([{ value: 'no', label: msg('duel.guest.no') }, { value: 'yes', label: msg('duel.guest.yes') }], { title: msg('duel.guest', { who }) });
  if (!own) return null;
  const other = own === 'yes' ? await exchange(game, { read: unpack, keys: { ...TREE_KEYS, go: 'far.go' } }) : null;
  if (own === 'yes' && !other) return null;
  return bring(game, who, other?.seed ?? game.dice.int(1, 1e9), other?.tree ?? []);
}

// Someone who often knows the answer, but not always.
const IVO = { knows: 0.6, bold: 0.35 };
async function duel(game, sides) {
  const arena = new Arena(game, sides), { dice } = game, over = game.play(arena), hit = (from, to, n) => { from.leap = 1; to.hurt = 1; game.sound.play('hit'); return tire(to, n); };
  game.sound.music('duel');
  const answer = async (one, q, title, options) => {
    if (one.mind) { const known = dice.chance(one.mind.knows), i = known ? q.answer : dice.pick(options.filter((o) => o !== q.answer)); await game.say(msg('duel.says', { who: one.who, answer: q.options[i] })); return i; }
    return game.choose(options.map((value) => ({ value, label: q.options[value] })), { title, body: [q.prompt, ...q.data], y: 0, height: HEIGHT, size: 7.5, cancel: false });
  };
  let end = null;
  for (let round = 1; end === null; round++) {
    arena.round = round;
    for (const i of [0, 1]) {
      const one = sides[i], other = sides[1 - i], topics = [...TOPICS, 'own'];
      arena.turn = i;
      if (one.energy <= 0) continue;
      if (!sides.some((s) => s.mind) && (round > 1 || i)) await game.say(msg('duel.pass', { who: one.who }));
      let topic, bold;
      if (one.mind) { topic = dice.pick(topics); bold = dice.chance(one.mind.bold); await game.say(msg('duel.picks', { who: one.who, topic: topicText(topic, one) })); } else {
        for (bold = null; bold === null;) {
          topic = await game.choose(topics.map((value) => ({ value, label: topicText(value, one) })), { title: msg('duel.turn', { who: one.who }), y: 88, height: 72, size: 7.5 });
          if (!topic) { if (await game.agree(msg('duel.quit'))) { arena.leave(); await over; return; } continue; }
          bold = await game.choose([{ value: false, label: msg('duel.safe') }, { value: true, label: msg('duel.bold') }], { title: msg('duel.dare'), y: 110, height: 50 });
        }
      }
      // questions about the tree draw on what both players have brought
      const q = ask(dice, topic, [...one.pool, ...other.pool].filter((sp) => sp.seed === one.sp.seed), one.sp.subject), all = q.options.map((_, k) => k);
      if (one.mind) await game.say([q.prompt, ...q.data]);
      const first = await answer(one, q, msg('duel.asks', { who: one.who, topic: topicText(topic, one) }), all);
      if (first === q.answer) { const n = hit(one, other, strike(topic, bold)); await game.say([msg('duel.hit', { sp: name(other.sp.name), n }), q.why]); continue; }
      game.sound.play('wrong');
      if (bold) { one.hurt = 1; const n = tire(one, SLIP); await game.say(msg('duel.missBold', { sp: name(one.sp.name), n })); } else await game.say(msg('duel.miss'));
      const second = await answer(other, q, msg('duel.steal', { who: other.who }), all.filter((k) => k !== first));
      if (second === q.answer) { const n = hit(other, one, STEAL); await game.say(msg('duel.hit', { sp: name(one.sp.name), n })); } else await game.say([msg('duel.miss'), msg('duel.answer', { answer: q.options[q.answer] })]);
      await game.say(q.why);
    }
    end = outcome(sides, round);
  }
  arena.turn = end;
  game.sound.play('fanfare');
  await game.say(end === 'even' ? msg('duel.even') : sides[1 - end].energy > 0 ? msg('duel.winsTime', { who: sides[end].who }) : msg('duel.wins', { sp: name(sides[1 - end].sp.name), who: sides[end].who }));
  arena.leave(); await over;
}

// ---- at a distance: the same ten questions for both
class Ten {
  constructor(topics, mine, theirs) { Object.assign(this, { topics, mine, theirs, opaque: true }); }
  update(_, input) { if (input.pressed('a') || input.pressed('b')) this.leave(); }
  tap() { this.leave(); }
  get verdict() { const a = this.mine.filter(Boolean).length, b = this.theirs.filter(Boolean).length; return msg(a > b ? 'far.win' : a < b ? 'far.lose' : 'far.even', { a, b }); }
  sheet() { const mark = (v) => name(v ? '✓' : '✗'); return { title: this.verdict, body: this.topics.map((t, i) => msg('far.row', { i: i + 1, topic: msg(`duel.topic.${t}`), a: mark(this.mine[i]), b: mark(this.theirs[i]) })), actions: [{ label: msg('ui.back'), press: 'b', main: true }] }; }
  draw(brush) {
    brush.box(0, 0, WIDTH, HEIGHT); brush.text(this.verdict, WIDTH / 2, 8, { size: 9, align: 'center', fit: 224 });
    brush.text(msg('far.you'), 34, 22, { size: 7, align: 'center', colour: MUTED, fit: 50 }); brush.text(msg('far.they'), 206, 22, { size: 7, align: 'center', colour: MUTED, fit: 50 });
    this.topics.forEach((t, i) => {
      const y = 33 + i * 11.5; if (i % 2 === 0) brush.rect(6, y - 2, WIDTH - 12, 11.5, '#f0e4c8');
      brush.text(msg(`duel.topic.${t}`), 120, y, { size: 7, align: 'center', fit: 130, colour: INK });
      for (const [side, x] of [[this.mine, 34], [this.theirs, 206]]) brush.text(name(side[i] ? '✓' : '✗'), x, y - 0.5, { size: 8, align: 'center', colour: side[i] ? GOOD : BAD });
    });
  }
}
async function tenOf(game, seed) {
  const right = Array(TEN).fill(false), list = tenQuestions(seed);
  await game.say(msg('far.start'));
  for (const [i, { topic, q }] of list.entries()) {
    const k = await game.choose(q.options.map((label, value) => ({ value, label })), { title: msg('far.count', { i: i + 1, n: TEN, topic: msg(`duel.topic.${topic}`) }), body: [q.prompt, ...q.data], y: 0, height: HEIGHT, size: 7.5, cancel: false });
    right[i] = k === q.answer; game.sound.play(right[i] ? 'right' : 'wrong');
    await game.say([msg(right[i] ? 'practice.right' : 'practice.wrong', { answer: q.options[q.answer] }), q.why]);
  }
  game.state.duels[seed] = right;
  game.save();
  return right;
}
async function send(game, seed, right) {
  await game.say(msg('far.done', { n: right.filter(Boolean).length, all: TEN }));
  await exchange(game, { mine: packDuel(seed, right), keys: { mine: 'far.yours', go: 'far.close' } });
}
async function atDistance(game) {
  const { state } = game, act = await game.choose(['new', 'enter'].map((value) => ({ value, label: msg(`far.${value}`) })), { title: msg('far.ask') });
  if (!act) return undefined;
  if (act === 'new') { const seed = (Date.now() ^ (Math.random() * 2 ** 31)) >>> 0; return send(game, seed, await tenOf(game, seed)); }
  const other = await exchange(game, { read: unpackDuel, keys: { theirs: 'far.theirs', go: 'far.go' } });
  if (!other) return undefined;
  const before = state.duels[other.seed], mine = before ?? await tenOf(game, other.seed);
  if (before && packDuel(other.seed, before) === packDuel(other.seed, other.right) && !await game.agree(msg('far.sameAsk'))) return game.say(msg('far.same'));
  await game.play(new Ten(tenQuestions(other.seed).map((x) => x.topic), mine, other.right));
  return before ? undefined : send(game, other.seed, mine);
}

export async function duelMenu(game) {
  const { state } = game;
  for (let at = 0; ;) {
    const items = ['here', 'far', 'ivo', 'how'], act = await game.choose([...items.map((value) => ({ value, label: msg(`duel.${value}`) })), { value: null, label: msg('ui.back') }], { title: msg('duel.title'), start: at });
    if (!act) return;
    at = items.indexOf(act);
    if (act === 'how') await game.say([1, 2, 3].map((i) => msg(`duel.how.${i}`)));
    if (act === 'far') await atDistance(game);
    if (act !== 'here' && act !== 'ivo') continue;
    const one = await bring(game, act === 'ivo' ? msg('far.you') : msg('duel.p1'), state.seed, state.tree);
    const two = one && (act === 'here' ? await visitor(game, msg('duel.p2')) : { ...side(game.dice.pick(creatures(state.seed, [])), poolOf(state.seed)), who: name('Ivo'), mind: IVO });
    if (two) await duel(game, [one, two]);
    game.sound.music('field');
  }
}
