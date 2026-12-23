// WORDS. The rest of the game never holds a sentence, only a MESSAGE: a key
// and the things it mentions. The words live in ./words/*.js, where every
// line carries English, Spanish and Chinese side by side. A message becomes
// text in one place only (`write`), and the brush refuses anything else, so
// text in the wrong language cannot reach the screen.
//
// Inside a line:
//   {who}              the thing mentioned (a number, a name or another message)
//   {n#1 leaf|# leaves}  one or many, by the number n
//   {x:a} {x:the}      with its article (a berry, la baya); {x:A} {x:The} start a sentence
//   {x:many}           its plural
// Keys that start with "term." are nouns: "singular|plural|gender" (gender in Spanish only).
import { WORDS } from './words/index.js';

export const LANGUAGES = ['en', 'es', 'zh'];

class Message { constructor(key, args) { this.key = key; this.args = args; Object.freeze(this); } }
class Name { constructor(text) { this.text = text; Object.freeze(this); } }

export const msg = (key, args = {}) => new Message(key, args);
export const term = (id) => new Message(`term.${id}`, {});
// The same in every language: names of places and creatures, numbers, symbols.
export const name = (text) => new Name(String(text));
export const isWords = (x) => x instanceof Message || x instanceof Name;

const ARTICLES = {
  en: { a: (w) => `${/^[aeiou]/i.test(w) ? 'an' : 'a'} ${w}`, the: (w) => `the ${w}` },
  es: { a: (w, g) => `${g === 'f' ? 'una' : 'un'} ${w}`, the: (w, g) => `${g === 'f' ? 'la' : 'el'} ${w}` },
  zh: { a: (w) => w, the: (w) => w },
};
const capital = (s) => s.charAt(0).toUpperCase() + s.slice(1);

function mention(value, form, language) {
  if (typeof value === 'number') return String(value);
  if (value instanceof Name) return value.text;
  if (!(value instanceof Message)) throw new TypeError(`not a message: ${JSON.stringify(value)}`);
  if (!value.key.startsWith('term.')) { const s = write(value, language); return form === 'Cap' ? capital(s) : s; }
  const [one, many = one, gender = 'm'] = line(value.key, language).split('|');
  if (form === 'many') return many;
  if (form === 'Cap') return capital(one);
  const article = form && ARTICLES[language][form.toLowerCase()];
  if (!article) return one;
  const out = article(one, gender);
  return form === 'A' || form === 'The' ? capital(out) : out;
}

function line(key, language) {
  const entry = WORDS[key];
  if (!entry) throw new Error(`no words for "${key}"`);
  return entry[LANGUAGES.indexOf(language)];
}

const SLOT = /\{(\w+)(?::(\w+))?(?:#([^|}]*)\|([^}]*))?\}/g;

export function write(message, language) {
  if (message instanceof Name) return message.text;
  if (!(message instanceof Message)) throw new TypeError(`the screen only takes messages, not: ${JSON.stringify(message)}`);
  if (message.key.startsWith('term.')) return mention(message, null, language);
  return line(message.key, language).replace(SLOT, (_, slot, form, one, many) => {
    const value = message.args[slot];
    if (value === undefined) throw new Error(`"${message.key}" needs {${slot}}`);
    if (one !== undefined) return (value === 1 ? one : many).replace('#', value);
    return mention(value, form, language);
  });
}
export const slotsOf = (text) => [...new Set([...text.matchAll(SLOT)].map((m) => m[1]))].sort();
