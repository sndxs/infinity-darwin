// Charles Darwin, your first friend in the field. You meet him just outside
// the first town; he shares tips about the game and stories from his own work
// as a naturalist, then wanders off. Every 10 hours of play he turns up again
// somewhere near you, with a new story, a new tip and a small gift.
import { T, isSolid } from './tiles.js';
import { Mover } from './entities.js';

export const DARWIN_EVERY = 10 * 3600; // seconds of play between meetings
export const DARWIN_PAL = { hair: '#e8e4da', skin: '#e8b898', shirt: '#f4f0e4', pants: '#3a3228', coat: '#5a4030', hairStyle: 'short', outfit: 'field', acc: '#5a4030' };

// Stories from Darwin's own life (one per meeting, in order, then they repeat).
const STORIES = [
  ['When I was 22 I joined a ship, the Beagle, for a voyage around the world. It lasted almost five years, and I was seasick for most of it!',
    'I filled notebook after notebook. Write everything down, and above all WHERE you found each creature: it may matter more than you think.'],
  ['On the Galapagos islands the mockingbirds looked a little different on each island. Only back home did I see how much that mattered.',
    'I had not labelled all my finches by island. A shipmate had, luckily. Record your places: your journal keeps the habitats and towns for you.'],
  ['I spent eight years studying barnacles. Eight years! Friends joked that I was the man who would never finish.',
    'But knowing a group in deep detail taught me how species vary. Do not be afraid to study one family thoroughly.'],
  ['I waited more than twenty years before publishing my big idea, collecting evidence the whole time.',
    'Then a letter arrived from Alfred Russel Wallace, who had reached the same idea! We presented our work together. Gather evidence, yes... but do not wait forever.'],
  ['I kept fancy pigeons in my garden and joined pigeon clubs in London. Breeders change their birds a little every generation.',
    'If breeders can do that in a few years, imagine what nature can do over ages. Here, too, species change the farther you travel.'],
  ['I once soaked seeds in salt water for weeks to see whether they could still grow. Many did!',
    'So seeds can float across seas to new islands. When you wonder about something, design a little experiment: that is what TEST is for.'],
  ['An orchid from Madagascar keeps its nectar at the bottom of a tube 30 centimetres long. I predicted a moth with a tongue just as long must exist.',
    'People laughed. The moth was found after my death! A good hypothesis makes predictions that could fail. Test them.'],
  ['My last book was about earthworms. I even played the piano and the bassoon to them, to test whether they could hear. They could not!',
    'A negative result is still a result. Write it down, and let it rule out wrong ideas.'],
  ['I wrote thousands of letters to breeders, gardeners and naturalists all over the world, asking for their observations.',
    'Science is never done alone. Read other researchers\' journals, check their claims, and help the locals on the notice boards.'],
];

// Tips that fit where the player is right now (the first that applies wins).
function tip(st) {
  const papers = Object.values(st.published || {}).reduce((a, b) => a + b, 0);
  const documented = Object.values(st.journal || {}).some((e) => Object.values(e.beh || {}).some((b) => b.status === 'done'));
  const techs = Object.keys(st.techs || {}).length;
  const cures = st.medicine?.cured || 0;
  const list = [
    [!documented, 'Tip: OBSERVE first, then pick a HYPOTHESIS that fits every observation. Then TEST cases where your idea and its rivals disagree.'],
    [!papers, 'Tip: a hypothesis confirmed on several different individuals can go to peer review at a FIELD STATION (teal roofs).'],
    [!(Object.values(st.journal || {}).some((e) => e.dna)), 'Tip: SAMPLE a creature with a DNA swab and have it sequenced at a FIELD STATION. Relatives share more DNA.'],
    [!techs, 'Tip: creatures leave PARTS behind. Bring them to a BIOTECH LAB (red roofs) together with what you know about the family to build its technology.'],
    [!cures, 'Tip: some animals are sick. EXAMINE them until only one disease fits the symptoms, then TREAT them. Mix medicines from ESSENCES, or buy them at a market PHARMACY.'],
    [!(st.farms || []).length, 'Tip: publish EVERY behaviour of a species and you know enough to keep it. Tame ones can be FARMED; wild ones protected in a RESERVE. Both send you their remnants as you walk.'],
    [!st.lure, 'Tip: once you know what a species eats, a BIOTECH LAB can mix a scent lure that draws it out of its habitat.'],
    [true, 'Tip: each species lives in its own habitat: tall grass, forest ferns, desert scrub or open water. Swim to find the water ones.'],
  ];
  return list.find(([ok]) => ok)[1];
}

const GIFTS = [
  ['bait', 3, 'a pouch of my best BAIT'],
  ['swab', 3, '3 DNA SWABS from my own kit'],
  ['lens', 1, 'a spare LENS'],
  ['pass', 1, 'a RAIL PASS I will not need'],
];

export function darwinState(st) {
  return (st.darwin ||= { met: false, visits: 0, at: null, nextAt: 0 });
}

// A free spot outside towns, preferably in tall grass, between rMin and rMax tiles away.
function findSpot(world, x0, y0, rMin, rMax, r = Math.random) {
  let fallback = null;
  for (let k = 0; k < 400; k++) {
    const a = r() * Math.PI * 2, d = rMin + r() * (rMax - rMin);
    const x = Math.round(x0 + Math.cos(a) * d), y = Math.round(y0 + Math.sin(a) * d);
    const t = world.tile(x, y);
    if (t === T.WATER || isSolid(t) || t === T.DOOR || world.townAtTile(x, y) || world.itemAt(x, y)) continue;
    if (t === T.TALL || t === T.FERN || t === T.SCRUB) return { x, y };
    fallback ||= { x, y };
  }
  return fallback || { x: x0 + rMin, y: y0 };
}

// The first meeting: in the field just outside the first town.
export function placeFirstMeeting(world, st, town) {
  const D = darwinState(st);
  const from = town || st.player;
  D.at = findSpot(world, from.x, from.y, 12, 18);
}

// Called every frame by the overworld: keeps Darwin's spot near you and makes him reappear.
export function darwinTick(ow) {
  const st = ow.game.state, D = darwinState(st), p = ow.player;
  if (!D.met && !D.at) D.at = findSpot(ow.world, p.x, p.y, 8, 14); // older saves: meet him now
  if (D.met && !D.at && (st.playTime || 0) >= D.nextAt) {
    D.at = findSpot(ow.world, p.x, p.y, 10, 20);
    ow.showBanner('You hear a familiar whistle nearby...');
  }
  // he follows you across the world if you travel far (by train, for example)
  if (D.at && Math.abs(D.at.x - p.x) + Math.abs(D.at.y - p.y) > 90) D.at = findSpot(ow.world, p.x, p.y, 10, 20);
  if (!D.at) { ow.darwin = null; return; }
  if (!ow.darwin || ow.darwin.x !== D.at.x || ow.darwin.y !== D.at.y) {
    ow.darwin = Object.assign(new Mover(D.at.x, D.at.y, 'down'), { pal: DARWIN_PAL, darwin: true, wait: 2 });
  }
  if (ow.npcs && !ow.npcs.includes(ow.darwin)) ow.npcs = [...ow.npcs.filter((n) => !n.darwin), ow.darwin];
  // the first time, he calls you over as soon as you come close
  if (!D.met && !ow.darwinCalled && Math.abs(D.at.x - p.x) + Math.abs(D.at.y - p.y) <= 3 && !p.moving) {
    ow.darwinCalled = true;
    talkToDarwin(ow);
  }
}

// Darwin stands still, looking around now and then.
export function idleDarwin(n, dt) {
  if ((n.wait -= dt) > 0) return;
  n.wait = 1.5 + Math.random() * 3;
  n.dir = ['down', 'left', 'right', 'down', 'up'][Math.floor(Math.random() * 5)];
}

export function talkToDarwin(ow) {
  const st = ow.game.state, D = darwinState(st), name = st.profile?.name || 'friend';
  const face = () => { const p = ow.player; if (ow.darwin) ow.darwin.dir = p.x < ow.darwin.x ? 'left' : p.x > ow.darwin.x ? 'right' : p.y < ow.darwin.y ? 'up' : 'down'; };
  face();
  const leave = (gift) => {
    D.at = null;
    ow.npcs = (ow.npcs || []).filter((n) => !n.darwin);
    ow.darwin = null;
    D.nextAt = (st.playTime || 0) + DARWIN_EVERY;
    if (gift) st.bag[gift[0]] = (st.bag[gift[0]] || 0) + gift[1];
  };
  let pages;
  if (!D.met) {
    D.met = true;
    pages = [
      'Ah, hello there! Careful, you nearly stepped on a beetle.',
      `${name}, you say? A pleasure. My name is Charles. Charles Darwin. I am a naturalist: I study living things.`,
      'Is this not extraordinary? This land seems to go on forever, and every creature in it is new to science. We are going to be friends, I can tell. A naturalist needs friends.',
      'Let me tell you how I work. When I was young I sailed around the world for five years. My most important tool was not a microscope: it was my notebook.',
      'Watch a creature patiently. Write down what it does. Then make a guess, a HYPOTHESIS, about the rule behind it, and test it where it could fail.',
      'One observation proves nothing. Look at several individuals: if one disagrees with your idea, your idea is wrong, however much you like it.',
      'Creatures live in their own habitats: tall grass, forest ferns, desert scrub, even open water. Try swimming!',
      'Bring your best-tested ideas and DNA samples to a FIELD STATION. Other scientists will review them before anything is published.',
      'And keep whatever creatures leave behind. Their parts and essences inspire clever technology at the BIOTECH LABS... and medicines for sick animals.',
      'Oh! Look over there, what a magnificent beetle!',
      'You turn to look. When you look back, Charles is gone. Only his old hand lens remains on the grass. (+1 LENS)',
      'Something tells you that you will meet him again, somewhere out in the field.',
    ];
    ow.game.say(pages, () => { leave(['lens', 1]); });
    return;
  }
  const story = STORIES[D.visits % STORIES.length];
  const gift = GIFTS[D.visits % GIFTS.length];
  D.visits++;
  pages = [
    [`${name}! What a surprise to find you here.`, `My dear ${name}! I was just watching the wildlife around here.`, `Ah, ${name}, my friend! Sit down a moment, the creatures here are fascinating.`][D.visits % 3],
    ...story,
    tip(st),
    `Here, take ${gift[2]}. I must be going... there is so much to see!`,
    'Charles waves his hat and wanders off into the field. You will surely meet him again.',
  ];
  ow.game.say(pages, () => leave(gift));
}
