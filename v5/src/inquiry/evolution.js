// EVOLUTION: one model for everything that changes while it is copied.
//
//   a CODE       what is copied: the DNA of a creature or a germ, or the notes
//                of a tune that one town learns from another
//   copy         a copy with a few changes: where new variants come from
//   differences  fewer differences, a more recent common source
//   select       variants that leave more copies become common
//   grow         a tree, from who was placed next to whom
//
// Nothing here knows what the code belongs to. Genes pass from parents to
// young; tunes also pass between neighbours: that is up to whoever uses it.

// The strands of the skill "evolution": what the player can show about it.
export const STRANDS = ['inheritance', 'selection', 'ancestry', 'separation', 'interaction', 'culture'];

export const LETTERS = 4;
export const fresh = (dice, length, letters = LETTERS) => Array.from({ length }, () => dice.int(0, letters - 1));
export function copy(code, dice, changes, letters = LETTERS) {
  const out = [...code];
  for (const at of dice.sample(code.map((_, i) => i), changes)) out[at] = (out[at] + dice.int(1, letters - 1)) % letters;
  return out;
}
export const differences = (a, b) => a.reduce((n, v, i) => n + (v !== b[i]), 0);

// The share of a variant after one round, when each kind leaves this many copies.
export const select = (share, copies, othersCopies) => (share * copies) / (share * copies + (1 - share) * othersCopies || 1);

// The closest of the ones that came before. Equally close ones are all right.
export const nearest = (code, others) => Math.min(...others.map((o) => differences(code, o)));

// Items in the order they were placed: { id, code, kin }, where `kin` is the
// index of the one it was placed beside. Each newcomer joins the branch of its
// kin, at a height that follows from how much their codes differ.
export function grow(items) {
  let root = null;
  const leaves = [];
  for (const item of items) {
    const leaf = { item, height: 0, up: null };
    leaves.push(leaf);
    if (!root) { root = leaf; continue; }
    const beside = leaves[item.kin] && item.kin !== leaves.length - 1 ? leaves[item.kin] : leaves[0];
    const height = Math.max(0.5, differences(item.code, beside.item.code) / 2);
    let below = beside;
    while (below.up && below.up.height <= height) below = below.up;
    const fork = { height: Math.max(height, below.height), up: below.up, kids: [below, leaf] };
    if (below.up) below.up.kids[below.up.kids.indexOf(below)] = fork; else root = fork;
    below.up = leaf.up = fork;
  }
  return root;
}
export const tips = (node) => (!node ? [] : node.kids ? node.kids.flatMap(tips) : [node]);
