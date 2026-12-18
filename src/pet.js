// A FRIEND that walks with you (saved as st.pet, the name it had before).
// Two kinds:
//   - a young CREATURE that joins you in a story, follows you around the map
//     and gets into curious situations with the creatures you observe.
//     Sometimes it notices something happening on its own near the
//     creature and you get one more real observation (a cheeky lab assistant).
//   - the SPIRIT OF A TOWN (anthropology): people are never kept, but a
//     community you work with can walk with you, as a little light. It has no
//     use for bait or games: it LISTENS, remembers and tells.
// The bond grows with every creature you watch together.
import { speciesById, branchOf } from './species.js';
import { lifeStory, townName } from './gen/stories.js';
import { specimenSprite as specimenSpriteOf } from './sprites.js';
import { behaviourFor, ruleOf, buildCandidates } from './behaviours.js';
import { RNG } from './rng.js';
import { logEvent } from './ecd/model.js';
import { farmability } from './gen/farming.js';
import { T as tr } from './i18n.js';

const NAMES = ['Pip', 'Biscuit', 'Noodle', 'Mochi', 'Pebble', 'Sprout', 'Waffle', 'Fig', 'Tofu', 'Bean', 'Comet', 'Pickle'];

export const petOf = (st) => st.pet || null;
export const isSpirit = (pet) => !!pet?.spirit;
// 'Spirit of Ashgate' inside a sentence: 'the spirit of Ashgate'
export const spiritLc = (name) => String(name).replace(/^Spirit/, 'spirit');

export const petName = (sp, seed = 0) => NAMES[(Math.abs(seed) + sp.name.length) % NAMES.length];

export function adoptPet(st, sp, seed = 0) {
  const name = petName(sp, seed);
  st.pet = { spId: sp.id, name, bond: 0, met: {}, at: st.playTime || 0 };
  logEvent(st, `${name} the young ${sp.name} becomes your friend`);
  return st.pet;
}

// The spirit of a partner town walks with you (anthropology, gen/community.js).
export function adoptSpirit(st, tid, node) {
  const name = `Spirit of ${townName(tid)}`;
  st.pet = { spirit: true, town: tid, rx: node?.rx, ry: node?.ry, name, bond: 0, met: {}, at: st.playTime || 0 };
  logEvent(st, `The ${spiritLc(name)} walks with you`);
  return st.pet;
}
// A spirit's colour: from its town, so each town's light looks its own.
export function spiritHue(pet) {
  let h = 0;
  for (const c of String(pet.town)) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h % 360;
}

// Which creature can become your pet: one from your farms or reserves first
// (you already look after it), otherwise one you have met (the most seen).
export function petCandidate(st) {
  // a creature friend is never a person (a community walks with you as its
  // spirit instead), a germ, a fossil or a deep-sea creature. Digital life
  // can be: a little pattern that keeps redrawing itself beside you.
  // cycle 47: only a species that can live with people (one you could farm)
  // becomes a friend. A wild, shy or venomous species stays wild: the park
  // rules and "it panics behind fences" hold for friends too.
  const petable = (sp) => sp.kind !== 'plant' && (!branchOf(sp) || sp.automaton) && farmability(sp).farm;
  const farmed = (st.farms || []).map((f) => speciesById(st.seed, f.sp)).filter(petable);
  if (farmed.length) return { sp: farmed[(st.steps || 0) % farmed.length], from: 'farm' };
  const seen = Object.entries(st.journal || {}).filter(([, e]) => e.seen > 0)
    .map(([id, e]) => ({ sp: speciesById(st.seed, id), n: e.seen })).filter((x) => petable(x.sp))
    .sort((a, b) => b.n - a.n);
  return seen.length ? { sp: seen[0].sp, from: 'seen' } : null;
}

// How a creature friend first turns up (used by the surprises and stories).
export function friendArrives(sp, from) {
  if (sp.automaton) return from === 'farm'
    ? `A flicker in your field computer: one of the ${sp.name} patterns from your server farm has copied itself along with you!`
    : `Your field computer beeps. A ${sp.name} pattern, the kind you met in the code, has been redrawing itself in a corner of the screen all day.`;
  return from === 'farm'
    ? `Something rustles behind you. One of the ${sp.name}s from your farm has slipped out and followed you all the way here!`
    : `Something rustles behind you. A ${sp.name}, the same kind you met before, has been following you for a while.`;
}
export const FRIEND_HINT = '(Face your friend and press A to spend time with it.)';

// v4: an animal friend can fall ill now and then; the animal shelter heals it.
const PET_ILL = ['flu', 'parasites', 'injury'];
const SIGNS = { flu: 'coughing and sneezing', parasites: 'scratching and scratching', injury: 'limping' };
export function petHealth(st) {
  const pet = st.pet;
  if (!pet || pet.spirit || pet.sick || petSpecies(st)?.automaton || Math.random() > 1 / 1500) return null;
  pet.sick = PET_ILL[Math.floor(Math.random() * PET_ILL.length)];
  return [`${pet.name} is ${SIGNS[pet.sick]}. It does not look well.`, 'An ANIMAL SHELTER can find out what it has and treat it (HEAL MY FRIEND).'];
}

export function petSpecies(st) { return st.pet && !st.pet.spirit ? speciesById(st.seed, st.pet.spId) : null; }

const BOND = [[0, 'shy'], [5, 'curious'], [15, 'loyal'], [35, 'inseparable']];
export const bondLabel = (pet) => BOND.filter(([n]) => pet.bond >= n).pop()[1];

// Interactions while observing. `enc` is the encounter scene.
// Returns lines to show, and may add a real observation through enc.observe.
export function petMoment(enc, when) {
  const st = enc.game.state, pet = st.pet;
  if (!pet || enc.plant) return [];
  if (pet.spirit) return spiritMoment(enc, when);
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

// The town spirit in an encounter: no antics. Cycle 49: the 'spirit' is what a
// community calls the LAMP it gives you, with a bundle of its written stories.
// Nothing supernatural: a story someone wrote down long ago can be a real case
// (a written record, credited to the people who kept it).
function spiritMoment(enc, when) {
  const st = enc.game.state, pet = st.pet, sp = enc.sp, r = enc.r;
  const town = townName(pet.town), n = pet.name;
  if (when === 'intro') {
    pet.met[sp.id] = (pet.met[sp.id] || 0) + 1;
    if (sp.human) return [`The lamp of ${town} burns steadily: these are people, like the ones who gave it to you.`];
    if (pet.met[sp.id] === 1) return [r.pick([
      `None of the stories from ${town} mentions a ${sp.name}: a new story for them.`,
      `You hold up the lamp of ${town}. The ${sp.name} looks at the light, curious.`,
    ])];
    return r.next() < 0.5 ? [`The lamp of ${town} has lit your way to ${sp.name}s before.`] : [];
  }
  pet.bond++;
  if (pet.bond === 5 || pet.bond === 15 || pet.bond === 35) logEvent(st, `The ${spiritLc(n)} is now ${bondLabel(pet)}`);
  if (r.next() < 0.35) {
    const input = enc.B.randomInput(r, sp, enc.truth);
    return [`One of the stories from ${town} is about ${/^[AEIOU]/i.test(sp.name) ? 'an' : 'a'} ${sp.name}: someone long ago wrote down what it did.`, ...enc.observe(input, 'natural'), `(A real note: a written record kept by the people of ${town}. You credit them.)`];
  }
  return [r.pick([
    `You hum a song they sing in ${town}. The ${sp.name} goes still to listen.`,
    `The lamp of ${town} lights up your notebook as you write.`,
    `You shade the lamp of ${town} so the light does not bother the ${sp.name}.`,
  ])];
}

// what the pet notices when a natural experiment happens on its own, by behaviour
const NUDGE = {
  // cycle 47: the friend never meddles with the creature (no food, no scaring,
  // no splashing). It NOTICES things that happen on their own, so the note is a
  // natural observation and the creature is left in peace.
  any: ['freezes and stares at something. You look too, and note what happens.'],
  court: ['goes very still: a rival has just turned up on its own.', 'pricks up its ears. Something is about to happen between them.'],
  'Biology.feed': ['sniffs the air: food has fallen near the creature on its own.', 'points its nose at a morsel the creature has just found.'],
  'Biology.hunt': ['crouches low: prey is moving in the grass near the creature.', 'stares at a bush where something small is stirring.'],
  'Biology.habitat': ['curls up beside you while the weather changes.', 'naps; the temperature shifts as the hours go by.'],
  'Chemistry.feed': ['sits by a shiny crystal the creature has just found.', 'watches the creature lick a salty rock.'],
  'Chemistry.hunt': ['flinches at a fizz: two puddles have run together after the rain.', 'watches a puddle bubble where the ground is warm.'],
  'Chemistry.habitat': ['backs away from a puddle the creature has stepped into.', 'watches rain fall into a strange puddle by the creature.'],
  'Physics.feed': ['blinks: the light has changed on the creature.', 'looks up as a cloud moves and the light shifts.'],
  'Physics.hunt': ['jumps as a stone falls from a ledge on its own. It bounces!', 'watches a twig drop from a branch.'],
  'Physics.habitat': ['watches ripples spread in the pond.', 'looks at the water: something just fell in.'],
  'Math.feed': ['sits quietly while the creature sorts a pile of seeds.', 'watches the creature count its seeds. How many?'],
  'Math.hunt': ['watches a pile of stones topple, and the creature rebuild it.', 'tilts its head as the creature adds a stone to the pile.'],
  'Math.habitat': ['watches the group split and regroup.', 'notices a few more of them wandering over.'],
};

// ---------------------------------------------------------------- the friend menu
// Face your friend and press A: FEED, PLAY, TEACH, HOW IS IT?, SAY GOODBYE.
// A town spirit has no use for food or games: LISTEN, TEACH, HOW IS IT?, GOODBYE.
const FEED_EVERY = 120, PLAY_EVERY = 60; // seconds of play between bond gains

export function openPetMenu(ow, ChoiceScene) {
  const g = ow.game, st = g.state, pet = st.pet;
  if (!pet) return;
  if (pet.spirit) return openSpiritMenu(ow, ChoiceScene);
  const sp = petSpecies(st), n = pet.name, t = st.playTime || 0;
  const cheer = () => { ow.petJoy = ow.time; };
  // a program has no use for bait
  const opts = [...(sp.automaton ? [] : ['FEED']), 'PLAY', 'TEACH', 'HOW IS IT?', 'SAY GOODBYE', 'CANCEL'];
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
      if (o === 'PLAY' && pet.sick) return g.say(`${n} is too unwell to play. It curls up beside you. (An ANIMAL SHELTER can help.)`);
      if (o === 'PLAY') {
        cheer();
        const lines = [playLine(sp, n, t)];
        if (t - (pet.playAt ?? -1e9) >= PLAY_EVERY) {
          pet.playAt = t;
          pet.bond++;
          if (Math.random() < 0.25) {
            const it = Math.random() < 0.5 ? 'swab' : 'bait';
            st.bag[it] = (st.bag[it] || 0) + 1;
            lines.push(sp.automaton ? `While playing, ${n} lights up a corner of the map: 1 ${it === 'swab' ? 'DNA SWAB' : 'BAIT'} was lying there!` : `While playing, ${n} digs something up: 1 ${it === 'swab' ? 'DNA SWAB' : 'BAIT'}!`);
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
          sp.automaton ? `It redraws itself, row by row, perfectly content.` : pet.sick ? `It is ${SIGNS[pet.sick]}. It needs a vet: any ANIMAL SHELTER.` : hungry(pet, t) ? `It looks hungry. A little BAIT would make its day.` : `It looks well fed and content.`,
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
            logEvent(st, `${n} went back ${sp.automaton ? 'into the code' : farmed ? 'to the farm' : 'to the wild'}`);
            g.say(sp.automaton
              ? [`You open your field computer and let ${n} go. It slips back into the falling numbers.`, `Somewhere in the code, a little pattern keeps your rule.`]
              : farmed
              ? [`You walk ${n} back to your farm. The other ${sp.name}s crowd around it.`, `It looks back at you once. You can always visit.`]
              : [`You walk ${n} to the edge of the ${sp.habitat === 'water' ? 'water' : 'wild'}. It hesitates... then runs to its own kind.`, `Somewhere out there, a ${sp.name} remembers you.`]);
          },
        }));
      }
    },
  }));
}

const LISTEN_EVERY = 60;
function openSpiritMenu(ow, ChoiceScene) {
  const g = ow.game, st = g.state, pet = st.pet, n = pet.name, t = st.playTime || 0;
  const town = townName(pet.town);
  const cheer = () => { ow.petJoy = ow.time; };
  const opts = ['LISTEN', 'TEACH', 'HOW IS IT?', 'SAY GOODBYE', 'CANCEL'];
  g.push(new ChoiceScene(g, {
    x: 96, y: 26, w: 78, size: 6, lineH: 11, options: opts,
    drawExtra: (ui) => {
      ui.box(4, 26, 88, 54);
      const c = ui.ctx;
      c.save(); c.scale(ui.scale, ui.scale);
      drawSpirit(c, 36, 30, spiritHue(pet), ow.time || 0, 2);
      c.restore();
      ui.text(n, 48, 68, { size: 5, align: 'center' });
    },
    onSelect: (k) => {
      const o = opts[k];
      if (o === 'LISTEN') {
        cheer();
        const node = pet.rx != null && ow.world?.node(pet.rx, pet.ry)?.town;
        pet.heard = (pet.heard || 0) + 1;
        const S = node ? lifeStory(ow.world, node, `${pet.town}:spirit:${pet.heard}`) : null;
        const lines = S ? [`By the light of the lamp you read one of the stories from ${town}:`, S.pages[2], S.pages[3]] : [`You hum a tune from ${town} by the lamp's light.`];
        if (t - (pet.listenAt ?? -1e9) >= LISTEN_EVERY) { pet.listenAt = t; pet.bond++; lines.push(`Bond +1 (${bondLabel(pet)}).`); }
        logEvent(st, `Listened to the ${spiritLc(n)}`);
        return g.say(lines);
      }
      if (o === 'TEACH') return teachPet(g, ChoiceScene, cheer);
      if (o === 'HOW IS IT?') {
        const met = Object.keys(pet.met || {}).length;
        const partner = (st.partners || []).some((p) => p.town === pet.town);
        return g.say([
          `The ${spiritLc(n)}: the lamp the people of ${town} gave you, and their stories. It carries their memory and good will with you. It feels ${bondLabel(pet)} around you (bond ${pet.bond}).`,
          `Together you have watched ${met} kind${met === 1 ? '' : 's'} of creature. ${partner ? `It stays while ${town} trusts you.` : `${town} is no longer your partner: it will go home soon.`}`,
        ]);
      }
      if (o === 'SAY GOODBYE') {
        g.push(new ChoiceScene(g, {
          x: 96, y: 26, w: 78, size: 6, lineH: 11, options: ['STAY TOGETHER', 'GOODBYE'],
          drawExtra: (ui) => { ui.box(4, 26, 88, 30); ui.wrap(`Let the ${spiritLc(n)} go home?`, 78, 6).forEach((l, i) => ui.text(l, 9, 31 + i * 9, { size: 6 })); },
          onSelect: (j) => {
            if (j === 0) { cheer(); return g.say(`The light of ${town} brightens.`); }
            st.pet = null;
            ow.petM = null;
            logEvent(st, `The ${spiritLc(n)} went home`);
            g.say([`The little light circles you once and drifts off toward ${town}.`, 'The partnership goes on: you can walk with it again from the teahouse.']);
          },
        }));
      }
    },
  }));
}

// A town spirit, drawn as a small light with a flickering tail (pixels).
export function drawSpirit(g, x, y, hue, time, s = 1) {
  if (!g) return;
  const bob = Math.round(Math.sin(time * 3) * 1.5 * s);
  g.save();
  g.globalAlpha = 0.35;
  g.fillStyle = `hsl(${hue},80%,75%)`;
  g.fillRect(x + 2 * s, y + 2 * s + bob, 8 * s, 8 * s);
  g.globalAlpha = 0.9;
  g.fillStyle = `hsl(${hue},90%,85%)`;
  g.fillRect(x + 4 * s, y + 3 * s + bob, 4 * s, 6 * s);
  g.fillRect(x + 3 * s, y + 4 * s + bob, 6 * s, 4 * s);
  g.fillStyle = '#ffffff';
  g.fillRect(x + 5 * s, y + 5 * s + bob, 2 * s, 2 * s);
  g.globalAlpha = 0.5;
  g.fillStyle = `hsl(${hue},80%,70%)`;
  const w = Math.floor(time * 6) % 2;
  g.fillRect(x + (5 + w) * s, y + 10 * s + bob, s, 2 * s);
  g.fillRect(x + (4 + (1 - w) * 2) * s, y + 12 * s + bob, s, s);
  g.restore();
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
  if (sp.automaton) return pick([`You flip one cell of ${n}'s first row. A whole new pattern grows from it, row by row.`, `${n} draws a triangle inside a triangle inside a triangle. Then it does it again.`]);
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
  const st = g.state, pet = st.pet, n = pet.spirit ? `the ${spiritLc(pet.name)}` : pet.name;
  const goes = pet.spirit ? 'drifts off' : 'runs off', proud = pet.spirit ? 'glows brighter' : 'bounces proudly', puzzled = pet.spirit ? 'flickers, puzzled' : 'looks puzzled';
  const N = n.charAt(0).toUpperCase() + n.slice(1);
  const known = [];
  for (const [id, e] of Object.entries(st.journal || {})) for (const [key, rec] of Object.entries(e.beh || {})) if (rec.status === 'done') known.push({ id, key });
  if (!known.length) return g.say([`${N} turns toward you, eager to learn.`, 'But you have not established any rule yet. Get one through PEER REVIEW at a FIELD STATION, then come back and teach it.']);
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
  g.say([`${N} points at a picture of ${a} ${sp.name} in your journal. "How does its ${B.label(sp).toLowerCase()} work?"`, `Teach ${n} the rule. If you are not sure, your JOURNAL has your notes.`], () => g.push(new ChoiceScene(g, {
    x: 4, y: 60, w: 168, size: 5, lineH: 11, cancelable: false,
    options: opts.map((c) => tr(text(c)).slice(0, 44)), // translate, then cut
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
        g.say([`${N} ${goes} and watches ${a} ${sp.name}. It guesses: "${obs(guess)}"...`, `...and that is exactly what happens! ${N} ${proud}. It learned it from you.`, ...(first ? [`Bond +2 (${bondLabel(pet)}).`] : [])]);
      } else {
        g.say([`${N} ${goes} and watches ${a} ${sp.name}. It guesses: "${obs(guess)}"...`, `...but this one did otherwise: "${obs(actual)}". ${N} ${puzzled}.`, `Maybe the rule you taught was not quite right. Check your notes in the JOURNAL and teach ${n} again: that is how teachers learn too.`]);
      }
    },
  })));
}
