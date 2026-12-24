// THE MUSEUM shows the species you know completely.
import { species } from '../life/species.js';
import { isComplete } from '../life/notebook.js';
import { phenomenon } from '../inquiry/phenomena.js';
import { lawText, titleOf } from '../inquiry/say.js';
import { msg, name } from '../text/message.js';

const PAY = 15;
export const collection = (state) => state.museum.map((id) => species(state.seed, id));
export async function curator(game) {
  const { state } = game;
  await game.say(msg('museum.welcome'));
  // people are not exhibits
  for (const id of Object.keys(state.journal)) {
    const sp = species(state.seed, id);
    if (sp.person || state.museum.includes(id) || !isComplete(state, sp)) continue;
    state.museum.push(id); state.money += PAY;
    await game.say(msg('museum.new', { sp: name(sp.name), pay: PAY }));
  }
  game.save();
  return game.say(msg('museum.count', { n: state.museum.length }));
}
export async function look(game, sp) {
  if (!sp) return game.say(msg('museum.empty'));
  const { studies } = game.state.journal[sp.id];
  return game.say([msg('museum.label', { sp: name(sp.name), subject: msg(`subject.${sp.subject}`) }), ...sp.phenomena.map((id) => msg('museum.law', { study: titleOf(phenomenon(id)), law: lawText(phenomenon(id), studies[id].idea) }))]);
}
