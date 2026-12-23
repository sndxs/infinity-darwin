// THE MARKET buys what your farms give.
import { species } from '../life/species.js';
import { msg, name } from '../text/message.js';

const PRICE = 6;
export async function market(game) {
  const { state } = game;
  await game.say(msg('market.welcome'));
  for (;;) {
    const goods = Object.entries(state.produce).filter(([, n]) => n > 0).map(([id, n]) => ({ sp: species(state.seed, id), id, n, price: PRICE + 2 * species(state.seed, id).generation }));
    if (!goods.length) return game.say(msg('market.nothing'));
    const g = await game.choose(goods.map((value) => ({ value, label: msg('market.row', { item: msg(value.sp.plant ? 'produce.plant' : 'produce.animal', { sp: name(value.sp.name) }), n: value.n, total: value.n * value.price }) })), { title: msg('market.sell', { money: state.money }) });
    if (!g) return undefined;
    state.money += g.n * g.price; state.produce[g.id] = 0;
    await game.say(msg('market.sold', { total: g.n * g.price }));
  }
}
