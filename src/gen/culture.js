// CULTURES: every continent has its own way of building and dressing.
//
// A culture starts from one TRADITION (inspired by a real building and dress
// tradition, or invented), chosen with a nudge from the continent's climate,
// and then MIXES: one or two traits are borrowed from a second tradition (a
// trade partner across the sea), and the colours drift. So no culture is a
// copy of a real one, and two continents with the same tradition still differ.
//
// Culture is what people make and wear: roofs, walls, windows, doors, the
// things they hang on their houses, garments, headwear, the patterns they weave.
// It is never how people look: skin and hair stay as varied on every continent
// as at home.
//
// This module is pure data (no drawing): src/architecture.js paints the
// buildings and src/sprites.js draws the clothes.
import { hash32 } from '../rng.js';
import { continentAt, continentInfo } from './geo.js';

// ------------------------------------------------------------ traditions
// roof:   gable | hip | eave | turf | thatch | flat | dome | vault | stepped
// wall:   plaster | timber | stone | adobe | brick | bamboo | painted | felt | coral
// window: square | shutter | arched | round | lattice
// door:   square | arched | curtain | round
// base:   none | plinth | stilts
// deco:   chimney | flowerbox | lantern | bunting | banner | carving | plants | beams | pots | shells
// dress:  outfits (sprites.js: field, sweater, tunic, longcoat, robe, thobe,
//         kurta, huipil, poncho, kente, sarong), head (none, brim, cone, knit,
//         wrap, band, cap), pattern (plain, stripes, checks, dots, border,
//         zigzag), hair styles, and a palette of dyes.
export const TRADITIONS = [
  {
    id: 'meadow', name: 'blue slate and cream plaster', insp: 'the home look of the first town',
    climates: [], roof: ['gable'], homeRoof: ['#5874c4', '#4a64b0', '#6a84d0'], wall: ['plaster'], wallCol: ['#f2ead8'],
    window: ['square'], door: ['square'], base: ['none'], deco: ['chimney', 'flowerbox'],
    dress: { outfits: { field: 3, sweater: 2, tunic: 1 }, head: { none: 6, brim: 1, cap: 1 }, pattern: { plain: 4, stripes: 1 },
      hair: { short: 3, long: 2, curly: 2, bun: 1, braids: 1 }, palette: ['#d05050', '#5070d0', '#50a050', '#e0a030', '#40a0a0', '#9050b0'] },
  },
  {
    id: 'timber', name: 'half-timbered houses with tiled roofs', insp: 'the half-timbered towns of central Europe',
    climates: ['temperate', 'cold', 'rainy'], roof: ['gable', 'hip'], homeRoof: ['#b8503a', '#a04a30', '#8a3a2a'], wall: ['timber'], wallCol: ['#f0e4c8', '#f4ecd8'],
    window: ['shutter', 'square'], door: ['square', 'arched'], base: ['none', 'plinth'], deco: ['flowerbox', 'chimney'],
    dress: { outfits: { tunic: 3, sweater: 2, longcoat: 1 }, head: { none: 4, brim: 1, knit: 1, cap: 1 }, pattern: { plain: 3, checks: 2, border: 1 },
      hair: { short: 2, braids: 2, bun: 1, long: 1 }, palette: ['#3a6a3a', '#8a2a2a', '#2a4a7a', '#e8d8b0', '#5a3a2a'] },
  },
  {
    id: 'whitewash', name: 'whitewashed houses with painted domes', insp: 'the whitewashed island villages of the Aegean',
    climates: ['temperate', 'dry'], roof: ['dome', 'flat'], homeRoof: ['#2a6ab0', '#3a8ad0', '#2a5a9a'], wall: ['plaster'], wallCol: ['#fafaf4'],
    window: ['arched', 'square'], door: ['arched'], base: ['none'], deco: ['plants', 'flowerbox'],
    dress: { outfits: { tunic: 3, robe: 1, field: 1 }, head: { none: 3, brim: 2, band: 1 }, pattern: { plain: 3, stripes: 2 },
      hair: { curly: 2, short: 2, long: 2 }, palette: ['#f4f4ee', '#2a6ab0', '#e0a030', '#3a8ad0', '#c86a4a'] },
  },
  {
    id: 'adobe', name: 'earthen walls with timber beams', insp: 'the earthen architecture of the Sahel and the American Southwest',
    climates: ['dry', 'tropical'], roof: ['flat'], homeRoof: ['#a8703a', '#c8945a'], wall: ['adobe'], wallCol: ['#c8945a', '#b8804a', '#d8a86a'],
    window: ['square'], door: ['arched', 'curtain'], base: ['none'], deco: ['beams', 'pots'],
    dress: { outfits: { thobe: 2, poncho: 2, robe: 2 }, head: { wrap: 3, brim: 1, none: 1 }, pattern: { plain: 2, border: 2, zigzag: 2 },
      hair: { short: 2, braids: 2, curly: 2, covered: 1 }, palette: ['#e8e0d0', '#3a5aa0', '#c84a2a', '#e0b030', '#4a3a6a'] },
  },
  {
    id: 'eave', name: 'upturned eaves and lattice windows', insp: 'the temple and courtyard houses of East Asia',
    climates: ['temperate', 'rainy', 'cold'], roof: ['eave'], homeRoof: ['#3a3a44', '#4a5a6a', '#2a6a5a'], wall: ['plaster', 'timber'], wallCol: ['#f4ecdc', '#e8dcc0'],
    window: ['lattice'], door: ['square'], base: ['plinth'], deco: ['lantern', 'carving'],
    dress: { outfits: { robe: 3, tunic: 2, longcoat: 1 }, head: { none: 4, cone: 1, cap: 1 }, pattern: { plain: 3, border: 2, dots: 1 },
      hair: { bun: 3, short: 2, long: 2 }, palette: ['#3a4a7a', '#a03030', '#2a6a5a', '#e8d8b8', '#6a4a8a'] },
  },
  {
    id: 'stilt', name: 'thatched houses on stilts', insp: 'the stilt houses of Southeast Asia and the Pacific',
    climates: ['tropical', 'rainy'], roof: ['thatch'], homeRoof: ['#8a5a2a', '#6a4a2a'], wall: ['bamboo'], wallCol: ['#d8b878', '#c8a868'],
    window: ['lattice', 'square'], door: ['curtain'], base: ['stilts'], deco: ['plants', 'bunting'],
    dress: { outfits: { sarong: 3, kurta: 1, tunic: 1 }, head: { none: 4, band: 1, cone: 1 }, pattern: { stripes: 2, checks: 2, plain: 1 },
      hair: { long: 2, short: 2, bun: 2, curly: 1 }, palette: ['#c83a4a', '#2a8a6a', '#e0b030', '#3a4a9a', '#f0e8d0'] },
  },
  {
    id: 'turf', name: 'stone houses under living turf', insp: 'the turf-roofed farmhouses of the far north',
    climates: ['cold', 'frozen', 'rainy'], roof: ['turf'], homeRoof: ['#5a8a3a', '#4a7a34'], wall: ['stone', 'timber'], wallCol: ['#8a8a84', '#6a5a48', '#9a948a'],
    window: ['square', 'shutter'], door: ['square', 'round'], base: ['none'], deco: ['chimney', 'carving'],
    dress: { outfits: { sweater: 3, longcoat: 2, tunic: 1 }, head: { knit: 3, none: 2, brim: 1 }, pattern: { plain: 2, stripes: 1, dots: 2 },
      hair: { braids: 2, long: 2, short: 2 }, palette: ['#8a2a2a', '#2a4a6a', '#e8e0d0', '#4a6a3a', '#3a3a3a'] },
  },
  {
    id: 'painted', name: 'boldly painted geometric walls', insp: 'the painted homesteads of southern Africa',
    climates: ['dry', 'tropical', 'temperate'], roof: ['hip', 'flat'], homeRoof: ['#3a3a3a', '#8a5a2a'], wall: ['painted'], wallCol: ['#f8f4ec'],
    window: ['square'], door: ['square', 'arched'], base: ['plinth'], deco: ['banner', 'pots'],
    dress: { outfits: { kente: 3, robe: 1, tunic: 1 }, head: { wrap: 2, none: 3, band: 1 }, pattern: { zigzag: 2, border: 2, checks: 1 },
      hair: { curly: 3, braids: 2, short: 2, covered: 1 }, palette: ['#e0b030', '#2a5aa0', '#c83a2a', '#2a8a4a', '#1d2b26'] },
  },
  {
    id: 'felt', name: 'round felt houses', insp: 'the felt tents of the Central Asian steppe',
    climates: ['cold', 'dry', 'frozen'], roof: ['dome'], homeRoof: ['#f0ece0', '#e8e0d0'], wall: ['felt'], wallCol: ['#f0ece0'],
    window: ['round'], door: ['square'], base: ['none'], deco: ['banner', 'carving'],
    dress: { outfits: { robe: 3, longcoat: 2, sweater: 1 }, head: { brim: 2, knit: 2, cap: 1, none: 1 }, pattern: { border: 3, plain: 1 },
      hair: { braids: 3, short: 2, long: 1 }, palette: ['#b02a2a', '#2a4a8a', '#e0b030', '#2a6a4a', '#f0e8d8'] },
  },
  {
    id: 'brick', name: 'brick arcades and flat roofs', insp: 'the brick and arcade towns of South Asia and Mesoamerica',
    climates: ['tropical', 'dry', 'temperate'], roof: ['flat', 'stepped'], homeRoof: ['#c86a4a', '#e8b0a0'], wall: ['brick', 'plaster'], wallCol: ['#c86a4a', '#f0d060', '#e8a0b0', '#80c0b0'],
    window: ['arched'], door: ['arched'], base: ['plinth'], deco: ['bunting', 'banner'],
    dress: { outfits: { kurta: 3, huipil: 2, sarong: 1 }, head: { wrap: 2, none: 3, band: 1 }, pattern: { border: 2, zigzag: 2, dots: 1 },
      hair: { braids: 2, long: 2, bun: 1, short: 2, covered: 1 }, palette: ['#e0408a', '#f0a020', '#2a9a8a', '#7a3aa0', '#f0e8d0'] },
  },
  {
    id: 'copper', name: 'glass and copper vaults full of plants', insp: 'invented: garden towns that grow their own food indoors',
    climates: ['rainy', 'temperate', 'cold'], roof: ['vault'], homeRoof: ['#4a9a80', '#5aa890', '#3a8a74'], wall: ['stone', 'plaster'], wallCol: ['#d8d0c0', '#e8e4dc'],
    window: ['round'], door: ['round', 'arched'], base: ['plinth'], deco: ['plants'],
    dress: { outfits: { longcoat: 3, tunic: 2 }, head: { band: 2, none: 3, cap: 1 }, pattern: { plain: 3, dots: 1 },
      hair: { short: 2, bun: 2, long: 1, shaved: 1 }, palette: ['#2a8a7a', '#e8dcc0', '#b8603a', '#3a4a5a', '#d8b040'] },
  },
  {
    id: 'coral', name: 'stepped coral-stone houses', insp: 'invented: harbour towns built of pale reef stone',
    climates: ['tropical', 'temperate', 'dry'], roof: ['stepped', 'flat'], homeRoof: ['#e8a090', '#90c8d0', '#f0d0a0'], wall: ['coral'], wallCol: ['#f4d8c8', '#d8ecec', '#f4ecd0'],
    window: ['round', 'arched'], door: ['arched'], base: ['none'], deco: ['shells', 'bunting'],
    dress: { outfits: { huipil: 2, sarong: 2, tunic: 1 }, head: { brim: 2, none: 3, band: 1 }, pattern: { stripes: 3, plain: 1 },
      hair: { curly: 2, long: 2, braids: 1, short: 1 }, palette: ['#e86a5a', '#2a8ab0', '#f0d060', '#f4f4ee', '#3aa08a'] },
  },
];
const BY_ID = Object.fromEntries(TRADITIONS.map((t) => [t.id, t]));

// ------------------------------------------------------------ helpers
const pickH = (list, h) => list[h % list.length];
function pickW(weights, h) {
  const e = Object.entries(weights), tot = e.reduce((s, [, w]) => s + w, 0);
  let x = h % tot;
  for (const [k, w] of e) { if (x < w) return k; x -= w; }
  return e[0][0];
}
// nudge a colour a little (so two cultures with the same tradition differ)
function drift(hex, h) {
  const n = parseInt(hex.slice(1), 16);
  const d = (k) => (((h >>> k) & 15) - 7) * 2;
  const c = (v, k) => Math.max(0, Math.min(255, v + d(k)));
  const r = c(n >> 16, 0), g = c((n >> 8) & 255, 4), b = c(n & 255, 8);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}
const demonym = (name) => (/a$/.test(name) ? `${name}ns` : /[eiou]$/.test(name) ? `${name}ans` : `${name}ians`);

// ------------------------------------------------------------ the engine
const cache = new Map();

export function cultureOfContinent(seed, cont) {
  const key = `${seed}:${cont.i},${cont.j}`;
  let c = cache.get(key);
  if (c) return c;
  const H = (k) => hash32(seed, cont.i, cont.j, 9100 + k);
  // the home continent keeps the look the game has always had
  let base;
  if (cont.home) base = BY_ID.meadow;
  else {
    // a tradition that suits the climate is ten times likelier (a roof of
    // living turf keeps a cold house warm; stilts keep a wet one dry)
    const pool = TRADITIONS.filter((t) => t.id !== 'meadow');
    const w = Object.fromEntries(pool.map((t) => [t.id, t.climates.includes(cont.climate) ? 10 : 1]));
    base = BY_ID[pickW(w, H(1))];
  }
  // a trade partner across the sea lends some of its ways: never the roof or
  // the walls (those are what the land and the weather ask for), but windows,
  // doors, decorations, colours and clothes travel
  const others = TRADITIONS.filter((t) => t.id !== base.id && t.id !== 'meadow');
  const pw = Object.fromEntries(others.map((t) => [t.id, t.climates.includes(cont.climate) ? 4 : 1]));
  const partner = BY_ID[pickW(pw, H(2))];
  const from = (slot, k) => (!cont.home && H(10 + k) % 100 < 35 ? partner : base)[slot]; // each slot: 35% borrowed
  const arch = {
    roof: pickH(base.roof, H(20)),
    wall: pickH(base.wall, H(21)),
    window: pickH(from('window', 2), H(22)),
    door: pickH(from('door', 3), H(23)),
    base: pickH(base.base, H(24)),
    homeRoof: base.homeRoof.map((x, k) => (cont.home ? x : drift(x, H(30 + k)))),
    wallCol: base.wallCol.map((x, k) => (cont.home ? x : drift(x, H(40 + k)))),
    deco: [...new Set([pickH(base.deco, H(25)), pickH(from('deco', 5), H(26))])],
  };
  // the dress: the base tradition's, with the partner's garments mixed in
  const mix = !cont.home && H(14) % 100 < 40;
  const outfits = { ...base.dress.outfits };
  if (mix) for (const [k, v] of Object.entries(partner.dress.outfits)) outfits[k] = (outfits[k] || 0) + Math.ceil(v / 2);
  const dress = {
    outfits,
    head: { ...base.dress.head, ...(mix ? Object.fromEntries(Object.entries(partner.dress.head).filter(([k]) => k !== 'none').map(([k, v]) => [k, Math.ceil(v / 2)])) : {}) },
    pattern: base.dress.pattern,
    hair: base.dress.hair,
    palette: base.dress.palette.map((x, k) => (cont.home ? x : drift(x, H(50 + k)))),
  };
  // what people here call themselves, and a line that describes them
  const name = cont.home ? continentInfo(seed, 0, 0).name : cont.name;
  c = {
    id: `${seed}:${cont.i},${cont.j}`, tradition: base.id, partner: partner.id, people: demonym(name), name: base.name, arch, dress,
  };
  c.describe = describe(c);
  cache.set(key, c);
  return c;
}

export const cultureAt = (seed, x, y) => cultureOfContinent(seed, continentAt(seed, x, y));

// ------------------------------------------------------------ people
// The clothes a person wears, from a culture and a number that is theirs.
export function dressFor(cult, h) {
  const d = cult.dress, hh = (k) => hash32(h, k, 77, 4242);
  const outfit = pickW(d.outfits, hh(1));
  let hairStyle = pickW(d.hair, hh(2));
  let head = pickW(d.head, hh(3));
  if (hairStyle === 'covered') head = 'none'; // a headscarf is already a head covering
  const pal = d.palette;
  const shirt = pickH(pal, hh(4));
  let acc = pickH(pal, hh(5));
  if (acc === shirt) acc = pickH(pal, hh(5) + 1);
  return {
    outfit, hairStyle, head, headCol: pickH(pal, hh(6)), shirt, acc,
    pattern: pickW(d.pattern, hh(7)),
    pants: pickH(['#404858', '#5a4030', '#303030', '#405a40', pal[hh(8) % pal.length]], hh(9)),
  };
}

// randomPal (gen/towns.js) gives skin and hair; this adds the local clothes.
// The person's number comes from their colours and a salt, so the random draws
// of whoever asked are not disturbed.
export function dressPal(pal, cult, salt = 0) {
  if (!cult) return pal;
  let h = salt >>> 0;
  for (const ch of `${pal.hair}${pal.skin}${pal.shirt}${pal.pants}`) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { ...pal, ...dressFor(cult, h) };
}

// The culture of the continent the player is on (set by the overworld), for
// people met in stories and dialogs that do not know where they are.
let here = null;
export const setHereCulture = (c) => { here = c; };
export const hereCulture = () => here;

// ------------------------------------------------------------ words
const ROOF_TEXT = { gable: 'pitched', hip: 'hipped', eave: 'upturned-eave', turf: 'turf-roofed', thatch: 'thatched', flat: 'flat-roofed', dome: 'domed', vault: 'vaulted', stepped: 'stepped' };
const WALL_TEXT = { plaster: 'plaster', timber: 'timber frames', stone: 'stone', adobe: 'sun-dried earth', brick: 'brick', bamboo: 'bamboo', painted: 'painted plaster', felt: 'felt over a wooden lattice', coral: 'pale reef stone' };
const OUTFIT_TEXT = { field: 'work shirts', sweater: 'knitted sweaters', tunic: 'belted tunics', longcoat: 'long coats', robe: 'robes with sashes', thobe: 'long white robes', kurta: 'long shirts', huipil: 'embroidered blouses', poncho: 'ponchos', kente: 'woven cloth in bold patterns', sarong: 'wrapped skirts' };
const HEAD_TEXT = { brim: 'wide hats', cone: 'cone-shaped straw hats', knit: 'knitted caps', wrap: 'head wraps', band: 'headbands', cap: 'small caps' };
function describe(c) {
  const top = Object.entries(c.dress.outfits).sort((a, b) => b[1] - a[1])[0][0];
  const hat = Object.entries(c.dress.head).filter(([k]) => k !== 'none').sort((a, b) => b[1] - a[1])[0]?.[0];
  return `The ${c.people} build ${ROOF_TEXT[c.arch.roof]} houses of ${WALL_TEXT[c.arch.wall]}${c.arch.base === 'stilts' ? ', raised on stilts' : ''}, and many wear ${OUTFIT_TEXT[top]}${hat ? ` and ${HEAD_TEXT[hat]}` : ''}.`;
}
