// WHAT THE MODEL BELIEVES about you, and why. Four pages: the skills, the
// strands of evolution, what to do next, and the evidence itself.
import { WIDTH, HEIGHT, MUTED, INK, GOOD, BAD } from '../view/brush.js';
import { SKILLS, LEVELS, level, title, sureOf, bestSkill, nextSkill } from '../life/skills.js';
import { STRANDS } from '../inquiry/evolution.js';
import { msg, name } from '../text/message.js';

const PAGES = ['skills', 'evolution', 'coach', 'log'];
const levelOf = (state, s) => msg(`level.${LEVELS[level(state, s)]}`);

class Profile {
  constructor(game) { Object.assign(this, { state: game.state, opaque: true, page: 0 }); }
  turn(d) { this.page = (this.page + d + PAGES.length) % PAGES.length; }
  update(_, input) {
    if (input.pressed('right') || input.pressed('down') || input.pressed('a')) this.turn(1);
    if (input.pressed('left') || input.pressed('up')) this.turn(-1);
    if (input.pressed('b')) this.leave();
  }
  tap() { this.turn(1); }
  strandLine(s) { const r = this.state.strands[s]; return r ? msg('stats.strand', { strand: msg(`strand.${s}`), good: r.good, n: r.n }) : msg('case.setting', { knob: msg(`strand.${s}`), value: msg('stats.none') }); }
  get coach() {
    const { state } = this, best = bestSkill(state), next = nextSkill(state), strand = [...STRANDS].sort((a, b) => (state.strands[a]?.n ?? 0) - (state.strands[b]?.n ?? 0))[0];
    return [
      best ? msg('stats.best', { skill: msg(`skill.${best}`), level: levelOf(state, best) }) : msg('stats.start'),
      msg('stats.work', { skill: msg(`skill.${next}`) }), msg('stats.toTry', { how: msg(`tip.${next}`) }),
      msg('stats.work', { skill: msg(`strand.${strand}`) }), msg('stats.toTry', { how: msg(`strand.${strand}.how`) }),
      msg('stats.title', { title: msg(`title.${LEVELS[title(state)]}`) }),
    ];
  }
  entry(e) { return msg('stats.entry', { day: e.day, what: msg(`log.${e.kind}`) }); }
  sheet() {
    const { state } = this, id = PAGES[this.page];
    const body = { skills: () => [...SKILLS.map((s) => msg('skills.row', { skill: msg(`skill.${s}`), level: levelOf(state, s), n: state.skills[s]?.n ?? 0 })), msg('skills.note')], evolution: () => STRANDS.map((s) => this.strandLine(s)), coach: () => this.coach, log: () => (state.log.length ? state.log.slice(0, 20).map((e) => this.entry(e)) : [msg('stats.none')]) }[id]();
    return { title: msg(`stats.${id}`), body, actions: [{ label: msg('stats.next'), press: 'right', main: true }, { label: msg('ui.back'), press: 'b' }] };
  }
  draw(brush) {
    const { state } = this, id = PAGES[this.page];
    brush.box(0, 0, WIDTH, HEIGHT);
    PAGES.forEach((p, i) => { brush.rect(8 + i * 57, 5, 54, 11, i === this.page ? '#6a4a8c' : '#d8ccb0'); brush.text(msg(`stats.${p}`), 35 + i * 57, 7.5, { size: 6, align: 'center', fit: 50, colour: i === this.page ? '#ffffff' : MUTED }); });
    if (id === 'skills') {
      SKILLS.forEach((s, i) => {
        const y = 23 + i * 15, at = level(state, s);
        brush.text(msg(`skill.${s}`), 8, y, { size: 7, fit: 96 });
        for (let k = 0; k < LEVELS.length; k++) { const x = 108 + k * 14, sure = k ? sureOf(state, s, k) : 1; brush.rect(x, y - 1, 13, 9, INK); brush.rect(x + 1, y, 11, 7, '#e8dcc0'); brush.rect(x + 1, y, 11 * sure, 7, k <= at ? '#5aa860' : '#c8a8dc'); }
        brush.text(levelOf(state, s), 182, y, { size: 6.5, fit: 50, colour: MUTED });
      });
      brush.paragraph(msg('stats.how'), 8, 130, 224, { size: 6.5, gap: 1.5, colour: MUTED });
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
    brush.text(msg('stats.keys', { i: this.page + 1, n: PAGES.length }), 8, HEIGHT - 11, { size: 6, colour: MUTED, fit: 224 });
  }
}
export const profile = (game) => game.play(new Profile(game));
