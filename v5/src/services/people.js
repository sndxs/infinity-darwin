// People you meet outside: townsfolk, farmers and rangers.
import { tenant } from '../life/farming.js';
import { species } from '../life/species.js';
import { directions, hostOf } from './farms.js';
import { hearTune } from './genetics.js';
import { storyTalk } from './story.js';
import { stop } from './travel.js';
import { msg, name } from '../text/message.js';

export async function speakTo(game, site, who) {
  if (await storyTalk(game, site, who)) return undefined;
  const speaker = name(who.name);
  if (who.role === 'townsperson') { await game.say(msg(`folk.${who.line}`), speaker); return hearTune(game, site, speaker); }
  if (who.role === 'driver') return stop(game, site, speaker);
  return who.role === 'farmer' ? farmer(game, site, speaker) : ranger(game, site, speaker);
}
export const neighbour = (game) => game.say(msg(`home.${game.dice.int(0, 3)}`));

async function farmer(game, site, speaker) {
  const homes = site.plots.map((plot) => tenant(game.state, game.world, site, plot)), yours = homes.filter((h) => h?.yours).flatMap((h) => h.farms);
  await game.say(msg(yours.length ? 'farmer.yours' : site.vacant ? 'farmer.vacant' : 'farmer.own'), speaker);
  for (const f of yours) await game.say(msg(f.sick ? 'farmer.sick' : 'farmer.well', { sp: name(species(game.state.seed, f.species).name) }), speaker);
  for (const h of homes) if (h && !h.yours) await game.say(msg('farmer.keeps', { sp: name(h.all[0].name) }), speaker);
  const free = homes.filter((h) => !h).length;
  if (free) await game.say(msg('farmer.free', { n: free }), speaker);
}
async function ranger(game, site, speaker) {
  const home = tenant(game.state, game.world, site, site.plots[0]);
  await game.say(msg('ranger.hello'), speaker);
  if (!home) return game.say(msg('ranger.empty'), speaker);
  for (const sp of home.all) await game.say(msg('ranger.guards', { sp: name(sp.name) }), speaker);
  return undefined;
}

export async function readSign(game, site, x, y) {
  const plot = site?.plots.find((p) => x >= p.x - 1 && x < p.x + p.w && y >= p.y && y < p.y + p.h);
  if (!plot) return undefined;
  const home = tenant(game.state, game.world, site, plot), words = { who: hostOf(site) };
  if (!home) return game.say(msg(`sign.empty.${plot.id}`, words));
  return game.say(home.all.map((sp) => msg(home.yours ? 'sign.yours' : 'sign.kept', { ...words, sp: name(sp.name) })));
}
export { directions };
