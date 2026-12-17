import { SAVE_KEY, PREV_SAVE_KEY } from './config.js';

// First run of a new version: start from a copy of the previous version's save.
function adoptPrevious() {
  try { if (!localStorage.getItem(SAVE_KEY) && PREV_SAVE_KEY && localStorage.getItem(PREV_SAVE_KEY)) localStorage.setItem(SAVE_KEY, localStorage.getItem(PREV_SAVE_KEY)); } catch { /* storage unavailable */ }
}
adoptPrevious();

export function saveGame(state) {
  try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); return true; } catch (e) { console.warn('save failed', e); return false; }
}
export function loadGame() {
  try { const s = localStorage.getItem(SAVE_KEY); return s ? JSON.parse(s) : null; } catch { return null; }
}
export function hasSave() { try { return !!localStorage.getItem(SAVE_KEY); } catch { return false; } }
