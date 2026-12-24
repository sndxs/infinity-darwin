// THE PATH OF A SKILL: its five steps, where you stand, what makes it grow,
// and what the game looks at. Nothing about how you are judged is hidden.
import { WIDTH, HEIGHT, MUTED, INK, GOOD } from '../view/brush.js';
import { LEVELS, CRAFTS, level, sureOf, seenBy } from '../life/skills.js';
import { GUILDS } from '../inquiry/subjects.js';
import { questionOn, poseQuestion } from '../services/library.js';
import { bearing } from '../world/geography.js';
import { msg, name } from '../text/message.js';

export const isCraft = (skill) => CRAFTS.includes(skill);
export const howTo = (skill) => (isCraft(skill) ? msg('tip.guild', { guild: msg(`guild.${skill}`) }) : msg(`tip.${skill}`));
const wayTo = (from, to) => { const { steps, way } = bearing(from, to); return msg('way.plain', { steps, way: msg(`way.${way}`) }); };
// A skill nobody has seen you use yet is an invitation.
export const levelText = (state, s) => msg(state.skills[s]?.n ? `level.${LEVELS[level(state, s)]}` : 'stats.unseen');
// Where the nearest guild of a kind is, from where you stand.
export function guildPlace(game, guild) {
  const town = game.world.sitesNear(game.state.x, game.state.y, 6).find((s) => s.guild === guild);
  return town ? msg('stats.guildNear', { guild: msg(`guild.${guild}`), town: name(town.name), way: wayTo(game.state, town) }) : msg('stats.guildFar', { guild: msg(`guild.${guild}`) });
}
const together = (list) => list.reduce((a, b) => msg('path.and', { a, b }));

class Path {
  constructor(game, skill) { Object.assign(this, { game, skill, opaque: true }); }
  update(_, input) { if (input.pressed('a')) this.leave('more'); if (input.pressed('b')) this.leave(null); }
  tap() { this.leave('more'); }
  get title() { return msg('path.title', { skill: msg(`skill.${this.skill}`) }); }
  get foot() { return [msg('path.teach', { how: howTo(this.skill) }), msg('path.seen', { list: together(seenBy(this.skill).map((k) => msg(`log.${k}`))) })]; }
  step(i) { return msg(i === level(this.game.state, this.skill) ? 'path.stepHere' : 'path.step', { level: msg(`level.${LEVELS[i]}`), what: msg(`step.${this.skill}.${i}`) }); }
  sheet() { return { title: this.title, body: [msg(`what.${this.skill}`), ...LEVELS.map((_, i) => this.step(i)), ...this.foot], actions: [{ label: msg('path.more'), press: 'a', main: true }, { label: msg('ui.back'), press: 'b' }] }; }
  draw(brush) {
    const { skill, game: { state } } = this, at = level(state, skill);
    brush.box(0, 0, WIDTH, HEIGHT);
    brush.text(this.title, 8, 6, { size: 8.5, fit: 224 });
    let y = brush.paragraph(msg(`what.${skill}`), 8, 17, 224, { size: 6.5, gap: 1.5, colour: MUTED }) + 2;
    LEVELS.forEach((l, i) => {
      const lines = brush.lines(msg(`step.${skill}.${i}`), 150, 6.5), h = Math.max(1, lines.length) * 7.5 + 2.5, sure = i ? sureOf(state, skill, i) : 1;
      if (i === at) brush.rect(5, y - 2, WIDTH - 10, h, '#ffe4a0');
      brush.rect(8, y - 0.5, 8, 7, INK); brush.rect(9, y + 0.5, 6, 5, '#e8dcc0'); brush.rect(9, y + 0.5, 6 * sure, 5, i <= at ? '#5aa860' : '#c8a8dc');
      brush.text(msg(`level.${l}`), 19, y, { size: 6.5, fit: 56, colour: i === at ? GOOD : INK });
      lines.forEach((line, k) => brush.line(line, 79, y + k * 7.5, { mark: false }));
      y += h;
    });
    y += 1; brush.rect(6, y - 2, WIDTH - 12, 0.6, '#d8c8a8');
    let size = 6.5;
    while (size > 5 && this.foot.reduce((n, m) => n + brush.lines(m, 224, size).length, 0) * (size + 1) > HEIGHT - 14 - y) size -= 0.5;
    this.foot.forEach((m, i) => { y = brush.paragraph(m, 8, y, 224, { size, gap: 1, colour: i ? MUTED : INK }) + 0.5; });
    brush.text(msg('path.keys'), 8, HEIGHT - 11, { size: 6, colour: MUTED, fit: 224 });
  }
}
export async function skillPath(game, skill) {
  while (await game.play(new Path(game, skill))) {
    const craft = isCraft(skill), act = await game.choose([{ value: 'lesson', label: msg('path.lesson') }, { value: 'practice', label: msg('path.practice') }, ...(craft ? [{ value: 'guild', label: msg('path.guild') }] : []), { value: null, label: msg('ui.back') }], { title: msg(`skill.${skill}`) });
    if (act === 'lesson') await game.say(craft ? [msg(`concept.${GUILDS[skill].subject}`), msg(`concept.${GUILDS[skill].subject}.why`)] : [1, 2].map((i) => msg(`lesson.${skill}.${i}`)));
    if (act === 'practice') { await poseQuestion(game, questionOn(game.dice, skill)); game.save(); }
    if (act === 'guild') await game.say(guildPlace(game, skill));
  }
}
