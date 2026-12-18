// TRY IT AT HOME (cycle 58): science from the game, back in real life.
//
// Context-based science teaching improves attitudes to science (and narrows
// the gender gap in them) without costing understanding (Bennett, Lubben &
// Hogarth 2007, a synthesis of 17 experiments). Seeing what a topic is good
// for raises interest and grades, most of all for students who doubt
// themselves, and it works best when they think of the use THEMSELVES
// (Hulleman & Harackiewicz 2009; Harackiewicz et al. 2016). So after a rule
// is published, once per kind of puzzle: a safe kitchen-table version of the
// experiment, and a question about where it matters, with one example after.
//
// Safety: only kitchen things, always with an adult, nothing hot, sharp or
// electric from the wall, and animals are watched, never kept.
import { once } from '../ecd/model.js';

export const AT_HOME = {
  'balance:Physics': ['Balance a ruler on a pencil. Put 2 coins on one side; where must 1 coin go on the other side to balance them?',
    'a door handle, a wheelbarrow or scissors'],
  'balance:Chemistry': ['With an adult: put a spoon of baking soda in two cups. Add a little vinegar to one and more to the other. Which fizzes longer?',
    'an antacid tablet calming an acid stomach'],
  'balance:Biology': ['Put two small piles of birdseed outside, one big and one small. Later, count the birds at each pile: is it about the seed PER bird?',
    'fishing boats spreading out to where the catch per boat is best'],
  'balance:Math': ['Mix 2 spoons of squash with 1 of water, and 4 spoons with 2. Taste both: are they the same?',
    'doubling a recipe for more people'],
  'factors:Physics': ['Tie keys to a string and let them swing. Change only the length, then only the keys. Which one changes how fast it swings?',
    'a playground swing, or an old pendulum clock'],
  'factors:Chemistry': ['Drop a sugar cube in cold water and one in warm (not hot) water. Then try stirring. Change one thing at a time: what speeds it up?',
    'cooking, or a tablet dissolving in a glass'],
  'factors:Biology': ['Plant beans in two cups. Give them the same water, but put one in the light and one in a dark cupboard. Change only ONE thing.',
    'farmers deciding where and when to plant'],
  'repeat:Physics': ['Clap a short rhythm, then say "repeat 3" and clap it three times. Write it down as a code. Can a friend clap it from your code?',
    'songs with a chorus, or a loop in a computer program'],
  'repeat:Chemistry': ['Make a chain with paper clips in two colours: a short pattern, then repeat it. Write the rule so someone else can build the same chain.',
    'plastics, which are short units repeated many times'],
  'repeat:Biology': ['Listen to a bird singing. Does it sing a short phrase and then repeat it? Count the repeats.',
    'how birds recognise their own kind by song'],
  'repeat:Math': ['Write 1, then "repeat twice": 11. Try 12 repeated 3 times. Can you make the shortest code for 121212?',
    'how computers squeeze files to make them smaller'],
  'circuit:Physics': ['Look at a string of fairy lights or a torch (never open anything plugged into the wall). If one bulb goes out, do the others stay on?',
    'the wiring in a house, where each lamp is on its own branch'],
  'shift:Chemistry': ['With an adult: put one bottle of fizzy water in the fridge and leave one out. Open both over the sink. Which one fizzes more?',
    'why a warm fizzy drink goes flat sooner'],
  'chance:Math': ['Roll two dice 36 times and tally the totals. Which total comes up most? Count the WAYS to make each total.',
    'board games, and weather forecasts that say "70% chance of rain"'],
  'cross:Biology': ['Look at photos of a cat or dog family: kittens or puppies of the same parents. Do they all look alike? Which looks are shared?',
    'farmers and gardeners who breed plants and animals'],
  'habitat:Physics': ['Put a whole lemon in water. Then peel it and try again. Does it float or sink now? What did the peel do?',
    'life jackets, and ships made of steel that still float'],
  'habitat:Biology': ['Under a log you may find woodlice. In a tray, give them a damp side and a dry side for ten minutes. Where do they go? Then put them back where you found them.',
    'why gardeners find them under damp pots'],
  'feed:Biology': ['Put out two kinds of seed or crumbs for birds. Watch for a while: which goes first?',
    'how bird feeders are filled to attract some birds and not others'],
};

// Lines to add after a rule about (key, discipline) is published, or [].
export function atHome(st, key, disc) {
  const a = AT_HOME[`${key}:${disc}`];
  if (!a || !once(st, `home:${key}:${disc}`)) return [];
  return [`TRY IT AT HOME (ask an adult first): ${a[0]}`,
    `WHERE ELSE? Think of one place in your own life where this matters. (One idea: ${a[1]}.)`];
}
