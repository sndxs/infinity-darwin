// All bio-inspired technology, essences, mixtures and medicine data.
//
// TECH LINES. Every family of a world inspires one tech line. Animal lines are
// chosen by the family's discipline and habitat (two lines per pair, so the
// families that share both get different ones); plant lines by discipline.
// Each line has three items, one per level, and every item stays active once
// built. A line also defines its two remnants: the PART (used to build the
// line's items and run its machine) and the ESSENCE (a substance with two
// chemical properties, mixed with other species' essences at the lab).
//
// Effects (fx) use a small vocabulary that the game implements in one place
// (gen/effects.js). fxText() turns any fx into readable text.

export const TAGS = ['bitter', 'sweet', 'sour', 'salty', 'fragrant', 'glowing', 'sticky', 'fizzy'];

import { T as tr } from '../i18n.js';

const L = (name, desc, fx) => ({ name, desc, fx });

export const ANIMAL_LINES = {
  Biology: {
    grass: [
      { id: 'root', name: 'Root Sense', part: 'shed claw sheath', essence: { name: 'earth musk', tags: ['fragrant', 'salty'] }, product: 'soil probes',
        items: [L('Claw Trowel', 'Digs open supply crates without breaking what is inside.', { forage: 0.5 }),
          L('Scent Map', 'Smells buried supplies the way it smells buried roots.', { crateRadar: 1 }),
          L('Burrow Compass', 'Feels the ground: you glide through tall grass and its creatures come closer.', { stride: ['grass'], attract: { hab: 'grass', x: 1.4 } })] },
      { id: 'grain', name: 'Grain Sorter', part: 'dropped seed cache', essence: { name: 'grain oil', tags: ['sweet', 'sticky'] }, product: 'seed mix',
        items: [L('Pouch Feeder', 'Sorts seeds as you walk and packs them into bait.', { gen: { item: 'bait', every: 120 } }),
          L('Treat Dispenser', 'Releases the exact grains grassland creatures love.', { patience: { n: 2, scope: 'hab', hab: 'grass' } }),
          L('Harvest Mill', 'Your mill design, built and run by the BIOTECH LAB: you earn a royalty on the seed mix it sells.', { income: { cr: 15, every: 150 } })] },
    ],
    forest: [
      { id: 'ambush', name: 'Ambush Optics', part: 'shed eyelid scale', essence: { name: 'eye-shine oil', tags: ['glowing', 'bitter'] }, product: 'night lenses',
        items: [L("Stalker's Monocle", 'Catches one more detail the moment you meet a creature.', { extraObs: 1 }),
          L('Leaf Blind', 'You watch unseen: your first OBSERVE costs no patience.', { freeWatch: 1 }),
          L('Predator Eye', 'Spots the rare ones, and catches one case that breaks a wrong idea.', { strike: 1, rare: 0.3 })] },
      { id: 'spore', name: 'Spore Culture', part: 'spore sac', essence: { name: 'mycelium', tags: ['sour', 'sticky'] }, product: 'mushroom cultures',
        items: [L('Culture Dish', 'Grows cells from what creatures shed while you watch them.', { autoDna: 0.3 }),
          L('Antiseptic Mould', 'A mould whose juice kills germs on your hands: no fevers from sick animals.', { immune: 'fever' }),
          L('Living Lab', 'A self-growing swab culture: new swabs sprout as you walk.', { gen: { item: 'swab', every: 100 } })] },
    ],
    desert: [
      { id: 'water', name: 'Water Cell', part: 'shed winter coat', essence: { name: 'body salt water', tags: ['salty', 'sweet'] }, product: 'canteens',
        items: [L('Fat Canteen', 'Never thirsty: you cross desert scrub at a run.', { stride: ['desert'] }),
          L('Dew Collector', 'Condenses dew into sweet bait every morning.', { gen: { item: 'bait', every: 100 } }),
          L('Oasis Still', 'The lab builds stills from your design and sells clean water to travellers: you earn a royalty.', { income: { cr: 20, every: 180 } })] },
      { id: 'venom', name: 'Venom Lab', part: 'shed fang', essence: { name: 'venom', tags: ['bitter', 'fizzy'] }, product: 'antivenom kits', venomous: true,
        items: [L('Fang Syringe', 'A hollow fang: draws DNA without using a swab, often.', { swabSave: 0.4 }),
          L('Antivenom Kit', 'Antivenom you always carry, used at once after a bite: poison no longer harms you.', { immune: 'poison' }),
          L('Snakebite Clinic', 'Field medicine kit: treatments often save the medicine.', { vet: 0.5 })] },
    ],
    water: [
      { id: 'gill', name: 'Gill Filter', part: 'shed filter bristle', essence: { name: 'plankton paste', tags: ['salty', 'glowing'] }, product: 'filter masks',
        items: [L('Gill Mask', 'Breathe while you swim: swim at walking speed.', { swim: 1 }),
          L('Plankton Net', 'Feeds the water around you: water species come closer.', { attract: { hab: 'water', x: 1.5 } }),
          L('Rebreather', 'Breathing gear shaped like gills: sprint while swimming.', { swim: 3 })] },
      { id: 'nursery', name: 'Shell Nursery', part: 'egg shell', essence: { name: 'egg jelly', tags: ['sweet', 'sticky'] }, product: 'pearls',
        items: [L('Egg Incubator', 'Young ones hatch nearby: you meet bigger groups.', { group: 0.3 }),
          L('Nursery Pool', 'A warm pool that makes water creatures relaxed.', { patience: { n: 2, scope: 'hab', hab: 'water' } }),
          L('Pearl Farm', 'Coats every product in nacre: products are worth more.', { product: 0.3 })] },
    ],
  },
  Math: {
    grass: [
      { id: 'flock', name: 'Flock Counter', part: 'pattern feather', essence: { name: 'flock pheromone', tags: ['fragrant', 'sour'] }, product: 'tally sticks',
        items: [L('Tally Feather', 'Counts carefully: records one case that breaks a wrong idea.', { strike: 1 }),
          L('Flock Radar', 'Finds the odd one out in every flock: rare species more often.', { rare: 0.35 }),
          L('Census Drone', 'Counts the area for you: tells you who lives here and adds a first observation.', { extraObs: 1, sense: 1 })] },
      { id: 'spiral', name: 'Spiral Gauge', part: 'spiral horn', essence: { name: 'nacre', tags: ['salty', 'glowing'] }, product: 'ratio gauges',
        items: [L('Golden Gauge', 'Helps you set up the first experiment: your first TEST costs no patience.', { freeTest: 1 }),
          L('Spiral Lens', 'Grows a new lens along a golden spiral every so often.', { gen: { item: 'lens', every: 250 } }),
          L('Fibonacci Engine', 'Finds two cases that break wrong ideas, from what the creature does.', { strike: 2 })] },
    ],
    forest: [
      { id: 'camo', name: 'Pattern Bark', part: 'patterned scale', essence: { name: 'bark resin', tags: ['sticky', 'bitter'] }, product: 'camo cloth',
        items: [L('Camo Patch', 'Breaks up your outline: every creature stays a bit longer.', { patience: { n: 1, scope: 'all' } }),
          L('Hex Cloak', 'A cloak of hexagons for the forest floor.', { patience: { n: 2, scope: 'hab', hab: 'forest' } }),
          L('Mimic Suit', 'Looks like one of them: groups gather around you.', { group: 0.4 })] },
      { id: 'colony', name: 'Colony Mind', part: 'colony marker', essence: { name: 'trail pheromone', tags: ['fragrant', 'fizzy'] }, product: 'route maps',
        items: [L('Trail Marker', 'Ants always find flowers: points to the nearest rare plant.', { floraRadar: 1 }),
          L('Ant Router', 'Shortest paths through the undergrowth: run through ferns.', { stride: ['forest'] }),
          L('Colony Brain', 'Many small helpers keep things calm while you work: your first two TESTS cost no patience.', { freeTest: 2 })] },
    ],
    desert: [
      { id: 'dune', name: 'Dune Grid', part: 'grid scale', essence: { name: 'dune salt', tags: ['salty', 'sour'] }, product: 'sand clocks',
        items: [L('Sand Clock', 'Times your lures: they last twice as long.', { lureTime: 2 }),
          L('Grid Map', 'Divides the land into squares and finds the crates in them.', { crateRadar: 1 }),
          L('Mirage Solver', 'Sees past illusions: two extra observations at the start.', { extraObs: 2 })] },
      { id: 'star', name: 'Star Navigator', part: 'shed spotted skin', essence: { name: 'night ink', tags: ['glowing', 'sour'] }, product: 'star charts',
        items: [L('Track Chart', 'Reads tracks and droppings: tells you who lives in each place you meet.', { sense: 1 }),
          L('Owl Ear', 'Hears the quiet ones rustle: rare species show themselves more often.', { rare: 0.3 }),
          L('Astrolabe', 'Finds the quickest way back to the last field station (menu: RETURN). The trip still takes time.', { beacon: 1 })] },
    ],
    water: [
      { id: 'shoal', name: 'Shoal Mind', part: 'shed sensor scale', essence: { name: 'shoal oil', tags: ['salty', 'fizzy'] }, product: 'sonar buoys',
        items: [L('Lateral Line', 'Feel the water move: swim at walking speed.', { swim: 1 }),
          L('Shoal Counter', 'Counts a whole shoal at a glance: one extra observation.', { extraObs: 1 }),
          L('School Sonar', 'Calls the school: more water encounters and more rare ones.', { attract: { hab: 'water', x: 1.5 }, rare: 0.3 })] },
      { id: 'tide', name: 'Tide Table', part: 'tide shell', essence: { name: 'tide salt', tags: ['salty', 'bitter'] }, product: 'tide tables',
        items: [L('Beach Comb', 'Combing the tideline turns up a lens now and then.', { gen: { item: 'lens', every: 300 } }),
          L('Rhythm Chart', 'Lures timed to the creatures\' daily rhythm last twice as long.', { lureTime: 2 }),
          L('Tidal Predictor', 'Predicts market tides: products sell for 25% more.', { sell: 0.25 })] },
    ],
  },
  Physics: {
    grass: [
      { id: 'spring', name: 'Spring Leg', part: 'moulted leg casing', essence: { name: 'elastic gel', tags: ['sticky', 'fizzy'] }, product: 'spring boots',
        items: [L('Spring Insoles', 'Bouncy steps: you run through tall grass.', { stride: ['grass'] }),
          L('Bounce Pads', 'Hop up for a look: your first OBSERVE costs no patience.', { freeWatch: 1 }),
          L('Kangaroo Frame', 'Giant leaps across grass and desert alike.', { stride: ['grass', 'desert'] })] },
      { id: 'static', name: 'Static Fur', part: 'shed static fur', essence: { name: 'ion dust', tags: ['fizzy', 'bitter'] }, product: 'static brushes',
        items: [L('Static Comb', 'Static picks up loose cells: samples often cost no swab.', { swabSave: 0.5 }),
          L('Charge Collector', 'Your battery design, made and sold by the lab: a royalty as you walk.', { income: { cr: 10, every: 100 } }),
          L('Lightning Rod', 'Powers your machines: products are worth 25% more.', { product: 0.25 })] },
    ],
    forest: [
      { id: 'echo', name: 'Echo Sense', part: 'shed ear tuft', essence: { name: 'echo wax', tags: ['sticky', 'sour'] }, product: 'sonar clickers',
        items: [L('Clicker', 'Echoes reveal who lives here, every time you meet a creature.', { sense: 1 }),
          L('Echo Map', 'Echoes bounce off big flowers: points to the nearest rare plant.', { floraRadar: 1 }),
          L('Sonar Headset', 'Hears the hidden ones: rare species and one extra observation.', { rare: 0.4, extraObs: 1 })] },
      { id: 'glow', name: 'Glow Organ', part: 'glowing moult', essence: { name: 'luciferin', tags: ['glowing', 'sweet'] }, product: 'glow lamps',
        items: [L('Glow Lamp', 'A soft light that calms forest creatures.', { patience: { n: 2, scope: 'hab', hab: 'forest' } }),
          L('Firefly Signal', 'Blinks the forest code: forest species come to you.', { attract: { hab: 'forest', x: 1.5 } }),
          L('Cold Light Lantern', 'Lights up crates and rare plants from afar.', { crateRadar: 1, floraRadar: 1 })] },
    ],
    desert: [
      { id: 'mirror', name: 'Heat Shield', part: 'mirror scale', essence: { name: 'mirror wax', tags: ['glowing', 'salty'] }, product: 'solar mirrors',
        items: [L('Mirror Mask', 'A shiny face shield: germs from sick animals cannot reach you, so no fever.', { immune: 'fever' }),
          L('Solar Mirror', 'The lab builds solar mirrors from your design: a small royalty.', { income: { cr: 15, every: 150 } }),
          L('Solar Furnace', 'Bakes products hard and bright: worth 40% more.', { product: 0.4 })] },
      { id: 'sand', name: 'Sand Swimmer', part: 'smooth scale', essence: { name: 'sand oil', tags: ['sticky', 'salty'] }, product: 'sand skis',
        items: [L('Sand Skis', 'Slide over the dunes: run through desert scrub.', { stride: ['desert'] }),
          L('Vibration Sensor', 'Feels footsteps under the sand: rare species more often.', { rare: 0.3 }),
          L('Dune Glider', 'Glide fast over the sand on the way back to the last field station (menu: RETURN).', { beacon: 1 })] },
    ],
    water: [
      { id: 'fin', name: 'Hydro Fin', part: 'loose fin spine', essence: { name: 'fin oil', tags: ['salty', 'sweet'] }, product: 'flippers',
        items: [L('Fin Blades', 'Swim at walking speed.', { swim: 1 }),
          L('Turbo Flippers', 'More water encounters as you cover more water.', { swim: 2 }),
          L('Jet Fins', 'Sprint while swimming.', { swim: 3 })] },
      { id: 'bladder', name: 'Pressure Diver', part: 'floating egg case', essence: { name: 'egg-case gas', tags: ['fizzy', 'salty'] }, product: 'dive tanks',
        items: [L('Air Bladder', 'Keeps you warm and afloat: no more chills.', { immune: 'chill' }),
          L('Dive Tank', 'Dive deeper: water species more often.', { attract: { hab: 'water', x: 1.4 } }),
          L('Bathysphere', 'Visits the deep: rare species much more often.', { rare: 0.45 })] },
    ],
  },
  Chemistry: {
    grass: [
      { id: 'musk', name: 'Pheromone Musk', part: 'scent-marked twig', essence: { name: 'musk', tags: ['fragrant', 'sweet'] }, product: 'perfumes',
        items: [L('Calm Spray', 'A whiff of calm: every creature stays a bit longer.', { patience: { n: 1, scope: 'all' } }),
          L('Musk Diffuser', 'A stronger calming scent that spreads over open grassland.', { patience: { n: 3, scope: 'hab', hab: 'grass' } }),
          L('Love Potion', 'Courtship in the air: groups are bigger.', { group: 0.5 })] },
      { id: 'acid', name: 'Acid Gland', part: 'acid-etched shell', essence: { name: 'acid', tags: ['sour', 'fizzy'] }, product: 'etching kits',
        items: [L('Litmus Strips', 'Quick chemical checks: your first TEST is free.', { freeTest: 1 }),
          L('Acid Etcher', 'Etches the truth: rules out one wrong idea.', { strike: 1 }),
          L('Catalyst Core', 'Speeds up your machines: products are worth 50% more.', { product: 0.5 })] },
    ],
    forest: [
      { id: 'resin', name: 'Resin Weaver', part: 'resin bead', essence: { name: 'amber resin', tags: ['sticky', 'fragrant'] }, product: 'amber',
        items: [L('Amber Trap', 'Sticky amber holds what creatures drop: more remnants.', { remnant: 0.15 }),
          L('Resin Seal', 'Seals your skin against stinging plants.', { immune: 'rash' }),
          L('Amber Vault', 'Preserves products in amber: worth 30% more, sell for 10% more.', { product: 0.3, sell: 0.1 })] },
      { id: 'frog', name: 'Toxin Skin', part: 'shed toxic skin', essence: { name: 'frog toxin', tags: ['bitter', 'glowing'] }, product: 'blow darts', venomous: true,
        items: [L('Toxin Gloves', 'Thick gloves, tested against its toxin: poison cannot touch you.', { immune: 'poison' }),
          L('Sleep Dart', 'A sleepy creature is easy to watch: two free OBSERVEs.', { freeWatch: 2 }),
          L('Toxin Library', 'Knows every poison: EXAMINE shows two symptoms, medicine often saved.', { examine: 2, vet: 0.3 })] },
    ],
    desert: [
      { id: 'salt', name: 'Salt Crust', part: 'salt crystal', essence: { name: 'brine', tags: ['salty', 'sour'] }, product: 'salt blocks',
        items: [L('Salt Lick', 'Grows salt bait in the sun.', { gen: { item: 'bait', every: 90 } }),
          L('Brine Pickler', 'Pickles products: worth 25% more.', { product: 0.25 }),
          L('Crystal Garden', 'The lab grows salt crystals your way and sells them to collectors: you earn a royalty.', { income: { cr: 25, every: 200 } })] },
      { id: 'beetle', name: 'Fire Beetle', part: 'shed shell plate', essence: { name: 'hot spray', tags: ['fizzy', 'bitter'] }, product: 'hand warmers',
        items: [L('Hand Warmer', 'A chemical heater: never chilled after swimming.', { immune: 'chill' }),
          L('Spray Repellent', 'Half of all illnesses bounce off you.', { resist: 0.5 }),
          L('Bombardier Engine', 'A spray-powered sprint through grass and desert.', { stride: ['grass', 'desert'] })] },
    ],
    water: [
      { id: 'ink', name: 'Ink Sac', part: 'ink-stained sand', essence: { name: 'ink', tags: ['bitter', 'sticky'] }, product: 'ink',
        items: [L('Ink Pen', 'Writes down cells: observing often gives a free DNA sample.', { autoDna: 0.3 }),
          L('Smoke Ink', 'A dark cloud where water creatures feel safe.', { patience: { n: 2, scope: 'hab', hab: 'water' } }),
          L('Cloud Generator', 'Spreads lure scent far: lures last three times longer.', { lureTime: 3 })] },
      { id: 'bubble', name: 'Bubble Gland', part: 'foam nest', essence: { name: 'foam', tags: ['fizzy', 'sweet'] }, product: 'soaps',
        items: [L('Bubble Wash', 'Washes off stinging plant oils: no more rashes.', { immune: 'rash' }),
          L('Foam Raft', 'Ride on foam: more water encounters as you swim further.', { swim: 2 }),
          L('Soap Factory', 'Clean products sell for 30% more.', { sell: 0.3 })] },
    ],
  },
};

export const PLANT_LINES = {
  Biology: [
    { id: 'nectar', name: 'Nectar Bloom', part: 'petal', essence: { name: 'nectar', tags: ['sweet', 'fragrant'] }, product: 'honey',
      items: [L('Nectar Bait', 'Brews bait from nectar as you walk.', { gen: { item: 'bait', every: 70 } }),
        L('Bee Lure', 'Bees and grass creatures follow the scent.', { attract: { hab: 'grass', x: 1.3 } }),
        L('Honey Press', 'Your hive design, run by beekeepers who share the honey money with you.', { income: { cr: 12, every: 100 } })] },
    { id: 'herb', name: 'Healing Leaf', part: 'leaf', essence: { name: 'leaf sap', tags: ['bitter', 'sour'] }, product: 'herbal tea',
      items: [L('Herbal Pouch', 'Keeps a third of illnesses away.', { resist: 0.3 }),
        L('Poultice', 'Soothes stinging plants: no more rashes.', { immune: 'rash' }),
        L('Herbal Pharmacy', 'EXAMINE shows two symptoms and treatments often save medicine.', { examine: 2, vet: 0.4 })] },
    { id: 'rootsap', name: 'Fast Root', part: 'root tip', essence: { name: 'root sap', tags: ['sweet', 'salty'] }, product: 'growth tonic',
      items: [L('Root Graft', 'Roots catch what falls: a few more remnants.', { remnant: 0.1 }),
        L('Growth Hormone', 'Populations grow: bigger groups.', { group: 0.3 }),
        L('Hydroponic Bed', 'Grows swab cotton as you travel.', { gen: { item: 'swab', every: 120 } })] },
    { id: 'seedbank', name: 'Seed Bank', part: 'seed', essence: { name: 'seed oil', tags: ['sticky', 'sweet'] }, product: 'seed packets',
      items: [L('Seed Vault', 'Seeds call to their own kind: points to the nearest rare plant.', { floraRadar: 1 }),
        L('Gene Library', 'A library of genes: observing often gives a free DNA sample.', { autoDna: 0.4 }),
        L('Ark Archive', 'Everything known, at hand: one wrong idea ruled out and one extra observation.', { strike: 1, extraObs: 1 })] },
  ],
  Math: [
    { id: 'fractal', name: 'Fractal Fern', part: 'frond', essence: { name: 'fern spores', tags: ['sour', 'glowing'] }, product: 'fractal prints',
      items: [L('Fractal Print', 'Self-similar patterns rule out one wrong idea.', { strike: 1 }),
        L('Frond Counter', 'One extra observation at the start.', { extraObs: 1 }),
        L('Mandelbrot Loom', 'Weaves experiments for you: first two TESTS are free.', { freeTest: 2 })] },
    { id: 'sunspiral', name: 'Sun Spiral', part: 'seed head', essence: { name: 'spiral oil', tags: ['sweet', 'glowing'] }, product: 'spiral tiles',
      items: [L('Phyllotaxis Dial', 'Reads the land like a seed head: tells you who lives here.', { sense: 1 }),
        L('Spiral Array', 'Packs solar cells like seeds; the lab sells them and pays you a small royalty.', { income: { cr: 10, every: 100 } }),
        L('Golden Angle Engine', 'Perfect packing: products are worth 30% more.', { product: 0.3 })] },
    { id: 'clock', name: 'Clock Flower', part: 'clock petal', essence: { name: 'timing nectar', tags: ['fragrant', 'sour'] }, product: 'flower clocks',
      items: [L('Flower Clock', 'Times lures to the hour: they last twice as long.', { lureTime: 2 }),
        L('Bloom Timer', 'Arrives when rare species are out: more rare encounters.', { rare: 0.3 }),
        L('Circadian Watch', 'Knows when creatures rest: two free OBSERVEs.', { freeWatch: 2 })] },
    { id: 'tess', name: 'Tessellate Cactus', part: 'areole', essence: { name: 'cactus water', tags: ['salty', 'sticky'] }, product: 'hex tiles',
      items: [L('Hex Tile Sandals', 'Tiles of cactus skin: run through desert scrub.', { stride: ['desert'] }),
        L('Water Lattice', 'A fine wet mesh mask that traps germs: never a fever.', { immune: 'fever' }),
        L('Tiling Shelter', 'A folding shelter: rest anywhere, then head straight back to the last field station (menu: RETURN).', { beacon: 1 })] },
  ],
  Physics: [
    { id: 'solar', name: 'Solar Leaf', part: 'chloroplast film', essence: { name: 'green sap', tags: ['glowing', 'sour'] }, product: 'leaf cells',
      items: [L('Leaf Cell', 'A living solar cell; the lab sells them and pays you a small royalty.', { income: { cr: 8, every: 80 } }),
        L('Solar Panel', 'Powers machines: products are worth 20% more.', { product: 0.2 }),
        L('Photosynthesis Reactor', 'Turns light into swabs and bait.', { gen: [{ item: 'swab', every: 90 }, { item: 'bait', every: 90 }] })] },
    { id: 'catapult', name: 'Catapult Pod', part: 'seed spring', essence: { name: 'pod oil', tags: ['fizzy', 'sticky'] }, product: 'pod launchers',
      items: [L('Pod Launcher', 'Lobs a seed that lands by the nearest crate.', { crateRadar: 1 }),
        L('Spring Seed Boots', 'Spring-loaded steps through tall grass.', { stride: ['grass'] }),
        L('Ballistic Mapper', 'Maps where seeds fly: rare plants and rare species.', { floraRadar: 1, rare: 0.3 })] },
    { id: 'lotus', name: 'Lotus Coat', part: 'lotus leaf', essence: { name: 'lotus wax', tags: ['salty', 'fragrant'] }, product: 'raincoats',
      items: [L('Water Repellent', 'Water rolls off: no more chills.', { immune: 'chill' }),
        L('Lotus Raft', 'Float like a leaf: swim at walking speed.', { swim: 1 }),
        L('Self-Clean Coat', 'Dirt and germs roll off: most illnesses miss you.', { resist: 0.6 })] },
    { id: 'trap', name: 'Snap Trap', part: 'trigger hair', essence: { name: 'digestive juice', tags: ['sour', 'bitter'] }, product: 'motion sensors', toxic: true,
      items: [L('Trigger Hair', 'Counts touches: one extra observation at the start.', { extraObs: 1 }),
        L('Snap Trap', 'Snaps shut on falling things: more remnants.', { remnant: 0.2 }),
        L('Motion Sensor Grid', 'Detects movement in the forest: forest species come to you.', { attract: { hab: 'forest', x: 1.4 } })] },
  ],
  Chemistry: [
    { id: 'orchid', name: 'Scent Orchid', part: 'orchid lip', essence: { name: 'orchid perfume', tags: ['fragrant', 'glowing'] }, product: 'perfume',
      items: [L('Perfume Vial', 'Every creature stays a bit longer.', { patience: { n: 1, scope: 'all' } }),
        L('Pollinator Call', 'Lures last twice as long.', { lureTime: 2 }),
        L('Orchid Distillery', 'Perfumed products sell for 25% more.', { sell: 0.25 })] },
    { id: 'nettle', name: 'Nettle', part: 'sting hair', essence: { name: 'nettle acid', tags: ['bitter', 'fizzy'] }, product: 'nettle fibre', toxic: true,
      items: [L('Sting Glove', 'Its own hairs, turned into a sampler: samples often cost no swab.', { swabSave: 0.3 }),
        L('Antihistamine', 'Calms your skin\'s reaction to stings: no more rashes.', { immune: 'rash' }),
        L('Nettle Fibre Mill', 'Strong fibres: products are worth 35% more.', { product: 0.35 })] },
    { id: 'indigo', name: 'Indigo Dye', part: 'indigo leaf', essence: { name: 'indigo', tags: ['sour', 'salty'] }, product: 'blue dye',
      items: [L('Dye Marker', 'Marks the land: tells you who lives here.', { sense: 1 }),
        L('Indigo Print', 'Printed labels: products sell for 15% more.', { sell: 0.15 }),
        L('Dye Works', 'A dye workshop runs on your recipe and pays you a royalty while you travel.', { income: { cr: 20, every: 150 } })] },
    { id: 'rubber', name: 'Rubber Tree', part: 'latex vein', essence: { name: 'latex', tags: ['sticky', 'fizzy'] }, product: 'rubber',
      items: [L('Latex Gloves', 'Nothing poisonous gets through.', { immune: 'poison' }),
        L('Rubber Boots', 'Grippy soles: run through forest ferns.', { stride: ['forest'] }),
        L('Vulcan Press', 'Vulcanised goods: worth 30% more, and you resist a third of illnesses.', { product: 0.3, resist: 0.3 })] },
  ],
};

// ------------------------------------------------------------ mixtures
// Mixing essences from DIFFERENT species at the lab: every recipe whose
// properties are all present in the mix can form (at most two per mix).
export const RECIPES = [
  { id: 'antidote', name: 'ANTIDOTE', tags: ['bitter', 'salty'], kind: 'medicine', cures: 'poison', desc: 'Cures poisoning.' },
  { id: 'feverTea', name: 'FEVER TEA', tags: ['bitter', 'fragrant'], kind: 'medicine', cures: 'fever', desc: 'Cures fever.' },
  { id: 'balm', name: 'SOOTHING BALM', tags: ['sticky', 'fragrant'], kind: 'medicine', cures: 'rash', desc: 'Cures rashes.' },
  { id: 'broth', name: 'WARMING BROTH', tags: ['sweet', 'salty'], kind: 'medicine', cures: 'chill', desc: 'Cures chills.' },
  { id: 'fungicide', name: 'FUNGICIDE', tags: ['sour', 'glowing'], kind: 'medicine', heals: 'blight', desc: 'Heals an animal or plant with blight.' },
  { id: 'dewormer', name: 'DEWORMER', tags: ['bitter', 'sour'], kind: 'medicine', heals: 'parasites', desc: 'Heals an animal with parasites.' },
  { id: 'splint', name: 'SPLINT GEL', tags: ['sticky', 'salty'], kind: 'medicine', heals: 'injury', desc: 'Heals an injured animal.' },
  { id: 'fluTonic', name: 'FLU TONIC', tags: ['fragrant', 'fizzy'], kind: 'medicine', heals: 'flu', desc: 'Heals an animal with flu.' },
  { id: 'panacea', name: 'PANACEA', tags: ['glowing', 'sweet', 'bitter'], kind: 'medicine', cures: '*', heals: '*', desc: 'Cures any illness, yours or an animal\'s.' },
  // v4: teas a BOTANIST brews from the leaves of the plants they grow (one per science)
  { id: 'teaCalm', name: 'CALMING TEA', tags: null, kind: 'tea', as: 'calm', disc: 'Biology', desc: 'Brewed from the leaves of a plant you studied (its puzzles were BIOLOGY). Calm and patient: +2 patience in your next encounter.' },
  { id: 'teaFocus', name: 'FOCUS TEA', tags: null, kind: 'tea', as: 'gum', disc: 'Math', desc: 'Brewed from the leaves of a plant you studied (its puzzles were MATHS). A clear head: 3 free TESTs in your next encounter.' },
  { id: 'teaWarm', name: 'WARMING TEA', tags: null, kind: 'tea', cures: 'chill', disc: 'Physics', desc: 'Brewed from the leaves of a plant you studied (its puzzles were PHYSICS). Warms you through: cures a chill.' },
  // (no tea cures poison: herbal teas comfort, they do not treat. Poison is for a doctor.)
  { id: 'teaBitter', name: 'BITTER TEA', tags: null, kind: 'tea', as: 'focus', disc: 'Chemistry', desc: 'Brewed from the leaves of a plant you studied (its puzzles were CHEMISTRY). Bitter and bracing: 2 extra observations in your next encounter. It does NOT treat poison: for that, see a HOSPITAL doctor.' },
  { id: 'superBait', name: 'SUPER BAIT', tags: ['sweet', 'fragrant'], kind: 'encounter', desc: 'In an encounter: patience +6.' },
  { id: 'smoke', name: 'SMOKE CLOUD', tags: ['fizzy', 'bitter'], kind: 'field', desc: 'No wild encounters for about 8 hours: travel in peace.' },
  { id: 'flare', name: 'GLOW FLARE', tags: ['glowing', 'fizzy'], kind: 'field', desc: 'For about half a day, points to crates and rare plants.' },
  { id: 'focus', name: 'FOCUS DROPS', tags: ['sour', 'fragrant'], kind: 'next', desc: 'Your next encounter starts with 2 extra observations.' },
  { id: 'preserve', name: 'PRESERVATIVE', tags: ['salty', 'sour'], kind: 'next', desc: 'Your next product sale pays 50% more.' },
  { id: 'netGlue', name: 'NET GLUE', tags: ['sticky', 'sweet'], kind: 'next', desc: 'Your next encounter is a group of three.' },
  { id: 'gum', name: 'STAMINA GUM', tags: ['sticky', 'glowing'], kind: 'next', desc: 'In your next encounter, the first 3 TESTS are free.' },
  // v4: products of the LAB BENCH (gen/materials.js). tags: null = they never
  // form from essences. `as` borrows an effect above; `fx` is a new effect.
  { id: 'telescope', name: 'TELESCOPE', tags: null, kind: 'field', as: 'flare', desc: 'Two lenses: see far. For about half a day, crates and rare plants are marked.' },
  { id: 'compass', name: 'COMPASS', tags: null, kind: 'field', fx: 'beacon', desc: 'Find your way: guides you back to the last field station.' },
  { id: 'battery', name: 'BATTERY', tags: null, kind: 'goods', fx: 'money', price: 25, desc: 'Copper, iron and acid: a voltaic cell. Traders pay 25 cr.' },
  { id: 'dynamo', name: 'DYNAMO', tags: null, kind: 'goods', fx: 'money', price: 60, desc: 'Turns motion into electricity. A mill will pay 60 cr.' },
  { id: 'spectro', name: 'SPECTROSCOPE', tags: null, kind: 'field', fx: 'reveal', desc: 'Reads the colours of a substance: reveals the properties of every essence you carry.' },
  { id: 'balance', name: 'SPRING BALANCE', tags: null, kind: 'next', as: 'focus', desc: 'Precise measurements: your next encounter starts with 2 extra observations.' },
  { id: 'qclock', name: 'QUARTZ CLOCK', tags: null, kind: 'next', as: 'focus', desc: 'Exact timing: your next encounter starts with 2 extra observations.' },
  { id: 'codebook', name: 'CODEBOOK', tags: null, kind: 'goods', fx: 'money', price: 50, desc: 'A prime-number cipher. The railway company buys it for 50 cr.' },
  { id: 'sliderule', name: 'SLIDE RULE', tags: null, kind: 'next', as: 'gum', desc: 'Fast calculation: in your next encounter the first 3 TESTS are free.' },
  { id: 'graph', name: 'GRAPH PAPER', tags: null, kind: 'next', as: 'focus', desc: 'Patterns jump out of a grid: your next encounter starts with 2 extra observations.' },
  { id: 'survey', name: 'SURVEY MAP', tags: null, kind: 'field', as: 'flare', desc: 'A map at every scale: for about half a day, crates and rare plants are marked.' },
  { id: 'planner', name: 'SEED PLANNER', tags: null, kind: 'field', fx: 'farms', desc: 'Golden-angle planting: every farm and garden gives its next harvest now.' },
  { id: 'soap', name: 'SOAP', tags: null, kind: 'medicine', cures: 'rash', desc: 'Washes the irritant off your skin: cures a rash.' },
  { id: 'yogurt', name: 'YOGURT', tags: null, kind: 'next', as: 'gum', desc: 'Good food for a long day: in your next encounter the first 3 TESTS are free.' },
  { id: 'bread', name: 'BREAD', tags: null, kind: 'next', as: 'gum', desc: 'Fresh bread: in your next encounter the first 3 TESTS are free.' },
  { id: 'penicillin', name: 'PENICILLIN', tags: null, kind: 'medicine', heals: 'injury', desc: 'Kills bacteria: keeps an animal\'s wound from getting infected (heals INJURY). Useless against viruses like flu.' },
  { id: 'inoculant', name: 'INOCULATED SEEDS', tags: null, kind: 'field', fx: 'farms', desc: 'Nitrogen-fixing bacteria for your gardens: every farm gives its next harvest now.' },
  { id: 'fertiliser', name: 'FERTILISER', tags: null, kind: 'field', fx: 'farms', desc: 'Nitrogen and potassium: every farm gives its next harvest now.' },
  { id: 'vaccine', name: 'VACCINE', tags: null, kind: 'field', fx: 'vaccine', desc: 'Your body learns the germ: no FEVER for about three days. It prevents; it does not cure.' },
  { id: 'candle', name: 'BEESWAX CANDLE', tags: null, kind: 'goods', fx: 'money', price: 15, desc: 'Burns clean and long. The inn buys it for 15 cr.' },
  { id: 'suture', name: 'STERILE SUTURE', tags: null, kind: 'medicine', heals: 'injury', desc: 'Silk thread to close a wound: heals an injured animal.' },
  { id: 'beebread', name: 'BEE BREAD', tags: null, kind: 'next', as: 'net', desc: 'Creatures smell it from afar: your next encounter is a group of three.' },
  { id: 'felt', name: 'FELT', tags: null, kind: 'goods', fx: 'money', price: 20, desc: 'Warm, tough cloth. A hatter pays 20 cr.' },
  { id: 'chitosan', name: 'CHITOSAN DRESSING', tags: null, kind: 'medicine', heals: 'injury', desc: 'Stops bleeding: heals an injured animal.' },
  { id: 'electroscope', name: 'CHARGED AMBER ROD', tags: null, kind: 'goods', fx: 'money', price: 35, desc: 'Static electricity on demand. A science teacher pays 35 cr.' },
  { id: 'heatpack', name: 'HEAT PACK', tags: null, kind: 'medicine', cures: 'chill', desc: 'Warms you up: cures a chill.' },
  { id: 'antacid', name: 'MILK OF MAGNESIA', tags: null, kind: 'goods', fx: 'money', price: 15, desc: 'A remedy for heartburn. A pharmacy pays 15 cr.' },
  { id: 'paint', name: 'RED OCHRE PAINT', tags: null, kind: 'goods', fx: 'money', price: 20, desc: 'The oldest paint there is. A painter pays 20 cr.' },
  { id: 'coldlight', name: 'COLD LIGHT', tags: null, kind: 'field', as: 'flare', desc: 'Light without heat: for about half a day, crates and rare plants are marked.' },
];

// ------------------------------------------------------------ medicine
// Illnesses of the researcher: caught from venomous animals, stinging plants,
// cold water and sick animals. They wear off after a while or with medicine.
export const STATUSES = {
  poison: { name: 'POISONED', effect: 'patience -2 in every encounter', from: 'sampling a venomous animal' },
  fever: { name: 'FEVER', effect: 'you walk slowly and cannot run', from: 'touching a sick animal with flu or blight' },
  rash: { name: 'RASH', effect: 'you cannot take DNA samples', from: 'sampling a stinging plant' },
  chill: { name: 'CHILLED', effect: 'you swim slowly and have patience -1', from: 'swimming for a long time' },
};
export const STATUS_STEPS = 300;

// Wildlife diseases. Each shows some symptoms; several share symptoms, so a
// good diagnosis examines until only one disease fits.
export const DISEASES = {
  blight: { name: 'BLIGHT', cause: 'a fungus', symptoms: ['pale patches', 'coughing', 'sluggish'], contagious: true },
  parasites: { name: 'PARASITES', cause: 'worms', symptoms: ['scratching', 'swelling', 'sluggish'] },
  injury: { name: 'INJURY', cause: 'a wound', symptoms: ['limping', 'swelling'] },
  flu: { name: 'FLU', cause: 'a virus', symptoms: ['coughing', 'sneezing', 'sluggish'], contagious: true },
};

export const MED_RANKS = [
  { name: 'No medical training', at: 0, perk: '' },
  { name: 'First Aider', at: 2, perk: 'EXAMINE costs no patience' },
  { name: 'Field Medic', at: 6, perk: 'EXAMINE shows two symptoms' },
  { name: 'Wildlife Vet', at: 15, perk: 'treatments save the medicine 40% of the time' },
  { name: 'Doctor of Medicine', at: 35, perk: 'your own illnesses last half as long' },
];

// ------------------------------------------------------------ fx text
const HAB_NAME = { grass: 'tall grass', forest: 'forest ferns', desert: 'desert scrub', water: 'water' };
const pct = (p) => `${Math.round(p * 100)}%`;
export function fxText(fx) {
  const out = [];
  for (const [k, v] of Object.entries(fx || {})) {
    if (k === 'patience') out.push(`patience +${v.n}${v.scope === 'hab' ? ` in ${HAB_NAME[v.hab]}` : ''}`);
    else if (k === 'strike') out.push(`rules out ${v} wrong hypothes${v > 1 ? 'es' : 'is'}`);
    else if (k === 'extraObs') out.push(`+${v} starting observation${v > 1 ? 's' : ''}`);
    else if (k === 'swabSave') out.push(`${pct(v)} of samples need no swab`);
    else if (k === 'autoDna') out.push(`${pct(v)} chance of a free DNA sample when observing`);
    else if (k === 'remnant') out.push(`+${pct(v)} remnant chance`);
    else if (k === 'swim') out.push(['', 'swim at walking speed', 'swim fast and meet more water species', 'sprint while swimming'][v]);
    else if (k === 'stride') out.push(`run through ${v.map((h) => HAB_NAME[h]).join(' and ')}`);
    else if (k === 'attract') out.push(`x${v.x} encounters in ${HAB_NAME[v.hab]}`);
    else if (k === 'rare') out.push(`${pct(v)} chance to meet a rarer species`);
    else if (k === 'group') out.push(`${pct(v)} chance of a bigger group`);
    else if (k === 'freeTest') out.push(`first ${v} TEST${v > 1 ? 'S' : ''} free`);
    else if (k === 'freeWatch') out.push(`first ${v} OBSERVE${v > 1 ? 'S' : ''} free`);
    else if (k === 'crateRadar') out.push('points to supply crates');
    else if (k === 'floraRadar') out.push('points to rare plants');
    else if (k === 'forage') out.push(`${pct(v)} chance of an extra item in crates`);
    else if (k === 'income') out.push(`+${v.cr} cr royalty every ${Math.round(v.every / 15)} hours of walking`);
    else if (k === 'gen') [].concat(v).forEach((g) => out.push(`+1 ${g.item} every ${Math.round(g.every / 15)} hours of walking`));
    else if (k === 'sell') out.push(`products sell for +${pct(v)}`);
    else if (k === 'product') out.push(`machine products worth +${pct(v)}`);
    else if (k === 'immune') out.push(`immune to ${STATUSES[v].name.toLowerCase()}`);
    else if (k === 'resist') out.push(`${pct(v)} chance to avoid illness`);
    else if (k === 'examine') out.push(`EXAMINE shows ${v} symptoms`);
    else if (k === 'vet') out.push(`${pct(v)} chance a treatment saves the medicine`);
    else if (k === 'lureTime') out.push(`lures last x${v}`);
    else if (k === 'beacon') out.push('menu: RETURN to last field station');
    else if (k === 'sense') out.push('tells you who lives where you meet a creature');
  }
  return out.map((s) => tr(s)).join('; '); // each phrase translated alone: the list never matches a key
}
