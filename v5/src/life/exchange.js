// A TREE IN A LINE OF TEXT. Two players compare trees by swapping a code. It
// holds the world's number and who was placed beside whom, and nothing about
// the person. Whoever reads it grows the same tree again and checks it.
import { hash } from '../kernel/random.js';
import { SUBJECTS } from '../inquiry/subjects.js';
import { species, speciesId } from './species.js';
import { noDna } from './kinship.js';

const MARK = 'DARWIN-', VERSION = 1, MOST = 600;
const TABLE = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const zig = (n) => (n < 0 ? -2 * n - 1 : 2 * n), zag = (n) => (n % 2 ? -(n + 1) / 2 : n / 2);

// Numbers as text. The last one is a check: a code cut short is refused.
// Each number goes in steps of five bits; the sixth says "there is more".
export const encode = (mark, nums) => mark + [...nums, hash(...nums) % 1024].map((n) => { let s = ''; do { const low = n % 32; n = Math.floor(n / 32); s += TABLE[low + (n ? 32 : 0)]; } while (n); return s; }).join('');
// `count`, when known, tells where a code ends and the rest of a message begins.
export function decode(mark, text, count = Infinity) {
  const at = String(text).indexOf(mark);
  if (at < 0) return null;
  const nums = [];
  let value = 0, unit = 1;
  for (const ch of String(text).slice(at + mark.length).replace(/\s/g, '')) {
    const v = TABLE.indexOf(ch);
    if (v < 0 || nums.length > count) break;
    value += (v % 32) * unit; unit *= 32;
    if (v < 32) { nums.push(value); value = 0; unit = 1; } else if (unit > 2 ** 45) return null;
    if (nums.length > MOST * 7) return null;
  }
  const sum = nums.pop();
  return nums.length && hash(...nums) % 1024 === sum ? nums : null;
}

export function pack({ seed, tree, tunes }) {
  const nums = [VERSION, seed >>> 0, tree.length];
  for (const { id, kin } of tree) { const [subject, family, generation] = id.split('/'); nums.push(SUBJECTS.indexOf(subject), Number(family), Number(generation), (kin ?? -1) + 1); }
  nums.push(tunes.length);
  for (const { id, kin } of tunes) nums.push(...id.split(',').map((v) => zig(Number(v))), (kin ?? -1) + 1);
  return encode(MARK, nums);
}

// Returns { seed, tree, tunes }, or null when the text is not a whole tree.
export function unpack(text) {
  const nums = decode(MARK, text);
  if (nums?.[0] !== VERSION) return null;
  let i = 1;
  const next = () => nums[i++] ?? NaN, seed = next(), tree = [], tunes = [], kinOf = (n, k) => (Number.isInteger(n) && n <= k ? n - 1 : NaN);
  for (let k = 0, n = next(); k < n; k++) {
    const subject = SUBJECTS[next()], id = speciesId(subject, next(), next()), kin = kinOf(next(), k);
    if (!subject || Number.isNaN(kin) || id.includes('NaN') || Number(id.split('/')[2]) > 400 || tree.some((t) => t.id === id) || noDna(species(seed, id))) return null;
    tree.push({ id, kin });
  }
  for (let k = 0, n = next(); k < n; k++) { const id = `${zag(next())},${zag(next())}`, kin = kinOf(next(), k); if (Number.isNaN(kin) || id.includes('NaN') || tunes.some((t) => t.id === id)) return null; tunes.push({ id, kin }); }
  return i === nums.length ? { seed, tree, tunes } : null;
}
