// GERMS evolve the fastest. Each medicine kills the germs that cannot resist
// it; the ones left are the parents of the next. Rest cures slowly, and
// selects nothing.
import { select } from '../inquiry/evolution.js';

export const MEDICINES = ['amber', 'blue'];
export const FAILS = 0.5; // more resistant germs than this, and the medicine no longer cures
const KILLED = 0.75, COST = 0.93; // without the medicine, resisting has a small price

export const strain = (state, illness) => (state.germs[illness] ??= { amber: 0.06, blue: 0.04 });
export const outOfTen = (share) => Math.round(share * 10);
// Treats with a medicine and returns whether it cured. Either way, the germs changed.
export function treat(state, illness, medicine) {
  const s = strain(state, illness), cured = s[medicine] < FAILS;
  for (const m of MEDICINES) s[m] = m === medicine ? select(s[m], 1, 1 - KILLED) : select(s[m], COST, 1);
  return cured;
}
export function rest(state, illness) { const s = strain(state, illness); for (const m of MEDICINES) s[m] = select(s[m], COST, 1); }
