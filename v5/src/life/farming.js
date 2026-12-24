// FARMS AND RESERVES are real places. When you know a species completely you
// can keep it: the nearest empty pen or garden on this continent becomes its
// home. Wild-only species go to the nearest park, where the ranger looks after them.
import { hash } from '../kernel/random.js';
import { species, residents, plantsOf } from './species.js';
import { isComplete } from './notebook.js';

export const FARM_PRICE = 40, HARVEST_EVERY = 90, VET_PRICE = 15, SICK_ODDS = 0.06;
// Who has young is up to you. Choosing the most productive ones works because
// their young take after them; but it uses up the variety that protects a herd.
export const VARIETY = 10, BREEDS = ['all', 'best'];
export const sickOdds = (farm, clean = false) => (SICK_ODDS + (VARIETY - (farm.variety ?? VARIETY)) * 0.02) * (clean ? 0.5 : 1);
export const yieldOf = (farm) => (farm.purpose === 'farm' ? 2 + Math.floor((farm.gain ?? 0) / 2) : 1);
function breed(farm) {
  const variety = farm.variety ?? VARIETY;
  if (farm.breed !== 'best') { farm.variety = Math.min(VARIETY, variety + 1); return; }
  if (variety > 2) farm.gain = Math.min(6, (farm.gain ?? 0) + 1); // nothing left to choose from, nothing gained
  farm.variety = Math.max(1, variety - 1);
}
export const LIMIT = { farm: 4, reserve: 3 };

export function keepable(sp) {
  if (sp.person) return 'never';
  if (sp.guild && sp.look !== 'flower' && sp.look !== 'insect') return 'studio'; // digital life, fossils, germs: they stay with their guild
  if (sp.plant || sp.look === 'insect') return 'farm';
  return hash(sp.seed, sp.family, sp.generation, 616) % 3 ? 'farm' : 'reserve';
}

const kept = (state, sp) => state.farms.find((f) => f.species === sp.id);
const taken = (state, site, plot) => state.farms.some((f) => f.site === site.key && f.plot === plot.id && plot.id !== 'reserve');

// The nearest place with room for this species, or null.
export function findHome(state, world, sp) {
  const here = world.geography.locate(state.x, state.y).continent, purpose = keepable(sp);
  for (const site of world.sitesNear(state.x, state.y, 7)) {
    if (site.continent !== here || site.kind !== (purpose === 'reserve' ? 'park' : 'farm')) continue;
    const plot = site.plots.find((p) => !p.occupied && !taken(state, site, p) && (p.kind === 'any' || (p.kind === 'plant') === sp.plant));
    if (plot) return { site, plot };
  }
  return null;
}

// Tries to settle a species. Returns { refused: reason } or { site, plot, purpose }.
export function settle(state, world, sp) {
  const purpose = keepable(sp);
  if (purpose === 'never' || purpose === 'studio') return { refused: purpose };
  if (!isComplete(state, sp)) return { refused: 'unknown' };
  if (kept(state, sp)) return { refused: 'already' };
  if (state.farms.filter((f) => f.purpose === purpose).length >= LIMIT[purpose]) return { refused: 'full' };
  if (purpose === 'farm' && state.money < FARM_PRICE) return { refused: 'money' };
  const home = findHome(state, world, sp);
  if (!home) return { refused: 'noRoom' };
  if (purpose === 'farm') state.money -= FARM_PRICE;
  state.farms.push({ species: sp.id, purpose, breed: 'all', gain: 0, variety: VARIETY, site: home.site.key, plot: home.plot.id, since: state.steps, sick: false });
  return { ...home, purpose };
}
export const release = (state, farm) => { state.farms = state.farms.filter((f) => f !== farm); };

// One step of time. Returns what happened, for a banner: [{ farm, event }].
export function growFarms(state, chance = Math.random) {
  return state.farms.flatMap((farm) => {
    const age = state.steps - farm.since;
    if (age <= 0 || age % HARVEST_EVERY) return [];
    if (farm.sick && farm.resting) { farm.sick = farm.resting = false; return [{ farm, event: 'rested' }]; }
    if (farm.sick) return [{ farm, event: 'sick' }];
    if (farm.purpose === 'farm' && chance() < sickOdds(farm, state.gadgets?.includes('feeder'))) { farm.sick = true; return [{ farm, event: 'fellSick' }]; }
    state.produce[farm.species] = (state.produce[farm.species] ?? 0) + yieldOf(farm);
    if (farm.purpose === 'farm') breed(farm);
    return [{ farm, event: 'harvest' }];
  });
}

// Who is in a plot right now: your species, the farmer's own, or nobody.
export function tenant(state, world, site, plot) {
  const yours = state.farms.filter((f) => f.site === site.key && f.plot === plot.id);
  if (yours.length) return { yours: true, farms: yours, all: yours.map((f) => species(state.seed, f.species)) };
  if (!plot.occupied) return null;
  const local = plot.kind === 'plant' ? plantsOf : (seed, geo, x, y) => residents(seed, geo, x, y, 'grass');
  return { yours: false, farms: [], all: [local(state.seed, world.geography, site.x, site.y)[hash(state.seed, site.rx, site.ry) % 4]] };
}
