// Global constants. Change GAME_TITLE freely — it is only a working title.
export const GAME_TITLE = 'INFINITY DARWIN';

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

export const SAVE_KEY = 'infinity-darwin-save-v1';

export const STEP_TIME = 0.22; // seconds per tile when walking
export const RUN_TIME = 0.12;  // seconds per tile when running (hold Shift)
export const ENCOUNTER_RATE = 0.09; // chance per step in tall grass

// The capital: a big city a few regions east of the start, with a railway
// station and the Darwin Tower, where the game's creator lives in the penthouse.
export const CAPITAL = { rx: 3, ry: -1, name: 'Meridian' };

// Feedback from the title screen opens a pre-filled GitHub issue (stored and
// public) and, if FEEDBACK_EMAIL is set, an e-mail draft too.
export const FEEDBACK_REPO = 'sndxs/infinity-darwin';
export const FEEDBACK_EMAIL = '';
