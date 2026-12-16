// Your library: journal issues with papers by other (fictional) researchers.
// You can read a paper and copy its data into your own notes, then test
// whether its conclusion really holds.
import { getIssue, litState, citeOf } from '../gen/literature.js';
import { speciesById } from '../species.js';
import { behaviourFor, behaviourRecord } from '../behaviours.js';
import { evidence, once } from '../ecd/model.js';
import { audio } from '../audio.js';
import { INK, MUTED } from '../ui.js';

const GREEN = '#2e8a4a', RED = '#c83a3a', BLUE = '#3a6ec8';

export class LibraryScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    this.level = 'issues'; // issues -> papers -> paper
    this.cursor = 0;
    this.issue = null;
    this.paper = null;
    this.scroll = 0;
  }

  get L() { return litState(this.game.state); }

  items() {
    const st = this.game.state;
    if (this.level === 'issues') return [...this.L.owned].sort((a, b) => b - a).map((v) => getIssue(st.seed, v));
    if (this.level === 'papers') return this.issue.papers;
    return [];
  }

  update() {
    const inp = this.game.input;
    if (this.level === 'paper') {
      if (inp.pressed('up')) this.scroll = Math.max(0, this.scroll - 1);
      if (inp.pressed('down')) this.scroll++;
      if (inp.pressed('a')) this.importData();
      if (inp.pressed('b')) { this.level = 'papers'; this.scroll = 0; }
      return;
    }
    const list = this.items();
    if (inp.pressed('up')) this.cursor = (this.cursor + list.length - 1) % list.length;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % list.length;
    if (inp.pressed('a') && list.length) {
      if (this.level === 'issues') { this.issue = list[this.cursor]; this.level = 'papers'; this.cursor = 0; }
      else { this.open(list[this.cursor]); }
      audio.sfx('blip');
    }
    if (inp.pressed('b')) {
      if (this.level === 'papers') { this.level = 'issues'; this.cursor = 0; } else this.game.pop();
    }
  }

  open(p) {
    const st = this.game.state;
    this.paper = p;
    this.level = 'paper';
    this.scroll = 0;
    if (!this.L.read[p.id]) {
      this.L.read[p.id] = 1;
      if (once(st, `read:${p.id}`)) evidence(st, 'lit_read', true, citeOf(p));
    }
  }

  importData() {
    const st = this.game.state, p = this.paper;
    if (this.L.imported[p.id]) { this.game.say('You already copied this data into your notes.'); return; }
    const sp = speciesById(st.seed, p.sp);
    const entry = st.journal[sp.id] || (st.journal[sp.id] = { seen: 0, documented: false, inds: 0, fromLit: true });
    const rec = behaviourRecord(entry, p.key);
    for (const o of p.data) rec.obs.push({ i: JSON.parse(JSON.stringify(o.i)), o: o.o, src: p.id });
    while (rec.obs.length > 40) rec.obs.shift();
    this.L.imported[p.id] = 1;
    audio.sfx('item');
    this.game.say([`You copy ${p.data.length} observations from ${citeOf(p)} into your ${sp.name} notes.`,
      'Their data are real, but check their conclusion yourself: you still need your own confirmations.']);
  }

  drawUI(ui) {
    const st = this.game.state;
    ui.box(0, 0, 176, 144);
    if (this.level === 'paper') return this.drawPaper(ui);
    const list = this.items();
    ui.text(this.level === 'issues' ? 'LIBRARY' : `${this.issue.journal.toUpperCase()}`, 6, 5, { size: this.level === 'issues' ? 8 : 5, color: this.level === 'issues' ? INK : BLUE });
    if (this.level === 'papers') ui.text(`Volume ${this.issue.vol}`, 6, 12, { size: 5, color: MUTED });
    const top = 22;
    list.slice(0, 7).forEach((it, i) => {
      const y = top + i * 15;
      if (i === this.cursor) ui.cursor(4, y);
      if (this.level === 'issues') {
        const unread = it.papers.filter((p) => !this.L.read[p.id]).length;
        ui.text(`Vol ${it.vol}  ${it.journal}`.slice(0, 34), 12, y, { size: 5 });
        ui.text(unread ? `${unread} unread` : 'read', 12, y + 7, { size: 4, color: unread ? BLUE : MUTED });
      } else {
        const sp = speciesById(st.seed, it.sp);
        const v = this.L.verdict[it.id];
        ui.text(it.title.slice(0, 34), 12, y, { size: 5, color: this.L.read[it.id] ? INK : BLUE });
        ui.text(`${it.authors.join(', ')}  n=${it.n}`.slice(0, 40), 12, y + 7, { size: 4, color: MUTED });
        if (v) ui.text(v === 'refuted' ? 'REFUTED' : 'REPLICATED', 170, y, { size: 4, align: 'right', color: v === 'refuted' ? RED : GREEN });
        void sp;
      }
    });
    if (!list.length) ui.text('No journals yet.', 12, top, { size: 6, color: MUTED });
    ui.text('A: open   B: back', 6, 136, { size: 5, color: MUTED });
  }

  drawPaper(ui) {
    const st = this.game.state, p = this.paper;
    const sp = speciesById(st.seed, p.sp);
    const B = behaviourFor(sp, p.key);
    const rows = [];
    const W = (t, color = INK, size = 5) => ui.wrap(t, 160, size).forEach((l) => rows.push({ t: l, color, size }));
    W(p.title, INK, 6);
    W(`${p.authors.join(', ')}`, MUTED);
    W(`${p.journal}, vol ${p.vol}`, BLUE);
    rows.push({ t: '' });
    W(`We studied ${B.label(sp).toLowerCase()} in ${sp.name} (${sp.sci}, ${sp.disc}, GEN ${sp.tier}) with a sample of n=${p.n} individual${p.n > 1 ? 's' : ''}.`);
    W('Data:', MUTED);
    for (const o of p.data) { const [l, r] = B.obsText(sp, o); rows.push({ t: `  ${l}  ->  ${r}`, color: INK, size: 5 }); }
    W(`Conclusion: "${B.ruleText(sp, p.claim)}"`, INK, 5);
    rows.push({ t: '' });
    const v = this.L.verdict[p.id];
    if (v) W(v === 'refuted' ? 'Your own data contradict this conclusion.' : 'Your published work replicates this conclusion.', v === 'refuted' ? RED : GREEN);
    else W(p.n <= 3 ? 'Note: a small sample. Is the conclusion really supported?' : 'Test it yourself before you rely on it.', MUTED);
    const fit = 16;
    this.scroll = Math.min(this.scroll, Math.max(0, rows.length - fit));
    rows.slice(this.scroll, this.scroll + fit).forEach((r, k) => ui.text(r.t, 8, 6 + k * 7.6, { size: r.size || 5, color: r.color }));
    ui.text(this.L.imported[p.id] ? 'B: back   (data copied)' : 'A: copy data to my notes   B: back', 6, 136, { size: 5, color: MUTED });
  }
}
