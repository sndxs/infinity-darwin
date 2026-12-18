// PERSONAL NAMES (cycle 70) for the people you talk to, so a dialog can say
// WHO is speaking: the Game Accessibility Guidelines and the BBC subtitle
// guidelines both ask for the speaker to be shown, and a named character is
// easier to follow and remember than "someone" (a named, consistent speaker
// supports comprehension of multi-speaker text). Names are built from neutral
// syllables, the same for a person every time, and imitate no real culture.
import { hash32 } from '../rng.js';

const ON = ['', 'b', 'd', 'f', 'k', 'l', 'm', 'n', 'p', 'r', 's', 't', 'v', 'y', 'z', 'j', 'h'];
const NU = ['a', 'e', 'i', 'o', 'u', 'a', 'e', 'o'];
const CO = ['', '', '', 'n', 'l', 'r', 's'];

export function personName(seed) {
  let h = hash32(seed >>> 0, 911, 7);
  const next = (n) => { h = hash32(h, 31, 3); return h % n; };
  const syl = 2 + (next(3) === 0 ? 1 : 0);
  let s = '';
  for (let i = 0; i < syl; i++) {
    const on = ON[next(ON.length)];
    s += (i && !on ? ON[1 + next(ON.length - 1)] : on) + NU[next(NU.length)] + (i === syl - 1 ? CO[next(CO.length)] : '');
  }
  return s[0].toUpperCase() + s.slice(1);
}
