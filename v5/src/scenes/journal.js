// THE JOURNAL: every species met, what is known, and how.
import { WIDTH, HEIGHT, MUTED, GOOD, INK } from '../view/brush.js';
import { creature } from '../view/creature.js';
import { species } from '../life/species.js';
import { phenomenon } from '../inquiry/phenomena.js';
import { lawText, titleOf, noteText } from '../inquiry/say.js';
import { SUBJECT_COLOURS } from '../inquiry/subjects.js';
import { msg, name } from '../text/message.js';

class Page {
  constructor(game, sp) { Object.assign(this, { game, sp, opaque: true, at: 0 }); }
  update(_, input) {
    const n = this.sp.phenomena.length;
    if (input.pressed('right') || input.pressed('down')) this.at = (this.at + 1) % n;
    if (input.pressed('left') || input.pressed('up')) this.at = (this.at + n - 1) % n;
    if (input.pressed('a') || input.pressed('b')) this.leave();
  }
  // The same page, for reading below the screen.
  sheet() {
    const { sp } = this, ph = phenomenon(sp.phenomena[this.at]), study = this.game.state.journal[sp.id].studies[ph.id];
    return {
      title: msg('journal.study', { study: titleOf(ph), i: this.at + 1, n: sp.phenomena.length }),
      body: [study?.idea ? lawText(ph, study.idea) : msg('journal.noIdea'), study?.status === 'published' ? msg(`ph.${ph.id}.why`) : msg(`status.${study?.status ?? 'open'}`), ...(study?.notes ?? []).map((n) => noteText(ph, n))],
      actions: [...(sp.phenomena.length > 1 ? [{ label: msg('journal.next'), press: 'right' }] : []), { label: msg('ui.back'), press: 'b' }],
    };
  }
  draw(brush) {
    const { sp } = this, ph = phenomenon(sp.phenomena[this.at]), study = this.game.state.journal[sp.id].studies[ph.id];
    brush.box(0, 0, WIDTH, HEIGHT);
    brush.out.imageSmoothingEnabled = false;
    brush.rect(6, 5, 38, 37, INK); brush.rect(7, 6, 36, 35, '#bfe0d4'); brush.rect(7, 31, 36, 10, '#8cc48c');
    brush.out.drawImage(creature(sp), 8 * brush.scale, 6 * brush.scale, 34 * brush.scale, 34 * brush.scale);
    brush.text(name(sp.name), 48, 8, { size: 10 });
    brush.rect(48, 21, 90, 9, SUBJECT_COLOURS[sp.subject]); brush.text(msg(`subject.${sp.subject}`), 93, 22, { size: 6.5, align: 'center', colour: '#ffffff', fit: 86 });
    brush.text(msg('journal.lives', { where: msg(`habitat.${sp.habitat}`) }), 48, 33, { size: 6.5, colour: MUTED, fit: 184 });
    if (brush.panel) return;
    brush.text(msg('journal.study', { study: titleOf(ph), i: this.at + 1, n: sp.phenomena.length }), 8, 45, { size: 8 });
    let y = brush.paragraph(study?.idea ? lawText(ph, study.idea) : msg('journal.noIdea'), 8, 57, 224, { size: 7, colour: study?.status === 'published' ? GOOD : undefined });
    y = brush.paragraph(study?.status === 'published' ? msg(`ph.${ph.id}.why`) : msg(`status.${study?.status ?? 'open'}`), 8, y + 2, 224, { size: 6.5, colour: MUTED });
    y += 3;
    for (const n of [...(study?.notes ?? [])].reverse()) {
      const lines = brush.lines(noteText(ph, n), 220, 6);
      if (y + lines.length * 8 > HEIGHT - 6) break;
      for (const l of lines) { brush.line(l, 10, y, { mark: false }); y += 8; }
    }
  }
}
export async function journal(game) {
  let at = 0;
  for (;;) {
    const ids = Object.keys(game.state.journal);
    if (!ids.length) return game.say(msg('journal.empty'));
    const all = ids.map((id) => species(game.state.seed, id));
    const pick = await game.choose(all.map((sp, value) => {
      const done = sp.phenomena.filter((p) => game.state.journal[sp.id].studies[p]?.status === 'published').length;
      return { value, label: msg('journal.row', { sp: name(sp.name), subject: msg(`subject.${sp.subject}`), done, all: sp.phenomena.length }) };
    }), { title: msg('journal.title', { n: all.length }), y: 0, height: HEIGHT, start: at });
    if (pick === null) return undefined;
    at = pick;
    await game.play(new Page(game, all[pick]));
  }
}
