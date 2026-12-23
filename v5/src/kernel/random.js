// Everything in the world is a pure function of (seed, coordinates).
// That is what makes it endless: any piece can be made again on demand.

export function hash(...nums) {
  let h = 0x9e3779b9 ^ nums.length;
  for (const n of nums) {
    let k = Math.imul(n | 0, 0xcc9e2d51);
    k = Math.imul((k << 15) | (k >>> 17), 0x1b873593);
    h ^= k;
    h = (Math.imul((h << 13) | (h >>> 19), 5) + 0xe6546b64) | 0;
  }
  h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
  h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

export const hashText = (s) => [...s].reduce((h, c) => Math.imul(h ^ c.codePointAt(0), 16777619) >>> 0, 2166136261);

export const unit = (...nums) => hash(...nums) / 4294967296;

export class Dice {
  constructor(...seed) { this.state = hash(...seed) || 1; }
  next() {
    this.state = (this.state + 0x6d2b79f5) | 0;
    let t = Math.imul(this.state ^ (this.state >>> 15), this.state | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  int(lo, hi) { return lo + Math.floor(this.next() * (hi - lo + 1)); }
  pick(list) { return list[Math.floor(this.next() * list.length)]; }
  chance(p) { return this.next() < p; }
  shuffle(list) {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) { const j = this.int(0, i); [out[i], out[j]] = [out[j], out[i]]; }
    return out;
  }
  sample(list, n) { return this.shuffle(list).slice(0, n); }
}

const ease = (t) => t * t * (3 - 2 * t);
const mix = (a, b, t) => a + (b - a) * t;

function noise(seed, x, y) {
  const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), v = ease(y - j);
  return mix(mix(unit(seed, i, j), unit(seed, i + 1, j), u), mix(unit(seed, i, j + 1), unit(seed, i + 1, j + 1), u), v);
}

// Layered noise in [0, 1], about 0.5 on average.
export function clouds(seed, x, y, octaves = 3) {
  let sum = 0, weight = 0;
  for (let o = 0, a = 1, f = 1; o < octaves; o++, a /= 2, f *= 2) { sum += a * noise(seed + o * 1013, x * f, y * f); weight += a; }
  return sum / weight;
}
