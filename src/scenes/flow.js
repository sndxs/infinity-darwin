import { CAPITAL } from '../config.js';
// Starting and continuing games.
import { World } from '../world.js';
import { DISCIPLINES } from '../species.js';
import { saveGame, loadGame } from '../save.js';
import { OverworldScene } from './overworld.js';
import { defaultProfile } from '../avatar.js';
import { normalizeRemnants } from '../remnants.js';
import { placeFirstMeeting } from '../darwin.js';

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
    samples: [],
    picked: world.picked,
    journal: {},
    notes: freshStats(),
    published: freshStats(),
    lastStation: { ...town.stationFront },
    steps: 0,
    playTime: 0,
  };
  placeFirstMeeting(world, game.state, town);
  game.scenes = [];
  game.push(new OverworldScene(game));
  game.say([
    `Welcome to ${town.name}, ${profile.name}!`,
    ...(classCode ? [`You joined class ${classCode}: your classmates explore this very same world.`] : []),
    'This world is strange: it seems to go on forever, and it is full of species nobody has ever described.',
    'Each creature has behaviours that follow hidden rules: how it feeds, courts, hunts, where it settles...',
    'Observe it, propose a HYPOTHESIS, then test its predictions. One case is not science: you need several confirmations from different individuals.',
    'Bring well-tested hypotheses and DNA samples to a FIELD STATION. Peer review there decides what gets published.',
    'Here are 3 BAIT, 1 LENS and 5 DNA SWABS. Tall grass is just outside town, and someone seems to be waiting out there in the field. Good luck!',
    `Rumour has it that the creator of this world lives in the penthouse of the DARWIN TOWER, in the capital ${CAPITAL.name}, far to the east. Railway stations have a line there.`,
    'Town NOTICE BOARDS post adventures, markets sell JOURNALS by other researchers, and rare flowering PLANTS can be studied too.',
    'Controls: arrows walk, Z acts, X goes back, SHIFT runs, ENTER menu, M map, N sound on/off.',
  ], () => saveGame(game.state));
}

export function continueGame(game) {
  const state = loadGame();
  if (!state) return false;
  migrate(state);
  game.state = state;
  game.world = new World(state.seed, state.picked);
  state.picked = game.world.picked;
  game.scenes = [];
  game.push(new OverworldScene(game));
  return true;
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
