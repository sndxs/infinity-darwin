// SECRET PROFESSIONS (v4). Nine fields that do not come right away. Each one
// hides in SOME towns, in the place where its science is done: the insect and
// rock halls of a museum, a boathouse on the shore, the animal shelter, the
// hospital, the field station's microscopes, a glasshouse garden, a teahouse,
// a repair shop. The keeper is a scientist. A player who NOTICES the odd detail in the shop, talks
// about it, and proves themselves in the field is initiated: from then on the
// shop is their guild base, where they publish, follow their guild path and use
// the guild's special service. Every profession opens a hidden branch of the
// tree of life (species.js BRANCHES) with its own puzzle (disciplines/guilds.js).
//
// Nothing in the game names the guilds. The clues are a town's tagline, a few
// rumours, and the details in the shops; the rest is meant to be found and
// shared outside the game (guilds.html), like the affinity spaces where
// players pool what they know (Gee 2004). The design follows Shaffer's (2006)
// epistemic games: a profession is a way of knowing (skills, knowledge,
// values, identity), so each initiation asks for a practice, a piece of
// reasoning AND a professional value.
import { townLand } from './land.js';
import { RNG, hash32 } from '../rng.js';
import { CAPITAL } from '../config.js';

export const PROF_IDS = ['ento', 'geo', 'marine', 'vet', 'doctor', 'micro', 'bot', 'anth', 'cs'];

// Retired scientists keep a field coat under the apron.
const pal = (hair, skin, shirt, pants, coat) => ({ hair, skin, shirt, pants, coat, outfit: 'field' });

export const PROFS = {
  ento: {
    title: 'ENTOMOLOGIST', field: 'ENTOMOLOGY', branch: 'insect', front: 'MUSEUM', place: 'insect hall', wing: 'INSECT HALL',
    tagline: 'Its museum keeps a famous hall of insects.',
    owner: pal('#d0d0d0', '#e0a878', '#50a050', '#5a4030', '#6a8a40'),
    shopLines: ['The insect hall. Two hundred years of collecting, drawer after drawer.', 'Mind the cases. Some of these beetles are older than me.'],
    gift: 'bait', giftLine: 'A tin of bait, on the house. The beetles in it are not for sale, though.',
    clue: 'DISPLAY',
    clueText: 'Drawers of pinned beetles, each with a tiny label: place, date, collector. The last drawer is labelled "ALIVE. DO NOT PIN." Inside, a beetle with seven spots is cleaning its antennae, one leg at a time. The keeper is watching you watch it.',
    ability: 'You can climb into the trees (walk over them) and meet INSECTS in the canopy. Face a tree and press A to search it.',
    service: null,
    path: [
      'INITIATE: notices insects at all; knows they have six legs, three body parts and live almost everywhere.',
      'COLLECTOR: records where and when each insect was found; tells insects from spiders and other arthropods.',
      'OBSERVER: links activity to the weather; knows insects are ectotherms (as warm as the air).',
      'MODELLER: describes a rate that rises in a straight line above a threshold (chirps vs temperature).',
      'ECOLOGIST: predicts how warming would change when and where insects are active.',
      'MASTER ENTOMOLOGIST: designs field studies of insect populations and explains why their decline matters to everyone.',
    ],
  },
  geo: {
    title: 'GEOLOGIST', field: 'GEOLOGY', branch: 'fossil', front: 'MUSEUM', place: 'rock hall', wing: 'ROCK HALL',
    tagline: 'Its museum has a hall of rocks from every corner of the land.',
    owner: pal('#5a5a5a', '#c88a5a', '#a07050', '#404858', '#8a7a6a'),
    shopLines: ['The rock hall. I cut stone for forty years before I learned to read it.'],
    gift: 'lens', giftLine: 'Here, an old hand lens. I used it for looking at grains of sand. Long story.',
    clue: 'SHELF',
    clueText: 'On the shelf, a stone split in two. Inside: a spiral sea shell, turned to stone. A label: "From the TOP of the quarry, 300 m above the sea".',
    ability: 'Every rock on the map can be studied: face a rock and press A. Sedimentary rock may hold FOSSILS.',
    service: null,
    quiz: { obs: 'hyp_consistent', // what the riddle is evidence of (null: logged only)
      q: ['The keeper taps the stone.', '"A sea shell, inside a rock, on top of a hill. How did it get there?"'],
      options: ['OLD SEA MUD, LIFTED', 'A BIRD DROPPED IT', 'ROCKS GROW SHELLS'], right: 0,
      yes: '"Yes! Mud settled on an old sea floor, layer on layer, became rock, and was pushed up into hills. Every rock tells a story."',
      no: '"Hm. Then why are there thousands of them, all in the same layer? Look again: what does a layer of shells tell you?"',
    },
    path: [
      'INITIATE: knows rocks can be sorted into kinds and that fossils are traces of past life.',
      'READER OF LAYERS: uses superposition: in undisturbed layers, deeper is older.',
      'DATER: turns depth into age with a steady rate of deposition.',
      'GAP HUNTER: spots unconformities, where layers (and time) are missing.',
      'DEEP-TIME THINKER: reasons over thousands and millions of years and orders events in a landscape.',
      'MASTER GEOLOGIST: reconstructs the history of a region from its rocks and fossils and explains it to others.',
    ],
  },
  marine: {
    title: 'MARINE BIOLOGIST', field: 'MARINE BIOLOGY', branch: 'abyss', front: 'BOATHOUSE',
    tagline: 'Fishermen still meet at the boathouse on the shore.',
    owner: pal('#e0c050', '#a86a48', '#2a4a8a', '#303030', '#4070a0'),
    shopLines: ['Ropes, nets, oars. The tide is turning.'],
    gift: 'bait', giftLine: 'Bait for the shallows. The deep fish do not take bait. They have their own lights.',
    clue: 'RAILMAP',
    clueText: 'A sea chart on the wall. Far from every coast someone has drawn a black circle and written: "THE BLUE BELOW. THEY GLOW."',
    ability: 'Snorkel far out at sea (25+ tiles from any shore) to meet DEEP SEA LIFE.',
    service: null,
    path: [
      'INITIATE: knows most of the planet is ocean and most of it is dark.',
      'DIVER: notices that light fades with depth and that colours vanish (red first).',
      'LIGHT READER: uses the halving of light with depth; links glowing to darkness, not to depth itself.',
      'TWO-FACTOR THINKER: combines depth and time of day into one cause (the light that reaches).',
      'OCEANOGRAPHER: explains how pressure, cold and darkness shape deep-sea life.',
      'MASTER MARINE BIOLOGIST: plans careful deep-sea studies that do not harm fragile animals.',
    ],
  },
  vet: {
    title: 'VETERINARIAN', field: 'VETERINARY MEDICINE', branch: 'parasite', front: 'ANIMAL SHELTER',
    tagline: 'Strays are welcome at the shelter.',
    owner: pal('#8a5a2a', '#f0c098', '#f4f4ee', '#405a40', '#e8e8e8'),
    shopLines: ['We feed strays and find them homes. Want to help?'],
    gift: 'swab', giftLine: 'Take a swab. If you find a sick creature out there, a sample helps.',
    clue: 'BED',
    clueText: 'In a basket, a young creature coughs, sneezes and sleeps all day. Its water bowl is untouched.',
    ability: 'At the shelter, the WARD: sick creatures arrive and you study the PARASITES that live in them.',
    service: 'WARD',
    quiz: { obs: 'diagnose', // what the riddle is evidence of (null: logged only)
      q: ['"Coughing, sneezing, and it just sleeps. What do you think it has?"'],
      options: ['FLU', 'AN INJURY', 'PARASITES'], right: 0,
      yes: '"That is what I think too: the signs fit flu, and nothing else fits all three. Now, can you help creatures out there?"',
      no: '"Does that explain ALL the signs? An injury does not make you sneeze. Look at every symptom."',
    },
    path: [
      'INITIATE: notices signs of illness and knows animals feel pain and stress.',
      'CARER: matches symptoms to possible illnesses and rules out the ones that do not fit.',
      'DIAGNOSTICIAN: chooses the test that best tells two diagnoses apart.',
      'DOSER: gives medicines by body mass (mg per kg) inside a safe window.',
      'HERD HEALTH: reasons about contagion and prevention in whole populations (one health).',
      'MASTER VETERINARIAN: weighs welfare, evidence and owners\' wishes in hard cases.',
    ],
  },
  doctor: {
    title: 'PHYSICIAN', field: 'MEDICINE', branch: 'germ', front: 'HOSPITAL', place: 'hospital', joinTitle: 'MEDICAL STUDENT',
    tagline: 'People come from far away to its hospital.',
    owner: pal('#303030', '#7a4a30', '#9050b0', '#303030', '#f4f4ee'),
    shopLines: ['The ward is quiet today. If you are ill, the nurse at the desk will see you.'],
    gift: null, giftLine: '',
    clue: 'BOARD',
    clueText: 'The ward board. Next to three patients\' names someone has written "fever" in neat red ink. Below: "East well? Ask."',
    ability: 'At the hospital, the CLINIC: when people fall ill, you track down the HUMAN PATHOGEN like a detective.',
    service: 'CLINIC',
    quiz: { obs: 'sur_cause', // what the riddle is evidence of (null: logged only)
      q: ['"Three patients came in with fever. All three drank from the EAST well. Five healthy visitors drank from the WEST well. Everyone ate the hospital soup."', '"What would you look at first?"'],
      options: ['THE EAST WELL', 'THE SOUP', 'BAD LUCK'], right: 0,
      yes: '"Right: the soup was the same for the sick and the healthy, so it cannot explain the difference. The well can. That is how John Snow stopped cholera in London."',
      no: '"But the healthy visitors ate the soup too. What do ONLY the sick share?"',
    },
    path: [
      'MEDICAL STUDENT: knows illness has causes and that some spread from person to person.',
      'HISTORY TAKER: asks the right questions and listens; keeps what patients say private.',
      'DETECTIVE: compares sick and healthy people to find what only the sick share.',
      'EPIDEMIOLOGIST: tests the cause with an intervention (boil the water, close the well).',
      'PUBLIC HEALTH: weighs individual rights against protecting the community.',
      'MASTER PHYSICIAN: combines evidence, care and ethics to help patients and towns.',
    ],
  },
  micro: {
    title: 'MICROBIOLOGIST', field: 'MICROBIOLOGY', branch: 'microbe', front: 'FIELD STATION', place: 'field station',
    tagline: 'Its field station has the best microscopes in the region.',
    owner: pal('#c04030', '#f8d0a8', '#f4f4ee', '#584070', '#f0e8d8'),
    shopLines: ['Careful with the slides. Everything on this bench is alive, or was.'],
    gift: 'swab', giftLine: 'Take a clean swab. A dirty sample tells you about the swab, not the pond.',
    clue: 'TABLE',
    clueText: 'A glass dish on the bench. Yesterday it held one tiny dot. Today: a ring of spots, hundreds of them. A note: "Started with ONE cell. Doubling every 20 minutes?"',
    ability: 'Face water, mud or sea with a DNA SWAB and press A to take a SAMPLE. At the field station, look at it under the guild MICROSCOPE.',
    service: 'MICROSCOPE',
    path: [
      'INITIATE: knows there is life too small to see, in water, soil, food and us.',
      'SAMPLER: takes clean samples and labels where they came from.',
      'CULTURE KEEPER: grows microbes safely and keeps them from escaping.',
      'GROWTH MODELLER: tells doubling (same factor) from adding (same number) and finds the doubling time.',
      'ECOLOGIST OF THE SMALL: explains limits (food runs out) and how temperature changes growth.',
      'MASTER MICROBIOLOGIST: uses microbes for good (bread, medicine) and works safely with dangerous ones.',
    ],
  },
};

PROFS.bot = {
  title: 'BOTANIST', field: 'BOTANY', branch: 'flora', front: 'GARDEN', place: 'glasshouse garden',
  tagline: 'Its glasshouse garden brews the best tea in the region.',
  owner: pal('#3a2a1a', '#a86a48', '#5a8a3a', '#5a4030', '#8aa060'),
  shopLines: ['Mint, chamomile, nettle: all grown under this glass. A cup for the road?'],
  gift: 'swab', giftLine: 'Take a swab for your journey. Plants have DNA too, you know.',
  clue: 'SHELF',
  clueText: 'A thick book of pressed plants. Each one has a date, a place and a Latin name in tiny writing. The last page is blank and labelled: "Yours?"',
  ability: 'Rare plants hide among ordinary ones: face flowers, ferns, cacti or scrub and press A to search for RARE FLORA. In the garden you can BREW TEA from the plants you grow.',
  service: 'BREW TEA',
  quiz: { obs: 'hyp_consistent', // what the riddle is evidence of (null: logged only)
    q: ['"Two seedlings. One by the window, never watered. One watered every day, in the dark cupboard. Both are tiny."', '"Which needs what?"'],
    options: ['EACH LACKS ONE THING', 'THE WINDOW ONE IS FINE', 'PLANTS NEED NOTHING'], right: 0,
    yes: '"Yes. One has light but no water, the other water but no light. A plant can only grow as far as its scarcest need allows."',
    no: '"Look again: what does each one have, and what is it missing?"',
  },
  path: [
    'INITIATE: knows plants make their own food from light, water and air.',
    'COLLECTOR: presses and labels specimens with place and date; tells families apart by flowers and leaves.',
    'EXPERIMENTER: grows plants under controlled light and water, changing one thing at a time.',
    'LIMIT FINDER: uses the law of the minimum: growth is set by the scarcest resource.',
    'CONSERVATIONIST: knows why rare plants are rare and how to protect them where they grow.',
    'MASTER BOTANIST: links plants to the people and animals that depend on them, and respects local plant knowledge.',
  ],
};
PROFS.cs = {
  title: 'COMPUTER SCIENTIST', field: 'COMPUTER SCIENCE', branch: 'automata', front: 'REPAIRS', place: 'repair shop',
  tagline: 'Its repair shop can fix anything with a wire in it.',
  owner: pal('#1a1a1a', '#c88a5a', '#2a2a2a', '#1a1a1a', '#46e07a'),
  shopLines: ['Radio? Clock? Music box? Leave it on the counter.'],
  gift: null, giftLine: '',
  clue: 'WORKBENCH',
  // the clue speaks to YOU, by name (see guild.js)
  clueText: (name) => ['An old computer on the workbench, half taken apart. The screen is dark.', 'Then a cursor blinks. Letters appear, one by one, as if someone were typing:', `"${name.toUpperCase()}. You have spent all this time finding the rules of this world."`, '"Did you ever wonder who WROTE them?"', 'The screen goes dark again.'],
  ability: 'You can SEE THE CODE: press C out in the world to see it as the numbers it is made of (A reads a tile). The TERMINAL at your base opens the real source code of the game. DIGITAL LIFE lives in the code: walk with code vision on to meet it. At level 3 you can WRITE SCRIPTS that run your experiments (BAG > SCRIPT in an encounter).',
  service: 'TERMINAL', service2: 'SCRIPTS',
  quiz: { obs: null, // what the riddle is evidence of (null: logged only)
    q: ['The repair keeper does not look up from a broken radio.', '"A little robot faces north and runs this program: REPEAT 3 TIMES: step forward, turn right."', '"Where does it stop?"'],
    options: ['BACK AT THE START', 'ONE STEP RIGHT OF IT', 'THREE STEPS AHEAD'], right: 1,
    yes: '"North, east, south: three sides of a square. It ends one step to the right of where it began, facing west." Now they look up. "You read programs. Good."',
    no: '"Run it in your head, one line at a time. Draw it if you have to."',
  },
  path: [
    'INITIATE: knows the world runs on rules a computer follows, step by step.',
    'READER: reads code: follows variables, conditions and loops, line by line.',
    'DEBUGGER: finds where a program and the world disagree; studies digital life (simple rules, complex behaviour).',
    'PROGRAMMER: writes scripts that run experiments: loops over cases, keeps the ideas that survive.',
    'ALGORITHM DESIGNER: writes programs that choose the most informative test, and knows how fast they are.',
    'MASTER COMPUTER SCIENTIST: knows a program is only as good as its assumptions, has their code reviewed, and uses their power responsibly.',
  ],
};
PROFS.anth = {
  title: 'ANTHROPOLOGIST', field: 'ANTHROPOLOGY', branch: 'human', pubWhat: 'studies of people', front: 'TEAHOUSE',
  tagline: 'Old friends meet at its teahouse.',
  owner: pal('#d0d0d0', '#7a4a30', '#c04030', '#303030', '#a07050'),
  shopLines: ['Sit, sit. Tea first, talk later.'],
  gift: null, giftLine: '',
  clue: 'SHELF',
  clueText: 'A shelf of worn notebooks, one for each town. Inside, pages and pages of people\'s stories in a careful hand. Each one ends: "Read back to the teller. Approved."',
  ability: 'People open up to you: townsfolk and people in their homes tell you their STORY (once each). Ask before you write it down. Their knowledge of the creatures can become one of your ideas in the field. Some know where the OLD ONES are buried: find the spot, ask the town, EXCAVATE like an archaeologist, and read the ANCIENT DNA at the teahouse.',
  service: 'STORIES', service2: 'SURVEY',
  quiz: { obs: 'eth_society', // what the riddle is evidence of (null: logged only)
    q: ['"I read every story back to the person who told it before I keep it."', '"Why do you think I do that?"'],
    options: ['SO THEY AGREE', 'TO PRACTISE READING', 'IT IS JUST POLITE'], right: 0,
    yes: '"Yes. It is THEIR story. They decide what is true and what may be kept. That is consent."',
    no: '"Hm. Think about whose story it is."',
  },
  path: [
    'INITIATE: listens without interrupting; knows every person has a story worth hearing.',
    'RECORDER: asks permission before writing anything down, and reads it back.',
    'INSIDER\'S VIEW: describes a custom the way the people who live it understand it, not only from outside.',
    'COMPARER: sees patterns and differences between towns without ranking one above another.',
    'COLLABORATOR: tests local knowledge fairly and credits the people who shared it.',
    'MASTER ANTHROPOLOGIST: returns the work to the community and protects what they asked to keep private.',
  ],
};

// Initiation dilemmas: a professional value, scored as research ethics.
export const OATHS = {
  ento: { q: '"Last thing. When you study insects, do you collect every one you find?"', options: ['ONLY WHAT I NEED', 'PIN THEM ALL', 'NEVER TOUCH ONE'], good: 0, obs: 'eth_care',
    then: ['"Good: a few specimens, each labelled with where and when, are worth more than a box of anonymous ones. And the rest stay alive."', '"Collecting everything can wipe out a local population, and most pins end up in drawers nobody opens."', '"Kind, but sometimes a specimen is the only way to know what species it is. Take few, label them well, leave the rest."'] },
  geo: { q: '"A rare fossil sticks out of a farmer\'s field. What do you do?"', options: ['ASK THE FARMER', 'DIG IT AT NIGHT', 'LEAVE IT'], good: 0, obs: 'eth_society',
    then: ['"Yes: ask, record exactly where it lay, and share what you find. A fossil without its place is half lost."', '"A fossil taken in secret loses its layer, its age and its story. And it is not yours."', '"Rain will wash it away. Talk to the farmer; most people love to help."'] },
  marine: { q: '"Will you bring one of the glowing creatures up for the town aquarium?"', options: ['NO, FILM IT', 'YES, ONE IS FINE', 'YES, SEVERAL'], good: 0, obs: 'eth_care',
    then: ['"Right. They live under huge pressure, in the cold and the dark: brought up, they die. A camera takes nothing from them."', '"It would die on the way up. Is a dead fish in a tank worth that?"', '"They would all die, and we know so few of them."'] },
  vet: { q: '"A farmer wants to try a new medicine on his whole herd at once. What do you advise?"', options: ['A FEW FIRST, WATCH', 'ALL AT ONCE', 'NO MEDICINE EVER'], good: 0, obs: 'eth_care',
    then: ['"Yes: a small group first, the right dose for each body, and careful watching. Then the rest."', '"And if the dose is wrong? You could lose the whole herd in a day."', '"Then the sick ones suffer. Careful testing is how medicines become safe."'] },
  doctor: { q: '"The mayor asks you for the names of the sick patients. What do you say?"', options: ['ONLY WHAT HELPS', 'GIVE ALL THE NAMES', 'REFUSE TO HELP'], good: 0, obs: 'eth_society',
    then: ['"Yes: the town needs to know which well to close, not who was ill. Patients trust us with their secrets."', '"Then nobody will tell a doctor the truth again, and the next outbreak will hide."', '"The town does need help: tell them what protects people, without the names."'] },
  bot: { q: '"You find the last three plants of a rare orchid. A collector offers good money for one."', options: ['LEAVE THEM, TELL', 'SELL ONE', 'DIG ALL TO SAVE'], good: 0, obs: 'eth_care',
    then: ['"Right: record where they grow, tell the reserve, and leave them in the soil that suits them."', '"Then there would be two. And the collector will be back."', '"Moved from their soil and their fungi, they would most likely die."'] },
  cs: { q: '"Now you can read the code. You find a bug: one line that would give you endless credits. What do you do?"', options: ['REPORT THE BUG', 'USE IT QUIETLY', 'POST IT ONLINE'], good: 0, obs: 'eth_integrity',
    then: ['"Right. You tell the people who can fix it, privately, and give them time. That is called responsible disclosure."', '"Then the game is lying to you about how good you are. And so are you."', '"Now everyone can break it before anyone can fix it. Tell the makers first, privately."'] },
  anth: { q: '"A storyteller shows you a sacred grove where a rare creature lives. Will you publish where it is?"', options: ['ASK THEM FIRST', 'YES, SCIENCE IS OPEN', 'NEVER MENTION IT'], good: 0, obs: 'eth_society',
    then: ['"Yes. It is their place and their knowledge. Ask what they want shared, and respect the answer."', '"Open science does not mean taking what people trusted you with. Collectors would strip that grove."', '"Kind, but perhaps they WANT it protected and known. Ask them."'] },
  micro: { q: '"Someone brings a swab from a very sick patient. Where do you grow it?"', options: ['IN THE SAFE CABINET', 'NEXT TO MY LUNCH', 'TAKE IT HOME'], good: 0, obs: 'eth_safety',
    then: ['"Yes: closed cabinet, gloves, and everything boiled afterwards. Microbes do not stay where you put them."', '"Next to your LUNCH? I hope you are joking."', '"Never. What grows in a jar can grow in your family too."'] },
};

// ---------------------------------------------------------------- state
export function guildState(st, id) {
  st.guild ||= {};
  return (st.guild[id] ||= { step: 0 });
}
export const isMember = (st, id) => !!st.guild?.[id]?.joined;
export const memberships = (st) => PROF_IDS.filter((id) => isMember(st, id));

// Which towns hide a guild: half of the towns (never the first one), one each.
// Each guild settles where its science is: geologists where rock shows
// (hills, volcanoes, deserts, tundra), botanists where plants thrive, the
// insect hall where insects abound; the marine biologists need a shore (towns.js
// checks it). Doctors, vets, microbiologists, anthropologists and the repair
// shop can be anywhere people live.
const SUITS = {
  ento: ['meadow', 'forest', 'jungle', 'savanna', 'swamp', 'shore'],
  geo: ['highland', 'volcanic', 'desert', 'tundra'],
  marine: null, // set by the coast, not the biome
  bot: ['meadow', 'forest', 'jungle', 'swamp', 'savanna', 'highland', 'shore'],
};
export function guildsFor(land) {
  return PROF_IDS.filter((id) => (id === 'marine' ? land.coastal : !SUITS[id] || SUITS[id].includes(land.biome)));
}
export function guildFor(seed, node) {
  if (node.rx === 0 && node.ry === 0) return null;
  if (node.rx === CAPITAL.rx && node.ry === CAPITAL.ry) return null; // the capital keeps its Darwin Tower motto
  const r = new RNG(hash32(seed, node.rx, node.ry, 4242));
  if (r.next() >= 0.5) return null;
  const ok = guildsFor(townLand(seed, node));
  return ok[r.int(0, ok.length - 1)];
}

// The guild path: rank from the papers published on the guild's branch.
export const RANK_AT = [0, 1, 3, 6, 10, 15];
export function guildRank(st, id, papers) {
  let k = 0;
  while (k + 1 < RANK_AT.length && papers >= RANK_AT[k + 1]) k++;
  return k;
}

// Rumours heard in libraries and houses: indirect, never naming the guild.
export const RUMOURS = [
  ['The old woman in the museum\'s insect hall?', 'They say she knows the name of every beetle on the continent. Not that she tells anyone.'],
  ['My uncle swears the keeper of the rock hall can read rocks like a book.', 'He showed him a shell inside a stone once.'],
  ['The boatman keeps a chart with a black circle far out at sea.', 'He says things down there make their own light.'],
  ['The shelter keeper looks at a sick animal for one minute and knows what it has.', 'Spooky.'],
  ['The head doctor at the hospital never forgets a patient.', 'Ask about the ward board, if you dare.'],
  ['The woman with the microscopes at the field station says everything is alive.', 'Well, not everything. But a lot more than you think.'],
  ['The gardener presses a flower in her book for every visitor.', 'Mine is on page 212, she says.'],
  ['My grandfather lost his lucky tin of bait somewhere by the road. Never found it again.', 'The world is full of things nobody can see. Unless you know how to look.'],
  ['The old man at the teahouse remembers everyone\'s story.', 'Funny, he never tells his own.'],
  ['The repair shop fixed my clock. Now it runs a little... too right.', 'I swear the shopkeeper talks to their computer.'],
  ['Last week I saw a butterfly fly past me twice. Same butterfly, same way.', 'My grandmother says it means nothing. I am not so sure.'],
];
