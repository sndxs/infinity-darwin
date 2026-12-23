// THE HOTEL: the only place to sleep, one in every town.
import { HOTEL_PRICE, sleep, clock } from '../life/game-state.js';
import { msg, name } from '../text/message.js';

export async function hotel(game, site) {
  const { state } = game;
  await game.say(msg('hotel.welcome', { town: name(site.name) }));
  if (state.money < HOTEL_PRICE) return game.say([msg('hotel.short', { price: HOTEL_PRICE, money: state.money }), msg('hotel.advice')]);
  if (!await game.agree(msg('hotel.offer', { price: HOTEL_PRICE, money: state.money }))) return game.say(msg('hotel.later'));
  state.money -= HOTEL_PRICE;
  sleep(state);
  game.save();
  return game.say(msg('hotel.morning', { day: clock(state).day }));
}
