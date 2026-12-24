// THE FIELD STATION: peer review.
import { species } from '../life/species.js';
import { readyClaims, review, isComplete } from '../life/notebook.js';
import { keepable } from '../life/farming.js';
import { showStudy } from '../life/skills.js';
import { lawText, noteText, whyOf, titleOf } from '../inquiry/say.js';
import { sequence } from './genetics.js';
import { grants } from './grants.js';
import { msg, name } from '../text/message.js';

export async function station(game) {
  const read = await sequence(game);
  const { state } = game, claims = readyClaims(state, (id) => species(state.seed, id));
  if (!claims.length && read) return undefined;
  if (!claims.length) { await game.say([msg('station.welcome'), msg('station.how'), msg('dna.idle')]); return grants(game); }
  await game.say(msg('station.claims', { n: claims.length }));
  for (const { sp, ph, study } of claims) {
    const law = lawText(ph, study.idea);
    await game.say(msg('station.reads', { sp: name(sp.name), study: titleOf(ph), law }));
    const verdict = review(sp, ph, study);
    showStudy(state, 'ideaTrue', verdict.accepted, ph);
    if (!verdict.accepted) { await game.say([msg('station.rejected', { note: noteText(ph, verdict) }), msg('station.again')]); continue; }
    const pay = 25 + 10 * Math.min(6, sp.generation);
    state.money += pay;
    await game.say([msg('station.accepted', { pay }), whyOf(ph)]);
    if (isComplete(state, sp)) await game.say(msg(`keep.${keepable(sp)}`, { sp: name(sp.name) }));
  }
  game.save();
  return undefined;
}
