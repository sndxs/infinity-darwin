// The SKILLS & TESTS computer (in every town LIBRARY): the assessment menu, your skills profile (student
// model), coach feedback, the evidence log, and the diagnostic test.
import { T as tr } from '../i18n.js';
import { CONSTRUCTS, CONSTRUCT, LEVELS, OBSERVABLES, summary, buildFeedback, ensureEcd, evidence, logEvent, logLine } from '../ecd/model.js';
import { buildTest } from '../ecd/items.js';
import { ChoiceScene } from './dialog.js';
import { saveGame } from '../save.js';
import { audio } from '../audio.js';
import { INK, MUTED } from '../ui.js';
import { ReaderScene } from './reader.js';
import { ASSESSMENT_ARGUMENT } from '../validity.js';
import { playerName } from '../avatar.js';
import { speak, hush } from '../prefs.js';

const LEVEL_COLORS = ['#d04040', '#e0a030', '#2a6dc6', '#2e9a46', '#1f7a7a', '#7a48b8', '#b0308a', '#1d2b26'];
const GREEN = '#00805a', RED = '#bb4900', BLUE = '#2a6dc6'; // colour-blind safe (cycle 56)

export function openAssessment(game) {
  const st = game.state;
  const e = ensureEcd(st);
  const first = !e.flags.metAssessor;
  e.flags.metAssessor = 1;
  const menu = () => game.push(new ChoiceScene(game, {
    x: 76, y: 4, w: 96, size: 7, lineH: 12,
    options: ['MY PROFILE', 'TAKE A TEST', 'HOW IT WORKS', 'IS IT VALID?', 'EXPORT MY DATA', 'LOG OFF'],
    onSelect: (i) => {
      if (i === 0) game.push(new ProfileScene(game));
      else if (i === 1) game.push(new TestScene(game));
      else if (i === 3) game.push(new ReaderScene(game, ASSESSMENT_ARGUMENT, menu));
      else if (i === 4) { exportData(st); game.say(['Your evidence log was saved as a file (JSON).', 'Teachers can use it to see how your inquiry skills grow. It never leaves your device unless you share it.'], menu); }
      else if (i === 2) {
        game.say([
          'Everything you do in the field leaves evidence: how you design tests, when you propose ideas, how you react when you are wrong.',
          'We score each action against nine skills, from Novice to Expert, and update our belief about you with every new piece of evidence.',
          'Recent evidence counts more, so you can always improve. The test here gives extra evidence quickly.',
          'Your PROFILE shows our current estimate, the evidence behind it, and advice on how to become a better scientist.',
        ], menu);
      }
    },
  }));
  if (first) {
    game.say([
      'The screen lights up: SKILLS & TESTS. This computer keeps track of how you do science.',
      'It shows your skills profile, built from your field activity, or gives you a short test. For lessons, see the teacher by the chalkboard; for books, the shelves.',
    ], menu);
  } else menu();
}

// For teachers and researchers: download the evidence and estimates as JSON.
export function exportData(st) {
  const data = {
    game: 'Infinity Darwin', exported: new Date().toISOString(), player: playerName(st), seed: st.seed, steps: st.steps,
    estimates: Object.fromEntries(CONSTRUCTS.map((c) => [c.id, summary(st, c.id)])), ecd: st.ecd, papers: st.papers || 0, published: st.published, quests: st.quests?.done?.length || 0,
  };
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `infinity-darwin-${playerName(st).replace(/\W+/g, '_')}-${Date.now()}.json`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------------------------------------------------------------- profile

const PAGES = ['SKILLS', 'COACH', 'LOG'];

export class ProfileScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    this.page = 0;
    this.cursor = 0;
    this.detail = null;
    this.scroll = 0;
    logEvent(game.state, 'Checked the skills profile');
  }

  update() {
    const inp = this.game.input;
    if (this.detail) {
      if (inp.pressed('b') || inp.pressed('a')) { this.detail = null; this.scroll = 0; }
      else this.scrollInput(inp);
      return;
    }
    if (inp.pressed('b') || inp.pressed('start')) { this.game.pop(); return; }
    if (inp.pressed('left')) { this.page = (this.page + PAGES.length - 1) % PAGES.length; this.scroll = 0; }
    if (inp.pressed('right')) { this.page = (this.page + 1) % PAGES.length; this.scroll = 0; }
    if (this.page === 0) {
      if (inp.pressed('up')) this.cursor = (this.cursor + CONSTRUCTS.length - 1) % CONSTRUCTS.length;
      if (inp.pressed('down')) this.cursor = (this.cursor + 1) % CONSTRUCTS.length;
      if (inp.pressed('a')) { this.detail = CONSTRUCTS[this.cursor].id; this.scroll = 0; }
    } else this.scrollInput(inp);
  }

  scrollInput(inp) {
    if (inp.pressed('up')) this.scroll = Math.max(0, this.scroll - 1);
    if (inp.pressed('down')) this.scroll = Math.min(Math.max(0, (this.maxScroll || 0)), this.scroll + 1);
  }

  draw(g) { g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, 176, 144); }

  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    if (this.detail) return this.drawDetail(ui, this.detail);
    PAGES.forEach((p, i) => ui.text(p, 30 + i * 58, 5, { size: 6, align: 'center', color: i === this.page ? INK : MUTED }));
    ui.rect(8 + this.page * 58, 13, 44, 1, INK);
    if (this.page === 0) this.drawSkills(ui);
    else if (this.page === 1) this.drawLines(ui, this.coachLines(ui));
    else this.drawLines(ui, this.logLines(ui));
    ui.text(this.page === 0 ? '< > page  A: details  B: back' : '< > page  up/down: scroll  B: back', 88, 136, { size: 5, align: 'center', color: MUTED });
  }

  drawSkills(ui) {
    const st = this.game.state;
    CONSTRUCTS.forEach((c, i) => {
      const y = CONSTRUCTS.length > 8 ? 17 + i * 11.5 : 18 + i * 13;
      const s = summary(st, c.id);
      ui.text(c.short, 12, y, { size: 6 });
      ui.text(s.label, 12, y + 6.5, { size: 4.5, color: s.n < 3 ? MUTED : LEVEL_COLORS[s.level] });
      // posterior over levels as a stacked bar
      let x = 86;
      s.p.forEach((p, l) => { const w = Math.round(p * 70); if (w > 0) ui.rect(x, y + 1, w, 6, LEVEL_COLORS[l]); x += w; });
      ui.rect(86, y + 7.5, 70, 0.5, MUTED);
      ui.text(`${s.n} ev.  r ${s.rating.toFixed(1)}`, 168, y + 8, { size: 4, align: 'right', color: MUTED });
      if (i === this.cursor) ui.cursor(4, y);
    });
    'NDPERDLF'.split('').forEach((ch, l) => ui.text(ch, 86 + l * 9, 124, { size: 4, color: LEVEL_COLORS[l] }));
  }

  // Wrapped, scrollable lines: [{ t, color, size }]
  drawLines(ui, lines, y0 = 18, h = 114) {
    const rows = Math.floor(h / 7);
    this.maxScroll = Math.max(0, lines.length - rows);
    lines.slice(this.scroll, this.scroll + rows).forEach((l, k) => ui.text(l.t, 8 + (l.indent || 0), y0 + k * 7, { size: l.size || 5, color: l.color || INK }));
    if (this.maxScroll > 0) {
      const barH = Math.max(6, (rows / lines.length) * h);
      ui.rect(170, y0 + (this.scroll / this.maxScroll) * (h - barH), 2, barH, MUTED);
    }
  }

  wrapInto(ui, out, text, opts = {}) {
    ui.wrap(text, 156 - (opts.indent || 0), opts.size || 5).forEach((t) => out.push({ t, ...opts }));
  }

  coachLines(ui, focus = null) {
    const fb = buildFeedback(this.game.state, focus);
    const out = [];
    const W = (t, o) => this.wrapInto(ui, out, t, o);
    out.push({ t: 'STRENGTHS', color: GREEN, size: 6 });
    if (fb.strengths.length) fb.strengths.forEach((s) => W(`+ ${s}`, { indent: 2 }));
    else W('Not enough consistent evidence yet.', { color: MUTED, indent: 2 });
    out.push({ t: '' });
    out.push({ t: 'HOW TO IMPROVE', color: RED, size: 6 });
    if (fb.improve.length) fb.improve.forEach((s) => { W(`- ${s}`, { indent: 2 }); out.push({ t: '' }); });
    else W('No clear weak spots in the evidence so far. Keep going!', { color: MUTED, indent: 2 });
    if (fb.unknown.length) {
      out.push({ t: '' });
      out.push({ t: 'WE NEED MORE EVIDENCE ABOUT', color: BLUE, size: 6 });
      fb.unknown.forEach((c) => W(`${c.name}: ${c.how} Or take the test here.`, { indent: 2 }));
    }
    out.push({ t: '' });
    out.push({ t: 'NEXT STEP', color: BLUE, size: 6 });
    W(fb.next, { indent: 2 });
    return out;
  }

  logLines(ui) {
    const e = ensureEcd(this.game.state);
    const out = [];
    out.push({ t: `Evidence log: ${e.log.length} entries (newest first)`, color: MUTED });
    for (const entry of e.log.slice().reverse()) {
      const l = logLine(entry);
      this.wrapInto(ui, out, `${String(entry.s).padStart(5)}  ${l.text}`, { color: l.good === undefined ? MUTED : l.good ? GREEN : RED });
    }
    return out;
  }

  drawDetail(ui, cid) {
    const st = this.game.state, c = CONSTRUCT[cid], s = summary(st, cid);
    ui.text(c.name.toUpperCase(), 8, 6, { size: 7 });
    ui.text(s.label, 168, 7, { size: 6, align: 'right', color: s.n < 3 ? MUTED : LEVEL_COLORS[s.level] });
    const out = [];
    this.wrapInto(ui, out, c.desc, { color: MUTED });
    out.push({ t: '' });
    out.push({ t: 'BELIEF ABOUT YOUR LEVEL', color: BLUE, size: 6 });
    s.p.forEach((p, l) => out.push({ t: `${tr(LEVELS[l]).padEnd(11)} ${'#'.repeat(Math.round(p * 20)).padEnd(20, '.')} ${Math.round(p * 100)}%`, color: LEVEL_COLORS[l], indent: 2 }));
    out.push({ t: `based on ${s.n} pieces of evidence`, color: MUTED, indent: 2 });
    this.wrapInto(ui, out, `Open rating: ${s.rating.toFixed(2)}  (Expert ~1.5, Doctor ~3.5, no upper limit)`, { color: MUTED, indent: 2 });
    out.push({ t: '' });
    out.push({ t: 'EVIDENCE', color: BLUE, size: 6 });
    const e = ensureEcd(st);
    const rows = Object.entries(OBSERVABLES).filter(([id, o]) => o.c[cid] && e.stats[id]);
    if (!rows.length) out.push({ t: 'None yet.', color: MUTED, indent: 2 });
    for (const [id, o] of rows) {
      const st2 = e.stats[id];
      const bad = st2.n - st2.g;
      this.wrapInto(ui, out, `${st2.g}/${st2.n}  ${o.good}${bad && o.bad ? `; ${bad}x ${o.bad}` : ''}`, { indent: 2, color: st2.g / st2.n >= 0.6 ? GREEN : RED });
    }
    out.push({ t: '' });
    this.coachLines(ui, cid).forEach((l) => out.push(l));
    this.drawLines(ui, out, 18, 114);
    ui.text('up/down: scroll   B: back', 88, 136, { size: 5, align: 'center', color: MUTED });
  }
}

// ---------------------------------------------------------------- diagnostic test

export class TestScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    this.items = buildTest(game.state.seed);
    this.i = 0;
    this.cursor = 0;
    this.answered = null;
    this.score = 0;
    logEvent(game.state, 'Started a diagnostic test');
  }

  get item() { return this.items[this.i]; }

  // READ ALOUD (cycles 84, 89) for the self-check too (cycle 90): reading the
  // questions aloud is a standard test accommodation, and it helps most the
  // students whose reading would otherwise hide what they know (Buzick &
  // Stone 2014, meta-analysis; Li 2014, meta-analysis of read-aloud).
  voice() {
    const it = this.item, key = this.done ? 'done' : `${this.i}:${this.answered}`;
    if (this.said === key) return;
    this.said = key;
    if (this.done) return speak(`Test complete. ${this.score} of ${this.items.length} correct.`);
    if (this.answered === null) return speak(`Question ${this.i + 1}. ${it.prompt} ${it.options.map((o, k) => `Option ${k + 1}: ${o}.`).join(' ')}`);
    const ok = this.answered === it.answer;
    speak(`${ok ? 'Correct!' : `Not quite. The answer is: ${it.options[it.answer]}.`} ${it.explain}`);
  }

  update() {
    const inp = this.game.input;
    this.voice();
    if (this.done) { if (inp.pressed('a') || inp.pressed('b')) { hush(); this.game.pop(); } return; }
    if (this.answered !== null) {
      if (inp.pressed('a') || inp.pressed('b')) {
        this.answered = null;
        this.cursor = 0;
        if (++this.i >= this.items.length) this.finish();
      }
      return;
    }
    if (inp.pressed('b')) { hush(); this.game.pop(); return; }
    const n = this.item.options.length;
    if (inp.pressed('up')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.pressed('a')) {
      const ok = this.cursor === this.item.answer;
      this.answered = this.cursor;
      if (ok) this.score++;
      audio.sfx(ok ? 'yes' : 'no');
      evidence(this.game.state, `diag_${this.item.construct}`, ok, 'test');
    }
  }

  finish() {
    this.done = true;
    const st = this.game.state;
    logEvent(st, `Diagnostic test: ${this.score}/${this.items.length}`);
    audio.sfx(this.score >= 5 ? 'fanfare' : 'confirm');
    saveGame(st);
  }

  draw(g) { g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, 176, 144); }

  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    if (this.done) {
      ui.text('TEST COMPLETE', 88, 30, { align: 'center' });
      ui.text(`${this.score} / ${this.items.length} correct`, 88, 48, { size: 7, align: 'center', color: this.score >= 5 ? GREEN : INK });
      ui.wrap('Your answers were added as evidence to your skills profile. Talk to the assessor and choose MY PROFILE to see what changed.', 150, 6)
        .forEach((l, k) => ui.text(l, 88, 70 + k * 9, { size: 6, align: 'center' }));
      return;
    }
    const it = this.item;
    ui.text(`QUESTION ${this.i + 1}/${this.items.length}`, 8, 5, { size: 5, color: MUTED });
    ui.text(CONSTRUCT[it.construct].short, 168, 5, { size: 5, align: 'right', color: BLUE });
    let y = 14;
    ui.wrap(it.prompt, 158, 6).forEach((l) => { ui.text(l, 8, y, { size: 6 }); y += 8; });
    y += 3;
    if (this.answered !== null) {
      const ok = this.answered === it.answer;
      ui.text(ok ? 'CORRECT!' : 'NOT QUITE.', 8, y, { size: 7, color: ok ? GREEN : RED });
      y += 11;
      if (!ok) { ui.wrap(`Answer: ${it.options[it.answer]}`, 158, 5).forEach((l) => { ui.text(l, 8, y, { size: 5, color: GREEN }); y += 7; }); }
      ui.wrap(it.explain, 158, 5).forEach((l) => { ui.text(l, 8, y, { size: 5 }); y += 7; });
      ui.text('A: next', 168, 134, { size: 5, align: 'right', color: MUTED });
      return;
    }
    it.options.forEach((o, i) => {
      const lines = ui.wrap(o, 146, 5);
      lines.forEach((l, k) => ui.text(l, 18, y + k * 7, { size: 5 }));
      if (i === this.cursor) ui.cursor(8, y - 1);
      y += lines.length * 7 + 4;
    });
    ui.text('A: answer  B: quit', 168, 134, { size: 5, align: 'right', color: MUTED });
  }
}
