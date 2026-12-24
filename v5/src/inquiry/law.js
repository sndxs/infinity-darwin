// A PHENOMENON is something a creature does that follows a hidden LAW.
//
//   knobs      what you can set in an experiment, and the values each can take
//   laws       families of possible laws. Each has parameters and a `predict`.
//              A `myth` is a law people often believe and that is never true
//              (from research on misconceptions): it competes as a rival idea,
//              and only an experiment gets rid of it.
//
// A law instance is { law, params }. The space of cases is small and finite,
// so "do these two ideas disagree?" and "where?" are answered by looking.

const product = (axes) => axes.reduce((rows, [key, values]) => rows.flatMap((row) => values.map((v) => ({ ...row, [key]: v }))), [{}]);
export const range = (a, b, step = 1) => Array.from({ length: Math.floor((b - a) / step) + 1 }, (_, i) => a + i * step);

export class Phenomenon {
  constructor({ id, subject, knobs, laws, outcome = 'choice', strand = null, later = false }) {
    Object.assign(this, { id, subject, knobs, laws, outcome, strand, later }); // strand: what it shows about evolution
    this.cases = product(Object.entries(knobs));
    this.ideas = Object.entries(laws).flatMap(([law, { params = {} }]) => product(Object.entries(params)).map((p) => ({ law, params: p })))
      .filter(({ law, params }) => laws[law].when?.(params) ?? true)
      .filter((idea) => new Set(this.signature(idea)).size > 1 || laws[idea.law].flat); // a law that never varies teaches nothing
  }
  predict({ law, params }, given) { return this.laws[law].predict(given, params); }
  signature(idea) { return this.cases.map((c) => this.predict(idea, c)); }
  agree(a, b) { return this.cases.every((c) => this.predict(a, c) === this.predict(b, c)); }
  isMyth(idea) { return !!this.laws[idea.law].myth; }
  level(idea) { return this.laws[idea.law].level ?? 0; }
  explains(idea, notes) { return notes.every((n) => this.predict(idea, n.given) === n.seen); }

  // The hidden law of a species: never a myth, and no harder than its level.
  choose(dice, level) {
    const open = this.ideas.filter((i) => !this.isMyth(i) && this.level(i) <= level);
    const hardest = Math.max(...open.map((i) => this.level(i)));
    const families = [...new Set(open.filter((i) => this.level(i) >= hardest - 1).map((i) => i.law))];
    const law = dice.pick(families);
    return dice.pick(open.filter((i) => i.law === law));
  }

  // The truth among rivals that explain the same notes, a myth first if one still stands.
  rivals(truth, notes, dice, count = 4) {
    const out = [truth];
    const pool = dice.shuffle(this.ideas.filter((i) => this.explains(i, notes)));
    for (const idea of [...pool.filter((i) => this.isMyth(i)).slice(0, 1), ...pool]) {
      if (out.length >= count) break;
      if (!out.some((o) => this.agree(o, idea))) out.push(idea);
    }
    return dice.shuffle(out);
  }

  // What to offer someone who must explain the notes: the rivals, and ideas
  // that some note contradicts. Telling them apart is the player's work.
  offer(rivals, notes, dice, count = 4) {
    const out = [...rivals], misses = (i) => notes.filter((n) => this.predict(i, n.given) !== n.seen).length;
    const near = dice.shuffle(this.ideas.filter((i) => !this.explains(i, notes))).sort((a, b) => misses(a) - misses(b));
    for (const idea of near) { if (out.length >= count) break; if (!out.some((o) => this.agree(o, idea))) out.push(idea); }
    return dice.shuffle(out);
  }

  // Cases where ideas disagree: the only experiments that can tell them apart.
  deciding(ideas) { return this.cases.filter((c) => new Set(ideas.map((i) => this.predict(i, c))).size > 1); }
  counterexample(a, b) { return this.deciding([a, b])[0] ?? null; }
}

export const sameCase = (a, b) => Object.keys(a).every((k) => a[k] === b[k]);
export const changedKnobs = (a, b) => Object.keys(a).filter((k) => a[k] !== b[k]);
