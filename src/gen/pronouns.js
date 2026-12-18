// Pronouns (v4, H10): every named character has one, shown with the name
// ("Ada Quill (she/her)"). Taken from the name itself, so it never changes and
// old saves need nothing new. she : he : they = 2 : 2 : 1.
import { hash32 } from '../rng.js';

export const PRONOUNS = {
  she: { tag: 'she/her', sub: 'she', obj: 'her', pos: 'her', Sub: 'She', Pos: 'Her', plural: false },
  he: { tag: 'he/him', sub: 'he', obj: 'him', pos: 'his', Sub: 'He', Pos: 'His', plural: false },
  they: { tag: 'they/them', sub: 'they', obj: 'them', pos: 'their', Sub: 'They', Pos: 'Their', plural: true },
};
const ORDER = ['she', 'she', 'he', 'he', 'they'];

export function pronounOf(name, salt = 0) {
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return PRONOUNS[ORDER[hash32(h, salt, 0, 919) % ORDER.length]];
}
// "Ada Quill (she/her)"
export const withPronoun = (name, p = pronounOf(name)) => `${name} (${p.tag})`;
// verb agreement: v(p, 'talks', 'talk')
export const v = (p, one, many) => (p.plural ? many : one);
