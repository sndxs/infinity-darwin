// THE CLINIC visits farms. The illness is found by reasoning from its signs.
import { species } from '../life/species.js';
import { VET_PRICE } from '../life/farming.js';
import { msg, name } from '../text/message.js';

const SIGNS = { parasites: ['scratching', 'swelling', 'tired'], flu: ['coughing', 'sneezing', 'tired'], wound: ['limping', 'swelling'], blight: ['patches', 'wilting', 'tired'] };
export async function clinic(game) {
  const { state } = game;
  await game.say(msg('clinic.welcome'));
  const farm = state.farms.find((f) => f.sick);
  if (!farm) return game.say(msg('clinic.healthy'));
  const sp = species(state.seed, farm.species), illness = sp.plant ? 'blight' : ['parasites', 'flu', 'wound'][farm.since % 3];
  if (state.money < VET_PRICE) return game.say(msg('clinic.short', { price: VET_PRICE }));
  for (;;) {
    const guess = await game.choose(Object.keys(SIGNS).map((value) => ({ value, label: msg(`illness.${value}`) })), { title: msg('clinic.signs', { sp: name(sp.name) }), body: SIGNS[illness].map((s) => msg(`sign.${s}`)) });
    if (!guess) return undefined;
    if (guess === illness) break;
    await game.say(msg('clinic.no', { sign: msg(`sign.${SIGNS[illness].find((s) => !SIGNS[guess].includes(s))}`) }));
  }
  state.money -= VET_PRICE; farm.sick = false;
  game.save();
  return game.say(msg('clinic.cured', { sp: name(sp.name), price: VET_PRICE }));
}
