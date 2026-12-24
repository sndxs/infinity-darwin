// Starting, visiting and ending farms and reserves, and telling where they are.
import { species } from '../life/species.js';
import { isComplete } from '../life/notebook.js';
import { settle, release, FARM_PRICE, LIMIT, VARIETY, yieldOf } from '../life/farming.js';
import { bearing } from '../world/geography.js';
import { msg, name } from '../text/message.js';

// "84 steps to the north-east, near Hazelford": how to get to a site.
export function directions(game, site) {
  const { steps, way } = bearing(game.state, site), town = game.world.sitesNear(site.x, site.y, 3).find((s) => s.kind === 'town' && s.continent === site.continent);
  const words = { steps, way: msg(`way.${way}`) };
  return town ? msg('way.near', { ...words, town: name(town.name) }) : msg('way.plain', words);
}
export const hostOf = (site) => name(site.people[0].name);

export async function farmsMenu(game) {
  const { state, world } = game;
  for (;;) {
    const known = Object.keys(state.journal).map((id) => species(state.seed, id)).filter((sp) => isComplete(state, sp) && !state.farms.some((f) => f.species === sp.id));
    const act = await game.choose([
      ...state.farms.map((farm) => ({ value: { farm }, label: msg(farm.sick ? 'farms.sickRow' : `farms.${farm.purpose}Row`, { sp: name(species(state.seed, farm.species).name) }) })),
      ...known.map((sp) => ({ value: { sp }, label: msg('farms.keep', { sp: name(sp.name) }) })), { value: null, label: msg('ui.back') },
    ], { title: msg('farms.title'), body: state.farms.length || known.length ? [] : [msg('farms.none')] });
    if (!act) return undefined;
    if (act.sp) await start(game, act.sp);
    if (act.farm) {
      const site = world.siteByKey(act.farm.site);
      await game.say(msg(act.farm.purpose === 'farm' ? 'farms.where' : 'farms.whereRanger', { who: hostOf(site), way: directions(game, site) }));
      if (act.farm.sick) await game.say(msg('farms.sickHelp'));
      await manage(game, act.farm);
    }
  }
}
// Who has young, or whether it all ends.
async function manage(game, farm) {
  const { state } = game;
  for (;;) {
    const other = farm.breed === 'best' ? 'all' : 'best', isFarm = farm.purpose === 'farm';
    const act = await game.choose([...(isFarm ? [{ value: 'breed', label: msg(`breed.${farm.breed ?? 'all'}`) }] : []), { value: 'end', label: msg('breed.end') }, { value: null, label: msg('ui.back') }], { title: name(species(state.seed, farm.species).name), body: isFarm ? [msg('breed.state', { n: yieldOf(farm), v: farm.variety ?? VARIETY })] : [] });
    if (!act) return;
    if (act === 'breed') { farm.breed = other; await game.say(msg(other === 'best' ? 'breed.toBest' : 'breed.toAll')); continue; }
    if (await game.agree(msg('farms.release', { sp: name(species(state.seed, farm.species).name) }))) { release(state, farm); return; }
  }
}
async function start(game, sp) {
  const words = { sp: name(sp.name), price: FARM_PRICE, limit: LIMIT.farm };
  const result = settle(game.state, game.world, sp);
  if (result.refused) return game.say(msg(`refused.${result.refused}`, words));
  const place = { ...words, who: hostOf(result.site), way: directions(game, result.site) };
  game.save();
  return game.say(result.purpose === 'farm' ? [msg('farms.started', place), msg('farms.go', place)] : [msg('farms.protected', place), msg('farms.ranger', place), msg('farms.pink')]);
}
