import { RNG, hash32 } from '../rng.js';
// Town names come from the land: the first half from what grows or lies
// around the town, the second from its shape (a harbour town ends in -port or
// -haven, a hill town in -crest or -ridge).
const FIRST = {
  meadow: ['Lark', 'Heather', 'Clover', 'Yarrow', 'Dawn', 'Bram', 'Vale', 'Quill', 'Kestrel', 'Sable', 'Amber', 'Glen'],
  forest: ['Oak', 'Elm', 'Birch', 'Willow', 'Fern', 'Hollow', 'Thorn', 'Juniper', 'Moss', 'Rook', 'Ash'],
  shore: ['Gull', 'Tern', 'Salt', 'Reed', 'Lark', 'Dawn', 'Heron', 'Willow'],
  jungle: ['Vine', 'Fern', 'Palm', 'Orchid', 'Mist', 'Green', 'Parrot', 'Liana'],
  swamp: ['Moss', 'Reed', 'Fen', 'Mire', 'Heron', 'Rush', 'Bog', 'Willow'],
  highland: ['Stone', 'Iron', 'High', 'Crag', 'Rook', 'Granite', 'Cliff', 'Hawk', 'Eagle'],
  tundra: ['Frost', 'Snow', 'Ice', 'White', 'Cold', 'North', 'Rime', 'Pine'],
  desert: ['Sand', 'Dune', 'Dust', 'Sun', 'Mesa', 'Amber', 'Dry', 'Red'],
  savanna: ['Sun', 'Gold', 'Acacia', 'Dust', 'Amber', 'Tawny', 'Grass', 'Dry'],
  volcanic: ['Ash', 'Cinder', 'Ember', 'Smoke', 'Basalt', 'Fire', 'Char', 'Iron'],
};
const SECOND = {
  any: ['ford', 'wick', 'ton', 'field', 'stead', 'dale', 'well', 'gate', 'brook', 'mere'],
  coast: ['port', 'haven', 'cove', 'bay', 'mouth', 'strand', 'wharf', 'quay'],
  hills: ['crest', 'ridge', 'fall', 'peak', 'fell', 'tor', 'scar', 'rise'],
  wet: ['mere', 'marsh', 'brook', 'pool', 'moor', 'bank', 'reach', 'water'],
  dry: ['well', 'stead', 'gate', 'ton', 'spring', 'cross', 'end', 'field'],
  cold: ['holm', 'stead', 'mere', 'ford', 'by', 'fell', 'hold', 'vik'],
};

export function townName(r, land = { biome: 'meadow' }) {
  const first = r.pick(FIRST[land.biome] || FIRST.meadow);
  const b = land.biome;
  const pool = land.coastal && r.next() < 0.6 ? SECOND.coast
    : b === 'highland' || b === 'volcanic' ? SECOND.hills
      : b === 'swamp' || b === 'jungle' ? SECOND.wet
        : b === 'desert' || b === 'savanna' ? SECOND.dry
          : b === 'tundra' ? SECOND.cold : SECOND.any;
  let second = r.pick(pool);
  if (second.startsWith(first.slice(-1).toLowerCase()) && second.length > 3) second = r.pick(SECOND.any); // no Pinee or Mossstead
  return first + second;
}

// UNIQUE NAMES (v4): no two towns near each other share a name. Every region
// gets a slot from (rx mod 7, ry mod 7): any two towns less than 7 regions
// apart in both directions have different slots, and each slot takes a
// different name from its land's list (a seeded shuffle of every first-half x
// second-half pair). Towns of different lands can share a first half (Willow,
// Moss...); if a neighbour's name is the same, the town takes its slot's
// second name instead.
const P = 7;
const poolOf = (seed, rx, ry, land) => {
  const b = land.biome;
  return land.coastal && hash32(seed, rx, ry, 4242) % 10 < 6 ? 'coast'
    : b === 'highland' || b === 'volcanic' ? 'hills'
      : b === 'swamp' || b === 'jungle' ? 'wet'
        : b === 'desert' || b === 'savanna' ? 'dry'
          : b === 'tundra' ? 'cold' : 'any';
};
const combos = new Map();
function combosOf(seed, biome, pool) {
  const key = `${seed}|${biome}|${pool}`;
  if (combos.has(key)) return combos.get(key);
  const list = [];
  for (const f of FIRST[biome] || FIRST.meadow) for (const s of SECOND[pool]) {
    if (s.startsWith(f.slice(-1).toLowerCase()) && s.length > 3) continue; // no Pinee or Mossstead
    list.push(f + s);
  }
  const r = new RNG(hash32(seed, list.length, biome.length, 9191));
  for (let i = list.length - 1; i > 0; i--) { const j = r.int(0, i); [list[i], list[j]] = [list[j], list[i]]; }
  combos.set(key, list);
  return list;
}
const mod = (a, n) => ((a % n) + n) % n;
function baseName(seed, rx, ry, land, k = 0) {
  const list = combosOf(seed, land.biome in FIRST ? land.biome : 'meadow', poolOf(seed, rx, ry, land));
  const slot = mod(rx, P) + P * mod(ry, P);
  return list[(slot + k * P * P) % list.length];
}
// landAt(rx, ry): the land of the town in that region, or null (no town there).
// Farther away the 7x7 pattern repeats; each 7x7 block of a 3x3 group of
// blocks adds its own word (the home block none), so a name only comes back
// 21 regions away or more: "Old Redfield" is a long way from Redfield.
const PREFIX = ['', 'New ', 'Old ', 'Upper ', 'Lower ', 'Great ', 'Little ', 'Far ', 'Nether '];
export function uniqueTownName(seed, rx, ry, land, landAt) {
  const bx = Math.floor(rx / P), by = Math.floor(ry / P);
  return PREFIX[mod(bx, 3) + 3 * mod(by, 3)] + localName(seed, rx, ry, land, landAt);
}
function localName(seed, rx, ry, land, landAt) {
  const mine = baseName(seed, rx, ry, land);
  const myslot = mod(rx, P) + P * mod(ry, P);
  for (let dy = -(P - 1); dy < P; dy++) for (let dx = -(P - 1); dx < P; dx++) {
    if (!dx && !dy) continue;
    const other = landAt(rx + dx, ry + dy);
    if (!other) continue;
    const oslot = mod(rx + dx, P) + P * mod(ry + dy, P);
    if (oslot < myslot && baseName(seed, rx + dx, ry + dy, other) === mine) return baseName(seed, rx, ry, land, 1);
  }
  return mine;
}

// TAGLINES: each one says something true about the town (its land, its sea,
// its buildings). A guild town's tagline is its guild's clue instead.
export const LAND_LINES = {
  meadow: ['Open meadows roll away from it on every side.', 'Larks sing over the fields around it.'],
  forest: ['Tall trees ring it on every side.', 'It stands in a clearing in the old woods.'],
  shore: ['A low green town near the water.', 'The wind here always smells of the sea.'],
  jungle: ['The jungle grows right up to its doors.', 'It rains here almost every afternoon.'],
  swamp: ['It stands on the only dry ground among the reeds.', 'Herons stalk the marsh around it.'],
  highland: ['High in the hills, under a wide sky.', 'Its roads climb between grey rocks.'],
  tundra: ['Snow lies on its roofs most of the year.', 'The pines around it stay green in the snow.'],
  desert: ['Its wells are the only water for miles.', 'Cacti stand like guards around it.'],
  savanna: ['The plains around it turn gold in the dry season.', 'Palms give it the only shade on the plain.'],
  volcanic: ['Built on old lava, still warm underfoot.', 'Smoke rises from the hills behind it.'],
};
export const PLACE_LINES = {
  harbour: ['Ferries leave its harbour for distant shores.', 'Its pier smells of salt and tar.'],
  hospital: ['Its hospital serves the whole valley.'],
  shelter: ['Its animal shelter takes in every stray.'],
  plaza: ['Its plaza is the heart of town.'],
  park: ['Its little park is full of trees.'],
  orchard: ['Its orchard feeds the whole town.'],
};
