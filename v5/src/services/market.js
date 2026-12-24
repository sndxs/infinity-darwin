// THE MARKET buys what your farms give, and sells what you need outside.
import { species } from '../life/species.js';
import { ITEMS, PRICES, gain } from '../life/bag.js';
import { msg, name } from '../text/message.js';

const PRICE = 6;
export async function market(game) {
  await game.say(msg('market.welcome'));
  for (;;) {
    const act = await game.choose([{ value: buy, label: msg('shop.buy') }, { value: sell, label: msg('shop.sell') }, { value: null, label: msg('ui.back') }], { title: msg('shop.what') });
    if (!act) return game.save();
    await act(game);
  }
}
async function buy(game) {
  const { state } = game;
  for (let at = 0; ;) {
    const item = await game.choose([...ITEMS.map((value) => ({ value, faded: PRICES[value] > state.money, label: msg('shop.row', { item: msg(`item.${value}`), price: PRICES[value], n: state.bag[value] ?? 0 }) })), { value: null, label: msg('ui.back') }], { title: msg('shop.title', { money: state.money }), body: ITEMS.map((i) => msg(`item.${i}.what`)), start: at, y: 40, height: 120, size: 7.5 });
    if (!item) return undefined;
    at = ITEMS.indexOf(item);
    if (state.money < PRICES[item]) await game.say(msg('shop.short')); else { state.money -= PRICES[item]; gain(state, item); }
  }
}
async function sell(game) {
  const { state } = game;
  for (;;) {
    const goods = Object.entries(state.produce).filter(([, n]) => n > 0).map(([id, n]) => ({ sp: species(state.seed, id), id, n, price: PRICE + 2 * species(state.seed, id).generation }));
    if (!goods.length) return game.say(msg('market.nothing'));
    const g = await game.choose(goods.map((value) => ({ value, label: msg('market.row', { item: msg(value.sp.plant ? 'produce.plant' : 'produce.animal', { sp: name(value.sp.name) }), n: value.n, total: value.n * value.price }) })), { title: msg('market.sell', { money: state.money }) });
    if (!g) return undefined;
    state.money += g.n * g.price; state.produce[g.id] = 0;
    await game.say(msg('market.sold', { total: g.n * g.price }));
  }
}
