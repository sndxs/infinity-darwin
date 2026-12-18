// COMMUNITY PARTNERSHIPS (v4, anthropology). Humans are on the tree of life,
// but people are never farmed. What an anthropologist tends is a RELATIONSHIP
// with a community: the town where people trusted you with their stories.
// A partnership gives, now and then, what communities really give to a
// researcher they trust:
//   FAVOURS   - a ride, a guide's help, supplies (bag items),
//   ITEMS     - what the town makes (bread, soap, candles: real recipes),
//   KNOWLEDGE - someone new tells you what they know about a creature.
// It runs on TRUST, and trust is earned: stories kept with consent, local
// knowledge credited when you publish. Knowledge used without credit costs it.
// When trust runs out, the community stops giving until you make it right.
// Inspiration: community-based participatory research (Israel et al. 1998),
// and the CARE principles for Indigenous data (Carroll et al. 2020).
import { RNG, hash32 } from '../rng.js';
import { lifeStory, townId, townName } from './stories.js';
const spiritLc = (name) => String(name).replace(/^Spirit/, 'spirit');
import { speciesById } from '../species.js';

export const MAX_PARTNERS = 3;
export const PARTNER_EVERY = 120;
export const STORIES_NEEDED = 2;

const CRAFTS = ['bread', 'soap', 'candle', 'yogurt'];
const FAVOURS = [
  ['pass', 'A neighbour who drives the train gives you a TRAIN PASS.'],
  ['bait', 'The fishers share their best BAIT with you (+2).'],
  ['swab', 'The healer gives you a clean DNA SWAB.'],
];

export const storiesIn = (st, town) => (st.guild?.anth?.heard || []).filter((k) => k.split(':')[0] === town).length;
export const partnerOf = (st, town) => (st.partners || []).find((p) => p.town === town);

// A town is identified by townId (name@rx,ry): names repeat across the world.
// Trust with a town: earned by consent and credit, lost by taking without credit.
export function trustOf(st, town) {
  let t = storiesIn(st, town);
  for (const e of Object.values(st.journal || {})) for (const rec of Object.values(e.beh || {})) {
    if (rec.folkTown !== town) continue;
    if (rec.folkCredit === 1) t += 2;
    if (rec.folkCredit === 0) t -= 3;
  }
  for (const b of st.guild?.anth?.bones || []) if (b.town === town && b.done) t += b.shared ? 2 : -1; // told them first, or not
  return t;
}

// The towns where you could start a partnership.
export function candidateTowns(st) {
  const towns = new Set((st.guild?.anth?.heard || []).map((k) => k.split(':')[0]));
  return [...towns].map((t) => ({ town: t, name: townName(t), stories: storiesIn(st, t), partner: !!partnerOf(st, t), trust: trustOf(st, t) }));
}

export function startPartnership(st, town, node) {
  if (!st.guild?.anth?.joined) return 'Only an anthropologist can do this.';
  const name = townName(town);
  if (partnerOf(st, town)) return `You already work with the people of ${name}.`;
  if (storiesIn(st, town) < STORIES_NEEDED) return `People in ${name} barely know you yet: keep ${STORIES_NEEDED} of their stories (with permission) first.`;
  if ((st.partners || []).length >= MAX_PARTNERS) return `You can keep at most ${MAX_PARTNERS} partnerships well. End one first.`;
  (st.partners ||= []).push({ town, name, rx: node?.rx, ry: node?.ry, at: st.steps || 0, n: 0 });
  return null;
}
export function endPartnership(st, town) {
  st.partners = (st.partners || []).filter((p) => p.town !== town);
  if (st.pet?.spirit && st.pet.town === town) st.pet = null; // its spirit goes home too
}

// Called every step (with the world, for the stories of new people).
export function stepCommunities(st, world) {
  const out = [];
  // a town spirit stays only while its town trusts you
  if (st.pet?.spirit && (!partnerOf(st, st.pet.town) || trustOf(st, st.pet.town) <= 0)) {
    out.push(`the ${spiritLc(st.pet.name)} went home`);
    (st.communityNews ||= []).push(`The ${spiritLc(st.pet.name)} went home: ${townName(st.pet.town)} no longer trusts you. Make it right, and it may walk with you again.`);
    st.pet = null;
  }
  for (const p of st.partners || []) {
    const nm = p.name || townName(p.town);
    const t = (st.steps || 0) - p.at;
    if (t <= 0 || t % PARTNER_EVERY) continue;
    if (trustOf(st, p.town) <= 0) { out.push(`${nm}: nothing (they have not forgotten)`); continue; }
    const kind = ['favour', 'item', 'knowledge'][p.n % 3];
    const r = new RNG(hash32(st.seed, p.n, String(p.town).length, 4242));
    p.n++;
    if (kind === 'favour') {
      const [k, line] = FAVOURS[r.int(0, FAVOURS.length - 1)];
      st.bag[k] = (st.bag[k] || 0) + (k === 'bait' ? 2 : 1);
      (st.communityNews ||= []).push(line);
      out.push(`${nm}: a favour (${k})`);
    } else if (kind === 'item') {
      const id = CRAFTS[r.int(0, CRAFTS.length - 1)];
      (st.items ||= {})[id] = (st.items[id] || 0) + 1;
      out.push(`${nm}: a gift (${id})`);
    } else {
      const town = world && findTown(world, p);
      if (!town) { out.push(`${nm}: a letter`); continue; }
      let S = null;
      for (let k = 0; k < 6 && !S?.folk; k++) S = lifeStory(world, town, `${p.town}:gift${p.n}:${k}`);
      if (S.folk) {
        const sp = speciesById(st.seed, S.folk.sp);
        st.folk ||= [];
        if (!st.folk.some((f) => f.sp === S.folk.sp && f.key === S.folk.key)) st.folk.push({ ...S.folk, family: sp.family, name: sp.name });
        (st.communityNews ||= []).push(`A letter from ${S.name} of ${nm}: "About the ${sp.name}: ${S.folk.text}."` /* the rule keeps its capital so it can be translated */);
        out.push(`${nm}: knowledge (${sp.name})`);
      } else out.push(`${nm}: a letter`);
    }
    if ((st.communityNews || []).length > 6) st.communityNews.shift();
  }
  return out;
}

function findTown(world, p) {
  if (p.rx != null) { const n = world.node(p.rx, p.ry); if (n?.town && (townId(n.town) === p.town || n.town.name === p.town)) return n.town; }
  return null;
}
