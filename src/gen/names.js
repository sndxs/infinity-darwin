const TOWN_A = ['Ash', 'Bram', 'Cold', 'Dawn', 'Elm', 'Fern', 'Gold', 'Hollow', 'Iron', 'Juniper', 'Kestrel', 'Lark', 'Moss', 'North', 'Oak', 'Pine', 'Quill', 'Rook', 'Sable', 'Thorn', 'Umber', 'Vale', 'Willow', 'Yarrow', 'Amber', 'Birch', 'Cinder', 'Dusk', 'Ember', 'Frost', 'Glen', 'Heather'];
const TOWN_B = ['ford', 'brook', 'wick', 'ton', 'haven', 'field', 'mere', 'stead', 'crest', 'moor', 'dale', 'port', 'fall', 'ridge', 'well', 'gate'];

export const TAGLINES = [
  'Where every expedition begins.',
  'A quiet outpost for tired researchers.',
  'Famous for its very patient botanists.',
  'Home of the oldest field journal.',
  'The town that counts its sheep twice.',
  'Where rivers carry strange specimens.',
  'An outpost older than its maps.',
  'Founded by a lost geometer.',
  'Its windmills hum in perfect fifths.',
  'Nobody here agrees on anything.',
];

export function townName(r) {
  return r.pick(TOWN_A) + r.pick(TOWN_B);
}
