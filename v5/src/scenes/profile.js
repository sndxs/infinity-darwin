// WHAT THE MODEL BELIEVES about you, and why. Five pages: the skills of every
// scientist, the skills of the guilds, the strands of evolution, what to do
// next, and the evidence itself.
import { WIDTH, HEIGHT, MUTED, INK, GOOD, BAD } from '../view/brush.js';
import { SKILLS, CRAFTS, LEVELS, level, title, sureOf, bestSkill, nextSkill } from '../life/skills.js';
import { GUILDS, SUBJECT_COLOURS } from '../inquiry/subjects.js';
import { STRANDS } from '../inquiry/evolution.js';
import { skillPath, howTo, guildPlace, levelText } from './path.js';
import { msg, name } from '../text/message.js';

const PAGES = ['skills', 'guilds', 'evolution', 'coach', 'log'], LISTS = { skills: SKILLS, guilds: CRAFTS };

class Profile {
  constructor(game, { page = 0, at = 0 } = {}) { Object.assign(this, { game, state: game.state, opaque: true, page, at }); }
  get list() { return LISTS[PAGES[this.page]] ?? null; }
  turn(d) { this.page = (this.page + d + PAGES.length) % PAGES.length; this.at = 0; }
  open(i = this.at) { this.leave({ skill: this.list[i], page: this.page, at: i }); }
  update(_, input) {
    const { list } = this;
    if (input.pressed('right')) this.turn(1);
    if (input.pressed('left')) this.turn(-1);
    if (list && input.pressed('down')) this.at = (this.at + 1) % list.length;
    if (list && input.pressed('up')) this.at = (this.at + list.length - 1) % list.length;
    if (input.pressed('a')) { if (list) this.open(); else this.turn(1); }
    if (input.pressed('b')) this.leave(null);
  }
  tap(x, y) {
    const i = Math.floor((y - 20) / 10.5), p = Math.floor((x - 5) / 46);
    if (y < 18) { if (PAGES[p]) { this.page = p; this.at = 0; } } else if (this.list?.[i]) { if (i === this.at) this.open(); else this.at = i; } else this.turn(1);
  }
  // Belonging to a guild shows as a star.
  label(s) { return this.state.guilds.includes(s) ? msg('stats.member', { skill: msg(`skill.${s}`) }) : msg(`skill.${s}`); }
  row(s) { return msg('skills.row', { skill: this.label(s), level: levelText(this.state, s), n: this.state.skills[s]?.n ?? 0 }); }
  strandLine(s) { const r = this.state.strands[s]; return r ? msg('stats.strand', { strand: msg(`strand.${s}`), good: r.good, n: r.n }) : msg('case.setting', { knob: msg(`strand.${s}`), value: msg('stats.none') }); }
  get coach() {
    const { state } = this, best = bestSkill(state), next = nextSkill(state), strand = [...STRANDS].sort((a, b) => (state.strands[a]?.n ?? 0) - (state.strands[b]?.n ?? 0))[0];
    return [
      best ? msg('stats.best', { skill: msg(`skill.${best}`), level: levelText(state, best) }) : msg('stats.start'),
      msg('stats.work', { skill: msg(`skill.${next}`) }), msg('stats.toTry', { how: msg(`tip.${next}`) }),
      msg('stats.work', { skill: msg(`strand.${strand}`) }), msg('stats.toTry', { how: msg(`strand.${strand}.how`) }),
      msg('stats.title', { title: msg(`title.${LEVELS[title(state)]}`) }),
    ];
  }
  entry(e) { return msg('stats.entry', { day: e.day, what: msg(`log.${e.kind}`) }); }
  sheet() {
    const { state, list } = this, id = PAGES[this.page];
    const body = { skills: () => [msg('skills.note')], guilds: () => [msg('stats.guildNote')], evolution: () => STRANDS.map((s) => this.strandLine(s)), coach: () => this.coach, log: () => (state.log.length ? state.log.slice(0, 20).map((e) => this.entry(e)) : [msg('stats.none')]) }[id]();
    return { title: msg(`stats.${id}`), body, choices: (list ?? []).map((s, i) => ({ label: this.row(s), act: () => this.open(i) })), actions: [{ label: msg('stats.next'), press: 'right', main: true }, { label: msg('ui.back'), press: 'b' }] };
  }
  draw(brush) {
    const { state, list } = this, id = PAGES[this.page], keys = { i: this.page + 1, n: PAGES.length };
    brush.box(0, 0, WIDTH, HEIGHT);
    PAGES.forEach((p, i) => { brush.rect(5 + i * 46, 5, 45, 11, i === this.page ? '#6a4a8c' : '#d8ccb0'); brush.text(msg(`stats.${p}`), 27.5 + i * 46, 7.5, { size: 6, align: 'center', fit: 42, colour: i === this.page ? '#ffffff' : MUTED }); });
    list?.forEach((s, i) => {
      const y = 21 + i * 10.5, at = level(state, s), craft = id === 'guilds';
      if (i === this.at && !brush.panel) brush.rect(5, y - 2, WIDTH - 10, 10.5, '#ffe4a0');
      if (craft) brush.rect(8, y, 3, 7, SUBJECT_COLOURS[GUILDS[s].subject]);
      brush.text(this.label(s), craft ? 13 : 8, y, { size: 7, fit: craft ? 97 : 102 });
      for (let k = 0; k < LEVELS.length; k++) { const x = 113 + k * 13, sure = k ? sureOf(state, s, k) : 1; brush.rect(x, y - 1, 12, 8.5, INK); brush.rect(x + 1, y, 10, 6.5, '#e8dcc0'); brush.rect(x + 1, y, 10 * sure, 6.5, k <= at ? '#5aa860' : '#c8a8dc'); }
      brush.text(levelText(state, s), 181, y, { size: 6.5, fit: 52, colour: MUTED });
    });
    if (list) {
      const s = list[this.at], notes = brush.panel ? [msg('stats.how')] : id === 'guilds' ? [msg(`what.${s}`), guildPlace(this.game, s)] : [msg(`what.${s}`), msg('stats.toTry', { how: howTo(s) })];
      let y = 128; for (const m of notes) y = brush.paragraph(m, 8, y, 226, { size: 6, gap: 1, colour: m === notes[1] ? GOOD : INK });
    }
    if (id === 'evolution') STRANDS.forEach((s, i) => {
      const y = 22 + i * 20, r = state.strands[s];
      brush.text(this.strandLine(s), 8, y, { size: 7.5, fit: 150 });
      brush.rect(162, y, 70, 7, INK); brush.rect(163, y + 1, 68, 5, '#e8dcc0'); if (r) { brush.rect(163, y + 1, 68 * Math.min(1, r.n / 10), 5, '#e0b0a0'); brush.rect(163, y + 1, 68 * Math.min(1, r.n / 10) * (r.good / r.n), 5, '#5aa860'); }
      brush.text(msg(`strand.${s}.how`), 8, y + 9, { size: 6, fit: 224, colour: MUTED });
    });
    if (id === 'coach') { let y = 24; this.coach.forEach((m, i) => { y = brush.paragraph(m, 8, y, 224, { size: 7.5, colour: i % 2 === 0 && i && i < 5 ? GOOD : INK }) + 4; }); }
    if (id === 'log') {
      if (!state.log.length) brush.text(msg('stats.none'), 8, 26);
      state.log.slice(0, 12).forEach((e, i) => { const y = 22 + i * 10; brush.text(name(e.good ? '✓' : '✗'), 9, y, { size: 8, colour: e.good ? GOOD : BAD }); brush.text(this.entry(e), 20, y, { size: 6.5, fit: 120 }); brush.text(msg(`skill.${e.skill}`), 232, y, { size: 6.5, align: 'right', fit: 88, colour: MUTED }); });
    }
    brush.text(msg(list ? 'stats.skillKeys' : 'stats.keys', keys), 8, HEIGHT - 10, { size: 5.5, colour: MUTED, fit: 224 });
  }
}
export async function profile(game) {
  for (let where = {}; ;) {
    const act = await game.play(new Profile(game, where));
    if (!act) return;
    where = act;
    await skillPath(game, act.skill);
  }
}
