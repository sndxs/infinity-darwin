// Every phenomenon in the game. The concepts and the myths follow what real
// tests ask about (docs/v5.md lists the sources); the cases are our own.
import { Phenomenon, range } from './law.js';

const yes = (b) => (b ? 'yes' : 'no');
const isPrime = (n) => n > 1 && range(2, Math.floor(Math.sqrt(n)) || 1).every((d) => d < 2 || n % d);
const isSquare = (n) => Number.isInteger(Math.sqrt(n));

const define = (subject, list) => Object.entries(list).map(([id, spec]) => new Phenomenon({ id, subject, ...spec }));

const DENSITY = { oil: 0.8, fresh: 1, sea: 1.1, syrup: 1.3 };
const GRAIN = ['lump', 'grains', 'dust'], BATH = ['cold', 'warm', 'hot'];

// ------------------------------------------------------------------ biology
const KIN = ['sister', 'cousin', 'stranger'];
const PLANT_FOOD = ['berry', 'seed', 'leaf'];
const biology = define('biology', {
  diet: {
    knobs: { food: ['berry', 'seed', 'leaf', 'beetle', 'worm'], colour: ['green', 'brown', 'warning'] },
    laws: {
      only: { params: { food: ['berry', 'seed', 'leaf', 'beetle', 'worm'] }, predict: (c, p) => yes(c.food === p.food) },
      plants: { predict: (c) => yes(PLANT_FOOD.includes(c.food)) },
      animals: { predict: (c) => yes(!PLANT_FOOD.includes(c.food)) },
      careful: { level: 1, predict: (c) => yes(PLANT_FOOD.includes(c.food) || c.colour !== 'warning') },
      hunterCareful: { level: 1, predict: (c) => yes(!PLANT_FOOD.includes(c.food) && c.colour !== 'warning') },
      colourOnly: { myth: true, params: { colour: ['green', 'brown', 'warning'] }, predict: (c, p) => yes(c.colour === p.colour) },
    },
  },
  warmth: {
    knobs: { degrees: range(0, 40, 5), light: ['day', 'night'] },
    laws: {
      between: { params: { low: [5, 10, 15, 20], high: [20, 25, 30, 35] }, when: (p) => p.high > p.low, predict: (c, p) => yes(c.degrees >= p.low && c.degrees <= p.high) },
      nightBetween: { level: 1, params: { low: [5, 10, 15], high: [25, 30] }, predict: (c, p) => yes(c.light === 'night' && c.degrees >= p.low && c.degrees <= p.high) },
      warmer: { myth: true, params: { low: [10, 15, 20] }, predict: (c, p) => yes(c.degrees >= p.low) },
    },
  },
  crest: {
    strand: 'inheritance',
    outcome: 'number', // crested young out of four, on average
    knobs: { mother: ['AA', 'Aa', 'aa'], father: ['AA', 'Aa', 'aa'] },
    laws: {
      dominant: { predict: (c) => 4 - recessives(c) },
      recessive: { level: 1, predict: (c) => recessives(c) },
      motherOnly: { myth: true, predict: (c) => ({ AA: 4, Aa: 4, aa: 0 })[c.mother] },
      blend: { myth: true, predict: (c) => copies(c.mother) + copies(c.father) },
    },
  },
  // Can two groups that lived apart still have healthy young together?
  split: {
    strand: 'separation', later: true,
    knobs: { apart: [0, 100, 1000, 10000], bodies: ['alike', 'unlike'] },
    laws: {
      timeApart: { params: { k: [100, 1000, 10000] }, predict: (c, p) => yes(c.apart < p.k) },
      looks: { myth: true, predict: (c) => yes(c.bodies === 'alike') },
    },
  },
  // Relatives need the same things, so they are also the closest rivals.
  rivals: {
    strand: 'interaction', later: true,
    knobs: { kin: KIN, supply: ['scarce', 'plenty'] },
    laws: {
      sisters: { predict: (c) => yes(c.supply === 'scarce' && c.kin === 'sister') },
      relatives: { predict: (c) => yes(c.supply === 'scarce' && c.kin !== 'stranger') },
      anyone: { level: 1, predict: (c) => yes(c.supply === 'scarce') },
      kinHelp: { myth: true, predict: (c) => yes(c.kin === 'stranger') },
    },
  },
  camouflage: {
    strand: 'selection',
    knobs: { ground: ['dark', 'pale'], coat: ['dark', 'pale'], hunters: ['none', 'birds'] },
    laws: {
      hidden: { predict: (c) => (c.hunters === 'none' ? 'same' : c.ground === c.coat ? 'more' : 'fewer') },
      warned: { level: 1, predict: (c) => (c.hunters === 'none' ? 'same' : c.ground !== c.coat ? 'more' : 'fewer') },
      need: { myth: true, predict: (c) => (c.ground === c.coat ? 'more' : 'fewer') },
      stronger: { myth: true, params: { coat: ['dark', 'pale'] }, predict: (c, p) => (c.coat === p.coat ? 'more' : 'fewer') },
    },
  },
});
function copies(genes) { return [...genes].filter((g) => g === 'A').length; }
function recessives(c) { return (2 - copies(c.mother)) * (2 - copies(c.father)); }

// ------------------------------------------------------------------ physics
const HUES = ['red', 'orange', 'green', 'blue', 'violet'];
const physics = define('physics', {
  glide: {
    outcome: 'number', // heartbeats until it lands
    knobs: { load: [0, 1, 2, 3], height: [1, 4, 9], wings: ['folded', 'open'] },
    laws: {
      heightOnly: { params: { k: [1, 2] }, predict: (c, p) => p.k * Math.sqrt(c.height) },
      wingsSlow: { level: 1, params: { k: [2, 3] }, predict: (c, p) => (c.wings === 'open' ? p.k : 1) * Math.sqrt(c.height) },
      heavyFast: { myth: true, params: { k: [4, 5] }, predict: (c, p) => Math.max(1, p.k + Math.sqrt(c.height) - 1 - c.load) },
    },
  },
  float: {
    knobs: { liquid: ['oil', 'fresh', 'sea', 'syrup'], size: ['small', 'big'] },
    laws: {
      denser: { params: { liquid: ['fresh', 'sea', 'syrup'] }, predict: (c, p) => yes(DENSITY[c.liquid] >= DENSITY[p.liquid]) },
      smallFloat: { myth: true, predict: (c) => yes(c.size === 'small') },
    },
  },
  lightGlow: {
    knobs: { hue: HUES, brightness: [1, 2, 3] },
    laws: {
      threshold: { params: { hue: ['orange', 'green', 'blue', 'violet'] }, predict: (c, p) => yes(HUES.indexOf(c.hue) >= HUES.indexOf(p.hue)) },
      resonance: { level: 1, params: { hue: HUES }, predict: (c, p) => yes(c.hue === p.hue) },
      brightEnough: { myth: true, params: { brightness: [2, 3] }, predict: (c, p) => yes(c.brightness >= p.brightness) },
    },
  },
  spark: {
    outcome: 'number', // how brightly each spot shines
    knobs: { cells: [1, 2, 3], spots: [1, 2, 3] },
    laws: {
      chain: { level: 1, predict: (c) => (6 * c.cells) / c.spots },
      branches: { predict: (c) => 6 * c.cells },
      cellsAlone: { myth: true, predict: (c) => 6 * c.cells * c.spots },
    },
  },
});

// ---------------------------------------------------------------- chemistry
const PH = { lemon: 2, vinegar: 3, water: 7, bakingSoda: 9, limewater: 12 };
const chemistry = define('chemistry', {
  fizz: {
    knobs: { liquid: Object.keys(PH), amount: ['drop', 'spoonful'] },
    laws: {
      acids: { predict: (c) => yes(PH[c.liquid] < 7) },
      bases: { predict: (c) => yes(PH[c.liquid] > 7) },
      neutral: { level: 1, predict: (c) => yes(PH[c.liquid] === 7) },
      notNeutral: { level: 1, predict: (c) => yes(PH[c.liquid] !== 7) },
      strongBase: { level: 1, predict: (c) => yes(PH[c.liquid] >= 12) },
      enough: { myth: true, predict: (c) => yes(c.amount === 'spoonful') },
    },
  },
  bubbles: {
    outcome: 'number',
    knobs: { powder: range(1, 5), acid: range(1, 5) },
    laws: {
      limiting: { params: { a: [1, 2] }, predict: (c, p) => Math.min(c.powder * p.a, c.acid) },
      limitingAcid: { level: 1, params: { a: [2, 3] }, predict: (c, p) => Math.min(c.powder, c.acid * p.a) },
      sum: { myth: true, predict: (c) => c.powder + c.acid },
      oneOnly: { myth: true, params: { reagent: ['powder', 'acid'] }, predict: (c, p) => c[p.reagent] },
    },
  },
  dissolve: {
    outcome: 'number', // speed, from 1 to 5
    knobs: { grain: ['lump', 'grains', 'dust'], bath: ['cold', 'warm', 'hot'] },
    laws: {
      surface: { predict: (c) => 1 + GRAIN.indexOf(c.grain) },
      heat: { predict: (c) => 1 + BATH.indexOf(c.bath) },
      both: { level: 1, predict: (c) => 1 + GRAIN.indexOf(c.grain) + BATH.indexOf(c.bath) },
      lumpStrong: { myth: true, predict: (c) => 3 - GRAIN.indexOf(c.grain) },
    },
  },
});

// -------------------------------------------------------------- mathematics
const mathematics = define('mathematics', {
  answer: {
    outcome: 'number', // you tap n times, it taps back
    knobs: { taps: range(1, 7) },
    laws: {
      line: { params: { a: [2, 3], b: [0, 1, 2] }, predict: (c, p) => p.a * c.taps + p.b },
      square: { level: 1, predict: (c) => c.taps ** 2 },
      triangle: { level: 2, predict: (c) => (c.taps * (c.taps + 1)) / 2 },
      double: { level: 1, predict: (c) => 2 ** c.taps },
      add: { params: { b: [1, 2, 3, 4] }, predict: (c, p) => c.taps + p.b },
    },
  },
  flock: {
    knobs: { members: range(1, 16) },
    laws: {
      multiples: { params: { k: [2, 3, 4, 5] }, predict: (c, p) => yes(c.members % p.k === 0) },
      primes: { level: 1, predict: (c) => yes(isPrime(c.members)) },
      squares: { level: 1, predict: (c) => yes(isSquare(c.members)) },
      odd: { predict: (c) => yes(c.members % 2 === 1) },
      atLeast: { params: { k: [3, 4, 5, 6] }, predict: (c, p) => yes(c.members >= p.k) },
    },
  },
  ratio: {
    knobs: { red: range(1, 6), white: range(1, 6) },
    laws: {
      proportion: { params: { k: [1, 2, 3] }, predict: (c, p) => yes(c.red >= p.k * c.white) },
      exact: { level: 1, params: { k: [2, 3] }, predict: (c, p) => yes(c.red === p.k * c.white || c.white === p.k * c.red) },
      difference: { myth: true, params: { k: [1, 2, 3] }, predict: (c, p) => yes(c.red - c.white >= p.k) },
      countRed: { myth: true, params: { k: [3, 4] }, predict: (c, p) => yes(c.red >= p.k) },
    },
  },
});

// -------------------------------------------------------------- the guilds
const bit = (n, i) => (n >> i) & 1;
const GRAINS = ['mud', 'sand', 'pebble'];
const LIGHT_DEPTH = { red: 1, orange: 2, green: 4, blue: 6 };
const cellRule = (n, more = {}) => ({ ...more, params: { n: [n] }, predict: (c) => yes(bit(n, (c.left === 'on') * 4 + (c.centre === 'on') * 2 + (c.right === 'on'))) });
const guilds = [
  ...define('computerScience', {
    cell: {
      knobs: { left: ['on', 'off'], centre: ['on', 'off'], right: ['on', 'off'] },
      // Twelve of the 256 rules: the ones a sentence can say.
      laws: {
        sides: cellRule(90), leftEdge: cellRule(60), rightEdge: cellRule(102), any: cellRule(254), one: cellRule(22), mixed: cellRule(126),
        odd: cellRule(150, { level: 1 }), chaos: cellRule(30, { level: 1 }), engine: cellRule(110, { level: 1 }), traffic: cellRule(184, { level: 1 }),
        copy: cellRule(204, { myth: true }), majority: cellRule(232, { myth: true }),
      },
    },
    loop: {
      outcome: 'number',
      knobs: { start: range(1, 4), repeats: range(0, 4) },
      laws: {
        addLoop: { params: { k: [1, 2, 3] }, predict: (c, p) => c.start + p.k * c.repeats },
        doubleLoop: { level: 1, predict: (c) => c.start * 2 ** c.repeats },
        once: { myth: true, params: { k: [1, 2, 3] }, predict: (c, p) => c.start + (c.repeats ? p.k : 0) },
      },
    },
  }),
  ...define('geology', {
    layers: {
      knobs: { depth: range(1, 6), beds: ['level', 'overturned'] },
      laws: {
        superposition: { params: { ash: [2, 3, 4] }, predict: (c, p) => ((c.beds === 'level') === (c.depth > p.ash) ? 'older' : 'younger') },
        deepOld: { myth: true, params: { ash: [2, 3, 4] }, predict: (c, p) => (c.depth > p.ash ? 'older' : 'younger') },
      },
    },
    river: {
      knobs: { grain: GRAINS, current: range(1, 4) },
      laws: {
        carries: { params: { k: [0, 1] }, predict: (c, p) => yes(c.current > GRAINS.indexOf(c.grain) + p.k) },
        anyCurrent: { myth: true, params: { k: [2, 3] }, predict: (c, p) => yes(c.current >= p.k) },
      },
    },
  }),
  ...define('marineScience', {
    deepLight: {
      knobs: { hue: Object.keys(LIGHT_DEPTH), depth: range(1, 6) },
      laws: {
        redFirst: { params: { clear: [0, 1] }, predict: (c, p) => yes(c.depth <= LIGHT_DEPTH[c.hue] - p.clear) },
        allEqual: { myth: true, params: { k: [2, 3, 4] }, predict: (c, p) => yes(c.depth <= p.k) },
      },
    },
  }),
  ...define('entomology', {
    chirp: {
      outcome: 'number',
      knobs: { degrees: range(10, 30, 5), singers: [1, 2, 3] },
      laws: {
        warmSong: { params: { a: [1, 2], b: [0, 5] }, predict: (c, p) => p.a * c.degrees - p.b },
        crowdSong: { myth: true, params: { a: [10, 20] }, predict: (c, p) => p.a * c.singers },
      },
    },
  }),
  ...define('veterinary', {
    dose: {
      knobs: { weight: range(1, 6), spoons: range(1, 8) },
      laws: {
        byWeight: { params: { k: [1, 2] }, predict: (c, p) => (c.spoons < p.k * c.weight ? 'tooLittle' : c.spoons <= p.k * c.weight + 1 ? 'cured' : 'tooMuch') },
        sameForAll: { myth: true, params: { k: [2, 3, 4] }, predict: (c, p) => (c.spoons < p.k ? 'tooLittle' : c.spoons <= p.k + 1 ? 'cured' : 'tooMuch') },
      },
    },
  }),
  ...define('medicine', {
    outbreak: {
      knobs: { contacts: [2, 4, 6, 8], immune: [0, 25, 50, 75] },
      laws: {
        openContacts: { params: { k: [1, 2, 3] }, predict: (c, p) => yes((c.contacts * (100 - c.immune)) / 100 > p.k) },
        contactsOnly: { myth: true, params: { k: [3, 5, 7] }, predict: (c, p) => yes(c.contacts > p.k) },
        anyImmune: { myth: true, predict: (c) => yes(c.immune === 0) },
      },
    },
    vaccine: {
      strand: 'selection', later: true,
      knobs: { changes: range(0, 4), antibodies: ['old', 'new'] },
      laws: {
        match: { params: { k: [0, 1, 2] }, predict: (c, p) => yes(c.antibodies === 'new' || c.changes <= p.k) },
        ageOnly: { myth: true, predict: (c) => yes(c.antibodies === 'new') },
        lasting: { myth: true, params: { k: [3] }, predict: (c, p) => yes(c.changes <= p.k) },
      },
    },
  }),
  ...define('microbiology', {
    colony: {
      outcome: 'number',
      knobs: { start: [1, 2, 3], hours: range(0, 6, 2) },
      laws: {
        doubling: { params: { every: [1, 2] }, predict: (c, p) => c.start * 2 ** (c.hours / p.every) },
        steady: { myth: true, params: { k: [1, 2, 3] }, predict: (c, p) => c.start + p.k * c.hours },
      },
    },
    resistance: {
      strand: 'selection', later: true,
      knobs: { resistant: [0, 1, 10], doses: range(0, 4) },
      laws: {
        selection: { params: { k: [1, 2, 3] }, predict: (c, p) => yes(c.resistant > 0 && c.doses >= p.k) },
        learning: { myth: true, params: { k: [1, 2, 3] }, predict: (c, p) => yes(c.doses >= p.k) },
      },
    },
  }),
  ...define('botany', {
    bloom: {
      knobs: { daylight: range(8, 16, 2), flash: ['no', 'yes'] },
      laws: {
        longNight: { params: { k: [10, 12, 14] }, predict: (c, p) => yes(c.flash === 'no' && 24 - c.daylight >= p.k) },
        shortNight: { level: 1, params: { k: [10, 12] }, predict: (c, p) => yes(c.flash === 'yes' || 24 - c.daylight <= p.k) },
        daylightOnly: { myth: true, params: { k: [10, 12, 14] }, predict: (c, p) => yes(c.daylight <= p.k) },
      },
    },
    fit: {
      strand: 'interaction', later: true,
      knobs: { tube: range(1, 4), tongue: range(1, 4) },
      laws: {
        match: { params: { k: [0, 1] }, predict: (c, p) => yes(Math.abs(c.tube - c.tongue) <= p.k) },
        reaches: { level: 1, predict: (c) => yes(c.tongue >= c.tube) },
        longer: { myth: true, params: { k: [2, 3] }, predict: (c, p) => yes(c.tongue >= p.k) },
      },
    },
  }),
  ...define('anthropology', {
    milk: {
      strand: 'culture',
      knobs: { age: ['child', 'adult'], herding: [0, 2, 5, 8], habit: ['yes', 'no'] },
      laws: {
        ancestry: { params: { k: [2, 5, 8] }, predict: (c, p) => yes(c.age === 'child' || c.herding >= p.k) },
        practice: { myth: true, predict: (c) => yes(c.age === 'child' || c.habit === 'yes') },
      },
    },
    tune: {
      strand: 'culture', later: true,
      knobs: { visits: range(0, 4), origin: ['shared', 'other'] },
      laws: {
        contact: { params: { k: [1, 2, 3] }, predict: (c, p) => yes(c.visits >= p.k) },
        blood: { myth: true, predict: (c) => yes(c.origin === 'shared') },
      },
    },
  }),
];

export const PHENOMENA = [...biology, ...physics, ...chemistry, ...mathematics, ...guilds];
export const phenomenon = (id) => PHENOMENA.find((p) => p.id === id);
export const phenomenaOf = (subject) => PHENOMENA.filter((p) => p.subject === subject);
// The first ones decide who a species is; later ones are added without changing it.
export const firstPhenomenaOf = (subject) => phenomenaOf(subject).filter((p) => !p.later);
export const laterPhenomenaOf = (subject) => phenomenaOf(subject).filter((p) => p.later);
