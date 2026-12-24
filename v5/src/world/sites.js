// SITES. Each region of the land holds one place people made: a TOWN, a FARM
// or a PARK with its ranger. A site is a plan: buildings, people, plots, and
// the tiles it lays over the terrain.
import { Dice, hash } from '../kernel/random.js';
import { GUILD_IDS } from '../inquiry/subjects.js';

export const REGION = 56;
export const TOWN_SERVICES = ['station', 'library', 'market', 'hotel', 'clinic'];

// Those with most to do inside are the largest.
export const LARGE = ['library', 'station', 'clinic'];
const TOWN_A = ['Amber', 'Birch', 'Cinder', 'Dew', 'Elm', 'Fern', 'Glen', 'Hazel', 'Iris', 'Juniper', 'Kestrel', 'Larch', 'Moss', 'North', 'Oak', 'Pine', 'Quill', 'River', 'Stone', 'Thistle', 'Umber', 'Willow'];
const TOWN_B = ['ford', 'field', 'haven', 'ridge', 'mere', 'wick', 'brook', 'gate', 'moor', 'dale', 'bay', 'hollow'];
const PEOPLE = ['Ama', 'Bodhi', 'Celia', 'Dov', 'Esi', 'Farid', 'Greta', 'Hemi', 'Ilse', 'Jonas', 'Kiri', 'Luca', 'Mele', 'Noor', 'Oren', 'Paz', 'Rui', 'Suri', 'Tala', 'Yuki'];
const HAIR = ['#3a2a1a', '#8a5a2a', '#d8b048', '#b04030', '#303038', '#d0d0d0'], SKIN = ['#f8d0a8', '#e0a878', '#a86a48', '#7a4a30'], SHIRT = ['#d05050', '#5070d0', '#50a050', '#e0a030', '#9050b0', '#40a0a0'];
const look = (dice) => ({ hair: dice.pick(HAIR), skin: dice.pick(SKIN), shirt: dice.pick(SHIRT) });

const WEARS = { farmer: 'straw', ranger: 'ranger', driver: 'cap' };

// Around the first town every kind of place is close at hand.
const START = { '0,0': 'town', '1,0': 'farm', '0,1': 'farm', '-1,0': 'park', '0,-1': 'town', '1,1': 'town' };

// The people of the story never move and never change.
const NILA = { hair: '#d0d0d0', skin: '#a86a48', shirt: '#2fa08a' }, IVO = { hair: '#b04030', skin: '#f8d0a8', shirt: '#e0a030' };
// The first farmers and the first ranger have names that cannot be confused.
const NEIGHBOURS = { '1,0': 0, '0,1': 7, '-1,0': 13 };

export function planSite(geography, rx, ry) {
  const dice = new Dice(geography.seed, rx, ry, 313);
  const x = rx * REGION + 28 + dice.int(-8, 8), y = ry * REGION + 28 + dice.int(-8, 8);
  const { continent, shore } = geography.locate(x, y);
  const site = { key: `${rx},${ry}`, rx, ry, x, y, continent, kind: 'wild', people: [], buildings: [], plots: [], lamps: [] };
  if (shore < 18) return site;
  const roll = dice.next();
  site.kind = START[site.key] ?? (roll < 0.42 ? 'town' : roll < 0.74 ? 'farm' : roll < 0.9 ? 'park' : 'crossroads');
  const spot = (role, dx, dy, extra = {}) => site.people.push({ role, x: x + dx, y: y + dy, name: dice.pick(PEOPLE), look: { ...look(dice), wears: WEARS[role] }, ...extra });
  if (site.kind === 'town') planTown(site, dice, spot, geography.seed);
  if (site.kind === 'farm') planFarm(site, dice, spot);
  if (site.kind === 'park') planPark(site, dice, spot);
  if (site.key in NEIGHBOURS) site.name = site.people[0].name = PEOPLE[(hash(geography.seed, 5) + NEIGHBOURS[site.key]) % PEOPLE.length];
  return site;
}

// Two rows of buildings along a main street; every town has every service.
function planTown(site, dice, spot, seed) {
  const { x, y } = site;
  site.name = dice.pick(TOWN_A) + dice.pick(TOWN_B);
  site.bounds = { x0: x - 14, y0: y - 6, x1: x + 14, y1: y + 8 };
  site.guild = site.key === '0,0' ? 'computing' : hash(seed, site.rx, site.ry, 41) % 10 < 7 ? GUILD_IDS[hash(seed, site.rx, site.ry, 42) % GUILD_IDS.length] : null;
  // the large ones at the ends of the street, the small ones in the middle
  const large = dice.shuffle([...LARGE, site.guild ? 'guild' : 'market']), small = dice.shuffle(['hotel', 'house', 'museum', site.guild ? 'market' : 'house']);
  const build = (kinds, columns, w, door) => [-4, 3].flatMap((dy) => columns.map((dx) => [dx, dy])).map(([dx, dy], i) => ({ kind: kinds[i], x: x + dx, y: y + dy, w, h: 3, door: { x: x + dx + door, y: y + dy + 2 }, tone: dice.int(0, 3) }));
  site.buildings = [...build(large, [-13, 7], 7, 3), ...build(small, [-5, 2], 4, 1)];
  spot('townsperson', -4, 0, { line: dice.int(0, 5) });
  spot('townsperson', 5, 0, { line: dice.int(0, 5) });
  site.lamps = [[-6, 1], [6, 1]].map(([dx, dy]) => ({ x: x + dx, y: y + dy }));
  // the stop of the train and the ferry, by the south road
  site.stop = { x: x + 2, y: y + 8, w: 4 };
  spot('driver', 1, 7);
  if (site.key === '0,0') site.people.push({ role: 'nila', name: 'Nila', look: NILA, x: x - 2, y: y - 1 }, { role: 'ivo', name: 'Ivo', look: IVO, x: x + 2, y });
}

// A house, a fenced PEN for animals and a GARDEN for plants. An empty plot is
// waiting for a researcher who knows a species well enough to keep it.
function planFarm(site, dice, spot) {
  const { x, y } = site;
  site.bounds = { x0: x - 9, y0: y - 7, x1: x + 9, y1: y + 7 };
  const free = site.key === '1,0' || (site.key !== '0,1' && dice.chance(0.4));
  site.vacant = free;
  site.buildings = [{ kind: 'farmhouse', x: x - 8, y: y - 5, w: 4, h: 3, door: null, tone: dice.int(0, 3) }];
  site.plots = [
    { id: 'pen', kind: 'animal', x: x + 2, y: y - 6, w: 7, h: 5, occupied: !free },
    { id: 'garden', kind: 'plant', x: x + 2, y: y + 2, w: 7, h: 5, occupied: !free && dice.chance(0.5) },
  ];
  spot('farmer', -3, -1);
  site.name = site.people[0].name;
  if (site.key === '0,1') site.lamps = [{ x: x + 1, y: y + 1 }];
}

// Open land nobody may build on. The ranger's cabin stands by the road.
function planPark(site, dice, spot) {
  const { x, y } = site;
  site.bounds = { x0: x - 9, y0: y - 7, x1: x + 9, y1: y + 7 };
  site.buildings = [{ kind: 'cabin', x: x - 7, y: y - 4, w: 4, h: 3, door: null, tone: 1 }];
  site.plots = [{ id: 'reserve', kind: 'any', x: x + 2, y: y - 6, w: 7, h: 5, occupied: false }];
  spot('ranger', -2, -1);
  site.name = site.people[0].name;
}

// The tiles of a site, as [x, y, tile id].
export function* layTiles(site) {
  if (!site.bounds) return;
  const { x, y, bounds: b } = site;
  if (site.kind === 'town') {
    for (let ty = b.y0; ty <= b.y1; ty++) for (let tx = b.x0; tx <= b.x1; tx++) {
      const street = ty === y || ty === y - 1 || ty === y + 6 || ty === y + 7 || tx === x || tx === x - 1;
      yield [tx, ty, street ? 'plaza' : 'grass'];
    }
    for (const [dx, dy] of [[-6, -4], [6, -4], [-6, 4], [6, 4], [-14, 2], [14, 2]]) yield [x + dx, y + dy, 'flower'];
  } else {
    for (let ty = b.y0; ty <= b.y1; ty++) for (let tx = b.x0; tx <= b.x1; tx++) yield [tx, ty, tx === x || ty === y ? 'road' : 'grass'];
  }
  if (site.stop) for (let i = 0; i < site.stop.w; i++) yield [site.stop.x + i, site.stop.y, 'building'];
  for (const p of site.plots) {
    for (let ty = p.y; ty < p.y + p.h; ty++) for (let tx = p.x; tx < p.x + p.w; tx++) {
      const edge = ty === p.y || ty === p.y + p.h - 1 || tx === p.x || tx === p.x + p.w - 1;
      yield [tx, ty, edge ? (p.id === 'reserve' ? 'tall' : 'fence') : p.id === 'garden' ? 'soil' : 'pasture'];
    }
    yield [p.x - 1, p.y + p.h - 1, 'sign'];
  }
  for (const h of site.buildings) {
    for (let ty = h.y; ty < h.y + h.h; ty++) for (let tx = h.x; tx < h.x + h.w; tx++) yield [tx, ty, 'building'];
    if (h.door) yield [h.door.x, h.door.y, 'door'];
  }
}
