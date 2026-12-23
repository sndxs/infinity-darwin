// THE NOTEBOOK: how an idea becomes knowledge.
//
//   observe -> propose an idea that explains every note -> test it where it
//   could fail, on more than one individual -> peer review -> published.
//
// Pure functions over plain data (what is saved), no words and no drawing.
import { phenomenon } from '../inquiry/phenomena.js';
import { sameCase } from '../inquiry/law.js';

export const CONFIRMATIONS = 3, INDIVIDUALS = 2;

export function page(state, sp, ph) {
  const entry = (state.journal[sp.id] ??= { met: 0, studies: {} });
  return (entry.studies[ph.id] ??= { notes: [], idea: null, rivals: [], confirmed: [], risky: 0, status: 'open' });
}
export const published = (state) => Object.values(state.journal).flatMap((e) => Object.values(e.studies)).filter((s) => s.status === 'published').length;
export const isComplete = (state, sp) => sp.phenomena.every((id) => state.journal[sp.id]?.studies[id]?.status === 'published');

// Makes the observation, writes it down, and says what it means for the idea.
export function observe(sp, ph, study, given, individual) {
  const seen = ph.predict(sp.laws[ph.id], given);
  const isNew = !study.notes.some((n) => sameCase(n.given, given));
  if (isNew) study.notes.push({ given, seen });
  if (!study.idea) return { seen, isNew, verdict: 'noted' };
  if (ph.predict(study.idea, given) !== seen) {
    study.idea = null; study.confirmed = []; study.risky = 0; study.status = 'open';
    return { seen, isNew, verdict: 'refuted' };
  }
  const risky = study.rivals.some((r) => ph.predict(r, given) !== seen);
  if (isNew || !study.confirmed.includes(individual)) { study.confirmed.push(individual); if (risky) study.risky++; }
  if (missing(study).length === 0 && study.status === 'open') study.status = 'ready';
  return { seen, isNew, verdict: risky ? 'survived' : hasRivals(study) ? 'safe' : 'alone' };
}

export function propose(study, idea, rivals = []) { Object.assign(study, { idea, rivals, confirmed: [], risky: 0, status: 'open' }); }
// When the notes have already ruled out every other idea, the risky work is done.
const hasRivals = (study) => study.rivals.length > 1;

// What a claim still lacks before peer review.
export function missing(study) {
  if (!study.idea) return ['idea'];
  return [
    study.confirmed.length < CONFIRMATIONS && 'confirmations',
    hasRivals(study) && study.risky < 1 && 'risk',
    new Set(study.confirmed).size < INDIVIDUALS && 'individuals',
  ].filter(Boolean);
}

// The reviewer repeats the work and looks for one case the idea gets wrong.
export function review(sp, ph, study) {
  const given = ph.counterexample(study.idea, sp.laws[ph.id]);
  if (!given) { study.status = 'published'; return { accepted: true }; }
  const seen = ph.predict(sp.laws[ph.id], given);
  study.notes.push({ given, seen });
  propose(study, null);
  return { accepted: false, given, seen };
}

export const readyClaims = (state, find) => Object.entries(state.journal).flatMap(([id, e]) => Object.entries(e.studies)
  .filter(([, s]) => s.status === 'ready').map(([ph, study]) => ({ sp: find(id), ph: phenomenon(ph), study })));
