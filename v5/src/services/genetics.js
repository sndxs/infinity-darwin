// THE SEQUENCER of a field station reads the tubes you bring, and each new
// genome asks for its place in your tree.
import { species } from '../life/species.js';
import { DNA, isKnown } from '../life/kinship.js';
import { show } from '../life/skills.js';
import { placeAt } from '../scenes/tree.js';
import { msg, name } from '../text/message.js';

const PAY = 8;
export async function sequence(game) {
  const { state } = game;
  if (!state.tubes.length) return false;
  await game.say(msg('dna.start', { n: state.tubes.length }));
  while (state.tubes.length) {
    const id = state.tubes.shift(), sp = species(state.seed, id), n = (state.samples[id] = (state.samples[id] ?? 0) + 1);
    if (isKnown(state, id)) { show(state, 'replicated', true); await game.say(msg('dna.more', { sp: name(sp.name), n })); continue; }
    state.money += PAY;
    await game.say(msg('dna.read', { sp: name(sp.name), n: DNA, pay: PAY }));
    state.tree.push({ id, kin: -1 });
    const at = state.tree.length - 1;
    if (at < 2) { await placeAt(game, 'life', at, true); await game.say(msg(at ? 'tree.second' : 'tree.first')); } else await placeAt(game, 'life', at, true);
  }
  game.save();
  return true;
}
export const sequencer = async (game) => { if (!await sequence(game)) await game.say(msg('dna.idle')); };

// A tune heard in a town finds its place in the same way.
export async function hearTune(game, site, speaker) {
  const { state } = game;
  if (site.kind !== 'town' || state.tunes.some((t) => t.id === site.key)) return;
  await game.say(msg('tune.hear'), speaker);
  state.tunes.push({ id: site.key, kin: -1 });
  const at = state.tunes.length - 1;
  await placeAt(game, 'tunes', at, true);
  if (at === 0) await game.say(msg('tune.first'));
}
