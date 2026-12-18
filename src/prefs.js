// PLAYER OPTIONS (accessibility), kept on this device, not in the save.
//
// Barriers that keep players out are often small and fixable: text that runs
// too fast or too slow, effects that are hard to look at, and buttons that
// must be held down (Yuan, Folmer & Harris 2011, "Game accessibility: a
// survey"; Porter & Kientz 2013, ASSETS). So: text speed, weather effects on
// or off, and RUN as a toggle instead of a held button.
import { T, langInfo } from './i18n.js';
const KEY = 'infinity-darwin-prefs';
// CALM VISUALS (cycle 60): no lightning flashes and no blinking highlights.
// WCAG 2.3.1 limits flashes to three a second and 2.3.3 asks that motion can
// be turned off; the Game Accessibility Guidelines (Ellis et al.) list
// "avoid flickering images" and "allow motion to be reduced". A player whose
// system already asks for less motion (prefers-reduced-motion) starts calm.
const reducedMotion = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
const DEFAULTS = { text: 'normal', weather: true, run: 'hold', breaks: true, calm: reducedMotion(), big: false, speak: false };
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

// READ ALOUD (cycle 84): dialog read by the browser's own voice. Text-to-
// speech helps struggling readers understand what they read (Wood, Moxley,
// Tighe & Wagner 2018, meta-analysis, d ≈ 0.35), and the Game Accessibility
// Guidelines ask for speech output of on-screen text. Nothing leaves the
// device; where the browser has no voice the option says so.
export const canSpeak = () => typeof speechSynthesis !== 'undefined' && typeof SpeechSynthesisUtterance !== 'undefined';
export function speak(text) {
  if (!getPrefs().speak || !canSpeak()) return;
  try {
    speechSynthesis.cancel();
    text = T(text); // in the player's language (i18n.js)
    // words in CAPITALS are emphasis, not acronyms: say them as words
    const said = text.replace(/\b[A-Z][A-Z']{3,}\b/g, (w) => w.toLowerCase()).replace(/[▲▼◀▶✓*]/g, '');
    const u = new SpeechSynthesisUtterance(said);
    u.lang = langInfo().voice; u.rate = { slow: 0.85, normal: 1, fast: 1.2, instant: 1.3 }[getPrefs().text] || 1;
    speechSynthesis.speak(u);
  } catch { /* no voice here */ }
}
export function hush() { try { if (canSpeak()) speechSynthesis.cancel(); } catch { /* none */ } }

// characters of dialog text per second
export const TEXT_SPEED = { slow: 30, normal: 60, fast: 140, instant: Infinity };
export const textSpeed = () => TEXT_SPEED[getPrefs().text] ?? 60;
