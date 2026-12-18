// Research logs and new-player notices (2026-12-18, the creator's request).
//
// - NEW PLAYER: when someone creates a character, an anonymous note goes to
//   the creator's private form: no name, no code, only the language, the game
//   version, the age band and whether it is a classroom world. The age screen
//   says so before anything is sent.
// - RESEARCH LOGS: only for players who said they are 18 or older AND chose
//   YES (create.js). On every save the new entries of the game's evidence log
//   go out with the random code from create.js, never the player's name.
//   Turning it off in OPTIONS stops it at once.
// Both are silent when their form is not configured (config.js), offline, or
// blocked: the game never waits for them and never fails because of them.
import { RESEARCH_FORM, NEW_PLAYER_FORM, GAME_VERSION } from './config.js';
import { getPrefs } from './prefs.js';

// nothing is sent while the game runs on the developer's own computer
// (localhost), unless the address asks for it with ?sendtest
const LOCAL = (() => {
  try { return /^(localhost|127\.|\[::1\]$)/.test(location.hostname) && !/[?&]sendtest\b/.test(location.search); } catch { return false; }
})();

function post(form, a, b) {
  if (!form?.action || LOCAL) return false;
  try {
    const body = new FormData();
    body.append(form.a, a);
    body.append(form.b, b);
    fetch(form.action, { method: 'POST', mode: 'no-cors', body }).catch(() => {});
    return true;
  } catch { return false; }
}

export function notifyNewPlayer(st) {
  const p = st.profile || {};
  return post(NEW_PLAYER_FORM, st.classCode ? 'new player (classroom)' : 'new player',
    JSON.stringify({ lang: getPrefs().lang || 'en', version: GAME_VERSION, age: p.age || '?', when: new Date().toISOString() }));
}

// events logged while sharing was off are never sent: switching it on (OPTIONS)
// moves researchSent to that moment
export const sharing = (st) => !!(st?.profile?.age === 'adult' && st.profile.research && st.profile.rid);

const BATCH = 100;
export function sendLogs(st) {
  if (!sharing(st) || !RESEARCH_FORM) return 0;
  const since = st.researchSent || 0;
  const fresh = (st.ecd?.log || []).filter((e) => e.at && e.at > since);
  if (!fresh.length) return 0;
  for (let k = 0; k < fresh.length; k += BATCH) {
    const events = fresh.slice(k, k + BATCH).map(({ at, s, o, g, d }) => ({ at, s, o, g, d }));
    post(RESEARCH_FORM, st.profile.rid, JSON.stringify({ v: GAME_VERSION, lang: getPrefs().lang || 'en', seed: st.seed, events }));
  }
  st.researchSent = fresh[fresh.length - 1].at;
  return fresh.length;
}
