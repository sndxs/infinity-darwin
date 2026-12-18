import { SAVE_KEY, PREV_SAVE_KEY } from './config.js';
import { sendLogs } from './research.js';

// First run of a new version: start from a copy of the previous version's save.
function adoptPrevious() {
  try { if (!localStorage.getItem(SAVE_KEY) && PREV_SAVE_KEY && localStorage.getItem(PREV_SAVE_KEY)) localStorage.setItem(SAVE_KEY, localStorage.getItem(PREV_SAVE_KEY)); } catch { /* storage unavailable */ }
}
adoptPrevious();

// what to tell the player when saving does not work (cycle 80): say what
// happened, why it may have happened, and what to do (Nielsen 1994,
// heuristic 9: help users recognise, diagnose and recover from errors)
export const SAVE_FAILED = [
  'SAVING DID NOT WORK. This browser is not letting the game store data: maybe it is a private window, or its storage is full.',
  'Your progress is still here while this tab stays open. To keep it, play in a normal (not private) window, or free some space, then choose SAVE in the menu again.',
];

// THIS SITTING (cycle 88): when you save, what you did since you sat down.
// Looking back on your own work is the self-reflection phase of self-
// regulated learning (Zimmerman 2002), and short reflection after a session
// helps learners plan the next one (Bannert & Reimann 2012; Di Stefano,
// Gino, Pisano & Staats 2016). Only real counts, nothing scored.
const notesOf = (st) => Object.values(st.journal || {}).reduce((n, e) => n + Object.values(e.beh || {}).reduce((m, r) => m + (r.obs?.length || 0), 0), 0);
export function sittingStart(game) {
  const st = game.state;
  if (!st || game.sitting?.seed === st.seed) return;
  game.sitting = { seed: st.seed, species: Object.keys(st.journal || {}).length, notes: notesOf(st), papers: st.papers || 0 };
}
export function sittingSummary(game) {
  const st = game.state, s = game.sitting;
  if (!st || !s) return [];
  const sp = Object.keys(st.journal || {}).length - s.species, notes = notesOf(st) - s.notes, papers = (st.papers || 0) - s.papers;
  const bits = [];
  if (sp > 0) bits.push(`${sp} new species`);
  if (notes > 0) bits.push(`${notes} new note${notes === 1 ? '' : 's'}`);
  if (papers > 0) bits.push(`${papers} paper${papers === 1 ? '' : 's'} accepted`);
  if (!bits.length) return [];
  return [`THIS SITTING: ${bits.join(', ')}. Before you stop, think: what would you test first next time?`];
}

// when the game last saved (ms), so the map can say so (cycle 63)
let lastSave = 0;
export const savedAt = () => lastSave;
export function saveGame(state) {
  try { sendLogs(state); localStorage.setItem(SAVE_KEY, JSON.stringify(state)); lastSave = performance.now(); return true; } catch (e) { console.warn('save failed', e); return false; }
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
