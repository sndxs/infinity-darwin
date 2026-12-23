// CONTINENTS. The world is cut into large cells, one continent each, with sea
// along the borders. Every continent has a name, a climate and its own fauna.
import { hash, unit, Dice, clouds } from '../kernel/random.js';

export const SPAN = 720;       // tiles across one continent
const STRAIT = 40;             // half the width of the sea between two
export const FAUNAS = 24;

const CLIMATES = [
  { id: 'mild', heat: 0, wet: 0 }, { id: 'cold', heat: -0.17, wet: 0 }, { id: 'tropical', heat: 0.16, wet: 0.05 },
  { id: 'dry', heat: 0.08, wet: -0.12 }, { id: 'rainy', heat: 0.03, wet: 0.12 }, { id: 'frozen', heat: -0.26, wet: 0 },
];
const FIRST = ['Ar', 'Bel', 'Cor', 'Dal', 'Esk', 'Fen', 'Gal', 'Hes', 'Ith', 'Kor', 'Lum', 'Mar', 'Nor', 'Ost', 'Pel', 'Quen', 'Ros', 'Sar', 'Tal', 'Ul', 'Ves', 'Zan'];
const LAST = ['avia', 'eon', 'icia', 'and', 'ora', 'umbra', 'esia', 'aria', 'ennia', 'ova', 'ith', 'alis'];

export class Geography {
  constructor(seed) { this.seed = seed; this.known = new Map(); }

  continent(i, j) {
    const key = `${i},${j}`;
    if (!this.known.has(key)) this.known.set(key, this.#make(i, j));
    return this.known.get(key);
  }
  #make(i, j) {
    const dice = new Dice(this.seed, i, j, 88);
    const home = i === 0 && j === 0;
    // home is centred on the first town, and its western neighbour is close
    const near = i === -1 && j === 0;
    const x = home ? 28 : near ? -330 : i * SPAN + dice.int(-170, 170);
    const y = home || near ? 28 : j * SPAN + dice.int(-170, 170);
    return {
      i, j, x, y, home,
      name: dice.pick(FIRST) + dice.pick(LAST),
      climate: home ? CLIMATES[0] : CLIMATES[dice.int(1, CLIMATES.length - 1)],
      fauna: home ? 0 : 1 + (hash(this.seed, i, j, 89) % (FAUNAS - 1)),
    };
  }

  // The continent a point belongs to, and its distance to the open sea (negative: at sea).
  locate(x, y) {
    const ci = Math.round(x / SPAN), cj = Math.round(y / SPAN);
    let first = null, second = Infinity, d1 = Infinity;
    for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) {
      const c = this.continent(i, j), d = Math.hypot(c.x - x, c.y - y);
      if (d < d1) { second = d1; d1 = d; first = c; } else if (d < second) second = d;
    }
    const wobble = (clouds(this.seed + 91, x / 90, y / 90) - 0.5) * 70 + (clouds(this.seed + 92, x / 18, y / 18, 2) - 0.5) * 14;
    return { continent: first, shore: (second - d1) / 2 - STRAIT - wobble };
  }

  biome(x, y) {
    const { continent, shore } = this.locate(x, y);
    if (shore < -14) return 'ocean';
    if (shore < 0) return 'shallows';
    const firm = Math.max(0, 1 - Math.hypot(x - 28, y - 28) / 130) * 0.2; // the first town never starts in a lake
    const land = Math.max(clouds(this.seed, x / 56, y / 56, 4), firm && 0.4 + firm);
    const wet = clouds(this.seed + 101, x / 44, y / 44) + continent.climate.wet;
    const heat = clouds(this.seed + 777, x / 260, y / 260) + continent.climate.heat;
    const cold = heat < 0.33, hot = heat > 0.64;
    if (shore < 3) return cold ? 'tundra' : 'beach';
    if (land < 0.36) return cold ? 'frozenLake' : 'lake';
    if (cold) return wet > 0.5 ? 'taiga' : 'tundra';
    if (land > 0.66) return hot ? 'volcano' : 'highland';
    if (land < 0.45 && wet > 0.54) return 'swamp';
    if (hot) return wet > 0.5 ? 'jungle' : 'desert';
    if (wet > 0.55) return 'forest';
    return wet < 0.42 ? 'desert' : 'meadow';
  }

  ground(x, y) {
    const s = this.seed, clump = () => clouds(s + 202, x / 6, y / 6, 2), patch = () => clouds(s + 404, x / 7, y / 7, 2);
    switch (this.biome(x, y)) {
      case 'ocean': return 'deep';
      case 'shallows': case 'lake': return 'water';
      case 'frozenLake': return 'ice';
      case 'beach': return 'sand';
      case 'taiga': return clump() > 0.5 ? 'pine' : patch() > 0.52 ? 'snowbrush' : 'snow';
      case 'tundra': return clump() > 0.7 ? 'pine' : patch() > 0.52 ? 'snowbrush' : 'snow';
      case 'volcano': return clump() > 0.6 ? 'rock' : 'ash';
      case 'highland': return clump() > 0.52 ? 'rock' : patch() > 0.55 ? 'tall' : 'dirt';
      case 'swamp': return clump() > 0.62 ? 'water' : patch() > 0.45 ? 'reeds' : 'mud';
      case 'jungle': return clump() > 0.5 ? 'palm' : patch() > 0.42 ? 'jungle' : 'grass';
      case 'desert': return clump() > 0.74 ? 'cactus' : patch() > 0.55 ? 'scrub' : 'sand';
      case 'forest': return clump() > 0.5 ? 'tree' : patch() > 0.45 ? 'fern' : 'grass';
      default: return patch() > 0.6 ? 'tall' : clump() > 0.72 ? 'tree' : unit(s + 505, x, y) < 0.03 ? 'flower' : 'grass';
    }
  }
}

const COMPASS = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];
// How to walk from one place to another: about how many steps, and which way.
export function bearing(from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  return { steps: Math.abs(dx) + Math.abs(dy), way: COMPASS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8] };
}
