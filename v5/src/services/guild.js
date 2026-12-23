// A GUILD: one field of science, its own species, and a question to enter.
import { GUILDS } from '../inquiry/subjects.js';
import { concept } from '../inquiry/questions.js';
import { meetGuild } from '../life/species.js';
import { encounter } from '../scenes/encounter.js';
import { poseQuestion } from './library.js';
import { msg, name } from '../text/message.js';

export async function guildHall(game, site) {
  const { state } = game, { subject } = GUILDS[site.guild], words = { guild: msg(`guild.${site.guild}`), subject: msg(`subject.${subject}`) };
  if (!state.guilds.includes(site.guild)) {
    await game.say([msg('guild.welcome', words), msg('guild.entry')]);
    const good = await poseQuestion(game, concept(game.dice, subject));
    if (good !== true) return game.say(msg('guild.retry'));
    state.guilds.push(site.guild);
    game.save();
    await game.say(msg('guild.joined', words));
  }
  const around = [...new Set(Array.from({ length: 12 }, () => meetGuild(state.seed, site.guild, site.x, site.y, game.dice)))].sort((a, b) => a.family - b.family).slice(0, 4);
  const sp = await game.choose(around.map((value) => ({ value, label: state.journal[value.id] ? name(value.name) : msg('guild.unknown', { sp: name(value.name) }) })), { title: msg('guild.work', { where: msg(`habitat.${GUILDS[site.guild].habitat}`) }) });
  return sp ? encounter(game, sp) : undefined;
}
