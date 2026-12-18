import { CAPITAL } from '../config.js';
// Starting and continuing games.
import { World } from '../world.js';
import { DISCIPLINES, speciesById } from '../species.js';
import { migratePuzzles } from '../behaviours.js';
import { saveGame, loadGame } from '../save.js';
import { OverworldScene } from './overworld.js';
import { defaultProfile } from '../avatar.js';
import { normalizeRemnants } from '../remnants.js';
import { placeFirstMeeting } from '../darwin.js';
import { bindFlow } from '../ecd/flow.js';
import { behaviourFor } from '../behaviours.js';

function freshStats() { return Object.fromEntries(DISCIPLINES.map((d) => [d, 0])); }

export function newGame(game, seed, profile = defaultProfile(), classCode = null) {
  const world = new World(seed, {});
  const town = world.node(0, 0).town;
  game.world = world;
  game.state = {
    version: 2,
    seed: world.seed,
    profile,
    classCode,
    player: { x: town.x, y: town.y + 1, dir: 'down' },
    bag: { bait: 3, lens: 1, swab: 5 },
    money: 60, // START_MONEY (market.js)
    samples: [],
    picked: world.picked,
    journal: {},
    notes: freshStats(),
    published: freshStats(),
    lastStation: { ...town.stationFront },
    steps: 0,
    playTime: 0,
  };
  bindFlow(game.state, speciesById); // puzzle difficulty follows the player's flow zone
  placeFirstMeeting(world, game.state, town);
  game.scenes = [];
  game.push(new OverworldScene(game));
  game.say([
    `Welcome to ${town.name}, ${profile.name}!`,
    ...(classCode ? [`You joined class ${classCode}: your classmates explore this very same world.`] : []),
    'This world goes on forever, and it is full of species nobody has ever described. Each one follows hidden rules: how it feeds, courts, hunts, where it settles.',
    'Observe, propose a HYPOTHESIS, then test it where it could FAIL. You need several confirmations from different individuals.',
    'Take well-tested hypotheses and DNA samples to a FIELD STATION: peer review decides what gets published.',
    'Here are 3 BAIT, 1 LENS and 5 DNA SWABS. Tall grass is just outside town. Good luck!',
    `The SEA is a little over a hundred steps WEST: swim out and press A to snorkel. Far to the east, in ${CAPITAL.name}, stands the DARWIN TOWER.`,
    'Arrows walk. The A button is Z (or SPACE): it acts. The B button is X (or ESC): it goes back. SHIFT runs, ENTER menu, M map, N sound.',
  ], () => saveGame(game.state));
}

export function continueGame(game) {
  const state = loadGame();
  if (!state) return false;
  migrate(state);
  bindFlow(state, speciesById); // before any rule is built: studied species keep theirs
  migratePuzzles(state, speciesById);
  game.state = state;
  game.world = new World(state.seed, state.picked);
  state.picked = game.world.picked;
  game.scenes = [];
  game.push(new OverworldScene(game));
  const back = welcomeBack(state);
  if (back.length) game.say(back);
  return true;
}

// WHERE WAS I? (cycle 82) After a break, people resume a task faster and
// with fewer errors when they get a cue to the goal they left open
// (Altmann & Trafton 2002, memory for goals; Iqbal & Horvitz 2007,
// CHI; Game Accessibility Guidelines: remind players of their current
// objective). On CONTINUE: what you were working on, in one page.
export function welcomeBack(st) {
  const open = [], waiting = [];
  for (const [id, e] of Object.entries(st.journal || {})) {
    for (const [key, rec] of Object.entries(e.beh || {})) {
      const sp = speciesById(st.seed, id);
      if (!sp) continue;
      let label;
      try { label = behaviourFor(sp, key).label(sp).toLowerCase(); } catch { continue; }
      if (rec.status === 'claim') waiting.push(`${sp.name} ${label}`);
      else if (rec.status !== 'done' && rec.hyp) open.push(`${sp.name} ${label}`);
    }
  }
  const bits = [];
  if (open.length) bits.push(`you were testing an idea about the ${open.slice(-2).join(' and the ')}`);
  if (waiting.length) bits.push(`${waiting.length === 1 ? `your claim on the ${waiting[0]} is` : `${waiting.length} claims are`} ready for a FIELD STATION`);
  if (st.plan && !st.plan.met) bits.push(`your plan was to look for a ${st.plan.name}`);
  if (!bits.length) return [];
  const s = bits.join('; ');
  return [`WELCOME BACK. Last time ${s}. (Your JOURNAL has the details.)`];
}

// Version 1 saves only knew the feeding rule.
function migrate(st) {
  st.profile = st.profile || defaultProfile();
  normalizeRemnants(st); // remnants are now just PARTS and ESSENCES
  delete st.tech; delete st.gadgets; // older per-species technology
  if ((st.version || 1) >= 2) return;
  for (const e of Object.values(st.journal)) {
    e.inds = e.inds || e.seen;
    e.beh = e.beh || {};
    if (e.documented) e.beh.feed = { obs: [], hyp: null, conf: 0, inds: [], status: 'done' };
  }
  st.bag.swab = st.bag.swab ?? 5;
  st.samples = st.samples || [];
  st.version = 2;
}
