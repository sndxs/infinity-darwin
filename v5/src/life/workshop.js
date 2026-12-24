// GADGETS: what your published knowledge lets you build, with goods from your
// farms. Each needs studies of one subject.
import { species } from './species.js';

export const GADGETS = {
  fins: { subject: 'physics', papers: 1, goods: 2, money: 20 }, flask: { subject: 'chemistry', papers: 1, goods: 3, money: 25 }, camera: { subject: 'biology', papers: 2, goods: 4, money: 45 },
  feeder: { subject: 'mathematics', papers: 1, goods: 6, money: 30 }, reader: { subject: 'biology', papers: 3, goods: 8, money: 80 }, suit: { subject: 'physics', papers: 2, goods: 6, money: 60 },
};
export const FLASK_GIVES = 2;
export const owns = (state, id) => state.gadgets.includes(id);
export const papersIn = (state, subject) => Object.entries(state.journal).filter(([id]) => species(state.seed, id).subject === subject).reduce((n, [, e]) => n + Object.values(e.studies).filter((s) => s.status === 'published').length, 0);
export const goodsOf = (state) => Object.values(state.produce).reduce((a, b) => a + b, 0);
export function canBuild(state, id) { const g = GADGETS[id]; return !owns(state, id) && papersIn(state, g.subject) >= g.papers && goodsOf(state) >= g.goods && state.money >= g.money; }
export function build(state, id) {
  if (!canBuild(state, id)) return false;
  let left = GADGETS[id].goods;
  for (const key of Object.keys(state.produce)) { const n = Math.min(left, state.produce[key]); state.produce[key] -= n; left -= n; }
  state.money -= GADGETS[id].money; state.gadgets.push(id);
  return true;
}
