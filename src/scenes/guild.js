// The secret professions in play: the guild shops' owners, the clue in each
// shop, the initiation steps, the guild base (publish, guild path, service)
// and the field abilities (overworld and sea). Data: gen/professions.js.
import { T } from '../tiles.js';
import { ChoiceScene } from './dialog.js';
import { EncounterScene } from './encounter.js';
import { PROFS, OATHS, guildState, isMember, guildRank, RANK_AT } from '../gen/professions.js';
import { branchSpecies, branchOf, speciesById, BRANCHES } from '../species.js';
import { evidence, logEvent, once } from '../ecd/model.js';
import { saveGame } from '../save.js';
import { audio } from '../audio.js';
import { RNG } from '../rng.js';
import { isOcean } from '../gen/geo.js';
import { askConfidence, askReporting, publishNotes } from './menu.js';
import { TreeScene } from './tree.js';

const rnd = () => new RNG((Math.random() * 4294967296) >>> 0);
export const TREE_TILES = new Set([T.TREE, T.PINE, T.JUNGLE, T.PALM]);
export const ROCK_TILES = new Set([T.ROCK, T.BASALT]);
const SAMPLE_TILES = { [T.WATER]: 'water', [T.MUD]: 'swamp', [T.REEDS]: 'swamp' };

// A question with its text in a box above the options (cannot be skipped).
function ask(game, title, text, options, onPick) {
  game.push(new ChoiceScene(game, {
    x: 60, y: 54, w: 112, size: 6, lineH: 12, cancelable: false, options,
    drawExtra: (ui) => {
      ui.box(4, 4, 168, 46);
      ui.text(title, 10, 8, { size: 5, color: '#3a6ec8' });
      ui.wrap(text, 156, 5).slice(0, 5).forEach((l, n) => ui.text(l, 10, 17 + n * 6.5, { size: 5 }));
    },
    onSelect: onPick,
  }));
}

function giveGift(game, P) {
  const st = game.state;
  if (!P.gift) return null;
  st.guildGift ||= {};
  const last = st.guildGift[P.front] ?? -1e9;
  if ((st.steps || 0) - last < 300) return null;
  st.guildGift[P.front] = st.steps || 0;
  if (P.gift === 'roll') { st.next = { ...(st.next || {}), gum: 1 }; }
  else st.bag[P.gift] = (st.bag[P.gift] || 0) + 1;
  audio.sfx('item');
  return P.giftLine;
}

// The clue: the odd detail that only a curious player looks at.
export function examineClue(game, id) {
  const st = game.state, P = PROFS[id], g = guildState(st, id);
  if (g.step === 0) { g.step = 1; logEvent(st, `Noticed something odd at the ${P.front.toLowerCase()}`); saveGame(st); }
  game.say(P.clueText);
}

// Papers published on this guild's branch (its rank).
export function guildPapers(st, id) {
  const bid = PROFS[id].branch;
  let n = 0;
  for (const [sid, e] of Object.entries(st.journal || {})) {
    const sp = speciesById(st.seed, sid);
    if (branchOf(sp)?.id !== bid) continue;
    for (const rec of Object.values(e.beh || {})) if (rec.status === 'done') n++;
  }
  return n;
}

function join(game, id, town) {
  const st = game.state, P = PROFS[id], g = guildState(st, id), O = OATHS[id];
  ask(game, `THE ${P.field} GUILD`, O.q.replace(/"/g, ''), O.options, (i) => {
    evidence(st, O.obs, i === O.good, `${P.field.toLowerCase()} initiation`);
    g.joined = true;
    g.at = { town: town.name, rx: town.rx, ry: town.ry };
    logEvent(st, `Joined the ${P.field} guild in ${town.name}`);
    audio.sfx('fanfare');
    saveGame(st);
    game.say([O.then[i],
      `"Then welcome. This ${P.front.toLowerCase()} is your guild base now: publish your ${BRANCHES.find((b) => b.id === P.branch).name.toLowerCase()} here. The field station reviewers would not know what to do with them."`,
      `YOU ARE NOW ${/^[AEIOU]/.test(P.title) ? "AN" : "A"} ${P.title}!`, P.ability,
      'Guild findings are a secret of the trade. Other researchers may find their own way in.']);
  });
}

// Talking to the owner of a guild shop.
export function talkGuild(game, town, b) {
  const id = b.prof, st = game.state, P = PROFS[id], g = guildState(st, id);
  if (g.joined) { guildMenu(game, town, id); return; }
  const gift = giveGift(game, P);
  const plain = [...P.shopLines, ...(gift ? [gift] : [])];
  if (g.step === 0) { game.say(plain); return; }
  if (g.step === 1) {
    const go = () => {
      g.step = 2;
      g.base = { cured: st.medicine?.cured || 0 };
      saveGame(st);
      game.say(stepTwo(id));
    };
    if (P.quiz) {
      game.say(P.quiz.q, () => ask(game, P.front, P.quiz.q[P.quiz.q.length - 1].replace(/"/g, ''), P.quiz.options, (i) => {
        evidence(st, id === 'vet' ? 'diagnose' : 'sur_cause', i === P.quiz.right, `${P.field.toLowerCase()} riddle`);
        if (i === P.quiz.right) game.say(P.quiz.yes, go);
        else game.say(P.quiz.no);
      }));
    } else game.say(['"You saw it, didn\'t you? Most people walk right past."'], go);
    return;
  }
  if (g.step === 2) {
    if (stepTwoDone(st, id)) { g.step = 3; }
    else { game.say(['"Have you done what I asked?"', ...stepTwo(id).slice(-1)]); return; }
  }
  if (g.step === 3) game.say(['"So. You came back."'], () => join(game, id, town));
}

// What each guild asks you to prove in the field.
function stepTwo(id) {
  return {
    ento: ['"Insects are most of the animals in the world, and almost nobody studies them."', '"Look inside FIVE different trees: face a tree and press A. Then come back and tell me what lives there."'],
    geo: ['"Every rock out there has a story. Learn to listen."', '"Knock on THREE different rocks out on the land: face a rock and press A. Then come back."'],
    marine: ['"The shallows are only the beginning."', '"Snorkel FAR out, 25 or more tiles from any shore, and look down. Then come back."'],
    vet: ['"Good eyes. Now good hands."', '"Cure TWO sick creatures in the wild (EXAMINE, then treat them with medicine). Then come back."'],
    doctor: ['"One more thing before I tell you who I used to be."'],
    micro: ['"Bread rises because of creatures too small to see. They live everywhere."', '"Bring me TWO samples: water from a SWAMP (mud or reeds) and from the SEA. Face it with a DNA SWAB in your bag and press A."'],
  }[id];
}
function stepTwoDone(st, id) {
  const g = guildState(st, id);
  if (id === 'ento') return (g.trees || []).length >= 5;
  if (id === 'geo') return (g.rocks || []).length >= 3;
  if (id === 'marine') return !!g.deep;
  if (id === 'vet') return (st.medicine?.cured || 0) >= (g.base?.cured || 0) + 2;
  if (id === 'doctor') return true;
  if (id === 'micro') return !!(g.got?.swamp && g.got?.water);
  return false;
}

// ---------------------------------------------------------------- the base
function guildMenu(game, town, id) {
  const st = game.state, P = PROFS[id];
  const opts = ['PUBLISH', 'GUILD PATH', ...(P.service ? [P.service] : []), 'TREE OF LIFE', 'BYE'];
  const menu = () => game.push(new ChoiceScene(game, {
    x: 60, y: 4, w: 112, size: 7, lineH: 13, options: opts,
    onSelect: (i) => {
      const o = opts[i];
      if (o === 'PUBLISH') game.say([`"Let us see what the ${P.field.toLowerCase()} guild can review."`], () => askConfidence(game, () => askReporting(game, () => publishNotes(game, town, { guild: id }))));
      else if (o === 'GUILD PATH') showPath(game, id, menu);
      else if (o === 'TREE OF LIFE') game.push(new TreeScene(game));
      else if (o === 'WARD' || o === 'CLINIC') patient(game, town, id);
      else if (o === 'MICROSCOPE') microscope(game, town);
    },
  }));
  game.say([`"Welcome back, ${P.title.toLowerCase()}."`], menu);
}

function showPath(game, id, then) {
  const st = game.state, P = PROFS[id];
  const n = guildPapers(st, id), k = guildRank(st, id, n);
  const next = RANK_AT[k + 1];
  game.say([
    `YOUR GUILD PATH (${P.field}): level ${k + 1} of ${P.path.length}. Papers on your branch: ${n}.`,
    `NOW: ${P.path[k]}`,
    ...(next != null ? [`NEXT (${next} paper${next === 1 ? '' : 's'}): ${P.path[k + 1]}`] : ['You walk the whole path. Teach someone else.']),
  ], then);
}

// The WARD (vet) and the CLINIC (doctor): a patient every so often.
function patient(game, town, id) {
  const st = game.state, g = guildState(st, id);
  const wait = 40 - ((st.steps || 0) - (g.lastPatient ?? -1e9));
  if (wait > 0) { game.say(`No patients right now. Come back after about ${wait} more steps.`); return; }
  g.lastPatient = st.steps || 0;
  const sp = branchSpecies(st.seed, PROFS[id].branch, town.x, town.y, game.world?.origin || { x: 0, y: 0 }, rnd());
  const intro = id === 'vet'
    ? `A coughing creature arrives at the ward. Inside it lives a parasite: ${sp.name}. How much medicine does it take?`
    : `People in ${town.name} are falling ill. The cause is a germ: ${sp.name}. Who gets sick, and why?`;
  game.say(intro, () => game.push(new EncounterScene(game, sp, { x: town.x, y: town.y }, () => saveGame(st), { habitat: branchOf(sp).habitat })));
}

// The bakery's MICROSCOPE: one of your samples, alive under the lens.
function microscope(game, town) {
  const st = game.state, g = guildState(st, 'micro');
  const s = (g.samples || []).shift();
  if (!s) { game.say(['No samples to look at.', 'Face water, mud or the sea with a DNA SWAB in your bag and press A to take one.']); return; }
  const sp = branchSpecies(st.seed, 'microbe', s.x, s.y, game.world?.origin || { x: 0, y: 0 }, rnd());
  game.say(`You put a drop of the ${s.hab} sample under the lens. Something swims: ${sp.name}!`, () => game.push(new EncounterScene(game, sp, { x: s.x, y: s.y }, () => saveGame(st), { habitat: 'micro' })));
}

// ---------------------------------------------------------------- the field
// Called from the overworld when you press A facing tile t at (x, y).
// Returns true when the guild handled it.
export function guildInteract(scene, x, y, t) {
  const st = scene.game.state, game = scene.game;
  if (TREE_TILES.has(t)) {
    const g = st.guild?.ento;
    if (!g || g.step < 2) return false;
    if (!g.joined) {
      g.trees ||= [];
      const k = `${x},${y}`;
      if (!g.trees.includes(k)) g.trees.push(k);
      const n = g.trees.length;
      game.say(n >= 5 ? ['You part the leaves. Ants, a caterpillar, three kinds of beetle...', 'That is five trees. The garden shop owner will want to hear about this.']
        : [`You part the leaves and look closely: ${['two beetles and an ant trail', 'a caterpillar eating a leaf', 'a moth that looks exactly like bark', 'aphids and a ladybird eating them'][n % 4]}. (${n} of 5 trees)`]);
      return true;
    }
    meet(scene, 'insect', x, y, 'You climb into the branches and wait, very still...');
    return true;
  }
  if (ROCK_TILES.has(t)) {
    const g = st.guild?.geo;
    if (!g || g.step < 2) return false;
    const kind = t === T.BASALT ? 'igneous' : 'sedimentary';
    const desc = kind === 'igneous'
      ? 'BASALT: dark and fine-grained. It cooled fast from lava. IGNEOUS rock: no fossils survive the heat.'
      : 'Layered and gritty: SEDIMENTARY rock, made of old mud and sand pressed together. Fossils hide in rocks like this.';
    if (!g.joined) {
      g.rocks ||= [];
      const k = `${x},${y}`;
      if (!g.rocks.includes(k)) g.rocks.push(k);
      game.say([desc, g.rocks.length >= 3 ? 'That is three rocks. The stonemason will want to hear about them.' : `(${g.rocks.length} of 3 rocks)`]);
      return true;
    }
    g.studied ||= {};
    const k = `${x},${y}`;
    if (g.studied[k]) { game.say(`${desc} You already studied this one.`); return true; }
    g.studied[k] = 1;
    evidence(st, 'explore', true, `rock (${kind})`);
    if (kind === 'sedimentary' && Math.random() < 0.6) { meet(scene, 'fossil', x, y, `${desc} You split it with your hammer... a FOSSIL!`); return true; }
    game.say([desc, kind === 'igneous' ? 'No fossil here: lava melts everything.' : 'You split it carefully. No fossil this time.']);
    return true;
  }
  const hab = SAMPLE_TILES[t];
  if (hab) {
    const g = st.guild?.micro;
    if (!g || g.step < 2 || scene.player?.swimming && t !== T.WATER) return false;
    const sea = hab === 'water' && isOcean(st.seed, x, y);
    const where = hab === 'swamp' ? 'swamp' : sea ? 'sea' : 'fresh water';
    if (!g.joined && where === 'fresh water') return false;
    if (!(st.bag.swab > 0)) { game.say('You need a DNA SWAB to take a clean sample.'); return true; }
    st.bag.swab--;
    g.got ||= {};
    if (where === 'swamp') g.got.swamp = 1;
    if (where === 'sea') g.got.water = 1;
    if (g.joined) { (g.samples ||= []).push({ hab: where, x, y }); if (g.samples.length > 8) g.samples.shift(); }
    audio.sfx('item');
    game.say([`You take a clean sample of ${where} with a swab and seal it.`, g.joined ? 'Look at it under the MICROSCOPE at the bakery.' : (g.got.swamp && g.got.water ? 'Swamp and sea: the baker asked for both.' : 'The baker asked for a swamp sample AND a sea sample.')]);
    return true;
  }
  return false;
}

function meet(scene, bid, x, y, line) {
  const st = scene.game.state;
  const sp = branchSpecies(st.seed, bid, x, y, scene.world.origin, rnd());
  scene.justMoved = false;
  scene.game.say(line, () => scene.game.push(new EncounterScene(scene.game, sp, { x, y }, () => saveGame(st), { habitat: branchOf(sp).habitat })));
}

// Entomologists walk through the canopy; now and then something stirs.
export const canClimb = (st) => isMember(st, 'ento');
export function canopyStep(scene, here) {
  const st = scene.game.state;
  if (!TREE_TILES.has(here) || !canClimb(st)) return false;
  if (once(st, 'canopyTip')) scene.showBanner?.('In the canopy');
  if (Math.random() < 0.08) { meet(scene, 'insect', scene.player.x, scene.player.y, 'Something buzzes in the leaves...'); return true; }
  return false;
}

// Under the sea: the deep, far from every shore.
export function deepSea(scene, cd) {
  const st = scene.game.state, g = st.guild?.marine;
  if (!g || g.step < 2 || cd > -25) return null;
  if (!g.joined) {
    if (!g.deep) { g.deep = 1; return ['The water below turns from blue to black.', 'Deep down, something blinks. Once, twice. A cold blue light.', 'The boatman will want to hear about this.']; }
    return null;
  }
  return 'deep';
}
