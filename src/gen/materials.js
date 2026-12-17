// MATERIALS (v4): what farms, gardens and reserves really give, by field.
//
// Before, every species gave a PART and an ESSENCE with made-up properties,
// whatever its discipline. Now each family also yields two real MATERIALS
// from its own field:
//   Chemistry  ELEMENTS (H, O, C, N, Na, Cl...): combined at the LAB BENCH
//              into real compounds, in the right proportions (atoms are never
//              created or destroyed), and those into more advanced ones.
//   Physics    COMPONENTS (magnet, lens, spring...): assembled into devices.
//   Math       PATTERNS (primes, Fibonacci, symmetry...): combined into tools
//              of calculation.
//   Biology    BIOLOGICAL MATERIALS (milk, wool, seeds, oil...).
//   Guilds     insects (honey, silk, beeswax), fossil beds (minerals, smelted
//              into elements), the deep sea (luciferin), parasites and germs
//              (antigens for vaccines), microbes (yeast, lactic bacteria,
//              penicillium, nitrogen fixers).
// The REACTIONS mix fields on purpose: a battery needs copper (chemistry) and
// acid; bread needs a microbe; a vaccine needs a germ and a doctor's care.
// Products are kept as items (techdata.js RECIPES with tags: null) and keep
// their real properties and uses.
import { hash32 } from '../rng.js';
import { branchOf } from '../species.js';

const E = (name, f, props, desc) => ({ name, f, kind: 'element', field: 'Chemistry', props, desc });
const C = (name, f, props, desc) => ({ name, f, kind: 'compound', field: 'Chemistry', props, desc });
const P = (name, props, desc) => ({ name, kind: 'component', field: 'Physics', props, desc });
const M = (name, props, desc) => ({ name, kind: 'pattern', field: 'Math', props, desc });
const B = (name, props, desc, field = 'Biology') => ({ name, kind: 'bio', field, props, desc });
const N = (name, f, props, desc) => ({ name, f, kind: 'mineral', field: 'Geology', props, desc });

export const MATS = {
  // elements
  H: E('HYDROGEN', 'H', ['gas', 'burns'], 'The lightest element. Two H atoms are in every water molecule.'),
  O: E('OXYGEN', 'O', ['gas', 'feeds fire'], 'Makes up a fifth of the air. Fire and breathing need it.'),
  C: E('CARBON', 'C', ['solid', 'burns'], 'The backbone of every living thing. Soot and diamond are both pure carbon.'),
  N: E('NITROGEN', 'N', ['gas', 'inert'], 'Most of the air. Plants need it, but cannot take it from the air themselves.'),
  Na: E('SODIUM', 'Na', ['metal', 'reacts with water'], 'A soft metal that fizzes in water. Half of table salt.'),
  Cl: E('CHLORINE', 'Cl', ['gas', 'toxic'], 'A choking green gas. Joined to sodium it becomes harmless salt.'),
  Ca: E('CALCIUM', 'Ca', ['metal'], 'Bones, shells and chalk are full of calcium.'),
  S: E('SULFUR', 'S', ['solid', 'yellow', 'burns'], 'Yellow, smelly when it burns. Found near volcanoes.'),
  Fe: E('IRON', 'Fe', ['metal', 'magnetic'], 'Strong and magnetic. It rusts in wet air.'),
  Cu: E('COPPER', 'Cu', ['metal', 'conducts'], 'Carries electricity better than almost anything. Wires are copper.'),
  K: E('POTASSIUM', 'K', ['metal', 'reacts with water'], 'A metal even wilder than sodium. Plants need it to grow.'),
  Mg: E('MAGNESIUM', 'Mg', ['metal', 'burns bright'], 'Burns with a blinding white light.'),
  // compounds
  water: C('WATER', 'H2O', ['liquid', 'neutral', 'dissolves'], 'Two hydrogens and one oxygen. Dissolves more things than any other liquid.'),
  salt: C('TABLE SALT', 'NaCl', ['crystal', 'neutral', 'preserves'], 'Draws water out of microbes: salted food keeps.'),
  co2: C('CARBON DIOXIDE', 'CO2', ['gas', 'puts out fire'], 'What you breathe out. Heavier than air: it smothers flames.'),
  methane: C('METHANE', 'CH4', ['gas', 'burns'], 'Swamp gas. Burns cleanly: a fuel.'),
  ammonia: C('AMMONIA', 'NH3', ['gas', 'base'], 'Pungent. Plants turn it into protein: the base of fertilisers.'),
  hcl: C('HYDROCHLORIC ACID', 'HCl', ['acid', 'corrosive'], 'A strong acid. Your stomach makes it to digest food.'),
  lye: C('LYE', 'NaOH', ['base', 'corrosive'], 'A strong base. Turns fats into soap.'),
  chalk: C('CHALK', 'CaCO3', ['solid', 'base'], 'Shells and limestone. Neutralises acid soils.'),
  rust: C('RUST', 'Fe2O3', ['solid', 'red'], 'Iron that met oxygen. A red pigment since the Stone Age.'),
  bluevit: C('COPPER SULFATE', 'CuSO4', ['blue crystal', 'kills fungi'], 'Bright blue. Farmers spray it on vines against fungus.'),
  saltpeter: C('SALTPETER', 'KNO3', ['crystal', 'oxidiser', 'fertiliser'], 'Feeds plants nitrogen and potassium at once.'),
  magnesia: C('MAGNESIA', 'MgO', ['white powder', 'base'], 'What is left when magnesium burns. Settles an upset stomach.'),
  soda: C('BAKING SODA', 'NaHCO3', ['powder', 'weak base'], 'Releases CO2 with acid: it makes cakes rise.'),
  sugar: C('GLUCOSE', 'C6H12O6', ['sweet', 'fuel'], 'The sugar every cell burns for energy. Plants make it from CO2 and water.'),
  ethanol: C('ETHANOL', 'C2H6O', ['liquid', 'burns', 'disinfects'], 'Made by yeast from sugar. Kills germs on skin.'),
  cacl2: C('CALCIUM CHLORIDE', 'CaCl2', ['crystal', 'melts ice'], 'Pulls water from the air; spread on icy roads.'),
  // physics components
  magnet: P('MAGNET', ['magnetic'], 'Lodestone from the creature\'s shell. Points north if it can swing.'),
  lens: P('LENS', ['bends light'], 'A clear, curved disc. Two of them make distant things close.'),
  spring: P('SPRING', ['elastic'], 'Stretches in proportion to the force (Hooke\'s law).'),
  quartz: P('QUARTZ CRYSTAL', ['piezoelectric'], 'Squeeze it and it makes a tiny voltage; give it a voltage and it ticks.'),
  mirror: P('MIRROR SCALE', ['reflects'], 'A scale so smooth it reflects almost all light.'),
  prism: P('PRISM', ['splits light'], 'Splits white light into a rainbow.'),
  // math patterns
  primes: M('PRIME SPOTS', ['2, 3, 5, 7, 11...'], 'Spots in prime numbers: only divisible by 1 and themselves.'),
  fibo: M('FIBONACCI SPIRAL', ['1, 1, 2, 3, 5, 8...'], 'Each number is the sum of the two before it.'),
  golden: M('GOLDEN RATIO', ['1.618...'], 'The ratio Fibonacci numbers creep towards.'),
  symmetry: M('SYMMETRY', ['mirror', 'rotation'], 'A pattern that looks the same after a flip or a turn.'),
  fractal: M('FRACTAL', ['self-similar'], 'The same shape at every scale, like a fern or a coastline.'),
  tiles: M('TESSELLATION', ['no gaps'], 'Shapes that cover a plane with no gaps: hexagons, triangles, squares.'),
  doubling: M('DOUBLING', ['1, 2, 4, 8, 16...'], 'Each step twice the last. Grows faster than you expect.'),
  // biology
  milk: B('MILK', ['food', 'protein'], 'Fed to the young. Bacteria can turn it into yogurt.'),
  wool: B('WOOL', ['fibre', 'warm'], 'Keratin fibres that trap air.'),
  seeds: B('SEEDS', ['food', 'starch'], 'Ground into flour; full of starch.'),
  oil: B('FAT', ['oily', 'fuel'], 'Stored energy. With lye it becomes soap.'),
  pollen: B('POLLEN', ['protein'], 'Male cells of plants. Bees collect it.'),
  // guild branches
  honey: B('HONEY', ['sweet', 'antiseptic'], 'Nectar that bees thicken. So sugary that microbes cannot live in it.', 'Entomology'),
  silk: B('SILK', ['fibre', 'strong'], 'Protein thread, stronger than steel of the same weight.', 'Entomology'),
  beeswax: B('BEESWAX', ['waxy', 'burns'], 'Bees build combs from it. Makes the best candles.', 'Entomology'),
  chitin: B('CHITIN', ['tough', 'light'], 'The armour of insects and crabs.', 'Entomology'),
  luciferin: B('LUCIFERIN', ['glows with O2'], 'With oxygen and an enzyme it gives cold light.', 'Marine biology'),
  antigen: B('WEAKENED GERM', ['triggers immunity'], 'A germ made harmless. The body learns to recognise it.', 'Medicine'),
  yeast: B('YEAST', ['ferments sugar'], 'A fungus: eats sugar, makes CO2 and ethanol.', 'Microbiology'),
  lacto: B('LACTIC BACTERIA', ['sours milk'], 'Turn the sugar of milk into acid: yogurt and cheese.', 'Microbiology'),
  penicillium: B('PENICILLIUM MOULD', ['kills bacteria'], 'The mould in which Fleming saw bacteria die (1928).', 'Microbiology'),
  rhizo: B('NITROGEN FIXERS', ['fix nitrogen'], 'Bacteria that pull nitrogen out of the air for plants.', 'Microbiology'),
  // geology
  hematite: N('HEMATITE', 'Fe2O3', ['mineral', 'iron ore'], 'Iron ore. Heat it with carbon and iron comes out.'),
  calcite: N('CALCITE', 'CaCO3', ['mineral', 'fizzes in acid'], 'The mineral of limestone and shells. Fizzes in acid.'),
  pyrite: N('PYRITE', 'FeS2', ['mineral', 'fool\'s gold'], 'Golden cubes of iron and sulfur.'),
  malachite: N('MALACHITE', 'Cu2CO3(OH)2', ['mineral', 'green'], 'Green copper ore.'),
  halite: N('HALITE', 'NaCl', ['mineral', 'salty'], 'Rock salt, left by dried-up seas.'),
  amber: N('AMBER', '', ['fossil resin'], 'Tree resin turned to stone. Sometimes an insect is trapped inside.'),
};

// What each discipline or branch can yield (two per family, chosen by hash).
const POOLS = {
  Chemistry: ['H', 'O', 'C', 'N', 'Na', 'Cl', 'Ca', 'S', 'Fe', 'Cu', 'K', 'Mg'],
  Physics: ['magnet', 'lens', 'spring', 'quartz', 'mirror', 'prism'],
  Math: ['primes', 'fibo', 'golden', 'symmetry', 'fractal', 'tiles', 'doubling'],
  Biology: ['milk', 'wool', 'seeds', 'oil', 'pollen'],
  insect: ['honey', 'silk', 'beeswax', 'chitin'],
  fossil: ['hematite', 'calcite', 'pyrite', 'malachite', 'halite', 'amber'],
  abyss: ['luciferin', 'chitin', 'oil'],
  parasite: ['antigen'],
  germ: ['antigen'],
  microbe: ['yeast', 'lacto', 'penicillium', 'rhizo'],
  flora: ['seeds', 'pollen', 'oil', 'sugar'],
  automata: ['primes', 'fractal', 'tiles', 'doubling', 'symmetry'],
};
// Elements come in pairs per harvest, H and O more often: they are in most compounds.
export function yieldsOf(sp) {
  const br = branchOf(sp);
  const pool = POOLS[br ? br.id : sp.disc] || POOLS.Biology;
  const h = hash32(sp.seed, sp.family, 7171);
  const a = pool[h % pool.length];
  let b = pool[(h >>> 8) % pool.length];
  if (b === a) b = pool[(pool.indexOf(a) + 1) % pool.length];
  return pool.length === 1 ? [a, a] : [a, b];
}
export const yieldAmount = (id) => (MATS[id]?.kind === 'element' ? (id === 'H' || id === 'O' ? 3 : 2) : 1);

// Called by farms: one harvest of a species' materials.
export function harvest(st, sp, n) {
  const ids = yieldsOf(sp);
  const id = ids[n % 2];
  const k = yieldAmount(id);
  st.mats ||= {};
  st.mats[id] = (st.mats[id] || 0) + k;
  (st.matsSeen ||= {})[id] = 1;
  return `+${k} ${MATS[id].f && MATS[id].kind === 'element' ? MATS[id].f : MATS[id].name}`;
}

// ---------------------------------------------------------------- reactions
// in: materials consumed; out: materials made; item: a RECIPES item made.
// eq: the balanced equation shown to the player. ask: for chemistry, the
// first time, the player balances it (logged, never scored).
const R = (id, field, inp, out, eq, text, extra = {}) => ({ id, field, in: inp, out: out || {}, eq, text, ...extra });
export const REACTIONS = [
  // elements -> compounds
  R('water', 'Chemistry', { H: 2, O: 1 }, { water: 1 }, '2 H + O -> H2O', 'Hydrogen burns in oxygen: a pop, and drops of water.', { ask: ['H + O', '2 H + O', '2 H + 2 O'], right: 1 }),
  R('salt', 'Chemistry', { Na: 1, Cl: 1 }, { salt: 1 }, 'Na + Cl -> NaCl', 'A wild metal and a toxic gas make... harmless table salt.', { ask: ['Na + Cl', '2 Na + Cl', 'Na + 2 Cl'], right: 0 }),
  R('co2', 'Chemistry', { C: 1, O: 2 }, { co2: 1 }, 'C + 2 O -> CO2', 'Carbon burns completely.', { ask: ['C + O', 'C + 2 O', '2 C + O'], right: 1 }),
  R('methane', 'Chemistry', { C: 1, H: 4 }, { methane: 1 }, 'C + 4 H -> CH4', 'The simplest fuel.', { ask: ['C + 2 H', 'C + 4 H', '4 C + H'], right: 1 }),
  R('ammonia', 'Chemistry', { N: 1, H: 3 }, { ammonia: 1 }, 'N + 3 H -> NH3', 'The Haber process (1909) does this at high pressure, and feeds half the world.', { ask: ['N + H', 'N + 3 H', '3 N + H'], right: 1 }),
  R('hcl', 'Chemistry', { H: 1, Cl: 1 }, { hcl: 1 }, 'H + Cl -> HCl', 'Dissolved in water: a strong acid.', { ask: ['H + Cl', '2 H + Cl', 'H + 2 Cl'], right: 0 }),
  R('lye', 'Chemistry', { Na: 1, O: 1, H: 1 }, { lye: 1 }, 'Na + O + H -> NaOH', 'A strong base.', { ask: ['Na + O + H', 'Na + 2 O', '2 Na + H'], right: 0 }),
  R('chalk', 'Chemistry', { Ca: 1, C: 1, O: 3 }, { chalk: 1 }, 'Ca + C + 3 O -> CaCO3', 'What shells are made of.', { ask: ['Ca + C + O', 'Ca + C + 3 O', 'Ca + 3 C + O'], right: 1 }),
  R('rust', 'Chemistry', { Fe: 2, O: 3 }, { rust: 1 }, '2 Fe + 3 O -> Fe2O3', 'Slow burning: iron meets oxygen.', { ask: ['Fe + O', '2 Fe + 3 O', '3 Fe + 2 O'], right: 1 }),
  R('bluevit', 'Chemistry', { Cu: 1, S: 1, O: 4 }, { bluevit: 1 }, 'Cu + S + 4 O -> CuSO4', 'Brilliant blue crystals.', { ask: ['Cu + S + O', 'Cu + S + 4 O', 'Cu + 4 S + O'], right: 1 }),
  R('saltpeter', 'Chemistry', { K: 1, N: 1, O: 3 }, { saltpeter: 1 }, 'K + N + 3 O -> KNO3', 'A fertiliser, and once the secret of gunpowder.', { ask: ['K + N + O', 'K + N + 3 O', 'K + 3 N + O'], right: 1 }),
  R('magnesia', 'Chemistry', { Mg: 1, O: 1 }, { magnesia: 1 }, 'Mg + O -> MgO', 'A blinding white flash.', { ask: ['Mg + O', 'Mg + 2 O', '2 Mg + O'], right: 0 }),
  R('soda', 'Chemistry', { Na: 1, H: 1, C: 1, O: 3 }, { soda: 1 }, 'Na + H + C + 3 O -> NaHCO3', 'Baking soda.'),
  R('sugar', 'Chemistry', { co2: 6, water: 6 }, { sugar: 1, O: 12 }, '6 CO2 + 6 H2O -> C6H12O6 + 6 O2', 'Photosynthesis, done by hand: every atom of carbon, hydrogen and oxygen is still there.'),
  // compounds -> more advanced
  R('neutral', 'Chemistry', { hcl: 1, lye: 1 }, { salt: 1, water: 1 }, 'HCl + NaOH -> NaCl + H2O', 'Acid + base = salt + water. The two corrosive liquids cancel out: NEUTRALISATION.'),
  R('fizz', 'Chemistry', { soda: 1, hcl: 1 }, { salt: 1, water: 1, co2: 1 }, 'NaHCO3 + HCl -> NaCl + H2O + CO2', 'It foams: the CO2 escapes as bubbles.'),
  R('cacl2', 'Chemistry', { chalk: 1, hcl: 2 }, { cacl2: 1, water: 1, co2: 1 }, 'CaCO3 + 2 HCl -> CaCl2 + H2O + CO2', 'Acid eats chalk: why acid rain damages statues.'),
  // geology: smelting ores
  R('smelt', 'Geology', { hematite: 2, C: 3 }, { Fe: 4, co2: 3 }, '2 Fe2O3 + 3 C -> 4 Fe + 3 CO2 (heat)', 'Smelting: carbon steals the oxygen from iron ore. The Iron Age began here.'),
  R('limekiln', 'Geology', { calcite: 1 }, { chalk: 1 }, 'CALCITE (CaCO3) -> CHALK (CaCO3)', 'Same formula, different look: the mineral calcite IS chalk, crushed. Only its form changes.'),
  R('copperore', 'Geology', { malachite: 1, C: 1 }, { Cu: 2, co2: 2, water: 1 }, 'Cu2CO3(OH)2 + C -> 2 Cu + 2 CO2 + H2O', 'Green stone in, red copper out: how copper was first found.'),
  R('rocksalt', 'Geology', { halite: 1 }, { Na: 1, Cl: 1 }, 'NaCl -> Na + Cl (electricity)', 'Electrolysis splits molten salt into its elements.'),
  R('pyrite', 'Geology', { pyrite: 1 }, { Fe: 1, S: 2 }, 'FeS2 -> Fe + 2 S (heat)', 'Roasted fool\'s gold gives iron and sulfur.'),
  // physics devices (items)
  R('telescope', 'Physics', { lens: 2 }, {}, 'LENS + LENS -> TELESCOPE', 'Galileo pointed one at Jupiter in 1610 and saw four moons.', { item: 'telescope' }),
  R('compass', 'Physics', { magnet: 1, Fe: 1 }, {}, 'MAGNET + IRON NEEDLE -> COMPASS', 'A magnetised needle swings to face north.', { item: 'compass' }),
  R('battery', 'Physics', { Cu: 1, Fe: 1, hcl: 1 }, {}, 'Cu | acid | Fe -> BATTERY', 'Two different metals in acid: Volta\'s pile (1800). Electrons flow from iron to copper.', { item: 'battery' }),
  R('motor', 'Physics', { magnet: 1, Cu: 2, spring: 1 }, {}, 'MAGNET + COPPER COIL + SPRING -> DYNAMO', 'Spin a coil near a magnet and a current flows (Faraday, 1831).', { item: 'dynamo' }),
  R('spectro', 'Physics', { prism: 1, lens: 1 }, {}, 'PRISM + LENS -> SPECTROSCOPE', 'Every substance shines its own colours: a fingerprint of light.', { item: 'spectro' }),
  R('scale', 'Physics', { spring: 1, mirror: 1 }, {}, 'SPRING + MIRROR -> SPRING BALANCE', 'Weighs things by how far a spring stretches; a mirror on the spring throws a light beam on a scale, so tiny stretches show.', { item: 'balance' }),
  R('clock', 'Physics', { quartz: 1, battery: 0, Cu: 1 }, {}, 'QUARTZ + COPPER -> QUARTZ CLOCK', 'Quartz ticks 32,768 times a second when a voltage drives it.', { item: 'qclock' }),
  // math tools (items)
  R('cipher', 'Math', { primes: 2 }, {}, 'PRIMES x PRIMES -> CODEBOOK', 'Multiplying two big primes is easy; undoing it is very hard. Internet security works this way.', { item: 'codebook' }),
  R('rule', 'Math', { doubling: 1, golden: 1 }, {}, 'DOUBLING + RATIO -> SLIDE RULE', 'Logarithms turn multiplying into adding: the slide rule took people to the Moon.', { item: 'sliderule' }),
  R('graph', 'Math', { symmetry: 1, tiles: 1 }, {}, 'SYMMETRY + GRID -> GRAPH PAPER', 'A grid makes patterns in data visible.', { item: 'graph' }),
  R('mapgrid', 'Math', { fractal: 1, tiles: 1 }, {}, 'FRACTAL + GRID -> SURVEY MAP', 'Coastlines are fractals: the closer you look, the longer they get.', { item: 'survey' }),
  R('sunflower', 'Math', { fibo: 1, golden: 1 }, {}, 'FIBONACCI + GOLDEN RATIO -> SEED PLANNER', 'Sunflowers pack seeds at the golden angle: no gaps, no waste.', { item: 'planner' }),
  // biology and the guilds (items and materials)
  R('soap', 'Chemistry', { oil: 1, lye: 1 }, {}, 'FAT + NaOH -> SOAP', 'Saponification: soap grabs grease with one end and water with the other.', { item: 'soap' }),
  R('yogurt', 'Microbiology', { milk: 1, lacto: 1 }, {}, 'MILK + LACTIC BACTERIA -> YOGURT', 'The bacteria eat the milk sugar and make acid: the milk thickens and keeps.', { item: 'yogurt' }),
  R('bread', 'Microbiology', { seeds: 1, yeast: 1, water: 1 }, { co2: 1 }, 'FLOUR + YEAST + WATER -> BREAD + CO2', 'The yeast breathes out CO2 and the dough rises.', { item: 'bread' }),
  R('ferment', 'Microbiology', { sugar: 1, yeast: 1 }, { ethanol: 2, co2: 2 }, 'C6H12O6 -> 2 C2H6O + 2 CO2', 'Fermentation: count the atoms, they all add up.'),
  R('penicillin', 'Microbiology', { penicillium: 1, sugar: 1 }, {}, 'PENICILLIUM + SUGAR BROTH -> PENICILLIN', 'Fleming\'s mould, grown in broth. It kills bacteria, NOT viruses.', { item: 'penicillin' }),
  R('fertiliser', 'Microbiology', { rhizo: 1, seeds: 1 }, {}, 'NITROGEN FIXERS + SEEDS -> INOCULATED SEEDS', 'Bacteria on the roots feed the plant nitrogen from the air.', { item: 'inoculant' }),
  R('fertchem', 'Chemistry', { ammonia: 1, saltpeter: 1 }, {}, 'NH3 + KNO3 -> FERTILISER', 'Nitrogen and potassium for your gardens.', { item: 'fertiliser' }),
  R('vaccine', 'Medicine', { antigen: 1, water: 1 }, {}, 'WEAKENED GERM + WATER -> VACCINE', 'Jenner (1796): a harmless version teaches the body to fight the real thing.', { item: 'vaccine' }),
  R('candle', 'Entomology', { beeswax: 1, silk: 1 }, {}, 'BEESWAX + SILK WICK -> CANDLE', 'Wax melts, climbs the wick and burns.', { item: 'candle' }),
  R('suture', 'Entomology', { silk: 1, ethanol: 1 }, {}, 'SILK + ETHANOL -> STERILE SUTURE', 'Silk thread, disinfected, to close wounds.', { item: 'suture' }),
  R('honeyb', 'Entomology', { honey: 1, pollen: 1 }, {}, 'HONEY + POLLEN -> BEE BREAD', 'What bees feed their larvae. Creatures love it.', { item: 'beebread' }),
  R('glowstick', 'Marine biology', { luciferin: 1, O: 1 }, {}, 'LUCIFERIN + O -> COLD LIGHT', 'Light without heat, as deep-sea animals make it.', { item: 'coldlight' }),
  R('flash', 'Chemistry', { magnesia: 0, Mg: 2, O: 2 }, { magnesia: 2 }, '2 Mg + 2 O -> 2 MgO + LIGHT', 'Old cameras used burning magnesium as a flash.', { item: 'flare' }),
  // every material has a use (revision 2026-12): wool, chitin, amber and the
  // products of the chemistry bench go somewhere
  R('brine', 'Chemistry', { salt: 1, water: 1 }, {}, 'NaCl + H2O -> BRINE', 'Salt draws the water out of microbes: food kept in brine does not spoil.', { item: 'preserve' }),
  R('burn', 'Chemistry', { methane: 1, O: 4 }, { co2: 1, water: 2 }, 'CH4 + 4 O -> CO2 + 2 H2O + HEAT', 'Burning swamp gas: count the atoms, nothing is lost.'),
  R('ochre', 'Chemistry', { rust: 1, oil: 1 }, {}, 'Fe2O3 + OIL -> RED PAINT', 'Rust ground in oil: the red of cave paintings, 40,000 years ago.', { item: 'paint' }),
  R('bordeaux', 'Chemistry', { bluevit: 1, water: 1 }, {}, 'CuSO4 + WATER -> FUNGICIDE SPRAY', 'Copper sulfate in water stops fungi: farmers have sprayed vines with it since 1880.', { item: 'fungicide' }),
  R('felt', 'Biology', { wool: 2, water: 1 }, {}, 'WOOL + WATER (rubbed) -> FELT', 'Wet wool, rubbed: the tiny scales on each fibre lock together.', { item: 'felt' }),
  R('chitosan', 'Entomology', { chitin: 1, lye: 1 }, {}, 'CHITIN + NaOH -> CHITOSAN', 'Lye turns insect armour into chitosan, which stops bleeding: it is used in wound dressings.', { item: 'chitosan' }),
  R('heatpack', 'Chemistry', { cacl2: 1, water: 1 }, {}, 'CaCl2 + H2O -> HEAT PACK', 'Calcium chloride gives off heat as it dissolves: squeeze the pack and it warms your hands.', { item: 'heatpack' }),
  R('antacid', 'Medicine', { magnesia: 1, water: 1 }, {}, 'MgO + H2O -> MILK OF MAGNESIA', 'Magnesium hydroxide neutralises stomach acid: a base against an acid.', { item: 'antacid' }),
  R('static', 'Physics', { amber: 1, wool: 1 }, {}, 'AMBER + WOOL (rubbed) -> CHARGED ROD', 'Rubbed amber pulls bits of straw. The Greek for amber, elektron, gave its name to electricity.', { item: 'electroscope' }),
].map((r) => ({ ...r, in: Object.fromEntries(Object.entries(r.in).filter(([, n]) => n > 0)) }));

export const reactionById = (id) => REACTIONS.find((r) => r.id === id);
export const has = (st, inp) => Object.entries(inp).every(([id, n]) => (st.mats?.[id] || 0) >= n);
// Reactions shown at the bench: those whose ingredients you have all met.
export const knownReactions = (st) => REACTIONS.filter((r) => Object.keys(r.in).every((id) => st.matsSeen?.[id]));
export const matLabel = (id, n = 1) => `${n > 1 ? `${n} ` : ''}${MATS[id].kind === 'element' ? MATS[id].f : MATS[id].name}`;

export function react(st, r) {
  if (!has(st, r.in)) return false;
  for (const [id, n] of Object.entries(r.in)) st.mats[id] -= n;
  for (const [id, n] of Object.entries(r.out)) { st.mats[id] = (st.mats[id] || 0) + n; st.matsSeen[id] = 1; }
  if (r.item) { st.items ||= {}; st.items[r.item] = (st.items[r.item] || 0) + 1; } // (st.recipes is the MIX book: bench reactions are not mixes)
  (st.reacted ||= {})[r.id] = 1;
  return true;
}
