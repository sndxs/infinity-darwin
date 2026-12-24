// A CLOSE LOOK at one individual: its parts, its coat, and who it resembles.
import { WIDTH, HEIGHT, GOOD, INK } from '../view/brush.js';
import { creatureLarge } from '../view/creature.js';
import { species } from '../life/species.js';
import { partsOf, sharedParts, hasCoats, noDna } from '../life/kinship.js';
import { msg, name } from '../text/message.js';

const list = (parts) => parts.reduce((a, b) => msg('exam.list', { a, b }));

export class Exam {
  constructor(game, sp, pale) { Object.assign(this, { sp, pale, opaque: true, page: 0, pages: this.#read(game, sp, pale) }); }
  // First what this one is like, then who it is like.
  #read({ state }, sp, pale) {
    const special = ['automaton', 'fossil', 'germ', 'microbe', 'worm', 'deep'].includes(sp.look);
    if (special) return [[msg(`exam.${sp.look}`)]];
    const parts = partsOf(sp), out = [list(parts.map((p) => msg('exam.part', { part: msg(`part.${p}`), n: sp.genome[p] })))];
    if (hasCoats(sp)) out.push(msg(pale ? 'exam.pale' : 'exam.dark'), msg('exam.tally', state.coats[sp.id]), msg('exam.coatWhy', { where: msg(`habitat.${sp.habitat}`) }));
    const like = Object.keys(state.journal).filter((id) => id !== sp.id).map((id) => species(state.seed, id)).filter((o) => o.plant === sp.plant && !o.person && (noDna(o) === null))
      .map((o) => ({ o, n: sharedParts(sp, o).length })).filter(({ n }) => n > 0).sort((a, b) => b.n - a.n).slice(0, 2);
    if (!like.length) return [out, [msg('exam.nobody')]];
    return [out, [...like.map(({ o, n }) => msg('exam.like', { n, all: parts.length, sp: name(o.name) })), msg('exam.looks')]];
  }
  update(_, input) { if (input.pressed('a')) this.next(); if (input.pressed('b')) this.leave(); }
  next() { if (++this.page >= this.pages.length) { this.page = 0; this.leave(); } }
  tap() { this.next(); }
  sheet() { return { title: msg('exam.title'), body: this.pages.flat(), actions: [{ label: msg('ui.next'), press: 'b', main: true }] }; }
  draw(brush) {
    brush.box(0, 0, WIDTH, HEIGHT);
    const zoom = brush.panel ? 140 : 102, x = brush.panel ? (WIDTH - zoom) / 2 : 7, y = brush.panel ? 10 : 24;
    brush.rect(x, y, zoom, zoom, INK); brush.rect(x + 1, y + 1, zoom - 2, zoom - 2, '#cfe6dc'); // measuring paper behind it
    for (let i = 10; i < zoom - 2; i += 10) { brush.rect(x + i, y + 1, 0.5, zoom - 2, '#a8ccc0'); brush.rect(x + 1, y + i, zoom - 2, 0.5, '#a8ccc0'); }
    brush.out.imageSmoothingEnabled = false;
    brush.out.drawImage(creatureLarge(this.sp, false, this.pale), x * brush.scale, y * brush.scale, zoom * brush.scale, zoom * brush.scale);
    if (brush.panel) return;
    brush.text(msg('exam.title'), 8, 8, { size: 9 }); brush.text(name(this.sp.name), WIDTH - 10, 9, { size: 8, align: 'right', fit: 120 });
    let at = 25;
    this.pages[this.page].forEach((w, i) => { at = brush.paragraph(w, 115, at, 117, { size: 7.5, gap: 2, colour: i ? INK : GOOD }) + 5; });
    brush.cursor(WIDTH - 13, HEIGHT - 13);
  }
}
