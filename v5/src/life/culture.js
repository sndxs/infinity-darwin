// CULTURE evolves too. Every town has a tune. Children learn it, get a note
// wrong and pass it on; and neighbours learn it from each other, which genes
// cannot do. So towns that are close sound alike, and the sea keeps tunes apart.
import { hash } from '../kernel/random.js';
import { nearest, differences } from '../inquiry/evolution.js';

export const NOTES_LONG = 16, NOTES = 5;
// Each note has its own reach: some are shared by a whole coast, some only by
// a few towns.
export function tuneOf(seed, site) {
  const { fauna } = site.continent;
  return Array.from({ length: NOTES_LONG }, (_, i) => {
    const reach = 1 + (i % 5), at = (v, k) => Math.floor((v + (hash(seed, i, k) % 7)) / reach);
    return hash(seed, 77, i, at(site.rx, 1), at(site.ry, 2), i % 4 === 0 ? 0 : fauna) % NOTES;
  });
}
export const tuneItems = (world, tunes) => tunes.map(({ id, kin }) => { const site = world.siteByKey(id); return { id, kin, site, code: tuneOf(world.seed, site) }; });
export const isClosestTune = (items, i, kin) => differences(items[i].code, items[kin].code) === nearest(items[i].code, items.slice(0, i).map((o) => o.code));
