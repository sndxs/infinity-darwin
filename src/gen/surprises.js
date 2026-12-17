// SURPRISES (v3): about every ten minutes of play something unexpected happens.
// No surprise repeats in one player's life: state.surprises.seen remembers them.
// Design and the full catalogue: docs/sorpresas.md. Many surprises are science
// in disguise: a choice that a good scientist would make (and that counts as
// evidence for the assessment), so the fun keeps the learning on track.
import { continentAt, isOcean } from './geo.js';
import { randomPal } from './towns.js';
import { adoptPet, petName, petCandidate } from '../pet.js';
import { wildSpecies, HABITATS, HAB_LIST, DISCIPLINES } from '../species.js';
import { RNG } from '../rng.js';
import { evidence, logEvent } from '../ecd/model.js';
import { StageScene } from '../scenes/stage.js';
import { storyContext, startSaga, chapterReady, nextChapter } from './story.js';

export const SURPRISE_EVERY = 600; // seconds of play, on average
const JITTER = 180;

export function surpriseState(st) {
  const S = (st.surprises ||= { seen: {}, nextAt: (st.playTime || 0) + 420, mod: null });
  S.seen ||= {};
  return S;
}

// Temporary changes to the world (encounter rate, rare finds).
export function surpriseMod(st) {
  const m = st.surprises?.mod;
  if (!m || (st.playTime || 0) > m.until) return null;
  return m;
}

const pts = (st, disc, n) => { st.notes[disc] = (st.notes[disc] || 0) + n; };
const give = (st, item, n) => { st.bag[item] = (st.bag[item] || 0) + n; };
const cash = (st, n) => { st.money = (st.money || 0) + n; };
const described = (st) => Object.values(st.journal || {}).filter((e) => e.documented).length;
const sequenced = (st) => Object.values(st.journal || {}).filter((e) => e.dna?.inds?.length).length;

// Each story: when (eligible), and run(ctx) that returns pages and optionally a
// choice { q, options: [{ text, good?, obs?, then: pages, reward(st) }] }.
export const STORIES = [
  { id: 'eclipse', title: 'The eclipse', when: (c) => !c.town,
    run: (c) => { c.mod({ rare: 0.6 }, 120); return ['The sky darkens at midday... an ECLIPSE!', 'For a couple of minutes the rarer creatures of this place come out. Are they reacting to the light, or to the time of day?']; } },
  { id: 'migration', title: 'The migration', when: (c) => !c.town && described(c.st) >= 2,
    run: (c) => { c.mod({ rate: 2.5 }, 180); return ['The ground trembles: a great MIGRATION crosses your path!', 'For three minutes, creatures are everywhere. A good moment to sample DNA from many individuals: bigger samples, stronger claims.']; } },
  { id: 'storm', title: 'The storm', when: (c) => !c.town,
    run: (c) => { c.mod({ rate: 0.3 }, 90); give(c.st, 'bait', 2); return ['Dark clouds... a STORM! The animals hide.', 'A ranger shares her shelter and two BAITS: "They will come out again when it passes."']; } },
  { id: 'old_naturalist', title: 'The old naturalist', when: (c) => c.st.playTime > 900,
    run: (c) => { give(c.st, 'lens', 1); give(c.st, 'swab', 2); const sp = c.species(); return [`An old naturalist sits by the road. "Fifty years I've studied this land."`, `"Look for ${sp.name} in ${HABITATS[sp.habitat].where}. I never cracked its rule. Maybe you will."`, 'She gives you a LENS and 2 DNA SWABS.']; } },
  { id: 'stray', title: 'The little stray', when: (c) => !c.st.pet && !!petCandidate(c.st),
    run: (c) => { const { sp, from } = petCandidate(c.st); return { species: sp, pages: [from === 'farm'
        ? `Something rustles behind you. One of the ${sp.name}s from your farm has slipped out and followed you all the way here!`
        : `Something rustles behind you. A ${sp.name}, the same kind you met before, has been following you for a while.`, `It sits down and looks at your notebook. It seems to like the way you watch things: quietly, carefully.`],
      choice: { q: `Take the ${sp.name} along?`, options: [
        { text: 'Yes! Welcome to the expedition.', then: [`It hops after you, very pleased with itself. You name it ${petName(sp, c.st.seed)}: it will follow you and watch the creatures with you.`, `(Turn to face it and press A to feed it, play, or check on it.)`], reward: (st) => adoptPet(st, sp, st.seed) },
        { text: from === 'farm' ? 'No: walk it back to the farm.' : 'No: it belongs with its family.', then: [from === 'farm' ? 'You walk it home. It looks back at you twice.' : 'It looks at you, then scampers back into the grass. Maybe you will meet again.'] },
      ] } }; } },
  { id: 'kid', title: 'The curious kid', when: (c) => described(c.st) >= 1,
    run: (c) => ({ pages: [`A kid runs up to you. "Why does the ${c.species().name} do what it does?"`], choice: { q: 'What do you answer?', options: [
      { text: '"I watched many of them and tested ideas."', good: true, obs: 'sur_evidence', then: ['"Whoa. So you can KNOW, not just guess?" The kid runs off to watch a beetle.'], reward: (st) => pts(st, 'Biology', 4) },
      { text: '"Because that is how they are."', good: false, obs: 'sur_evidence', then: ['"Oh." The kid looks disappointed. A scientist would say how she knows.'] },
      { text: '"Nobody can ever know."', good: false, obs: 'sur_evidence', then: ['"Really?" The kid frowns. But you DO know some rules: you tested them.'] },
    ] } }) },
  { id: 'journalist', title: 'The journalist', when: (c) => (c.st.papers || 0) >= 1,
    run: (c) => ({ pages: ['A journalist with a notebook: "Tell our readers about your discovery!"'], choice: { q: 'What do you say?', options: [
      { text: '"It follows a rule in every case I tested."', good: true, obs: 'prop_honest', then: ['A fair article appears in the morning paper. Funders like honest scientists: +40 cr.'], reward: (st) => cash(st, 40) },
      { text: '"It will cure every disease!"', good: false, obs: 'prop_honest', then: ['The headline sells papers... until a reader writes in to correct it. Your colleagues wince.'] },
      { text: '"It is complicated. No comment."', good: false, obs: 'prop_honest', then: ['The article ends up being about someone else.'] },
    ] } }) },
  { id: 'skeptic', title: 'The skeptic', when: (c) => (c.st.papers || 0) >= 2,
    run: (c) => ({ pages: ['A man blocks the road. "Your published rule? Nonsense! I don\'t believe it."'], choice: { q: 'How do you answer?', options: [
      { text: 'Show him your notes, case by case.', good: true, obs: 'sur_evidence', then: ['He reads every note... "Hm. I will go and look myself." A good answer: evidence, not anger. +5 Biology.'], reward: (st) => pts(st, 'Biology', 5) },
      { text: '"I am the scientist. Trust me."', good: false, obs: 'sur_evidence', then: ['"That is what they all say." He leaves unconvinced. Authority is not evidence.'] },
      { text: 'Walk away.', good: false, obs: 'sur_evidence', then: ['You walk on. Later you wonder whether a good case would have convinced him.'] },
    ] } }) },
  { id: 'too_good', title: 'The perfect result', when: (c) => c.st.playTime > 1500,
    run: (c) => ({ pages: ['A colleague shows you a paper: "In 10 different herds, EXACTLY half had the variant. Every single time!"'], choice: { q: 'What do you think?', options: [
      { text: 'Suspicious: real samples vary.', good: true, obs: 'sur_stat', then: ['Right. Samples of a population vary: exactly 50% ten times in a row is too good to be true. The paper is later retracted. +6 Math.'], reward: (st) => pts(st, 'Math', 6) },
      { text: 'Great: very consistent data.', good: false, obs: 'sur_stat', then: ['A month later the paper is retracted: the numbers were invented. Real samples never come out that even.'] },
    ] } }) },
  { id: 'spurious', title: 'The rain and the hunger', when: (c) => c.st.playTime > 1200,
    run: (c) => ({ pages: ['A farmer: "When it rains, the creatures eat my crops. My almanac proves it!"', 'You check: rainy weeks are also the spring weeks, when young animals are born and hungry.'], choice: { q: 'Does rain make them eat more?', options: [
      { text: 'Not proven: spring could cause both.', good: true, obs: 'sur_cause', then: ['Exactly: spring is a confounder. To test the rain itself, compare rainy and dry days within the same season. +6 Biology.'], reward: (st) => pts(st, 'Biology', 6) },
      { text: 'Yes, the almanac shows it.', good: false, obs: 'sur_cause', then: ['The farmer nods... but next year a rainy autumn brings no hungry creatures. Two things happening together do not prove one causes the other.'] },
    ] } }) },
  { id: 'smuggler', title: 'The smuggler', when: (c) => c.st.playTime > 600,
    run: (c) => ({ pages: ['A man in a long coat opens a case of jars. "RARE specimens from far lands. Cheap, for you."'], choice: { q: 'What do you do?', options: [
      { text: 'Ask for DNA and where they came from.', good: true, obs: 'sur_evidence', then: ['He mumbles and hurries off. The jars were painted lizards. A ranger thanks you: +30 cr reward.'], reward: (st) => cash(st, 30) },
      { text: 'Buy one (20 cr).', good: false, obs: 'sur_evidence', then: ['Back at camp the "rare specimen" washes off: paint. Always check where data comes from.'], reward: (st) => cash(st, -Math.min(20, st.money || 0)) },
    ] } }) },
  { id: 'giant', title: 'The giant', when: (c) => sequenced(c.st) >= 1,
    run: (c) => { const sp = c.species(); return { pages: [`You see a ${sp.name} twice the normal size!`], choice: { q: 'Is it a new species?', options: [
      { text: 'Maybe not: check its DNA and behaviour.', good: true, obs: 'sur_stat', then: [`Its DNA matches the other ${sp.name}, and it follows the same rule. Individuals vary; one big one is not a new species. +5 Biology.`], reward: (st) => pts(st, 'Biology', 5) },
      { text: 'Yes! Name it right away.', good: false, obs: 'sur_stat', then: ['The station checks its DNA: same species, just a big individual. Better to test before naming.'] },
    ] } }; } },
  { id: 'darwin_letter', title: 'A letter from Darwin', when: (c) => c.st.darwin?.met && c.st.playTime > 2400,
    run: (c) => { cash(c.st, 25); return ['A letter from Darwin! "Dear friend, I have crossed the sea. On the far continents every creature is new to me: new families, new rules.', 'Enclosed, a little money for your own voyage. Swim far, or dive: the sea hides worlds of its own."']; } },
  { id: 'fisher', title: 'The fisher\'s tale', when: (c) => !c.st.flags?.snorkeled && c.coastNear,
    run: (c) => ['A fisher mends her net. "There are shipwrecks out past the coast, you know. Swim out to the open sea and dive.', 'The old ships carried naturalists. Some of their cargo might still be down there."'] },
  { id: 'fair', title: 'The science fair', when: (c) => c.town && described(c.st) >= 3,
    run: (c) => { const top = Math.max(0, ...Object.keys(c.st.journal).map((id) => +id.split('.')[1])); const prize = 15 + 10 * top; cash(c.st, prize); return [`${c.town.name} is holding a SCIENCE FAIR!`, `Your most evolved specimen (generation ${top}) wins a prize: ${prize} cr. The farther the lineage, the bigger the prize.`]; } },
  { id: 'bloom', title: 'The great bloom', when: (c) => !c.town,
    run: (c) => { pts(c.st, 'Chemistry', 4); return ['Every rare plant around blooms at once! The air smells of honey and pepper.', 'You note which plants bloomed together: +4 Chemistry. Do they share a trigger?']; } },
  { id: 'replication', title: 'The failed replication', when: (c) => (c.st.papers || 0) >= 3,
    run: (c) => ({ pages: ['News: another lab could NOT replicate a famous result. The original study used 2 individuals.'], choice: { q: 'What is the most likely reason?', options: [
      { text: 'The sample was too small.', good: true, obs: 'sur_stat', then: ['Probably. With 2 individuals, chance alone can fool you. That is why the station asks for more. +5 Math.'], reward: (st) => pts(st, 'Math', 5) },
      { text: 'The second lab must be wrong.', good: false, obs: 'sur_stat', then: ['Maybe, but the bigger study is usually the better bet. Small samples fool people often.'] },
    ] } }) },
];

// Called by the overworld: start a surprise when it is due and the moment is calm.
export function surpriseTick(scene) {
  const g = scene.game, st = g.state;
  if (g.top !== scene || scene.player.moving) return;
  const S = surpriseState(st), t = st.playTime || 0;
  const saga = st.story?.saga;
  // a saga in progress: every 2 s, check whether the place and moment fit its next chapter
  const check = saga && t - (S.checkAt || 0) >= 2;
  if (check) S.checkAt = t;
  const sc = (check || t >= S.nextAt) ? storyContext(scene) : null;
  if (check && t - (S.lastShow || 0) >= 75 && chapterReady(saga, sc)) {
    S.lastShow = t;
    const ch = nextChapter(saga, sc);
    g.push(new StageScene(g, { ...ch, ow: scene }));
    return;
  }
  if (t < S.nextAt) return;
  const p = scene.player, world = scene.world;
  const ctx = {
    st, world, town: world.townAtTile(p.x, p.y),
    coastNear: isOcean(world.seed, p.x + 40, p.y) || isOcean(world.seed, p.x - 40, p.y) || isOcean(world.seed, p.x, p.y + 40) || isOcean(world.seed, p.x, p.y - 40),
    mod: (m, secs) => { S.mod = { ...m, until: t + secs }; },
    studied: !!sc.studied.length,
    species: () => sc.studied[0]?.sp || wildSpecies(world.seed, p.x, p.y, new RNG(t | 0).pick(HAB_LIST), world.origin, new RNG((t * 7) | 0)),
  };
  S.nextAt = t + SURPRISE_EVERY - JITTER + Math.random() * 2 * JITTER;
  // no saga yet and something in your notes to build one on: a new saga
  // (sagas and one-off interludes alternate)
  if (!saga && sc.studied.length && (S.lastKind !== 'saga' || Math.random() < 0.3)) {
    const s = startSaga(sc);
    if (s) { S.lastKind = 'saga'; S.lastShow = t; g.push(new StageScene(g, { ...nextChapter(s, sc), ow: scene })); return; }
  }
  if (saga) return; // a saga is running: keep the stage for it
  const pool = STORIES.filter((s) => !S.seen[s.id] && s.when(ctx));
  if (!pool.length) { S.nextAt = t + 60; return; }
  const story = pool[Math.floor(Math.random() * pool.length)];
  S.seen[story.id] = t;
  logEvent(st, `Surprise: ${story.title}`);
  const out = story.run(ctx);
  const res = Array.isArray(out) ? { pages: out } : out;
  S.lastKind = 'interlude';
  S.lastShow = t;
  g.push(new StageScene(g, { ...interlude(story, res, ctx, sc), ow: scene }));
}

// A one-off story, staged: quoted lines are spoken by the story's character,
// the rest is narration; a choice is played out on stage.
const WEATHER = { eclipse: 'night', storm: 'storm' };
const MOODS = { eclipse: 'dark', storm: 'tense', skeptic: 'tense', smuggler: 'tense', too_good: 'tense', fair: 'bright', bloom: 'bright', migration: 'warm', darwin_letter: 'warm' };
function interlude(story, res, ctx, sc) {
  const r = new RNG(story.id.length * 131 + (ctx.st.playTime | 0));
  const npc = story.title.replace(/^(The|A) /, '').replace(/^./, (c) => c.toUpperCase());
  const line = (text) => ({ who: /^["“]/.test(text.trim()) || /^[^.]*: "/.test(text) ? 'npc' : 'narrator', text, emote: /!/.test(text) ? '!' : undefined });
  const script = res.pages.map(line);
  if (WEATHER[story.id] && script[0]) script[0].act = WEATHER[story.id];
  // a story about a creature puts it on screen: lines about "it" are its own
  if (res.species) for (const l of [...script, ...(script.at(-1)?.choice?.options.flatMap((o) => o.then) || [])]) if (/^(It|Something) /.test(l.text || '')) l.who = 'species';
  if (res.choice) script.push({ choice: { q: res.choice.q, options: res.choice.options.map((o) => ({ ...o, then: (o.then || []).map(line) })) } });
  const cast = [{ id: 'player', kind: 'person', name: sc?.name || 'You' }];
  if (res.species) cast.push({ id: 'species', kind: 'species', spId: res.species.id, name: res.species.name });
  if (script.some((l) => l.who === 'npc' || l.choice?.options.some((o) => o.then.some((t) => t.who === 'npc')))) cast.push({ id: 'npc', kind: 'person', pal: randomPal(r), name: npc });
  return { title: story.title, chapter: ctx.town ? `In ${ctx.town.name}` : (sc?.continent?.name ? `Somewhere in ${sc.continent.name}` : 'On the road'), mood: MOODS[story.id] || 'light', habitat: ctx.town ? 'town' : sc?.habitatHere || 'grass', cast, script };
}
