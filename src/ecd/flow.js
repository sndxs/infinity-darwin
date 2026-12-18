// Flow model: adaptive puzzle difficulty.
//
// Every species' puzzles (its hidden rules, how many of its individuals carry
// a genetic variant, how much evidence peer review asks for) are built at a
// DIFFICULTY d on the old generation scale (0 = first outpost, 5+ = variants,
// no upper limit). The difficulty is not taken from the distance travelled:
// it is chosen the first time the game needs the species' rule (meeting it,
// or hearing or reading about it: a story, a journal paper), to sit in the
// player's flow zone in that discipline: not so easy that it bores, not so hard that it
// frustrates. Once chosen it is fixed, so the science of the world stays
// consistent (literature, replications, other researchers' claims).
//
// The flow estimate F[disc] is a skill on the same scale. It starts from the
// ECD student model and then follows how puzzles actually go:
//   - a rule established in few encounters  -> it was too easy: F goes up
//   - a rule established after a long fight  -> about right or hard: F holds
//   - encounters without any progress        -> too hard: F goes down
// New puzzles are set at F (with a little variety), so the expected chance of
// solving one stays around the flow target. Distance still brings new species,
// habitats and continents: novelty, not difficulty.
// See docs/flujo.md.
import { hash32 } from '../rng.js';
import { ensureEcd, ratingOf, CORE, discSummary } from './model.js';

export const D_MAX = 16;          // open scale, capped for sanity
const SPREAD = [-1, 0, 0, 0, 1];  // a little variety around the flow point

let bound = null;                 // the state whose assignments are live

// From skill rating (theta scale) to the puzzle difficulty it can handle.
// Novice (-1.5) -> 0, Proficient (0.5) -> 2, Expert (1.5) -> 4, Doctor (3.5) -> 8.
export const dForTheta = (t) => Math.max(0, Math.min(D_MAX, 2 * (t + 1.5) - 2));

function flow(st) {
  st.flow ||= { F: {}, assign: {}, track: {}, hist: [] };
  return st.flow;
}

// The starting point in a discipline: what the student model says now.
function initialF(st, disc) {
  const ds = discSummary(st, disc);
  const core = CORE.reduce((a, c) => a + ratingOf(st, c), 0) / CORE.length;
  const t = ds.n >= 6 ? 0.5 * ds.rating + 0.5 * core : core;
  return dForTheta(t);
}

export function flowSkill(st, disc) {
  const f = flow(st);
  if (f.F[disc] == null) f.F[disc] = initialF(st, disc);
  return f.F[disc];
}

// Bind a game state: from now on species difficulties come from it. Species
// already studied in an older save keep the difficulty they were built with.
export let flowEpoch = 0; // changes when another game state is bound (caches key on it)
export function bindFlow(st, speciesById) {
  if (bound !== st) flowEpoch++;
  bound = st;
  const f = flow(st);
  if (!f.migrated && speciesById) {
    for (const [id, e] of Object.entries(st.journal || {})) {
      if (f.assign[id] != null) continue;
      const studied = Object.values(e.beh || {}).some((r) => r.obs?.length || r.status !== 'open' || r.hyp);
      if (studied) f.assign[id] = speciesById(st.seed, id).tier;
    }
    f.migrated = 1;
  }
}
export const unbindFlow = () => { bound = null; };

// The difficulty of a species' puzzles (fixed the first time it is needed).
export function difficultyOf(sp) {
  if (!sp || !bound || sp.tier == null || sp.id == null) return sp?.tier ?? 0;
  const f = flow(bound);
  if (f.assign[sp.id] == null) {
    const F = flowSkill(bound, sp.disc);
    const jitter = SPREAD[hash32(sp.seed ?? 0, sp.family ?? 0, sp.tier, 777) % SPREAD.length];
    f.assign[sp.id] = Math.max(0, Math.min(D_MAX, Math.round(F) + jitter));
    f.hist.push({ sp: sp.id, disc: sp.disc, d: f.assign[sp.id], F: +F.toFixed(2), t: Math.round(bound.playTime || 0) });
    if (f.hist.length > 60) f.hist.shift();
  }
  return f.assign[sp.id];
}

// A species with its generation replaced by its puzzle difficulty: what the
// rule makers, the variant model and peer review should use.
export function puzzleSpecies(sp) {
  const d = difficultyOf(sp);
  return d === sp.tier ? sp : { ...sp, tier: d, genTier: sp.tier };
}

// ---------------------------------------------------------------- who shows up
// v4 (user decision, world 6): complexity follows the flow model, not the map.
// Every region hosts its families; which of them you MEET leans toward the
// ones whose puzzles fit your flow zone right now. When easy rules no longer
// challenge you (F has risen), species with harder rules show up more, here
// or anywhere; when you are stuck, the ones above your zone step back and
// easier (or still unassigned) ones step forward. Mastered species still
// appear (they live there), just less often.
export function flowWeight(st, sp) {
  if (!st || !sp?.id) return 1;
  const f = flow(st);
  const e = st.journal?.[sp.id];
  const recs = Object.values(e?.beh || {});
  const mastered = e?.documented && recs.length && recs.every((r) => r.status === 'done');
  if (mastered) return 0.3;
  const d = f.assign[sp.id];
  if (d == null) return 1;                      // will be built at F when met: fits
  const gap = d - flowSkill(st, sp.disc);
  // a bit above the flow point is the sweet spot; far below bores, far above frustrates
  const x = gap - 0.5;
  return Math.max(0.12, Math.exp(-(x * x) / 4.5));
}

// ECD task context for a puzzle of difficulty d: harder puzzles carry harder
// evidence items (a shift of the item difficulty b on the theta scale).
export const taskShift = (d) => 0.25 * (d - 2);

// ---------------------------------------------------------------- signals

function track(st, sp) {
  const f = flow(st);
  return (f.track[sp.id] ||= { enc: 0, idle: 0 });
}

function nudge(st, disc, delta, why) {
  const f = flow(st);
  const F = flowSkill(st, disc);
  f.F[disc] = Math.max(0, Math.min(D_MAX, F + delta));
  f.log ||= [];
  f.log.push(`${disc} ${F.toFixed(2)} -> ${f.F[disc].toFixed(2)} (${why})`);
  if (f.log.length > 40) f.log.shift();
}

// After each encounter with an animal: did the player make progress?
// progress = new confirmed predictions, a hypothesis proposed, a revision...
export function flowEncounter(st, sp, progress) {
  const t = track(st, sp);
  t.enc++;
  if (progress) { t.idle = 0; return; }
  t.idle++;
  // repeated encounters without progress: the puzzle is beyond the flow zone
  if (t.idle >= 2) nudge(st, sp.disc, -0.25 * (t.idle - 1), `${t.idle} encounters without progress on ${sp.name}`);
}

// When a rule is established (ready for peer review).
export function flowSolved(st, sp) {
  const t = track(st, sp);
  const d = difficultyOf(sp), F = flowSkill(st, sp.disc);
  const enc = Math.max(1, t.enc);
  // quick solves mean it was easy for this player; long fights mean it was hard
  let delta = enc <= 1 ? 0.7 : enc <= 2 ? 0.45 : enc <= 4 ? 0.2 : enc <= 7 ? 0 : -0.2;
  // solving above the current estimate is direct evidence of more skill
  if (d > F) delta += 0.3 * (d - F);
  nudge(st, sp.disc, delta, `${sp.name} solved at d${d} in ${enc} encounter${enc > 1 ? 's' : ''}`);
  t.enc = 0; t.idle = 0;
  return enc;
}

// The flow profile for the Library (SKILLS & TESTS computer) and for diagnostics.
export function flowProfile(st, disciplines) {
  const f = flow(st);
  return disciplines.map((disc) => ({ disc, F: flowSkill(st, disc), recent: f.hist.filter((h) => h.disc === disc).slice(-3).map((h) => h.d) }));
}

export { ensureEcd };
