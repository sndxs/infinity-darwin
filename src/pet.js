// A PET: a young creature that joins you in a story, follows you around the
// map, and gets into curious situations with the creatures you observe.
// Sometimes its antics are useful: it nudges something toward the creature
// and you get one more real observation, so a pet is also a (cheeky) lab
// assistant. Its bond grows with every creature you watch together.
import { speciesById, branchOf } from './species.js';
import { specimenSprite as specimenSpriteOf } from './sprites.js';
import { behaviourFor, ruleOf, buildCandidates } from './behaviours.js';
import { RNG } from './rng.js';
import { logEvent } from './ecd/model.js';

const NAMES = ['Pip', 'Biscuit', 'Noodle', 'Mochi', 'Pebble', 'Sprout', 'Waffle', 'Fig', 'Tofu', 'Bean', 'Comet', 'Pickle'];

export const petOf = (st) => st.pet || null;

export const petName = (sp, seed = 0) => NAMES[(Math.abs(seed) + sp.name.length) % NAMES.length];

export function adoptPet(st, sp, seed = 0) {
  const name = petName(sp, seed);
  st.pet = { spId: sp.id, name, bond: 0, met: {}, at: st.playTime || 0 };
  logEvent(st, `${name} the young ${sp.name} joins you`);
  return st.pet;
}

// Which creature can become your pet: one from your farms or reserves first
// (you already look after it), otherwise one you have met (the most seen).
export function petCandidate(st) {
  // a pet is an ordinary animal: never a person, a germ, a fossil, a deep-sea
  // creature or a program (those have their own guilds and rules)
  const petable = (sp) => sp.kind !== 'plant' && !branchOf(sp);
  const farmed = (st.farms || []).map((f) => speciesById(st.seed, f.sp)).filter(petable);
  if (farmed.length) return { sp: farmed[(st.steps || 0) % farmed.length], from: 'farm' };
  const seen = Object.entries(st.journal || {}).filter(([, e]) => e.seen > 0)
    .map(([id, e]) => ({ sp: speciesById(st.seed, id), n: e.seen })).filter((x) => petable(x.sp))
    .sort((a, b) => b.n - a.n);
  return seen.length ? { sp: seen[0].sp, from: 'seen' } : null;
}

export function petSpecies(st) { return st.pet ? speciesById(st.seed, st.pet.spId) : null; }

const BOND = [[0, 'shy'], [5, 'curious'], [15, 'loyal'], [35, 'inseparable']];
export const bondLabel = (pet) => BOND.filter(([n]) => pet.bond >= n).pop()[1];

// Interactions while observing. `enc` is the encounter scene.
// Returns lines to show, and may add a real observation through enc.observe.
export function petMoment(enc, when) {
  const st = enc.game.state, pet = st.pet;
  if (!pet || enc.plant) return [];
  const sp = enc.sp, me = petSpecies(st), n = pet.name, r = enc.r;
  if (when === 'intro') {
    pet.met[sp.id] = (pet.met[sp.id] || 0) + 1;
    if (me.id === sp.id) return [r.pick([
      `${n} squeaks: it has found its own kind! The ${sp.name}s sniff it all over.`,
      `${n} hides behind your leg. Even among its own kind, it is a little shy.`,
    ])];
    if (pet.met[sp.id] === 1) return [r.pick([
      `${n} has never seen a ${sp.name} before. Its eyes go very, very round.`,
      `${n} and the ${sp.name} stare at each other. Neither blinks. ${n} loses.`,
      `${n} puffs itself up to look bigger. The ${sp.name} is not impressed.`,
    ])];
    return r.next() < 0.5 ? [r.pick([
      `${n} remembers the ${sp.name}s and waves a paw. One of them waves back. Probably.`,
      `${n} sits down politely, like you taught it. Well, like it taught itself.`,
    ])] : [];
  }
  // while watching: a curious interaction, sometimes a useful one
  pet.bond++;
  if (pet.bond === 5 || pet.bond === 15 || pet.bond === 35) logEvent(st, `${n} is now ${bondLabel(pet)}`);
  if (r.next() < 0.45) {
    const B = enc.B;
    const input = B.randomInput(r, sp, enc.truth);
    const lines = [`${n} ${r.pick(NUDGE[`${sp.disc}.${enc.key}`] || NUDGE[enc.key] || NUDGE.any).replace(/the creature/g, `the ${sp.name}`)}`, ...enc.observe(input, 'natural')];
    lines.push(`(A real note for your journal. Good ${n}!)`);
    return lines;
  }
  const verb = behaviourFor(sp, enc.key).verb(sp);
  return [r.pick([
    `${n} tries to copy the ${sp.name}, ${verb}. It is not good at it.`,
    `${n} sneezes. The ${sp.name} sneezes back. A greeting? A coincidence? Not enough data.`,
    `${n} brings the ${sp.name} a pebble. The ${sp.name} is unimpressed.`,
    `${n} falls asleep in your notebook bag. You write around it.`,
    `The ${sp.name} chases ${n} in a circle. Then ${n} chases the ${sp.name}. Then both forget why.`,
    `${n} watches the ${sp.name} with you, very seriously. A tiny scientist.`,
  ])];
}

// what the pet does when its antics set up a natural experiment, by behaviour
const NUDGE = {
  any: ['knocks something toward the creature by accident. You note what happens.'],
  court: ['starts showing off. The creature is distracted... and a rival turns up.', 'does a little dance. It is terrible, but it gets things going.'],
  'Biology.feed': ['drops a snack it was hoarding right in front of the creature!', 'rolls a morsel over with its nose, as if offering it.'],
  'Biology.hunt': ['scares up some prey from the grass!', 'chases something out of a bush, straight toward the creature.'],
  'Biology.habitat': ['digs a hole. The weather changes while you both watch.', 'curls up to nap; the temperature shifts as the hours go by.'],
  'Chemistry.feed': ['rolls a shiny crystal over to the creature.', 'licks a salty rock, then pushes it toward the creature.'],
  'Chemistry.hunt': ['tips a little bowl of mixture over. Whoops, a reaction!', 'mixes two puddles with its paws.'],
  'Chemistry.habitat': ['splashes the creature with puddle water.', 'dips its tail in a strange puddle and flicks it at the creature.'],
  'Physics.feed': ['shakes a dewdrop and the light flashes a new colour.', 'moves a leaf; the light on the creature changes.'],
  'Physics.hunt': ['pushes a stone off a ledge. It bounces!', 'drops something from a branch, on purpose this time.'],
  'Physics.habitat': ['knocks a pebble into the water. Splash!', 'drops something into the pond to see what happens.'],
  'Math.feed': ['scatters a pile of seeds. Some get counted, some get eaten.', 'brings a pawful of seeds. How many? Count them!'],
  'Math.hunt': ['knocks over a pile of stones, and the creature rebuilds it.', 'adds a stone to the pile. The creature sighs and continues.'],
  'Math.habitat': ['runs through the group and they regroup.', 'herds a few more of them over.'],
};

// ---------------------------------------------------------------- the pet menu
// Face your pet and press A: FEED, PLAY, HOW IS IT?, SAY GOODBYE.
const FEED_EVERY = 120, PLAY_EVERY = 60; // seconds of play between bond gains

export function openPetMenu(ow, ChoiceScene) {
  const g = ow.game, st = g.state, pet = st.pet;
  if (!pet) return;
  const sp = petSpecies(st), n = pet.name, t = st.playTime || 0;
  const cheer = () => { ow.petJoy = ow.time; };
  const opts = ['FEED', 'PLAY', 'TEACH', 'HOW IS IT?', 'SAY GOODBYE', 'CANCEL'];
  g.push(new ChoiceScene(g, {
    x: 96, y: 26, w: 78, size: 6, lineH: 11, options: opts,
    drawExtra: (ui) => {
      ui.box(4, 26, 88, 54);
      ui.sprite(specimenSpriteOf(sp), 48, 66, 30);
      ui.text(n, 48, 68, { size: 6, align: 'center' });
    },
    onSelect: (k) => {
      const o = opts[k];
      if (o === 'FEED') {
        if ((st.bag.bait || 0) <= 0) return g.say(`You have no BAIT to share. ${n} sniffs your empty pockets, hopefully. (Supply crates and MARKETS have bait.)`);
        if (t - (pet.fedAt ?? -1e9) < FEED_EVERY) return g.say(`${n} is still full. It sniffs the bait politely and looks away.`);
        st.bag.bait--;
        pet.fedAt = t;
        pet.bond += 2;
        cheer();
        return g.say([`You share some BAIT with ${n}. ${feedLine(sp, n)}`, `Bond +2 (${bondLabel(pet)}).`]);
      }
      if (o === 'PLAY') {
        cheer();
        const lines = [playLine(sp, n, t)];
        if (t - (pet.playAt ?? -1e9) >= PLAY_EVERY) {
          pet.playAt = t;
          pet.bond++;
          if (Math.random() < 0.25) {
            const it = Math.random() < 0.5 ? 'swab' : 'bait';
            st.bag[it] = (st.bag[it] || 0) + 1;
            lines.push(`While playing, ${n} digs something up: 1 ${it === 'swab' ? 'DNA SWAB' : 'BAIT'}!`);
          }
          lines.push(`Bond +1 (${bondLabel(pet)}).`);
        } else lines.push(`${n} is a bit tired from the last game, but it had fun.`);
        return g.say(lines);
      }
      if (o === 'TEACH') return teachPet(g, ChoiceScene, cheer);
      if (o === 'HOW IS IT?') {
        const met = Object.keys(pet.met || {}).length;
        const rec = Object.values(st.journal?.[sp.id]?.beh || {}).find((r) => r.status === 'done');
        return g.say([
          `${n}, a ${sp.name} (${sp.disc}). It feels ${bondLabel(pet)} around you (bond ${pet.bond}).`,
          `Together you have watched ${met} kind${met === 1 ? '' : 's'} of creature.${met ? ` Its favourite moment: ${favourite(st, pet)}.` : ''}`,
          rec ? `You know how its kind behaves, so you understand ${n} better than most.` : `You still have not cracked how its own kind behaves. ${n} keeps its secrets.`,
          hungry(pet, t) ? `It looks hungry. A little BAIT would make its day.` : `It looks well fed and content.`,
        ]);
      }
      if (o === 'SAY GOODBYE') {
        const farmed = (st.farms || []).some((f) => f.sp === sp.id);
        g.push(new ChoiceScene(g, {
          x: 96, y: 26, w: 78, size: 6, lineH: 11, options: ['STAY TOGETHER', 'GOODBYE'],
          drawExtra: (ui) => { ui.box(4, 26, 88, 30); ui.wrap(`Really say goodbye to ${n}?`, 78, 6).forEach((l, i) => ui.text(l, 9, 31 + i * 9, { size: 6 })); },
          onSelect: (j) => {
            if (j === 0) { cheer(); return g.say(`${n} wiggles with relief.`); }
            st.pet = null;
            ow.petM = null;
            logEvent(st, `${n} went back ${farmed ? 'to the farm' : 'to the wild'}`);
            g.say(farmed
              ? [`You walk ${n} back to your farm. The other ${sp.name}s crowd around it.`, `It looks back at you once. You can always visit.`]
              : [`You walk ${n} to the edge of the ${sp.habitat === 'water' ? 'water' : 'wild'}. It hesitates... then runs to its own kind.`, `Somewhere out there, a ${sp.name} remembers you.`]);
          },
        }));
      }
    },
  }));
}

const hungry = (pet, t) => t - (pet.fedAt ?? -1e9) > FEED_EVERY * 3;
function favourite(st, pet) {
  const [id] = Object.entries(pet.met).sort((a, b) => b[1] - a[1])[0];
  return `meeting the ${speciesById(st.seed, id).name}s`;
}
function feedLine(sp, n) {
  return {
    Biology: `${n} gobbles it down and licks its whiskers.`,
    Chemistry: `${n} sniffs it carefully, as if checking its formula, then eats it.`,
    Physics: `${n} bounces the bait twice before eating it. Elastic, apparently.`,
    Math: `${n} counts the crumbs into neat little piles. Then eats them in order.`,
  }[sp.disc] || `${n} eats happily.`;
}
function playLine(sp, n, t) {
  const pick = (a) => a[Math.floor(t * 7) % a.length];
  return pick({
    Biology: [`You play hide-and-seek in the grass. ${n} always hides in the same bush.`, `${n} stalks a leaf, pounces, and proudly brings it to you.`],
    Chemistry: [`${n} blows bubbles in a puddle. They pop in pretty colours.`, `You play "guess the smell". ${n} wins every round.`],
    Physics: [`You toss a pebble; ${n} brings it back. Every throw lands a little shorter. Friction!`, `${n} rolls down a slope, faster and faster, squeaking all the way.`],
    Math: [`You line up pebbles; ${n} adds one more every time. 1, 2, 3...`, `${n} hops in a perfect pattern: two left, one right, repeat.`],
  }[sp.disc] || [`You play with ${n}. It is a very good time.`]);
}

// ---------------------------------------------------------------- teaching
// Learning by teaching: the protégé effect (Chase, Chin, Oppezzo & Schwartz,
// 2009). Students try harder to learn for a character they teach, especially
// lower achievers; a wrong answer is the protégé's mistake, which softens the
// blow and invites revising. The pet asks about a rule you have ESTABLISHED;
// you pick the rule to teach; then it tries a real case. Logged, not scored.
export function teachPet(g, ChoiceScene, cheer = () => {}) {
  const st = g.state, pet = st.pet, n = pet.name;
  const known = [];
  for (const [id, e] of Object.entries(st.journal || {})) for (const [key, rec] of Object.entries(e.beh || {})) if (rec.status === 'done') known.push({ id, key });
  if (!known.length) return g.say([`${n} looks up at you, eager to learn.`, 'But you have not established any rule yet. Get one through PEER REVIEW at a FIELD STATION, then come back and teach it.']);
  pet.taught ||= {};
  const r = new RNG(Math.floor((st.playTime || 0) * 1000) + known.length);
  known.sort((a, b) => (pet.taught[`${a.id}:${a.key}`]?.n || 0) - (pet.taught[`${b.id}:${b.key}`]?.n || 0) || r.next() - 0.5);
  const { id, key } = known[0], k = `${id}:${key}`;
  const sp = speciesById(st.seed, id), B = behaviourFor(sp, key), truth = ruleOf(sp, key);
  const opts = buildCandidates(B, sp, truth, [], r, 3);
  for (let i = opts.length - 1; i > 0; i--) { const j = Math.floor(r.next() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  const text = (c) => B.ruleText(sp, c);
  const obs = (o) => { const [l, rr] = B.obsText(sp, o); return `${l} -> ${rr}`; };
  const a = /^[AEIOU]/i.test(sp.name) ? 'an' : 'a';
  g.say([`${n} points at a picture of ${a} ${sp.name} in your journal. "How does its ${B.label(sp).toLowerCase()} work?"`, `Teach ${n} the rule. If you are not sure, your JOURNAL has your notes.`], () => g.push(new ChoiceScene(g, {
    x: 4, y: 60, w: 168, size: 5, lineH: 11, cancelable: false,
    options: opts.map((c) => text(c).slice(0, 44)),
    drawExtra: (ui, i) => {
      ui.box(4, 4, 168, 52);
      ui.text(`TEACH ${n.toUpperCase()}: ${sp.name} ${B.label(sp)}`, 10, 8, { size: 5, color: '#3a6ec8' });
      if (opts[i]) ui.wrap(text(opts[i]), 156, 5.5).slice(0, 4).forEach((l, j) => ui.text(l, 10, 18 + j * 8, { size: 5.5 }));
    },
    onSelect: (i) => {
      const c = opts[i], right = B.ruleText(sp, c) === B.ruleText(sp, truth);
      // the pet tries a real case; with a wrong rule, one where the two disagree
      let input = B.randomInput(r, sp, truth);
      if (!right) for (let t = 0; t < 60 && B.outcome(c, input) === B.outcome(truth, input); t++) input = B.randomInput(r, sp, truth);
      const actual = { i: input, o: B.outcome(truth, input) }, guess = { i: input, o: B.outcome(c, input) };
      const T = (pet.taught[k] ||= { n: 0, ok: 0 });
      T.n++;
      logEvent(st, `Taught ${n} about ${sp.name} ${B.label(sp).toLowerCase()}: ${right ? 'it worked' : 'it went wrong'}`);
      if (right) {
        cheer();
        const first = !T.ok;
        T.ok++;
        if (first) pet.bond += 2;
        g.say([`${n} runs off and watches ${a} ${sp.name}. It guesses: "${obs(guess)}"...`, `...and that is exactly what happens! ${n} bounces proudly. It learned it from you.`, ...(first ? [`Bond +2 (${bondLabel(pet)}).`] : [])]);
      } else {
        g.say([`${n} runs off and watches ${a} ${sp.name}. It guesses: "${obs(guess)}"...`, `...but this one did otherwise: "${obs(actual)}". ${n} looks puzzled.`, `Maybe the rule you taught was not quite right. Check your notes in the JOURNAL and teach ${n} again: that is how teachers learn too.`]);
      }
    },
  })));
}
