import { SAVE_KEY, PREV_SAVE_KEY } from './config.js';

// First run of a new version: start from a copy of the previous version's save.
function adoptPrevious() {
  try { if (!localStorage.getItem(SAVE_KEY) && PREV_SAVE_KEY && localStorage.getItem(PREV_SAVE_KEY)) localStorage.setItem(SAVE_KEY, localStorage.getItem(PREV_SAVE_KEY)); } catch { /* storage unavailable */ }
}
adoptPrevious();

// when the game last saved (ms), so the map can say so (cycle 63)
let lastSave = 0;
export const savedAt = () => lastSave;
export function saveGame(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); lastSave = performance.now(); return true; } catch (e) { console.warn('save failed', e); return false; }
}
export function loadGame() {
  try {
    const s = localStorage.getItem(SAVE_KEY);
    const st = s ? JSON.parse(s) : null;
    if (st && st.money == null) st.money = 60; // older saves: the starting money (market.js START_MONEY)
    if (st?.ecd) st.ecd.task = null; // a puzzle context belongs to an open encounter, never to a loaded game
    return st;
  } catch { return null; }
}
export function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }
