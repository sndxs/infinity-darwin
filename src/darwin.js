// Charles Darwin, your first friend in the field. You meet him just outside
// the first town; he shares tips about the game and stories from his own work
// as a naturalist, then wanders off. After a stretch of free play he turns up
// again every 25-35 minutes with a challenge from his notebooks, aimed at the
// part of your research skills that most needs it (see gen/challenges.js).
import { T, isSolid } from './tiles.js';
import { Mover } from './entities.js';
import { ChoiceScene } from './scenes/dialog.js';
import { runChallenge } from './scenes/challenge.js';
import { challengeDue, pickChallenge, finishChallenge, postponeChallenge, challengeState } from './gen/challenges.js';
import { saveGame } from './save.js';
import { continentAt } from './gen/geo.js';

// Darwin's lines carry his name on the dialog tab (cycle 70)
const sayD = (ow, pages, cb) => ow.game.say(pages, cb, 'Charles Darwin');

export const DARWIN_PAL = { hair: '#e8e4da', skin: '#e8b898', shirt: '#f4f0e4', pants: '#3a3228', coat: '#5a4030', hairStyle: 'short', outfit: 'field', acc: '#5a4030' };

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
    [!cures, 'Tip: some animals are sick. EXAMINE them until only one disease fits the symptoms, then TREAT them. Mix medicines from ESSENCES, or buy them at a HOSPITAL (for people) or an ANIMAL SHELTER (for animals).'],
    [!(st.evo?.links), 'Tip: sequence a species AND its older or newer relative (cousins, never grandparents: both are alive today). Each LINEAGE LINK earns a prize from this continent\'s SCIENCE FUND, and three relatives in a row make an EVOLUTION PAPER.'],
    [Object.keys(st.ecd?.flags || {}).some((k) => k.startsWith('variants:') && k !== 'variants:first') && !(st.evo?.variants), 'Tip: in some species a few individuals carry a VARIANT and break their species\' rule. SAMPLE them: DNA tells variants from typical ones.'],
    [!(st.farms || []).length, 'Tip: publish EVERY behaviour of a species and you know enough to keep it. Tame ones can be FARMED; wild ones protected in a RESERVE. Both send you what the animals shed, by post.'],
    [!st.lure, 'Tip: once you know what a species eats, a BIOTECH LAB can mix a scent lure that draws it closer, in its own habitat.'],
    [true, 'Tip: each species lives in its own habitat: tall grass, forest ferns, swamp reeds, jungle, desert scrub, snowy brush, open water or the kelp under the sea. Swim to find the water ones, and snorkel for the kelp.'],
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
  const D = (st.darwin ||= { met: false, visits: 0, at: null, nextAt: 0 });
  // saves from before the challenges: start the free-play clock 20 minutes back
  if (D.met && D.metAt == null) D.metAt = Math.max(0, (st.playTime || 0) - 20 * 60);
  return D;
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
  // cycle 49: he follows you overland (by the next train), but across the sea
  // he has to take a ferry too: he turns up a while after you land
  const c = continentAt(st.seed, p.x, p.y), here = `${c.i},${c.j}`;
  D.cont ??= here;
  if (D.met && D.cont !== here) {
    D.landedAt ??= st.steps || 0;
    if ((st.steps || 0) - D.landedAt < 250) { D.at = null; ow.darwin = null; if (ow.npcs) ow.npcs = ow.npcs.filter((n) => !n.darwin); return; }
    D.cont = here; D.landedAt = null;
    D.at = findSpot(ow.world, p.x, p.y, 10, 20);
    ow.showBanner('Charles came over on the next ferry!');
  } else D.landedAt = null;
  if (ow.game.top === ow && challengeDue(st, D)) {
    D.at = findSpot(ow.world, p.x, p.y, 10, 20);
    ow.showBanner('You hear a familiar whistle nearby...');
  }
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
    if (gift) st.bag[gift[0]] = (st.bag[gift[0]] || 0) + gift[1];
  };
  let pages;
  if (!D.met) {
    D.met = true;
    D.metAt = st.playTime || 0;
    challengeState(D);
    pages = [
      'Ah, hello there! Careful, you nearly stepped on a beetle.',
      `${name}, you say? A pleasure. My name is Charles. Charles Darwin, he/him. I am a naturalist: I study living things.`,
      'Is this not extraordinary? This land seems to go on forever. The people here know its creatures by their own names, but science has not described them yet: no notes, no tests, no papers. We are going to be friends, I can tell. A naturalist needs friends.',
      'Let me tell you how I work. When I was young I sailed around the world for five years. My most important tool was not a microscope: it was my notebook.',
      'Watch a creature patiently. Write down what it does. Then make a guess, a HYPOTHESIS, about the rule behind it, and test it where it could fail.',
      'One observation proves nothing. Look at several individuals: if one disagrees with your idea, your idea is wrong, however much you like it.',
      'Creatures live in their own habitats: tall grass, forest ferns, swamp reeds, jungle, desert scrub, snowy brush, open water, even the kelp under the sea. Try swimming!',
      'Bring your best-tested ideas and DNA samples to a FIELD STATION. Other scientists will review them before anything is published.',
      'And keep whatever creatures leave behind. Their parts and essences inspire clever technology at the BIOTECH LABS... and medicines for sick animals.',
      'Oh! Look over there, what a magnificent beetle!',
      'He hurries off after it, notebook in hand, and calls over his shoulder: "Keep my old hand lens! I have another." (+1 LENS)',
      'Something tells you that you will meet him again, somewhere out in the field. Until then, the world is yours to explore.',
    ];
    ow.game.say(pages, () => { leave(['lens', 1]); }, '???'); // he has not said his name yet
    return;
  }
  const gift = GIFTS[D.visits % GIFTS.length];
  D.visits++;
  const { id, lvl } = pickChallenge(st, D);
  const C = challengeState(D);
  const hello = [`${name}! What a surprise to find you here.`, `My dear ${name}! I was just watching the wildlife around here.`, `Ah, ${name}, my friend! Sit down a moment.`][D.visits % 3];
  const done = (ok) => {
    finishChallenge(st, D, id, lvl, !!ok);
    saveGame(st);
    sayD(ow, [
      ok ? 'Splendid work! You looked closely before you answered: that is how naturalists work.' : 'Never mind: that one was tricky. We will try something like it again before long.',
      tip(st),
      `Here, take ${gift[2]}. I must be going... there is so much to see!`,
      'Charles waves his hat and wanders off into the field. You will meet him again.',
    ], () => { leave(gift); saveGame(st); });
  };
  const start = () => runChallenge(ow.game, id, lvl).then((ok) => {
    if (ok !== null) { done(ok); return; }
    D.nextAt = (st.playTime || 0) + 60; // the puzzle could not be set up: he comes back in a minute
    sayD(ow, ['Hmm, my notes are in a terrible muddle. Give me a minute to sort them out!'], () => leave(null));
  });
  const later = () => {
    const how = postponeChallenge(st, D);
    sayD(ow, how === 'later'
      ? ['Of course, finish what you are doing. I will be around: look for me in a little while.']
      : ['Another time, then! I will write it down for our next meeting.'], () => { leave(null); saveGame(st); });
  };
  pages = [hello, C.count ? 'I have another puzzle from my notebooks. Will you help me? It will not take long.'
    : 'I have been puzzling over something in my notebooks, and I could use a fresh pair of eyes. Will you help me? It will not take long.'];
  sayD(ow, pages, () => ow.game.push(new ChoiceScene(ow.game, {
    x: 100, y: 4, w: 72, size: 7, lineH: 13, options: ["LET'S GO", 'LATER'],
    onSelect: (i) => (i === 0 ? start() : later()), onCancel: later,
  })));
}
