// THE BAG: what you carry into the field.
export const ITEMS = ['swab', 'bait', 'lens'];
export const PRICES = { swab: 12, bait: 8, lens: 25 };
export const START = { swab: 5, bait: 3, lens: 1 };
export const BAIT_GIVES = 3;
export const has = (state, item) => (state.bag[item] ?? 0) > 0;
export const gain = (state, item, n = 1) => { state.bag[item] = (state.bag[item] ?? 0) + n; };
export function use(state, item) { if (!has(state, item)) return false; state.bag[item]--; return true; }
