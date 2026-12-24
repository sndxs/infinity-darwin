// THE WORKSHOP of a field station.
import { GADGETS, owns, papersIn, goodsOf, canBuild, build } from '../life/workshop.js';
import { msg } from '../text/message.js';

export async function workshop(game) {
  const { state } = game, ids = Object.keys(GADGETS);
  for (let at = 0; ;) {
    const id = await game.choose([...ids.map((value) => ({ value, faded: !owns(state, value) && !canBuild(state, value), label: owns(state, value) ? msg('shop.have', { gadget: msg(`gadget.${value}`) }) : msg(`gadget.${value}`) })), { value: null, label: msg('ui.back') }], { title: msg('shop.ask'), start: at });
    if (!id) return;
    at = ids.indexOf(id);
    const g = GADGETS[id];
    await game.say(msg(`gadget.${id}.what`));
    if (owns(state, id)) continue;
    await game.say(msg('shop.cost', { papers: g.papers, subject: msg(`subject.${g.subject}`), goods: g.goods, money: g.money, a: papersIn(state, g.subject), b: goodsOf(state), c: state.money }));
    if (!canBuild(state, id)) { await game.say(msg('shop.cannot')); continue; }
    if (await game.agree(msg('shop.build')) && build(state, id)) { game.sound.play('fanfare'); game.save(); await game.say(msg('shop.done')); }
  }
}
