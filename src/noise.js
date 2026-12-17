// Individual variation. Far from the first outpost, lineages carry a genetic
// VARIANT: individuals with it behave against their species' rule. The variant
// gets more common the farther you travel, without limit (approaching half the
// population), so one contrary case no longer refutes an idea: you need
// statistics, bigger samples and DNA. A DNA sample tells whether an individual
// carries the variant, so its notes can be set apart. See docs/techo-doctorado.md.
import { rand01 } from './rng.js';
import { difficultyOf } from './ecd/flow.js';

export const NOISE_TIER = 5; // first generation with variants

// Fraction of individuals that carry the variant (0 near the origin).
// It follows the species' puzzle difficulty (see ecd/flow.js), not the distance.
export function variantFreq(sp) {
  const d = difficultyOf(sp);
  if (!sp || d < NOISE_TIER) return 0;
  return 0.5 * (1 - Math.exp(-(d - NOISE_TIER + 1) / 12));
}

export const isVariant = (sp, indId) => variantFreq(sp) > 0 && rand01(sp.seed, sp.family, sp.genTier ?? sp.tier, indId >>> 0, 5151) < variantFreq(sp);

// What a variant individual does instead: the opposite choice (or one more).
export function outcomeFor(B, rule, input, variant) {
  const o = B.outcome(rule, input);
  if (!variant) return o;
  if (typeof o === 'boolean') return !o;
  if (B.vary) return B.vary(o, input);
  if (B.key === 'court') return o === 0 ? 1 : o === 1 ? 0 : (input.a[0] >= input.b[0] ? 0 : 1);
  return o + 1;
}

// How many misses are still compatible with a true rule, given the variant
// frequency v (95% upper bound of a binomial count).
export function allowedMiss(n, v) {
  if (v <= 0 || n <= 0) return 0;
  let cum = 0, p = Math.pow(1 - v, n);
  for (let k = 0; k <= n; k++) {
    if (k > 0) p *= ((n - k + 1) / k) * (v / (1 - v));
    cum += p;
    if (cum >= 0.95) return k;
  }
  return n;
}

// How well a rule fits notes. Notes of individuals known (by DNA) to carry the
// variant are set apart. `known(o)` returns true/false/null (unknown).
export function fitOf(B, rule, obs, v, known = () => null) {
  let n = 0, hit = 0;
  for (const o of obs) {
    if (known(o) === true) continue;
    n++;
    if (B.outcome(rule, o.i) === o.o) hit++;
  }
  const miss = n - hit;
  return { n, hit, miss, ok: miss <= allowedMiss(n, v) };
}

export function noiseWord(v) {
  if (v <= 0) return '';
  if (v < 0.1) return 'a few';
  if (v < 0.25) return 'some';
  if (v < 0.4) return 'many';
  return 'nearly half of the';
}
