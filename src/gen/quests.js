// Adventure generator. Every town's notice board posts a few adventures from
// local people: censuses, gene banks, collaborations, replication studies,
// botanical surveys and expeditions. They refresh as time passes (steps).
// Progress comes from game events (questEvent); finished quests pay out and
// queue a message that the overworld shows.
import { RNG, hash32 } from '../rng.js';
import { REGION } from '../config.js';
import { wildSpecies, plantAt, DISCIPLINES, TIER_DISTANCE, HABITATS, HAB_LIST, localName } from '../species.js';
import { biomeAt } from './terrain.js';
import { behaviourFor, speciesBehaviours } from '../behaviours.js';
import { researcherName } from './literature.js';
import { getIssue, litState, citeOf, newIssue } from './literature.js';
import { evidence, logEvent } from '../ecd/model.js';
import { outbreakAt, DISEASES } from './medicine.js';

export const MAX_ACTIVE = 3;
const EPOCH = 400; // steps between board refreshes

const GIVERS = [
  'a retired professor', 'the town mayor', 'a park ranger', 'a museum curator', 'a curious kid', 'a farmer',
  'a travelling artist', 'a school teacher', 'a lighthouse keeper', 'a herbalist', 'a cartographer', 'a local doctor',
];

const TYPES = ['census', 'gene', 'collab', 'replicate', 'botany', 'expedition', 'outbreak'];

function localSpecies(seed, town, r, origin) {
  const x = town.x + r.int(-30, 30), y = town.y + r.int(-30, 30);
  return wildSpecies(seed, x, y, r.pick(HAB_LIST), origin, r);
}

// The adventures posted on a town's board right now.
export function boardQuests(world, town, steps) {
  const epoch = Math.floor(steps / EPOCH);
  const r = new RNG(hash32(world.seed, town.rx, town.ry, epoch, 6060));
  const origin = world.origin;
  const out = [];
  const types = TYPES.slice();
  for (let i = 0; i < 3; i++) {
    const type = types.splice(r.int(0, types.length - 1), 1)[0];
    const giver = { name: researcherName(r), role: r.pick(GIVERS) };
    const q = { id: `${town.rx},${town.ry},${epoch},${i}`, type, giver, town: town.name, progress: 0 };
    const tierFar = Math.floor(Math.hypot(town.x - origin.x, town.y - origin.y) / TIER_DISTANCE);
    if (type === 'census') {
      const sp = localSpecies(world.seed, town, r, origin);
      Object.assign(q, { sp: sp.id, spName: sp.name, goal: r.int(3, 5), hab: sp.habitat,
        title: `Census of ${sp.name}`,
        text: `${giver.name}, ${giver.role}: "${sp.name} numbers seem to be changing around here. They live in ${HABITATS[sp.habitat].where}. Can you count individuals for me?"`,
        task: (g) => `Observe ${g} different ${sp.name} individuals.`,
        reward: { money: 25 + 10 * sp.tier, swab: 2 } });
    } else if (type === 'outbreak') {
      const d = outbreakAt(world.seed, town.x, town.y) || ['blight', 'parasites', 'injury', 'flu'][r.int(0, 3)];
      const D = DISEASES[d];
      Object.assign(q, { goal: r.int(2, 3), disease: d, title: `Outbreak: ${D.name}`,
        text: `${giver.name}, ${giver.role}: "Animals around here are falling ill. ${D.name} is going around: ${D.symptoms.join(', ')}. Can you help?"`,
        task: (g) => `Cure ${g} sick animals (EXAMINE, then TREAT, in encounters).`,
        reward: { money: 60, items: { panacea: 1 } } });
    } else if (type === 'gene') {
      Object.assign(q, { goal: 2, title: 'Gene bank',
        text: `${giver.name}, ${giver.role}: "We are building a gene bank of local life. Please sequence the DNA of new species for us."`,
        task: (g) => `Sequence the DNA of ${g} species you had not sequenced before (at a Field Station).`,
        reward: { money: 40, bait: 2 } });
    } else if (type === 'collab') {
      const sp = localSpecies(world.seed, town, r, origin);
      const key = r.pick(speciesBehaviours(sp));
      Object.assign(q, { sp: sp.id, spName: sp.name, key, goal: 1,
        title: `Co-author: ${sp.name}`,
        text: `Dr. ${giver.name}: "I have been watching what people here call the ${localName(sp)} for years, but nobody has described it for science. You know it as ${sp.name}. Shall we write a paper together on its ${behaviourFor(sp, key).label(sp).toLowerCase()}?"`,
        task: () => `Publish a paper on the ${behaviourFor(sp, key).label(sp).toLowerCase()} of ${sp.name} (peer review at a Field Station).`,
        reward: { money: 60 + 15 * sp.tier, journal: 1 } });
    } else if (type === 'replicate') {
      const vol = 1 + r.int(0, Math.max(1, epoch + 1));
      const issue = getIssue(world.seed, vol);
      const p = r.pick(issue.papers);
      Object.assign(q, { paper: p.id, vol, goal: 1,
        title: `Replicate ${citeOf(p)}`,
        text: `${giver.name}, ${giver.role}: "I read ${citeOf(p)} in ${p.journal} (vol ${vol}) and I am not convinced. Can you check it?"`,
        task: () => `Test the claim of ${citeOf(p)} (vol ${vol}): refute it with your data, or replicate it with a published paper.`,
        reward: { money: 50, lens: 1 } });
    } else if (type === 'botany') {
      const x = town.x + r.int(-25, 25), y = town.y + r.int(-25, 25);
      const sp = plantAt(world.seed, x, y, biomeAt(world.seed, x, y), origin);
      Object.assign(q, { goal: 3, plant: true, title: 'Botanical survey',
        text: `${giver.name}, ${giver.role}: "Rare plants grow in the wild around here, like ${sp.name}. Could you study a few for my field guide? Leave them growing: I only need your notes."`,
        task: (g) => `Study ${g} different rare plants (any species).`,
        reward: { money: 35, swab: 1, journal: 1 } });
    } else {
      // expedition: a town 2-4 regions away
      let dest = null;
      for (let t = 0; t < 30 && !dest; t++) {
        const rx = town.rx + r.int(-4, 4), ry = town.ry + r.int(-4, 4);
        const d = Math.max(Math.abs(rx - town.rx), Math.abs(ry - town.ry));
        if (d < 2) continue;
        const tt = world.node(rx, ry).town;
        if (tt) dest = tt;
      }
      if (!dest) { i--; continue; }
      const dx = dest.x - town.x, dy = dest.y - town.y;
      const dir = `${dy < -REGION / 2 ? 'north' : dy > REGION / 2 ? 'south' : ''}${dx < -REGION / 2 ? 'west' : dx > REGION / 2 ? 'east' : ''}`;
      Object.assign(q, { dest: `${dest.rx},${dest.ry}`, destName: dest.name, goal: 1,
        title: `Expedition to ${dest.name}`,
        text: `${giver.name}, ${giver.role}: "My cousin in ${dest.name} (${dir || 'nearby'}) saw strange creatures there. Will you go and see? Species farther out belong to later splits of the tree of life (SPLIT ${Math.floor(Math.hypot(dest.x - origin.x, dest.y - origin.y) / TIER_DISTANCE)} there; here SPLIT ${tierFar})."`,
        task: () => `Travel to ${dest.name}.`,
        reward: { money: 30, pass: 1 } });
    }
    out.push(q);
  }
  return out;
}

// Quests are saved without their functions; this rebuilds the task text.
export function taskText(q) {
  switch (q.type) {
    case 'census': return `Observe ${q.goal} different ${q.spName} individuals.${q.hab ? ` Look in ${HABITATS[q.hab].where}.` : ''}`;
    case 'gene': return `Sequence the DNA of ${q.goal} new species (at a Field Station).`;
    case 'collab': return `Publish a paper on ${q.spName} (${q.key}).`;
    case 'replicate': return `Refute or replicate the paper in vol ${q.vol}.`;
    case 'botany': return `Study ${q.goal} different rare plants.`;
    case 'outbreak': return `Cure ${q.goal} sick animals (EXAMINE, then TREAT).`;
    default: return `Travel to ${q.destName}.`;
  }
}

export function questState(st) {
  return (st.quests ||= { active: [], done: [], seen: {}, msgs: [] });
}

export function acceptQuest(st, q) {
  const Q = questState(st);
  if (Q.active.length >= MAX_ACTIVE) return false;
  if (Q.active.some((a) => a.id === q.id) || Q.done.includes(q.id)) return false;
  // a paper that already has a verdict cannot be checked again
  if (q.type === 'replicate' && st.lit?.verdict?.[q.paper]) return false;
  const { task, ...data } = q;
  data.progress = 0;
  data.counted = [];
  Q.active.push(data);
  // a replication quest gives you the paper to work with
  if (q.type === 'replicate') {
    const L = litState(st);
    if (!L.owned.includes(q.vol)) L.owned.push(q.vol);
  }
  logEvent(st, `Accepted: ${q.title}`);
  return true;
}

function reward(st, q) {
  const r = q.reward, got = [];
  if (r.money) { st.money = (st.money ?? 0) + r.money; got.push(`${r.money} cr`); }
  for (const k of ['swab', 'bait', 'lens', 'pass']) if (r[k]) { st.bag[k] = (st.bag[k] || 0) + r[k]; got.push(`${r[k]} ${k.toUpperCase()}`); }
  if (r.journal) { const v = newIssue(st); got.push(`journal vol ${v}`); }
  for (const [id, n] of Object.entries(r.items || {})) { st.items ||= {}; st.items[id] = (st.items[id] || 0) + n; got.push(`${n} ${id.toUpperCase()}`); }
  return got.join(', ');
}

// Game events move quests forward.
export function questEvent(st, type, data) {
  const Q = questState(st);
  const L = st.lit;
  for (const q of Q.active) {
    let step = false;
    if (q.type === 'census' && type === 'seen' && data.sp.id === q.sp) {
      for (const ind of data.inds) if (!q.counted.includes(ind.id)) { q.counted.push(ind.id); q.progress++; step = true; }
    } else if (q.type === 'botany' && type === 'seen' && data.sp.kind === 'plant') {
      for (const ind of data.inds) if (!q.counted.includes(ind.id)) { q.counted.push(ind.id); q.progress++; step = true; }
    } else if (q.type === 'outbreak' && type === 'cured') {
      q.progress++; step = true;
    } else if (q.type === 'gene' && type === 'sequenced') {
      q.progress++; step = true;
    } else if (q.type === 'collab' && type === 'paper' && data.sp.id === q.sp && (!q.key || data.key === q.key)) {
      q.progress = 1; step = true;
    } else if (q.type === 'expedition' && type === 'town' && `${data.town.rx},${data.town.ry}` === q.dest) {
      q.progress = 1; step = true;
    } else if (q.type === 'replicate' && (type === 'verdict' || type === 'paper') && L?.verdict?.[q.paper]) {
      q.progress = 1; step = true;
    }
    if (step && q.progress >= q.goal) q.finished = true;
  }
  for (const q of Q.active.filter((x) => x.finished)) {
    const got = reward(st, q);
    Q.done.push(q.id);
    Q.msgs.push(`ADVENTURE COMPLETE: ${q.title}! ${q.giver.name} thanks you. Reward: ${got}.`);
    evidence(st, 'quest_done', true, q.title);
    logEvent(st, `Completed: ${q.title}`);
  }
  Q.active = Q.active.filter((x) => !x.finished);
}

export function abandonQuest(st, id) {
  const Q = questState(st);
  Q.active = Q.active.filter((q) => q.id !== id);
}

export { DISCIPLINES };
