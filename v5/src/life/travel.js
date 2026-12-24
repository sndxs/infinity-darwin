// TRAVEL: trains between the towns of a continent, ferries to other lands.
export const LINES = 7, FERRIES = 4;
const far = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const fareOf = (kind, from, to) => (kind === 'train' ? 3 + Math.round(far(from, to) / 30) : 14 + Math.round(far(from, to) / 60));

export const trains = (world, town) => world.sitesNear(town.x, town.y, 6).filter((s) => s.kind === 'town' && s.key !== town.key && s.continent === town.continent).slice(0, LINES).map((site) => ({ site, fare: fareOf('train', town, site) }));
// One harbour town in each land around.
export function ferries(world, town) {
  const { i, j } = town.continent, out = [];
  for (let b = j - 1; b <= j + 1; b++) for (let a = i - 1; a <= i + 1; a++) {
    if (a === i && b === j) continue;
    const land = world.geography.continent(a, b), site = world.sitesNear(land.x, land.y, 3).find((s) => s.kind === 'town' && s.continent === land);
    if (site) out.push({ site, fare: fareOf('ferry', town, site) });
  }
  return out.sort((x, y) => x.fare - y.fare).slice(0, FERRIES);
}
// The clock runs on, and the farms keep their rhythm.
export function ride(state, { site, fare }) {
  const hours = Math.min(150, Math.round(far(state, site) / 8));
  state.money -= fare; state.steps += hours;
  for (const f of state.farms) f.since += hours;
  Object.assign(state, { x: site.x, y: site.y, facing: 'down' });
}
