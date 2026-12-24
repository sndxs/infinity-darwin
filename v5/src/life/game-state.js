// A game in progress: plain data, saved as it is.
import { START } from './bag.js';
import { owns, FLASK_GIVES } from './workshop.js';
import { skillsFrom } from './skills.js';

export const DAY = 600; // steps
export const HOTEL_PRICE = 12;

export const newGame = (seed, look) => ({
  version: 5, arrived: false, seed, look, x: 28, y: 28, facing: 'down', steps: 120, rest: 100, money: 60,
  journal: {}, skills: {}, produce: {}, farms: [], guilds: [], ...additions(),
});
// What later editions of the game added; an older saved game receives it too.
export const additions = () => ({ duels: {}, gadgets: [], museum: [], friend: null, grantDay: 0, bag: { ...START }, found: [], tubes: [], samples: {}, tree: [], tunes: [], pairs: {}, coats: {}, germs: {}, strands: {}, log: [] });
export const upgrade = (state) => { for (const [key, value] of Object.entries(additions())) state[key] ??= value; return state; };

export const clock = (state) => { const t = (state.steps % DAY) / DAY; return { day: 1 + Math.floor(state.steps / DAY), hour: Math.floor(6 + t * 24) % 24, night: t > 0.62 && t < 0.98 }; };
// The hour with its fraction, for the light.
export const hourOf = (state) => (6 + ((state.steps % DAY) / DAY) * 24) % 24;
export const minutes = (state) => Math.floor((((state.steps % DAY) / DAY) * 1440) % 60);

// Sleep until the next dawn.
export function sleep(state) {
  const farmsAhead = DAY - (state.steps % DAY);
  state.steps += farmsAhead;
  state.rest = 100;
  // a farm keeps its rhythm: a night away does not skip a harvest
  for (const f of state.farms) f.since += farmsAhead;
}
// A rested researcher gets more out of every encounter.
export const patience = (state) => (state.rest > 60 ? 10 : state.rest > 25 ? 8 : 6) + (owns(state, 'flask') ? FLASK_GIVES : 0);

// A saved game of the edition before gives what it can: its money and its
// skills. Its species belong to another world.
export function inherit(state, old) {
  state.money = Math.max(state.money, Math.min(2000, Math.floor(Number(old?.money) || 0)));
  state.skills = skillsFrom(old);
  return state;
}
