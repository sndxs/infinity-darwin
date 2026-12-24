// THE STOP in every town: where the train and the ferry leave from.
import { trains, ferries, ride } from '../life/travel.js';
import { Journey } from '../scenes/journey.js';
import { msg, name } from '../text/message.js';

const label = (kind, { site, fare }) => {
  const words = { town: name(site.name), fare };
  if (kind === 'ferry') return msg('ride.land', { ...words, land: name(site.continent.name), climate: msg(`climate.${site.continent.climate.id}`) });
  return site.guild ? msg('ride.townGuild', { ...words, guild: msg(`guild.${site.guild}`) }) : msg('ride.town', words);
};
export async function stop(game, site, speaker) {
  const { state, world, dice } = game;
  await game.say(msg('ride.hello'), speaker);
  const kind = await game.choose(['train', 'ferry'].map((value) => ({ value, label: msg(`ride.${value}`) })), { title: msg('ride.how', { money: state.money }) });
  if (!kind) return undefined;
  const lines = (kind === 'train' ? trains : ferries)(world, site);
  if (!lines.length) return game.say(msg('ride.none'), speaker);
  const line = await game.choose(lines.map((value) => ({ value, faded: value.fare > state.money, label: label(kind, value) })), { title: msg('ride.where', { money: state.money }), size: 7.5 });
  if (!line) return undefined;
  if (state.money < line.fare) return game.say(msg('ride.short', { fare: line.fare }), speaker);
  const scene = new Journey(game, kind), over = game.play(scene);
  game.brush.veil = 1; game.sound.play('whistle');
  await game.say(msg(`ride.${kind}.${dice.int(0, 2)}`));
  ride(state, line);
  scene.leave(); await over;
  game.brush.veil = 1; game.save();
  return undefined;
}
