// Choosing who walks with you.
import { friends, friendOf } from '../life/friend.js';
import { msg, name } from '../text/message.js';

export async function friendMenu(game) {
  const { state } = game, all = friends(state);
  if (!all.length) return game.say(msg('friend.none'));
  const act = await game.choose([...all.map((sp) => ({ value: sp.id, label: name(sp.name) })), { value: 'alone', label: msg('friend.alone') }], { title: msg('friend.ask'), start: Math.max(0, all.findIndex((sp) => sp.id === state.friend)) });
  if (!act) return undefined;
  state.friend = act === 'alone' ? null : act;
  if (!state.friend) return undefined;
  game.sound.play('meet');
  return game.say(msg('friend.comes', { sp: name(friendOf(state).name) }));
}
export const greet = (game, sp) => game.say(msg(`friend.${game.dice.int(0, 2)}`, { sp: name(sp.name) }));
