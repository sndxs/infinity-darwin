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
  coast: ['port', 'haven', 'cove', 'bay', 'mouth'],
  hills: ['crest', 'ridge', 'fall', 'peak'],
  wet: ['mere', 'marsh', 'brook', 'pool'],
  dry: ['well', 'stead', 'gate', 'ton', 'spring'],
  cold: ['holm', 'stead', 'mere', 'ford'],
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
