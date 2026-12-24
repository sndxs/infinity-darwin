// Your bag, and what each thing in it is for.
import { ITEMS } from '../life/bag.js';
import { msg } from '../text/message.js';

const sum = (all) => Object.values(all).reduce((a, b) => a + b, 0);
export const bagRows = (state, items = ITEMS) => items.map((value) => ({ value, faded: !state.bag[value], label: msg('bag.row', { item: msg(`item.${value}`), n: state.bag[value] ?? 0 }) }));
export async function bagMenu(game) {
  const { state } = game;
  for (;;) {
    const body = [...(state.tubes.length ? [msg('bag.tubes', { n: state.tubes.length })] : []), ...(sum(state.produce) ? [msg('bag.goods', { n: sum(state.produce) })] : [])];
    const item = await game.choose([...bagRows(state), { value: null, label: msg('ui.back') }], { title: msg('bag.title', { money: state.money }), body });
    if (!item) return undefined;
    await game.say(msg(`item.${item}.what`));
  }
}
