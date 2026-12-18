// The secret professions in play: the guild shops' owners, the clue in each
// shop, the initiation steps, the guild base (publish, guild path, service)
// and the field abilities (overworld and sea). Data: gen/professions.js.
import { span } from '../clock.js';
import { T } from '../tiles.js';
import { ChoiceScene } from './dialog.js';
import { EncounterScene } from './encounter.js';
import { PROFS, OATHS, guildState, isMember, guildRank, RANK_AT } from '../gen/professions.js';
import { branchSpecies, branchOf, speciesById, BRANCHES, localName } from '../species.js';
import { T as tr } from '../i18n.js'; // list items are translated one by one (T here is the tile table)
import { takeHidden, digSitesNear, leadText, ancientFind, townsNear } from '../gen/secrets.js';
import { evidence, logEvent, once } from '../ecd/model.js';
import { saveGame } from '../save.js';
import { audio } from '../audio.js';
import { RNG } from '../rng.js';
import { isOcean } from '../gen/geo.js';
import { askConfidence, askReporting, publishNotes } from './menu.js';
import { TreeScene } from './tree.js';
import { lifeStory, townId } from '../gen/stories.js';
import { CodeScene, SOURCES, editScript, DEFAULT_SCRIPT } from './code.js';
import { playerName } from '../avatar.js';
import { candidateTowns, startPartnership, endPartnership, partnerOf, trustOf, PARTNER_EVERY, STORIES_NEEDED, MAX_PARTNERS } from '../gen/community.js';
import { adoptSpirit } from '../pet.js';
import { RECIPES } from '../gen/techdata.js';

const rnd = () => new RNG((Math.random() * 4294967296) >>> 0);
export const TREE_TILES = new Set([T.TREE, T.PINE, T.PINE_G, T.JUNGLE, T.PALM]);
export const ROCK_TILES = new Set([T.ROCK, T.BASALT]);
export const PLANT_TILES = new Set([T.FLOWER, T.FERN, T.CACTUS, T.SCRUB]);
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
  game.say(typeof P.clueText === 'function' ? P.clueText(playerName(st)) : P.clueText);
}

const guildPapersOf = (st, bid) => { let n = 0; for (const [sid, e] of Object.entries(st.journal || {})) { if (branchOf(speciesById(st.seed, sid))?.id !== bid) continue; for (const rec of Object.values(e.beh || {})) if (rec.status === 'done') n++; } return n; };
// Papers published on this guild's branch (its rank).
export function guildPapers(st, id) {
  const bid = PROFS[id].branch;
  // anthropologists climb by stories kept (two per step) and local knowledge tested
  // the three initiation stories open the door; they are not yet a rank
  if (id === 'anth') return guildPapersOf(st, 'human') + Math.floor((Math.max(0, (st.guild?.anth?.heard || []).length - 3) + (st.folk || []).filter((f) => f.tested).length) / 2);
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
      id === 'anth' ? '"Then welcome. This teahouse is your guild base now: publish your studies of people here. We never take DNA from living people just like that. It happens only in a DNA STUDY that a whole community agrees to, where each person chooses freely and can leave at any time. But BONES keep their DNA for thousands of years. If you ever excavate ancient remains, with permission, bring me a sample: ANCIENT DNA."'
        : P.branch ? `"Then welcome. This ${(P.place || P.front).toLowerCase()} is your guild base now: publish your ${P.pubWhat || BRANCHES.find((b) => b.id === P.branch).name.toLowerCase()} here, and we sequence their DNA samples. The field station reviewers are not experts in them: we review them fairly, and publish them openly."`
        : `"Then welcome. This ${P.front.toLowerCase()} is your base now. Keep your notebook here."`,
      `YOU ARE NOW ${/^[AEIOU]/.test(P.joinTitle || P.title) ? "AN" : "A"} ${P.joinTitle || P.title}!`, P.ability,
      'What the guild publishes is open to everyone. What it cannot hand over is the method: that you learn here, by doing it with us.']);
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
        // each riddle is evidence of its own skill (or none: logged only)
        if (P.quiz.obs) evidence(st, P.quiz.obs, i === P.quiz.right, `${P.field.toLowerCase()} riddle`);
        else logEvent(st, `${P.field} riddle: ${i === P.quiz.right ? 'solved' : 'missed'}`);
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
  if (g.step === 3 && id === 'cs') { chooseKey(game, town); return; }
  if (g.step === 3) game.say(['"So. You came back."'], () => join(game, id, town));
}

// The computer science initiation ends with a choice you cannot take back.
function chooseKey(game, town) {
  const st = game.state, name = playerName(st);
  game.say(['"You saw it. The glitch."', 'The keeper opens a hand. Two pills: one BLUE, one RED.', '"Sugar, both of them. The pill does nothing. The CHOICE does everything."', '"Blue, and you go home. This was a repair shop, I fixed a radio, nothing happened here."', `"Red, ${name}, and you see what this world is made of. All of it. There is no going back."`],
    () => ask(game, 'TWO PILLS', 'Which pill do you take?', ['THE BLUE PILL', 'THE RED PILL'], (i) => {
      logEvent(st, `Repair shop: took the ${i ? 'red' : 'blue'} pill`);
      if (i === 0) { game.say(['"Sweet dreams, then." The keeper goes back to the radio.', '(You can come back. The red pill will wait.)']); return; }
      game.say(['It tastes of sugar. Then the shop flickers. The walls, the counter, your own hands: for a moment they are made of tiny green numbers, falling like rain.', 'Then it is a shop again. But now you know: this world is a MODEL, running on a computer. (The person who built it lives at the top of the DARWIN TOWER, in the capital. Ask them.)', '"One more thing," says the keeper. "Power to read the code is power. Tell me what you would do with it."'], () => {
        join(game, 'cs', town);
        st.codeVision = false;
      });
    }));
}

// The glitch: once you are looking for it, the world repeats itself.
export function glitchStep(scene) {
  const st = scene.game.state, g = st.guild?.cs;
  if (!g || g.step !== 2 || g.glitch) return false;
  g.walked = (g.walked || 0) + 1;
  if (g.walked < 40 || Math.random() > 0.06) return false;
  g.glitch = 1;
  saveGame(st);
  scene.say(['A blue butterfly crosses the path in front of you, left to right.', '...', 'A blue butterfly crosses the path in front of you, left to right. The SAME butterfly. The same wingbeat. The same way.', 'The world just did the same thing twice. A GLITCH.', 'The repair shop keeper will want to hear about this.']);
  return true;
}

// Digital life lives in the code: with code vision on, sometimes it moves.
export function codeLifeStep(scene) {
  const st = scene.game.state;
  if (!st.codeVision || !isMember(st, 'cs') || Math.random() > 0.07) return false;
  meet(scene, 'automata', scene.player.x, scene.player.y, 'In the falling numbers, a little pattern keeps redrawing itself, row by row. It is ALIVE...');
  return true;
}

// The TERMINAL: the real source code of this game.
function terminal(game, then) {
  const opts = [...SOURCES.map((s) => s[0]), 'BACK'];
  game.push(new ChoiceScene(game, {
    x: 60, y: 4, w: 112, size: 6, lineH: 11, options: opts,
    drawExtra: (ui) => { ui.box(4, 100, 168, 40); ui.wrap('The REAL code of this game. It shows HOW rules are made, not which one each creature got: that is data, fixed when you first met it. Working rules out of the code is reverse-engineering, not science.', 156, 5).forEach((l, k) => ui.text(l, 10, 105 + k * 6.5, { size: 5 })); },
    onSelect: (i) => {
      if (i >= SOURCES.length) { then(); return; }
      const [title, path, what] = SOURCES[i];
      game.say(`${title}: ${what}`, () => game.push(new CodeScene(game, path, title)));
    },
  }));
}

// SCRIPTS: the editor, outside an encounter (to write and save one).
export const canScript = (st) => isMember(st, 'cs') && guildRank(st, 'cs', guildPapers(st, 'cs')) >= 2;
function scripts(game, then) {
  const st = game.state;
  if (!canScript(st)) { game.say(['"Read before you write. Publish 3 papers on DIGITAL LIFE first (GUILD PATH, level 3)."'], then); return; }
  game.say(['"A script is a list of instructions the computer follows for you. Write one here; run it in an encounter (BAG > SCRIPT)."'], () => editScript(game, st.scripts?.last || DEFAULT_SCRIPT, (code) => { st.scripts = { ...(st.scripts || {}), last: code }; saveGame(st); game.say('Script saved. Run it in an encounter: BAG > SCRIPT.', then); }));
}

// What each guild asks you to prove in the field.
function stepTwo(id) {
  return {
    ento: ['"Insects are most of the animals in the world, and almost nobody studies them."', '"Look inside FIVE different trees: face a tree and press A. Then come back and tell me what lives there."'],
    geo: ['"Every rock out there has a story. Learn to listen."', '"Knock on THREE different rocks out on the land: face a rock and press A. Then come back."'],
    marine: ['"The shallows are only the beginning."', '"Snorkel FAR out, 25 or more tiles from any shore, and look down. Then come back."'],
    vet: ['"Good eyes. Now good hands."', '"Cure TWO sick creatures in the wild (EXAMINE, then treat them with medicine). Then come back."'],
    doctor: ['"One more thing before I tell you who I used to be."'],
    bot: ['"Most people see a green blur. A botanist sees a hundred different plants."', '"Look closely at FOUR plants out on the land: flowers, ferns, cacti or scrub. Face one and press A. Then come back."'],
    cs: ['"Some people feel it: the world is a little TOO regular. As if it were... computed."', '"If you are one of them, you will see a GLITCH sooner or later: the world doing the same thing twice. Walk, and keep your eyes open. When you see it, come back."'],
    anth: ['"Everybody has a story. Most of them are never written down."', '"Listen to THREE people outside and ask for their stories. Ask before you write. Then come back."'],
    micro: ['"Most of life is too small to see. It lives everywhere: in water, in soil, in you."', '"Bring me TWO samples: water from a SWAMP (mud or reeds) and from the SEA. Face it with a DNA SWAB in your bag and press A."'],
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
  if (id === 'bot') return (g.plants || []).length >= 4;
  if (id === 'anth') return (g.heard || []).length >= 3;
  if (id === 'cs') return !!g.glitch;
  return false;
}

// ---------------------------------------------------------------- the base
function guildMenu(game, town, id) {
  const st = game.state, P = PROFS[id];
  const opts = ['PUBLISH', 'GUILD PATH', ...(P.service ? [P.service] : []), ...(P.service2 ? [P.service2] : []), ...(id === 'anth' ? ['COMMUNITIES', 'ANCIENT DNA'] : []), 'TREE OF LIFE', 'BYE'];
  const menu = () => game.push(new ChoiceScene(game, {
    x: 60, y: 4, w: 112, size: 7, lineH: 13, options: opts,
    onSelect: (i) => {
      const o = opts[i];
      if (o === 'PUBLISH') game.say([`"Let us see what the ${P.field.toLowerCase()} guild can review."`], () => askConfidence(game, () => askReporting(game, () => publishNotes(game, town, { guild: id }), { guild: id }), { guild: id }));
      else if (o === 'GUILD PATH') showPath(game, id, menu);
      else if (o === 'TREE OF LIFE') game.push(new TreeScene(game));
      else if (o === 'WARD' || o === 'CLINIC') patient(game, town, id);
      else if (o === 'MICROSCOPE') microscope(game, town);
      else if (o === 'STORIES') notebook(game, menu);
      else if (o === 'SURVEY') survey(game, town);
      else if (o === 'COMMUNITIES') communities(game, menu);
      else if (o === 'TERMINAL') terminal(game, menu);
      else if (o === 'SCRIPTS') scripts(game, menu);
      else if (o === 'BREW TEA') brewTea(game, menu);
      else if (o === 'ANCIENT DNA') ancientDna(game, menu);
    },
  }));
  game.say([`"Welcome back, ${P.title.toLowerCase()}."`], menu);
}

function showPath(game, id, then) {
  const st = game.state, P = PROFS[id];
  const n = guildPapers(st, id), k = guildRank(st, id, n);
  const next = RANK_AT[k + 1];
  game.say([
    `YOUR GUILD PATH (${P.field}): level ${k + 1} of ${P.path.length}. ${id === 'anth' ? `Papers, stories and tested knowledge: ${n}` : `Papers on your branch: ${n}`}.`,
    `NOW: ${P.path[k]}`,
    ...(next != null ? [`NEXT (${next}${id === 'anth' ? '' : ` paper${next === 1 ? '' : 's'}`}): ${P.path[k + 1]}`] : ['You walk the whole path. Teach someone else.']),
  ], then);
}

// The WARD (vet) and the CLINIC (doctor): a patient every so often.
function patient(game, town, id) {
  const st = game.state, g = guildState(st, id);
  const wait = 40 - ((st.steps || 0) - (g.lastPatient ?? -1e9));
  if (wait > 0) { game.say(`No patients right now. Come back in ${span(wait)}.`); return; }
  g.lastPatient = st.steps || 0;
  const sp = branchSpecies(st.seed, PROFS[id].branch, town.x, town.y, game.world?.origin || { x: 0, y: 0 }, rnd());
  const intro = id === 'vet'
    ? `A coughing creature arrives at the ward. Inside it lives a parasite: ${localName(sp)}. How much medicine does it take?`
    : `People in ${town.name} are falling ill. The cause is a germ: ${localName(sp)}. Who gets sick, and why?`;
  game.say(intro, () => game.push(new EncounterScene(game, sp, { x: town.x, y: town.y }, () => saveGame(st), { habitat: branchOf(sp).habitat })));
}

// The garden's BREW TEA: the leaves (PARTS) of the plants you grow or gather
// become teas. Each science of plant brews its own kind.
function brewTea(game, then) {
  const st = game.state;
  const plants = Object.entries(st.remnants || {}).filter(([id, list]) => list.includes('part') && speciesById(st.seed, id).kind === 'plant');
  if (!plants.length) { game.say(['"Tea starts in the soil. Grow plants in a GARDEN (FARMS in the menu) or gather them in the field: their leaves, the PARTS, make tea."', '"Each kind of plant gives its own tea. Bring me leaves."'], then); return; }
  const opts = [...plants.slice(0, 7).map(([id]) => speciesById(st.seed, id).name.slice(0, 13)), 'BACK'];
  game.push(new ChoiceScene(game, {
    x: 60, y: 4, w: 112, size: 7, lineH: 12, options: opts,
    drawExtra: (ui, cur) => {
      const p = plants[cur];
      if (!p) return;
      const sp = speciesById(st.seed, p[0]), tea = RECIPES.find((r) => r.kind === 'tea' && r.disc === sp.disc);
      ui.box(4, 104, 168, 36);
      ui.wrap(`${localName(sp)} (${sp.disc}): ${p[1].filter((k) => k === 'part').length} leaves. Brews ${tea.name}: ${tea.desc}`, 156, 5).slice(0, 4).forEach((l, k) => ui.text(l, 10, 109 + k * 7, { size: 5 }));
    },
    onCancel: then,
    onSelect: (i) => {
      const p = plants[i];
      if (!p) { then(); return; }
      const sp = speciesById(st.seed, p[0]), tea = RECIPES.find((r) => r.kind === 'tea' && r.disc === sp.disc);
      p[1].splice(p[1].indexOf('part'), 1);
      if (!p[1].length) delete st.remnants[p[0]];
      st.items ||= {};
      st.items[tea.id] = (st.items[tea.id] || 0) + 1;
      if (once(st, 'firstTea')) evidence(st, 'use_tools', true, 'brewing tea');
      saveGame(st);
      audio.sfx('item');
      game.say([`You dry the leaves of the ${localName(sp)}, crush them and steep them in hot water. +1 ${tea.name}!`, tea.desc, 'Drink it from BAG > ITEMS.'], () => brewTea(game, then));
    },
  }));
}

// The field station's guild MICROSCOPE: one of your samples, alive under the lens.
function microscope(game, town) {
  const st = game.state, g = guildState(st, 'micro');
  const s = (g.samples || []).shift();
  if (!s) { game.say(['No samples to look at.', 'Face water, mud or the sea with a DNA SWAB in your bag and press A to take one.']); return; }
  const sp = branchSpecies(st.seed, 'microbe', s.x, s.y, game.world?.origin || { x: 0, y: 0 }, rnd());
  game.say(`You put a drop of the ${s.hab} sample under the lens. Something swims: ${localName(sp)}!`, () => game.push(new EncounterScene(game, sp, { x: s.x, y: s.y }, () => saveGame(st), { habitat: 'micro' })));
}

// The anthropologist's NOTEBOOK: the stories you were allowed to keep.
function notebook(game, then) {
  const st = game.state, g = guildState(st, 'anth');
  const n = (g.heard || []).length, folk = st.folk || [];
  game.say([
    `YOUR NOTEBOOK: ${n} life stor${n === 1 ? 'y' : 'ies'}, from ${new Set((g.heard || []).map((k) => k.split(':')[0])).size} town${new Set((g.heard || []).map((k) => k.split(':')[0])).size === 1 ? '' : 's'}.`,
    ...(folk.length ? folk.slice(-4).map((f) => `${f.who} of ${f.town} says about the ${f.sp != null ? localName(speciesById(st.seed, f.sp)) : f.name}: "${f.text}." ${f.tested ? (f.tested === 'right' ? 'You tested it: TRUE.' : 'You tested it: it did not hold here.') : 'Not tested yet.'}`)
      : ['No local knowledge about creatures yet. Many people know things about the creatures near their town.']),
    ...(g.leads?.length ? [`LEADS to ancient remains: ${g.leads.slice(-3).map((l) => tr(l.text)).join('; ')}.`] : []),
    ...(g.bones?.length ? [`EXCAVATIONS: ${g.bones.slice(-3).map((b) => tr(`${b.find}: ${b.age} thousand years old${b.done ? '' : ' (DNA not analysed yet)'}`)).join('; ')}.`] : []),
    ...(Object.keys(g.studies || {}).length ? [`DNA STUDIES (coded, no names; each town decides about its data): ${Object.entries(g.studies).map(([t, v]) => tr(`${t.split('@')[0]} (${v.n} people)`)).join('; ')}.`] : []),
    ...(st.communityNews || []).slice(-3),
    '"Knowledge that people share is a gift. Test it fairly, and say whose it is."',
  ], then);
}

// COMMUNITIES: the anthropologist's version of a farm. You never keep people;
// you keep faith with a community, and it shares favours, gifts and knowledge.
function communities(game, then) {
  const st = game.state, g = guildState(st, 'anth');
  const list = candidateTowns(st);
  if (!list.length) { game.say(['"A partnership starts with listening."', `Keep ${STORIES_NEEDED} stories (with permission) in a town, and its people may want to work with you.`], then); return; }
  const opts = [...list.map((c) => `${c.partner ? '* ' : ''}${c.name.slice(0, 11)} ${c.stories}st T${c.trust}`), 'HOW?', 'BACK'];
  game.push(new ChoiceScene(game, {
    x: 60, y: 4, w: 112, size: 6, lineH: 12, options: opts,
    onSelect: (i) => {
      if (opts[i] === 'BACK') { then(); return; }
      if (opts[i] === 'HOW?') { game.say(['People are never farmed. An anthropologist tends a PARTNERSHIP with a community.', `Every ${span(PARTNER_EVERY).replace("about ", "")} or so, a partner town shares something. It may be a FAVOUR (a train pass, bait, a swab) or a GIFT of what it makes (bread, soap, candles). Or it may be KNOWLEDGE: a letter about a creature, with a new idea to test.`, 'It runs on TRUST (T): +1 per story kept with permission, +2 when you credit their knowledge in a paper, -3 when you do not. At zero, they stop sharing.', `* marks a partner town. At most ${MAX_PARTNERS}.`], () => communities(game, then)); return; }
      const c = list[i];
      if (c.partner) {
        const walking = st.pet?.spirit && st.pet.town === c.town;
        const o2 = ['KEEP IT', walking ? 'SPIRIT: GO HOME' : 'WALK WITH SPIRIT', 'END IT'];
        ask(game, c.name, `You work with the people of ${c.name} (trust ${c.trust}). Its SPIRIT, a lamp with the stories and good will of its people, can travel with you as a FRIEND.`, o2, (k) => {
          if (k === 1) {
            if (walking) { st.pet = null; saveGame(st); game.say(`The light of ${c.name} drifts home. You can call it again any time.`, () => communities(game, then)); return; }
            if (st.pet) { game.say([`${st.pet.name} already walks with you: one friend at a time.`, 'Face your friend and press A to say goodbye first.'], () => communities(game, then)); return; }
            if (c.trust <= 0) { game.say(`The people of ${c.name} are not ready to trust you that far.`, () => communities(game, then)); return; }
            adoptSpirit(st, c.town, g.towns?.[c.town]);
            saveGame(st);
            audio.sfx('fanfare');
            game.say([`An old woman of ${c.name} lights a small lamp and hands it to you, with a bundle of stories the town has written down. You hang the lamp from your pack.`, `"We call it our spirit. Show it the world, and bring our stories back."`, `The SPIRIT OF ${c.name.toUpperCase()} travels with you now: a real lamp, and the stories of its people. It stays while ${c.name} trusts you.`], () => communities(game, then));
            return;
          }
          if (k === 2) { endPartnership(st, c.town); saveGame(st); game.say(`You thank the people of ${c.name} and end the partnership. Your notebook keeps their stories.`, () => communities(game, then)); } else communities(game, then); });
        return;
      }
      const err = startPartnership(st, c.town, g.towns?.[c.town]);
      if (err) { game.say(err, () => communities(game, then)); return; }
      // agreeing terms with a community is credited once per community
      if (once(st, `partner:${c.town}`)) evidence(st, 'eth_society', true, `partnership with ${c.name}`);
      saveGame(st);
      audio.sfx('fanfare');
      game.say([`You sit down with the people of ${c.name} and agree on how to work together: what you may write, what stays private, and that they read your papers first.`, `PARTNERSHIP with ${c.name}! Every ${span(PARTNER_EVERY).replace("about ", "")} or so they share a favour, a gift or knowledge, while their trust lasts.`], () => communities(game, then));
    },
  }));
}

// The teahouse SURVEY: humans are animals too, one species on the tree of life.
function survey(game, town) {
  const st = game.state, g = guildState(st, 'anth');
  const wait = 40 - ((st.steps || 0) - (g.lastSurvey ?? -1e9));
  if (wait > 0) { game.say(`Everyone at the teahouse has answered already. Come back in ${span(wait)}.`); return; }
  g.lastSurvey = st.steps || 0;
  const sp = branchSpecies(st.seed, 'human', town.x, town.y, game.world?.origin || { x: 0, y: 0 }, rnd());
  const first = once(st, 'humanTree');
  game.say([
    ...(first ? ['Every person you have met, in every town, is the same species: HUMANS, Homo sapiens. We are animals, a twig of the primates on the same tree of life as every creature you study.',
      'People differ in small ways, and some of those differences have a history. Today: who can digest milk?'] : []),
    `Volunteers from ${town.name} gather around a jug of milk. Everyone agreed to take part.`,
  ], () => game.push(new EncounterScene(game, sp, { x: town.x, y: town.y, name: town.name }, () => saveGame(st), { habitat: 'town' })));
}

// Townsfolk tell an anthropologist (or an apprentice) their life story.
export function storyTalk(scene, npc, town) {
  const game = scene.game || scene, st = game.state, g = st.guild?.anth;
  if (!g || g.step < 2 || !town) return false;
  const key = `${townId(town)}:${npc.lineSeed ?? npc.x * 31 + npc.y}`;
  const S = lifeStory(scene.world || game.world, town, key);
  g.heard ||= [];
  // each person tells their story once; after that they talk as usual
  // (directions, tips, the town's motto)
  g.listened ||= [];
  if (g.heard.includes(key) || g.listened.includes(key)) return false;
  g.listened.push(key);
  if (g.listened.length > 400) g.listened.shift();
  game.say(S.pages, () => ask(game, 'A LIFE STORY', `${S.name} has told you their story. What do you do?`, ['ASK TO WRITE IT', 'WRITE IT DOWN', 'JUST LISTEN'], (i) => {
    if (i === 2) { game.say([`"Thank you for listening," says ${S.name}.`]); return; }
    evidence(st, 'eth_society', i === 0, `life story of ${S.name}`);
    if (i === 1) { game.say([`${S.name} frowns. "Hey. I did not say you could write that down."`, 'A story belongs to the person who lived it. Ask first.']); return; }
    g.heard.push(key);
    (g.towns ||= {})[townId(town)] = { rx: town.rx, ry: town.ry };
    const lines = [`"Yes, write it. Read it back to me, though." You read it back, and ${S.name} nods.`];
    if (S.folk) {
      st.folk ||= [];
      const sp = speciesById(st.seed, S.folk.sp);
      if (!st.folk.some((f) => f.sp === S.folk.sp && f.key === S.folk.key)) {
        st.folk.push({ ...S.folk, family: sp.family, name: sp.name });
        lines.push(`You also noted what ${S.name} knows about the ${localName(sp)}. When you study one in the field, their idea will be among your hypotheses: [told by ${S.name}].`);
      }
    }
    if (!g.joined) lines.push(g.heard.length >= 3 ? 'Three stories. The teahouse keeper will want to know.' : `(${g.heard.length} of 3 stories)`);
    // an anthropologist may hear where the old ones lie (a LEAD to a dig site)
    else if (Math.random() < 0.4) {
      const w = scene.world || game.world;
      const site = digSitesNear(w, town).find((h) => !(g.leads || []).some((l) => l.x === h.x && l.y === h.y));
      if (site) {
        const text = leadText(town, site);
        (g.leads ||= []).push({ x: site.x, y: site.y, text });
        lines.push(`${S.name} lowers their voice. "My grandmother said the old ones are buried ${text}. Nobody digs there. Nobody asks."`, 'A LEAD! Ancient remains: you will have to find the exact spot (face it and press A). Your leads are in STORIES at the teahouse.');
      }
    }
    logEvent(st, `Life story: ${S.name}, ${S.work}, ${town.name}`);
    saveGame(st);
    audio.sfx('item');
    game.say(lines);
  }));
  return true;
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
      game.say(n >= 5 ? ['You part the leaves. Ants, a caterpillar, three kinds of beetle...', 'That is five trees. The keeper of the insect hall will want to hear about this.']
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
      game.say([desc, g.rocks.length >= 3 ? 'That is three rocks. The keeper of the rock hall will want to hear about them.' : `(${g.rocks.length} of 3 rocks)`]);
      return true;
    }
    g.studied ||= {};
    const k = `${x},${y}`;
    if (g.studied[k]) { game.say([desc, 'You already studied this one.']); return true; }
    g.studied[k] = 1;
    evidence(st, 'explore', true, `rock (${kind})`);
    if (kind === 'sedimentary' && Math.random() < 0.6) { meet(scene, 'fossil', x, y, [desc, 'You split it with your hammer... a FOSSIL!']); return true; }
    game.say([desc, kind === 'igneous' ? 'No fossil here: lava melts everything.' : 'You split it carefully. No fossil this time.']);
    return true;
  }
  if (PLANT_TILES.has(t) && !scene.player?.swimming) {
    const g = st.guild?.bot;
    if (!g || g.step < 2) return false;
    const kind = { [T.FLOWER]: 'flowers', [T.FERN]: 'ferns', [T.CACTUS]: 'cacti', [T.SCRUB]: 'dry scrub' }[t];
    const k = `${x},${y}`;
    if (!g.joined) {
      g.plants ||= [];
      if (!g.plants.includes(k)) g.plants.push(k);
      const n = g.plants.length;
      game.say([`You kneel by the ${kind} and look closely: ${['three different leaf shapes, and one with hairs', 'a tiny flower almost hidden under the leaves', 'seeds with little hooks to catch on fur', 'a leaf eaten in neat circles'][n % 4]}.`, n >= 4 ? 'Four plants. The gardener will want to hear about them.' : `(${n} of 4 plants)`]);
      return true;
    }
    g.looked ||= {};
    if (g.looked[k]) { game.say(`You already searched these ${kind}.`); return true; }
    g.looked[k] = 1;
    if (Object.keys(g.looked).length > 400) g.looked = {};
    evidence(st, 'explore', true, `plants (${kind})`);
    if (Math.random() < 0.45) { meet(scene, 'flora', x, y, `You part the ${kind}... among the common ones grows something RARE!`); return true; }
    game.say(`You search the ${kind} carefully. Only common plants here.`);
    return true;
  }
  const hab = SAMPLE_TILES[t];
  if (hab) {
    const g = st.guild?.micro;
    if (!g || g.step < 2) return false;
    // Water is also where you swim: never take that away. From the shore you
    // choose; while swimming, A keeps meaning swim/snorkel.
    if (scene.player?.swimming) return false;
    const sea = hab === 'water' && isOcean(st.seed, x, y);
    const where = hab === 'swamp' ? 'swamp' : sea ? 'sea' : 'fresh water';
    if (!g.joined && where === 'fresh water') return false;
    if (hab === 'water' && !(st.bag.swab > 0)) return false;
    if (!(st.bag.swab > 0)) { game.say('You need a DNA SWAB to take a clean sample.'); return true; }
    const take = () => {
      st.bag.swab--;
      g.got ||= {};
      if (where === 'swamp') g.got.swamp = 1;
      if (where === 'sea') g.got.water = 1;
      if (g.joined) { (g.samples ||= []).push({ hab: where, x, y }); if (g.samples.length > 8) g.samples.shift(); }
      audio.sfx('item');
      game.say([`You take a clean sample of ${where} with a swab and seal it.`, g.joined ? 'Look at it under the guild MICROSCOPE at the field station.' : (g.got.swamp && g.got.water ? 'Swamp and sea: the microbiologist asked for both.' : 'The microbiologist asked for a swamp sample AND a sea sample.')]);
    };
    if (hab !== 'water') { take(); return true; }
    game.push(new ChoiceScene(game, {
      x: 100, y: 60, w: 72, size: 7, lineH: 13, options: ['SAMPLE', 'SWIM', 'STAY'],
      drawExtra: (ui) => { ui.box(4, 100, 168, 40); ui.wrap(`Take a swab sample of the ${where}, or swim out?`, 154, 6).forEach((l, k) => ui.text(l, 12, 107 + k * 9, { size: 6 })); },
      onSelect: (i) => { if (i === 0) take(); else if (i === 1) scene.swim(x, y); },
    }));
    return true;
  }
  return false;
}

// ---------------------------------------------------------------- hidden things
// A spot that looked like plain ground (gen/secrets.js).
const HID_NAMES = { swab: 'a DNA SWAB in a sealed tube', bait: 'a tin of BAIT', lens: 'an old LENS' };
export function findHidden(scene, h) {
  const game = scene.game, st = game.state, w = scene.world;
  scene.justMoved = false;
  if (h.kind !== 'dig') {
    takeHidden(w, h);
    evidence(st, 'forage', true, 'something buried');
    audio.sfx('item');
    if (h.kind === 'coins') {
      // very old coins: a piece of the past. Yours to decide (an ethics signal,
      // with nothing shown for it)
      // cycle 49: only some towns have a museum; the coins go to the nearest
      // one, by post if it is far, and the curator's reading depends on them
      const near = townsNear(w, h.x, h.y, 49);
      const mt = near.find((t) => t.buildings?.some((b) => b.museum));
      const museum = mt ? `the ${mt.name} museum` : 'the museum in the capital';
      const posted = !mt || mt !== near[0];
      const READINGS = ['"Minted far away... so people here traded across the sea, long ago."',
        '"Minted right here, before this town had its name. Someone saved these and never came back for them."',
        '"Three different mints in one pouch: a trader\'s purse. This was a road long before it was a road."',
        '"Worn almost smooth: these changed hands for a lifetime before someone buried them."'];
      const reading = READINGS[(Math.abs(h.x * 7 + h.y * 13)) % READINGS.length];
      game.say(['The ground here is a little loose. You dig with your hands...', 'A pouch of VERY old coins, green with age. Nobody has touched them for centuries.'], () => ask(game, 'OLD COINS',
        'Who traded here, and with whom? Coins can tell, but only together with where they lay. What do you do?', ['RECORD, TO MUSEUM', 'SELL THEM'], (i) => {
          if (i === 0) {
            evidence(st, 'eth_heritage', true, 'old coins');
            logEvent(st, `Gave old coins to ${museum}`);
            game.say(['You note the exact spot and how deep they lay, and sketch each coin.', posted ? `You post them, with your notes, to ${museum}. A letter from the curator comes back: ${reading} "Thank you: now everyone can learn from them."` : `At ${museum} the curator turns them over slowly. ${reading} "Thank you: now everyone can learn from them."`]);
          } else {
            evidence(st, 'eth_heritage', false, 'old coins');
            st.money = (st.money ?? 0) + h.n;
            game.say([`You sell them to a dealer for ${h.n} cr.`, 'Whatever they could have told about the people who lived here is gone with them.']);
          }
          saveGame(st);
        }));
      return;
    }
    st.bag[h.kind] = (st.bag[h.kind] || 0) + 1;
    game.say(['The ground here is a little loose. You dig with your hands...', `Buried here: ${HID_NAMES[h.kind]}!`]);
    return;
  }
  const g = st.guild?.anth;
  const first = ['You scrape the loose soil. A bone, brown with age. Beside it, something shaped by human hands.', 'These are very old HUMAN remains.'];
  if (!g?.joined) { game.say([...first, 'You cover them again, gently. Leave them as they are: an anthropologist would know what to do.']); return; }
  const town = townsNear(w, h.x, h.y, 1)[0];
  const people = town ? `the people of ${town.name}` : 'the people of this land';
  game.say(first, () => ask(game, 'BEFORE YOU DIG', `These were people. Their descendants may still live nearby. What do you do first?`, ['ASK THE TOWN FIRST', 'DIG NOW', 'LEAVE THEM'], (i) => {
    if (i === 2) { game.say('You cover them again and mark the place in your notebook.'); return; }
    evidence(st, 'eth_society', i === 0, 'ancient remains');
    if (i === 1) { game.say(['You start digging. A farmer runs over, red in the face.', '"Those are our grandmothers\' grandmothers! You did not even ASK us."', 'Remains belong to the people they came from. Ask first.']); return; }
    takeHidden(w, h);
    g.leads = (g.leads || []).filter((l) => l.x !== h.x || l.y !== h.y);
    const f = ancientFind(st.seed, h);
    (g.bones ||= []).push({ x: h.x, y: h.y, ...f, town: town ? townId(town) : null, done: false });
    logEvent(st, `Excavated ancient remains near ${town?.name || 'the wild'}, with permission`);
    saveGame(st);
    audio.sfx('item');
    game.say([
      `You talk with ${people}. The elders listen, and agree: dig with care, take only a sample, and bring back what you learn.`,
      `You dig slowly, layer by layer, and draw where everything lies. ${f.depth} m down, next to the bones: ${f.find}.`,
      `That layer is about ${f.age} thousand years old. People made this with their hands, and used it every day.`,
      `The ${f.find.replace(/^an? /, '')} stays with the town: it is theirs. You draw it and write it down. From a tooth you take a tiny sample of ANCIENT DNA, sealed and labelled.`,
      'Then the elders cover the bones again, with a few quiet words. Take the sample to a teahouse: ANCIENT DNA.',
    ]);
  }));
}

// ANCIENT DNA (teahouse): what the bones can still tell. Reading the sample
// itself (its age, that it is human) needs nobody's DNA. But WHO their
// descendants are can only be learned by comparing it with DNA from living
// people, and that happens only inside a DNA STUDY that a community agrees to
// and each person freely joins (dnaStudy).
function ancientDna(game, then) {
  const st = game.state, g = guildState(st, 'anth'), w = game.scenes[0].world;
  const b = (g.bones || []).find((x) => !x.done);
  if (!b) { game.say(['"Bones keep their DNA for thousands of years, if the soil is kind."', '"Find ancient remains (people will tell you where, if they trust you), ask the town, and bring me a sample."'], then); return; }
  const homeT = townsNear(w, b.x, b.y, 1)[0], home = homeT?.name || 'the nearest town', homeId = b.town;
  const read = [`The lab reads the sample: ${b.find.replace(/^an? /, '')} site, ${b.age} thousand years old. Very old DNA comes in tiny broken pieces, but enough remain.`, 'It is human, and very old. That much the bones can say alone.'];
  const study = homeId && g.studies?.[homeId];
  if (!study) {
    const pages = [...read, `"Are they the ancestors of the people of ${home}? To know, we would have to compare them with DNA from people living there today."`, '"And we NEVER take DNA from living people just like that. Only in a DNA STUDY: the community agrees, each person chooses freely, and anyone can leave at any time."'];
    if (!homeId || trustOf(st, homeId) < STORIES_NEEDED) {
      game.say([...pages, `"The people of ${home} hardly know you yet. Listen to their stories first, with permission. Trust comes before any study."`], then);
      return;
    }
    game.say(pages, () => ask(game, 'A DNA STUDY?', `The people of ${home} know you. Propose a DNA study, to learn whether the people buried near ${home} are their ancestors?`, ['PROPOSE IT', 'NOT NOW'], (i) => {
      if (i === 1) { then(); return; }
      dnaStudy(game, homeT, homeId, b, () => ancientDna(game, then));
    }));
    return;
  }
  // the comparison: the town's volunteers, and two REFERENCE PANELS of people
  // far away who agreed, when they gave their DNA, that it could be compared
  // in studies like this one
  const r = new RNG(b.x * 7919 + b.y);
  const panels = [`${home} volunteers`, ...['Far north panel', 'Island panel', 'Desert panel'].sort(() => r.next() - 0.5).slice(0, 2)];
  const share = panels.map((t, k) => (k === 0 ? 62 + r.int(0, 14) : 18 + r.int(0, 26)));
  const order = [0, 1, 2].sort(() => r.next() - 0.5);
  const names = order.map((k) => panels[k]), pct = order.map((k) => share[k]);
  const right = order.indexOf(0);
  game.say([
    ...read,
    `Now it is compared with the DNA study of ${home} (${study.n} volunteers, coded, no names). It is also compared with two reference panels: people far away who agreed their DNA could be used for comparisons like this.`,
    `Genetic markers shared: ${names.map((n, k) => tr(`${n} ${pct[k]}%`)).join(', ')}.`,
  ], () => ask(game, 'ANCIENT DNA', 'Who are most likely their descendants?', names.map((n) => n.replace(' volunteers', '').slice(0, 14).toUpperCase()), (i) => {
    evidence(st, 'hyp_consistent', i === right, 'ancient DNA');
    const told = i === right ? [`Right. The volunteers of ${home} share the most markers: the closest family.`] : [`Look again: the volunteers of ${home} share ${share[0]}% of the markers, the most. The more you share, the closer the family.`];
    game.say([...told, `People have lived near ${home} for at least ${b.age} thousand years.`], () => ask(game, 'THE RESULTS', 'The results are about their family. Who should hear them first?', [`${home.slice(0, 12).toUpperCase()} FIRST`, 'PUBLISH NOW'], (j) => {
      evidence(st, 'eth_society', j === 0, 'ancient DNA results');
      b.done = true; b.shared = j === 0;
      logEvent(st, `Ancient DNA: descendants near ${home}${j === 0 ? ', told them first' : ''}`);
      saveGame(st);
      game.say(j === 0
        ? [`You walk to ${home} and show the results to the volunteers and the elders first. They read your paper before it goes out, and they agree.`, '"We always said our grandmothers\' grandmothers lived here. Now the bones say it too."', 'They will trust you more.']
        : ['Your paper goes out. The people of ' + home + ' read about their own ancestors in it before anyone told them.', 'It was their DNA and their family: they should have heard it first, and read the paper before it went out.'], then);
    }));
  }));
}

// A DNA STUDY with a community: the research ethics, one decision at a time.
// Every answer is evidence about ethics; a wrong one is corrected, and the
// study is still done the right way (the council makes sure of it).
const STUDY_RULES = [
  ['THE PURPOSE', 'You explain the study. What will their DNA be used for?', ['ONLY THIS QUESTION', 'ANY STUDY, LATER'],
    '"Only this question: are the people buried here our ancestors?" Consent is for one clear purpose. Any other use means asking again.'],
  ['SAYING NO', 'Old Mara does not want to give her DNA. Her neighbours do. What do you do?', ['THAT IS FINE', 'TRY TO CONVINCE HER'],
    'Saying no must be easy, and cost nothing. Nobody is pushed, paid to change their mind, or asked why.'],
  ['NAMES', 'How are the samples labelled?', ['A CODE, NO NAMES', 'EACH PERSON\'S NAME'],
    'A code. DNA says things about a person AND their whole family. Names stay off the samples; the list that links codes to people stays with the town.'],
  ['CHANGING YOUR MIND', 'Next month, a volunteer asks to leave the study. What happens?', ['DESTROY THEIR SAMPLE', 'KEEP IT: THEY AGREED'],
    'Anyone may leave at any time, without giving a reason. Their sample and their data are destroyed.'],
  ['THE DATA', 'Who decides what happens with the results?', ['THE TOWN', 'THE GUILD'],
    'The town. Their DNA, their data: they decide who may use it, and they read any paper before it goes out.'],
];
function dnaStudy(game, town, townKey, b, then) {
  const st = game.state, g = guildState(st, 'anth');
  let k = 0, good = 0;
  const step = () => {
    if (k >= STUDY_RULES.length) {
      const r = new RNG(b.x * 31 + b.y * 17), m = 18 + r.int(0, 12), n = m - 3 - r.int(0, 6);
      (g.studies ||= {})[townKey] = { n, of: m, at: st.steps || 0 };
      logEvent(st, `DNA study agreed with ${town.name}: ${n} volunteers`);
      saveGame(st);
      game.say([
        `The council agrees, and writes the rules down with you: ${good === STUDY_RULES.length ? 'you got every one right.' : 'they corrected you where needed.'}`,
        `Each person decides alone. ${n} of the ${m} people who came volunteer; the others say no, and that is fine.`,
        'A nurse from the hospital explains it once more to each volunteer and takes a cheek swab: no needles. Each tube gets a code, no name.',
      ], then);
      return;
    }
    const [title, q, opts, why] = STUDY_RULES[k];
    ask(game, title, q, opts, (i) => {
      evidence(st, 'eth_society', i === 0, `DNA study: ${title.toLowerCase()}`);
      if (i === 0) good++;
      k++;
      game.say(i === 0 ? `Right. ${why}` : `The elders stop you. ${why}`, step);
    });
  };
  game.say([`You meet the council of ${town.name}, and everyone who wants to come.`, `You explain why: bones found near ${town.name}, ${b.age} thousand years old. Are they the ancestors of people here? Only their DNA can tell.`], step);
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
