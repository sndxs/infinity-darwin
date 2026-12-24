// A COMPANION: an animal whose species you know completely. Protected ones
// stay in the wild, and people are never kept.
import { species } from './species.js';
import { isComplete } from './notebook.js';
import { keepable } from './farming.js';

export const FINDS_EVERY = 160, KIN_TRUST = 2;
export const canJoin = (state, sp) => !sp.plant && keepable(sp) === 'farm' && isComplete(state, sp);
export const friends = (state) => Object.keys(state.journal).map((id) => species(state.seed, id)).filter((sp) => canJoin(state, sp));
export const friendOf = (state) => (state.friend ? species(state.seed, state.friend) : null);
export const isKin = (state, sp) => { const f = friendOf(state); return Boolean(f) && f.subject === sp.subject && f.family === sp.family; };
