// THE TREE: placing a newcomer by its code, looking at the tree, and setting
// two trees side by side. It draws living things and tunes the same way,
// because both are codes that were copied with changes.
import { WIDTH, HEIGHT, MUTED, INK, PAPER, GOOD } from '../view/brush.js';
import { creatureTiny } from '../view/creature.js';
import { grow, tips, differences } from '../inquiry/evolution.js';
import { SUBJECT_COLOURS } from '../inquiry/subjects.js';
import { itemsOf, candidates, isRight, measure } from '../life/kinship.js';
import { tuneItems, isClosestTune } from '../life/culture.js';
import { species } from '../life/species.js';
import { show } from '../life/skills.js';
import { exchange, TREE_KEYS } from './exchange.js';
import { pack, unpack } from '../life/exchange.js';
import { duelMenu } from './duel.js';
import { msg, name } from '../text/message.js';

const LETTER = ['#d8584c', '#3f9f5a', '#4c80d0', '#e0a830'], NOTE = ['#5a4a9c', '#3f80c8', '#3fa08a', '#e0a030', '#e06a4a'];
const labelOf = (item) => name(item.sp ? item.sp.name : item.site.name);
const colourOf = (item) => (item.sp ? SUBJECT_COLOURS[item.sp.subject] : '#a8647c');
function face(brush, item, x, y, size) {
  if (item.sp) { brush.out.imageSmoothingEnabled = false; brush.out.drawImage(creatureTiny(item.sp), x * brush.scale, y * brush.scale, size * brush.scale, size * brush.scale); return; }
  const s = size / 12; for (const [a, b, w, h] of [[4, 1, 1, 8], [8, 0, 1, 8], [4, 0, 5, 2], [2, 8, 3, 2], [6, 7, 3, 2]]) brush.rect(x + a * s, y + b * s, w * s, h * s, INK);
}
// A code as a strip: colour and height both say which letter it is.
function strip(brush, item, x, y, against = null) {
  const long = item.code.length, w = 192 / long, kinds = item.sp ? LETTER : NOTE;
  brush.rect(x - 1, y - 1, 194, 11, INK);
  item.code.forEach((v, i) => {
    brush.rect(x + i * w, y, w - 0.4, 9, PAPER); brush.rect(x + i * w, y + 7 - v * 1.6, w - 0.4, 2 + v * 1.6, kinds[v]);
    if (against && against[i] !== v) brush.rect(x + i * w + w / 2 - 0.9, y + 11.2, 1.8, 1.8, '#c02c3c');
  });
}

class Placing {
  constructor(newcomer, items, offer, title) { Object.assign(this, { newcomer, items, offer, title, opaque: true, at: 0 }); }
  update(_, input) {
    const n = this.offer.length;
    if (input.pressed('up')) this.at = (this.at + n - 1) % n;
    if (input.pressed('down')) this.at = (this.at + 1) % n;
    if (input.pressed('a')) this.leave(this.offer[this.at]);
  }
  tap(_, y) { const i = Math.floor((y - 58) / 30); if (i >= 0 && i < this.offer.length) this.leave(this.offer[i]); }
  sheet() { return { title: this.title, choices: this.offer.map((i) => ({ label: labelOf(this.items[i]), act: () => this.leave(i) })), body: [msg('place.hint')] }; }
  draw(brush) {
    brush.box(0, 0, WIDTH, HEIGHT);
    if (!brush.panel) brush.text(this.title, 8, 6, { size: 8, fit: 224 });
    const top = brush.panel ? 6 : 18, row = (item, y, against) => { face(brush, item, 6, y - 2, 24); brush.text(labelOf(item), 38, y - 1, { size: 7, fit: 190 }); strip(brush, item, 38, y + 8, against); };
    brush.rect(4, top, WIDTH - 8, 30, '#d8ecdc'); row(this.newcomer, top + 6);
    this.offer.forEach((i, k) => { const y = top + 40 + k * 30; if (k === this.at && !brush.panel) brush.rect(4, y - 3, WIDTH - 8, 28, '#ffe4a0'); row(this.items[i], y + 1, this.newcomer.code); });
    if (!brush.panel) brush.text(msg('place.hint'), 8, 149, { size: 6.5, colour: MUTED, fit: 224 });
  }
}

// Places the last thing of a list, and says how well it fits. `list` is saved.
const KINDS = {
  life: { items: (game) => itemsOf(game.state.seed, game.state.tree), list: 'tree', right: isRight, evidence: 'kinship', title: (item) => msg('place.life', { sp: labelOf(item) }) },
  tunes: { items: (game) => tuneItems(game.world, game.state.tunes), list: 'tunes', right: isClosestTune, evidence: 'tuneKin', title: (item) => msg('place.tunes', { sp: labelOf(item) }) },
};
export async function placeAt(game, kind, index, isNew) {
  const K = KINDS[kind], items = K.items(game), before = items.slice(0, index), it = items[index];
  if (index === 0) return;
  let kin = 0;
  if (index > 1) {
    kin = await game.play(new Placing(it, before, candidates(it.code, before, game.dice), K.title(it)));
    const right = K.right(items, index, kin);
    if (isNew) show(game.state, K.evidence, right); // moving it later is learning, not a test
    game.state[K.list][index].kin = kin;
    await game.say(msg(!right ? 'place.wrong' : kind === 'tunes' ? 'tune.right' : 'place.right'));
  }
  game.state[K.list][index].kin = kin;
}

const ROW = 15, TOP = 18, TIP = 118;
// The lines of a tree. `rowOf` says where a tip stands.
function branches(brush, root, x0, x1, rowOf) {
  const most = Math.max(1, root.height), xOf = (n) => x1 - (n.height / most) * (x1 - x0);
  const walk = (n) => {
    if (!n.kids) return { y: rowOf(n), colour: colourOf(n.item) };
    const [a, b] = n.kids.map(walk), x = xOf(n);
    n.kids.forEach((k, i) => { const { y, colour } = [a, b][i]; brush.rect(x, y - 0.5, xOf(k) - x + 0.5, 1.4, colour); });
    brush.rect(x - 0.5, Math.min(a.y, b.y) - 0.5, 1.4, Math.abs(a.y - b.y) + 1.4, a.colour === b.colour ? a.colour : INK);
    return { y: (a.y + b.y) / 2, colour: a.colour === b.colour ? a.colour : INK };
  };
  const { y } = walk(root); brush.rect(x0 - 4, y - 0.5, 4, 1.4, INK);
}

class Look {
  constructor(game, kind, at = 0) { Object.assign(this, { game, kind, opaque: true, items: KINDS[kind].items(game), at, scroll: 0 }); this.root = grow(this.items); this.tips = tips(this.root); }
  get item() { return this.tips[this.at].item; }
  update(_, input) {
    const n = this.tips.length;
    if (input.pressed('up')) this.at = (this.at + n - 1) % n;
    if (input.pressed('down')) this.at = (this.at + 1) % n;
    if (input.pressed('a') && this.items.indexOf(this.item) > 1) this.leave({ move: this.items.indexOf(this.item), at: this.at });
    if (input.pressed('b')) this.leave(null);
  }
  tap(_, y) { const i = Math.floor((y - TOP + this.scroll) / ROW); if (i >= 0 && i < this.tips.length) this.at = i; }
  drag(_, dy) { this.free = true; this.scroll -= dy; }
  get title() { return msg(this.kind === 'life' ? 'tree.title' : 'tunes.title', { n: this.items.length }); }
  // What is known about the chosen one.
  get facts() {
    const { item, items, game: { state } } = this, i = items.indexOf(item), kin = items[item.kin];
    const out = [i > 0 && kin ? msg(this.kind === 'life' ? 'tree.beside' : 'tunes.beside', { sp: labelOf(kin), n: differences(item.code, kin.code), all: item.code.length }) : msg('tree.root')];
    if (item.sp) for (const [key, how] of Object.entries(state.pairs)) {
      const ids = key.split(' ');
      if (ids.includes(item.id)) out.push(msg(`link.${how}`, { sp: name(species(state.seed, ids.find((x) => x !== item.id)).name) }));
    }
    return out;
  }
  sheet() {
    return { title: labelOf(this.item), body: [this.title, ...this.facts], actions: [{ label: msg('tree.pick'), press: 'down', main: true }, ...(this.items.indexOf(this.item) > 1 ? [{ label: msg('tree.move'), press: 'a' }] : []), { label: msg('ui.back'), press: 'b' }] };
  }
  draw(brush) {
    brush.box(0, 0, WIDTH, HEIGHT);
    const floor = brush.panel ? HEIGHT - 5 : 128, room = floor - TOP, full = this.tips.length * ROW;
    if (this.last !== this.at) { this.last = this.at; this.free = false; }
    if (!this.free) this.scroll = this.at * ROW + ROW / 2 - room / 2;
    this.scroll = Math.max(0, Math.min(this.scroll, full - room));
    const c = brush.out, s = brush.scale, rowOf = (tip) => TOP + this.tips.indexOf(tip) * ROW + ROW / 2 - this.scroll;
    c.save(); c.beginPath(); c.rect(0, TOP * s, WIDTH * s, room * s); c.clip();
    brush.rect(TIP - 2, rowOf(this.tips[this.at]) - ROW / 2, WIDTH - TIP - 2, ROW, '#ffe4a0');
    branches(brush, this.root, 10, TIP, rowOf);
    this.tips.forEach((t) => { const y = rowOf(t); if (y > TOP - ROW && y < floor + ROW) { face(brush, t.item, TIP + 1, y - 8, 16); brush.text(labelOf(t.item), TIP + 20, y - 4, { size: 7.5, fit: 92 }); } });
    c.restore();
    brush.rect(6, TOP - 2, WIDTH - 12, 0.6, '#d8c8a8'); brush.text(this.title, 8, 6, { size: 8, fit: 224 });
    if (brush.panel) return;
    brush.rect(6, floor + 1, WIDTH - 12, 0.6, '#d8c8a8');
    this.facts.slice(0, 2).forEach((f, i) => brush.text(f, 8, floor + 4 + i * 9, { size: 7, fit: 224, colour: i ? MUTED : INK }));
    brush.text(msg('tree.keys'), 8, HEIGHT - 11, { size: 6, colour: MUTED, fit: 224 });
  }
}
export async function lookAtTree(game, kind) {
  if (!game.state[KINDS[kind].list].length) return game.say(msg(kind === 'life' ? 'tree.empty' : 'tunes.empty'));
  for (let at = 0; ;) {
    const act = await game.play(new Look(game, kind, at));
    if (!act) return game.save();
    at = act.at;
    await placeAt(game, kind, act.move, false);
  }
}

// Two trees side by side: what each one knows.
class Versus {
  constructor(mine, theirs, common) { Object.assign(this, { sides: [mine, theirs].map((s) => ({ ...s, root: grow(s.items) })), common, opaque: true }); }
  update(_, input) { if (input.pressed('a') || input.pressed('b')) this.leave(); }
  tap() { this.leave(); }
  get rows() {
    const share = (m) => (m.judged ? Math.round((100 * m.right) / m.judged) : 0), [a, b] = this.sides.map((s) => s.measure);
    return [['species', a.species, b.species], ['families', a.families, b.families], ['lands', a.lands, b.lands], ['right', share(a), share(b)], ['tunes', this.sides[0].tunes, this.sides[1].tunes]].map(([id, x, y]) => ({ what: msg(`versus.${id}`), a: x, b: y }));
  }
  get verdict() {
    const [a, b] = this.sides.map((s) => s.measure), who = (x, y) => (x > y ? 'you' : x < y ? 'they' : 'even'), few = !a.judged || !b.judged;
    return [msg(`versus.wider.${who(a.species, b.species)}`), msg(`versus.truer.${few ? 'few' : who(a.right / a.judged, b.right / b.judged)}`), ...(this.common === null ? [] : [msg('versus.same', { n: this.common })])];
  }
  sheet() { return { title: msg('tree.compare'), body: [...this.verdict, ...this.rows.map((r) => msg('versus.row', r))], actions: [{ label: msg('ui.back'), press: 'b', main: true }] }; }
  draw(brush) {
    brush.box(0, 0, WIDTH, HEIGHT);
    const floor = brush.panel ? 150 : 74;
    this.sides.forEach(({ root }, i) => {
      const x = 8 + i * 116;
      brush.rect(x, 5, 108, 11, i ? '#6a4a8c' : '#2a5d43'); brush.text(msg(i ? 'versus.they' : 'versus.you'), x + 54, 7, { size: 7, align: 'center', colour: '#ffffff', fit: 104 });
      if (!root) return;
      const all = tips(root), step = Math.min(12, (floor - 20) / all.length), rowOf = (t) => 20 + all.indexOf(t) * step + step / 2;
      branches(brush, root, x + 5, x + 88, rowOf);
      if (step >= 6) all.forEach((t) => face(brush, t.item, x + 90, rowOf(t) - step / 2 - 1, Math.min(14, step + 2)));
    });
    if (brush.panel) return;
    this.rows.forEach((r, i) => {
      const y = 78 + i * 10, best = (v, o) => (v > o ? GOOD : INK);
      if (i % 2 === 0) brush.rect(6, y - 1.5, WIDTH - 12, 10, '#f0e4c8');
      brush.text(r.what, 120, y, { size: 7, align: 'center', fit: 120 }); brush.text(name(r.a), 40, y - 0.5, { size: 8, align: 'center', colour: best(r.a, r.b) }); brush.text(name(r.b), 200, y - 0.5, { size: 8, align: 'center', colour: best(r.b, r.a) });
    });
    this.verdict.forEach((v, i) => brush.text(v, 120, 129 + i * 9, { size: 7, align: 'center', fit: 226, colour: MUTED }));
  }
}
const sideOf = (seed, tree, tunes) => { const items = itemsOf(seed, tree); return { items, measure: measure(items), tunes: tunes.length }; };
async function compare(game) {
  const { state } = game;
  if (!state.tree.length) return game.say(msg('tree.empty'));
  await game.say(msg('versus.intro'));
  const other = await exchange(game, { mine: pack(state), read: unpack, keys: TREE_KEYS });
  if (!other) return undefined;
  const common = other.seed === state.seed >>> 0 ? other.tree.filter((t) => state.tree.some((m) => m.id === t.id)).length : null;
  return game.play(new Versus(sideOf(state.seed, state.tree, state.tunes), sideOf(other.seed, other.tree, other.tunes), common));
}

export async function treeMenu(game) {
  for (let at = 0; ;) {
    const items = ['look', 'tunes', 'compare', 'duel', 'how'], act = await game.choose([...items.map((value) => ({ value, label: msg(value === 'duel' ? 'duel.title' : `tree.${value}`) })), { value: null, label: msg('ui.back') }], { title: msg('tree.menu'), start: at });
    if (!act) return undefined;
    at = items.indexOf(act);
    if (act === 'look') await lookAtTree(game, 'life');
    if (act === 'tunes') await lookAtTree(game, 'tunes');
    if (act === 'compare') await compare(game);
    if (act === 'duel') await duelMenu(game);
    if (act === 'how') await game.say([1, 2, 3].map((i) => msg(`tree.how.${i}`)));
  }
}
