// BREAKS (cycle 59): a game for children should help them stop, not keep
// them playing. The UK Age Appropriate Design Code (ICO 2020, standard 13)
// asks services for children to avoid nudges that extend use and to offer
// tools such as pause and save; moderate play is not linked to harm while
// long sessions are (Przybylski & Weinstein 2017, the "Goldilocks"
// hypothesis). Eye-care advice for screen work is the 20-20-20 rule (every
// 20 minutes, look 20 feet away for 20 seconds; American Optometric
// Association). So after 45 minutes of play in one sitting, at a step on
// the map (never in the middle of an experiment), the game saves itself and
// says so, and suggests a break. No streaks, no reward for staying, no
// penalty for leaving. It can be switched off in OPTIONS.
import { getPrefs } from './prefs.js';

export const BREAK_EVERY = 45 * 60; // seconds of play in this sitting

const LINES = [
  ['You have been exploring for a while. The game is SAVED.', 'A good moment for a break: stretch, drink some water, and look at something far away for 20 seconds. Your notes will be here when you come back.'],
  ['Time check: you have been researching for a good while. The game is SAVED.', 'Real scientists take breaks too: ideas often come while walking. Rest your eyes, then come back fresh.'],
  ['A long research session! The game is SAVED.', 'Maybe go and try one of your TRY IT AT HOME experiments, or tell someone what you found today.'],
];

// lines to show, or null; at most once per BREAK_EVERY of play
export function breakDue(game) {
  if (!getPrefs().breaks || game.scenes.length > 1) return null;
  const t = game.sessionPlay || 0;
  if (t - (game.lastBreak || 0) < BREAK_EVERY) return null;
  game.lastBreak = t;
  game.breaks = (game.breaks || 0) + 1;
  return LINES[(game.breaks - 1) % LINES.length];
}
