// THE CLINIC visits farms. The illness is found by reasoning from its signs.
import { species } from '../life/species.js';
import { VET_PRICE } from '../life/farming.js';
import { MEDICINES, FAILS, strain, outOfTen, treat, rest } from '../life/germs.js';
import { show } from '../life/skills.js';
import { msg, name } from '../text/message.js';

const SIGNS = { parasites: ['scratching', 'swelling', 'tired'], flu: ['coughing', 'sneezing', 'tired'], wound: ['limping', 'swelling'], blight: ['patches', 'wilting', 'tired'] };
export async function clinic(game) {
  const { state } = game;
  await game.say(msg('clinic.welcome'));
  const farm = state.farms.find((f) => f.sick);
  if (!farm) return game.say(msg('clinic.healthy'));
  const sp = species(state.seed, farm.species), illness = sp.plant ? 'blight' : ['parasites', 'flu', 'wound'][farm.since % 3];
  if (farm.resting) return game.say(msg('germs.rested'));
  if (state.money < VET_PRICE && illness === 'wound') return game.say(msg('clinic.short', { price: VET_PRICE }));
  for (;;) {
    const guess = await game.choose(Object.keys(SIGNS).map((value) => ({ value, label: msg(`illness.${value}`) })), { title: msg('clinic.signs', { sp: name(sp.name) }), body: SIGNS[illness].map((s) => msg(`sign.${s}`)) });
    if (!guess) return undefined;
    if (guess === illness) break;
    await game.say(msg('clinic.no', { sign: msg(`sign.${SIGNS[illness].find((s) => !SIGNS[guess].includes(s))}`) }));
  }
  if (illness !== 'wound') return medicine(game, farm, sp, illness);
  state.money -= VET_PRICE; farm.sick = false;
  game.save();
  return game.say(msg('clinic.cured', { sp: name(sp.name), price: VET_PRICE }));
}

// Germs remember nothing, but each medicine chooses which of them go on.
async function medicine(game, farm, sp, illness) {
  const { state } = game;
  while (farm.sick) {
    const s = strain(state, illness), counts = { a: outOfTen(s.amber), b: outOfTen(s.blue) };
    const pick = await game.choose([...MEDICINES.map((value) => ({ value, faded: state.money < VET_PRICE, label: msg(`germs.${value}`, { price: VET_PRICE }) })), { value: 'rest', label: msg('germs.rest') }], { title: msg('germs.which'), body: [msg('germs.count', counts)] });
    if (!pick) break;
    if (pick !== 'rest' && state.money < VET_PRICE) { await game.say(msg('clinic.short', { price: VET_PRICE })); continue; }
    // Only when a medicine would fail does the choice say anything.
    if (MEDICINES.some((m) => s[m] >= FAILS)) show(state, 'germs', pick === 'rest' || s[pick] < FAILS);
    if (pick === 'rest') { rest(state, illness); farm.resting = true; await game.say(msg('germs.rested')); break; }
    state.money -= VET_PRICE;
    if (treat(state, illness, pick)) { farm.sick = false; await game.say([msg('clinic.cured', { sp: name(sp.name), price: VET_PRICE }), msg('germs.after', { n: outOfTen(s[pick]) })]); } else await game.say(msg('germs.failed'));
  }
  return game.save();
}
