// PLAYER OPTIONS (accessibility), kept on this device, not in the save.
//
// Barriers that keep players out are often small and fixable: text that runs
// too fast or too slow, effects that are hard to look at, and buttons that
// must be held down (Yuan, Folmer & Harris 2011, "Game accessibility: a
// survey"; Porter & Kientz 2013, ASSETS). So: text speed, weather effects on
// or off, and RUN as a toggle instead of a held button.
const KEY = 'infinity-darwin-prefs';
const DEFAULTS = { text: 'normal', weather: true, run: 'hold', breaks: true };
let prefs = null;

export function getPrefs() {
  if (!prefs) {
    try { prefs = { ...DEFAULTS, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch { prefs = { ...DEFAULTS }; }
  }
  return prefs;
}

export function setPref(k, v) {
  getPrefs()[k] = v;
  try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch { /* private mode: keep for this session */ }
}

// characters of dialog text per second
export const TEXT_SPEED = { slow: 30, normal: 60, fast: 140, instant: Infinity };
export const textSpeed = () => TEXT_SPEED[getPrefs().text] ?? 60;
