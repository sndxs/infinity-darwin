// Global constants. Change GAME_TITLE freely — it is only a working title.
export const GAME_TITLE = 'INFINITY DARWIN';
// Version 3 (OCEANA): seas, ports, ship voyages, islands, libraries and the
// flow model. Its saves use their own key: v1 saves stay in the browser but
// are not loaded, because the world and the ECD model changed too much.
export const GAME_VERSION = 'v4 SELF-IMPROVEMENT VIA PAPERS';

export const TILE = 16;            // pixels per tile
export const VIEW_W = 11;          // tiles visible horizontally
export const VIEW_H = 9;           // tiles visible vertically
export const SCREEN_W = TILE * VIEW_W; // 176 low-res pixels
export const SCREEN_H = TILE * VIEW_H; // 144 low-res pixels

export const CHUNK = 16;   // tiles per chunk side (unit of generation + caching)
export const REGION = 64;  // tiles per region side (each region has one road node / maybe a town)

// Grant officers: 'scripted' works offline; 'llm' uses Claude through the local
// server (needs API credentials, see README).
export const OFFICER_MODE = 'scripted';

// Branch v4-papers keeps its own saves; on first run it starts from a COPY of
// your v3 save (the v3 save itself is never changed).
export const SAVE_KEY = 'infinity-darwin-save-v4-papers';
export const PREV_SAVE_KEY = 'infinity-darwin-save-v3-oceana';

export const STEP_TIME = 0.22; // seconds per tile when walking
export const RUN_TIME = 0.12;  // seconds per tile when running (hold Shift)
export const ENCOUNTER_RATE = 0.09; // chance per step in tall grass

// The capital: a big city a few regions east of the start, with a railway
// station and the Darwin Tower, where the game's creator lives in the penthouse.
export const CAPITAL = { rx: 3, ry: -1, name: 'Meridian' };

// Feedback goes privately to the creator's Google Form (answers land in a
// private Google Sheet; no e-mail address appears in this code). Players can
// also open a public GitHub issue instead.
export const FEEDBACK_FORM = {
  action: 'https://docs.google.com/forms/d/e/1FAIpQLSfmuhL3x-xCCT-eDCIBRn2wkwHgGBnRfO39O4RhNqgo4r5ljQ/formResponse',
  type: 'entry.1375343886',
  message: 'entry.1736615236',
};
export const FEEDBACK_REPO = 'sndxs/infinity-darwin';

// RESEARCH LOGS and NEW-PLAYER NOTICES (research.js) go to two more private
// Google Forms of the creator, the same way as feedback. Left as null, the
// game sends nothing. Each form needs two "paragraph" questions; their
// entry ids (from the form's pre-filled link) go in `a` and `b`.
// Research logs: a = the random player code, b = the batch of events (JSON).
export const RESEARCH_FORM = { action: 'https://docs.google.com/forms/d/e/1FAIpQLSdf8yCnhQ1XJfwXOcPZHB4f65P26WkaQuUJs3d3MCrSrqamZg/formResponse', a: 'entry.1883271713', b: 'entry.1861027884' };
// New players: a = what kind of start, b = details (language, version, age band).
export const NEW_PLAYER_FORM = { action: 'https://docs.google.com/forms/d/e/1FAIpQLSfiFlm5v6ngomTmGnbe4cWlbEg5mJ9zTNJen6cWp3EU5MjXHw/formResponse', a: 'entry.533092880', b: 'entry.929415956' };
