// SURPRISES (v3): about every ten minutes of play something unexpected happens.
// No surprise repeats in one player's life: state.surprises.seen remembers them.
// Design and the full catalogue: docs/sorpresas.md. Many surprises are science
// in disguise: a choice that a good scientist would make (and that counts as
// evidence for the assessment), so the fun keeps the learning on track.
import { ticks, timeOf, localSeason } from '../clock.js';
import { continentAt, isOcean } from './geo.js';
import { randomPal } from './towns.js';
import { adoptPet, petName, petCandidate, friendArrives, FRIEND_HINT } from '../pet.js';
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
  if (!m || (m.clock ? ticks(st) : st.playTime || 0) > m.until) return null;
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
  { id: 'eclipse', title: 'The eclipse', when: (c) => !c.town && timeOf(c.st).phase === 'DAY',
    run: (c) => { c.mod({ rare: 0.6 }, 20); return ['The sky darkens in the middle of the day... an ECLIPSE!', 'For a little while the rarer creatures of this place come out. Are they reacting to the light, or to the time of day?']; } },
  { id: 'migration', title: 'The migration', when: (c) => !c.town && described(c.st) >= 2 && !localSeason(c.st).lean,
    run: (c) => { c.mod({ rate: 2.5 }, 120); return ['The ground trembles: a great seasonal MIGRATION crosses your path!', 'For a few hours, creatures are everywhere. A good moment to sample DNA from many individuals: bigger samples, stronger claims.']; } },
  { id: 'storm', title: 'The storm', when: (c) => !c.town,
    run: (c) => { c.mod({ rate: 0.3, weather: 'rain' }, 90); give(c.st, 'bait', 2); return ['Dark clouds... a STORM! The animals hide.', 'A ranger shares her shelter and two BAITS: "They will come out again when it passes."']; } },
  { id: 'old_naturalist', title: 'The old naturalist', when: (c) => c.st.playTime > 900,
    run: (c) => { give(c.st, 'lens', 1); give(c.st, 'swab', 2); const sp = c.species(); return [`An old naturalist sits by the road. "Fifty years I've studied this land."`, `"Look for ${sp.name} in ${HABITATS[sp.habitat].where}. I never cracked its rule. Maybe you will."`, 'She gives you a LENS and 2 DNA SWABS.']; } },
  { id: 'stray', title: 'The little stray', when: (c) => !c.st.pet && !!petCandidate(c.st),
    run: (c) => { const { sp, from } = petCandidate(c.st); return { species: sp, pages: [friendArrives(sp, from), sp.automaton ? 'It seems to like the way you watch things: quietly, carefully.' : `It sits down and looks at your notebook. It seems to like the way you watch things: quietly, carefully.`],
      choice: { q: `Take the ${sp.name} along?`, options: [
        { text: 'Yes! Be my friend.', then: [`${sp.automaton ? 'It hops out of the screen and onto the path beside you' : 'It hops after you'}, very pleased with itself. You name it ${petName(sp, c.st.seed)}: your new FRIEND will follow you and watch the creatures with you.`, FRIEND_HINT], reward: (st) => adoptPet(st, sp, st.seed) },
        { text: sp.automaton ? 'No: it belongs in the code.' : from === 'farm' ? 'No: walk it back to the farm.' : 'No: it belongs with its family.', then: [sp.automaton ? 'It blinks once and redraws itself back into the numbers.' : from === 'farm' ? 'You walk it home. It looks back at you twice.' : 'It looks at you, then scampers back into the grass. Maybe you will meet again.'] },
      ] } }; } },
  { id: 'kid', title: 'The curious kid', when: (c) => described(c.st) >= 1,
    run: (c) => ({ pages: [`A kid runs up to you. "Why does the ${c.species().name} do what it does?"`], choice: { q: 'What do you answer?', options: [
      { text: '"I watched many of them and tested ideas."', good: true, obs: 'sur_evidence', then: ['"Whoa. So you can KNOW, not just guess?" The kid runs off to watch a beetle.'] },
      { text: '"Because that is how they are."', good: false, obs: 'sur_evidence', then: ['"Oh." The kid looks disappointed. A scientist would say how she knows.'] },
      { text: '"Nobody can ever know."', good: false, obs: 'sur_evidence', then: ['"Really?" The kid frowns. But you DO know some rules: you tested them.'] },
    ] } }) },
  { id: 'journalist', title: 'The journalist', when: (c) => (c.st.papers || 0) >= 1,
    run: (c) => ({ pages: ['A journalist with a notebook: "Tell our readers about your discovery!"'], choice: { q: 'What do you say?', options: [
      { text: '"It follows a rule in every case I tested."', good: true, obs: 'prop_honest', then: ['A fair article appears in the morning paper. Readers trust what you say now, and a farmer writes to offer you forty years of his grandmother\'s field notes.'] },
      { text: '"It will cure every disease!"', good: false, obs: 'prop_honest', then: ['The headline sells papers... until a reader writes in to correct it. Your colleagues wince.'] },
      { text: '"It is complicated. No comment."', good: false, obs: 'prop_honest', then: ['The article ends up being about someone else.'] },
    ] } }) },
  { id: 'skeptic', title: 'The skeptic', when: (c) => (c.st.papers || 0) >= 2,
    run: (c) => ({ pages: ['A man blocks the road. "Your published rule? Nonsense! I don\'t believe it."'], choice: { q: 'How do you answer?', options: [
      { text: 'Show him your notes, case by case.', good: true, obs: 'sur_evidence', then: ['He reads every note... "Hm. I will go and look myself." A good answer: evidence, not anger.'] },
      { text: '"I am the scientist. Trust me."', good: false, obs: 'sur_evidence', then: ['"That is what they all say." He leaves unconvinced. Authority is not evidence.'] },
      { text: 'Walk away.', good: false, obs: 'sur_evidence', then: ['You walk on. Later you wonder whether a good case would have convinced him.'] },
    ] } }) },
  { id: 'too_good', title: 'The perfect result', when: (c) => c.st.playTime > 1500,
    run: (c) => ({ pages: ['A colleague shows you a paper: "In 10 different herds, EXACTLY half had the variant. Every single time!"'], choice: { q: 'What do you think?', options: [
      { text: 'Suspicious: real samples vary.', good: true, obs: 'sur_stat', then: ['Right. Samples of a population vary: exactly 50% ten times in a row is too good to be true. The paper is later retracted.'] },
      { text: 'Great: very consistent data.', good: false, obs: 'sur_stat', then: ['Your colleague tries to repeat it and cannot. The authors retract the paper: the numbers were invented. Real samples never come out that even.'] },
    ] } }) },
  { id: 'spurious', title: 'The rain and the hunger', when: (c) => c.st.playTime > 1200,
    run: (c) => ({ pages: ['A farmer: "When it rains, the creatures eat my crops. My almanac proves it!"', 'You check: rainy weeks are also the spring weeks, when young animals are born and hungry.'], choice: { q: 'Does rain make them eat more?', options: [
      { text: 'Not proven: spring could cause both.', good: true, obs: 'sur_cause', then: ['Exactly: spring is a confounder. To test the rain itself, compare rainy and dry days within the same season.'] },
      { text: 'Yes, the almanac shows it.', good: false, obs: 'sur_cause', then: ['The farmer nods... but the same almanac shows rainy autumns with no hungry creatures at all. Two things happening together do not prove one causes the other.'] },
    ] } }) },
  { id: 'smuggler', title: 'The smuggler', when: (c) => c.st.playTime > 600,
    run: (c) => ({ pages: ['A man in a long coat opens a case of jars. "RARE specimens from far lands. Cheap, for you."'], choice: { q: 'What do you do?', options: [
      { text: 'Ask for DNA and where they came from.', good: true, obs: 'sur_evidence', then: ['He mumbles and hurries off. The jars were painted lizards, taken from a protected park. A ranger thanks you, and the poachers are found before they take more.'] },
      { text: 'Buy one (20 cr).', good: false, obs: 'sur_evidence', then: ['Back at camp the "rare specimen" washes off: paint. Always check where data comes from.'], reward: (st) => cash(st, -Math.min(20, st.money || 0)) },
    ] } }) },
  { id: 'giant', title: 'The giant', when: (c) => sequenced(c.st) >= 1,
    run: (c) => { const sp = c.species(); return { pages: [`You see a ${sp.name} twice the normal size!`], choice: { q: 'Is it a new species?', options: [
      { text: 'Maybe not: check its DNA and behaviour.', good: true, obs: 'sur_stat', then: [`Its DNA matches the other ${sp.name}, and it follows the same rule. Individuals vary; one big one is not a new species.`] },
      { text: 'Yes! Name it right away.', good: false, obs: 'sur_stat', then: ['The station checks its DNA: same species, just a big individual. Better to test before naming.'] },
    ] } }; } },
  { id: 'darwin_letter', title: 'A letter from Darwin', when: (c) => c.st.darwin?.met && c.st.playTime > 2400,
    run: (c) => { cash(c.st, 25); return ['A letter from Charles! "Dear friend, the people at the harbour tell me of the far continents: other families of creatures, other rules, and people with knowledge of their own. When you cross the sea, I shall follow on the next ferry.', 'Enclosed, a little money for your voyage: the FERRY sails from every HARBOUR on the coast. And dive too: the sea hides worlds of its own."']; } },
  { id: 'fisher', title: 'The fisher\'s tale', when: (c) => !c.st.flags?.snorkeled && c.coastNear,
    run: (c) => ['A fisher mends her net. "There are shipwrecks out past the coast, you know. Swim out to the open sea and dive.', 'The old ships carried naturalists. Some of their cargo might still be down there."'] },
  { id: 'fair', title: 'The science fair', when: (c) => c.town && described(c.st) >= 3,
    run: (c) => {
      // no prize for the "most evolved" creature (there is no such thing): the
      // judges want the best family tree, and every branch backed by DNA
      const links = c.st.evo?.links || 0;
      if (!links) return [`${c.town.name} is holding a SCIENCE FAIR! The prize goes to the best family tree of creatures, every branch backed by DNA.`, 'You have no lineage links yet. Sequence a species and its older relative, and enter next time!'];
      // cycle 48: the fund already paid for each link; the fair is about
      // explaining the tree to people, so it gives a ribbon and a small prize
      const prize = 20; cash(c.st, prize);
      return [`${c.town.name} is holding a SCIENCE FAIR! The judges want the best family tree, every branch backed by DNA.`, `You explain your tree, with ${links} lineage link${links === 1 ? '' : 's'}, to a crowd of kids and their grandparents. The fund already paid for the research; the town gives you a blue ribbon and a ${prize} cr prize for explaining it so well.`];
    } },
  { id: 'bloom', title: 'The great bloom', when: (c) => !c.town,
    run: (c) => { pts(c.st, 'Chemistry', 4); return ['Every rare plant around blooms at once! The air smells of honey and pepper.', 'You note which plants bloomed together: +4 Chemistry. Do they share a trigger?']; } },
  { id: 'replication', title: 'The failed replication', when: (c) => (c.st.papers || 0) >= 3,
    run: (c) => ({ pages: ['News: another lab could NOT replicate a famous result. The original study used 2 individuals.'], choice: { q: 'What is the most likely reason?', options: [
      { text: 'The sample was too small.', good: true, obs: 'sur_stat', then: ['Probably. With 2 individuals, chance alone can fool you. That is why the station asks for more.'] },
      { text: 'The second lab must be wrong.', good: false, obs: 'sur_stat', then: ['Maybe, but the bigger study is usually the better bet. Small samples fool people often.'] },
    ] } }) },
  // ---------------------------------------------------------- research ethics
  // v4 (cycle 26): dilemmas across the fields, for the ETH construct. The best
  // answer is the one with the best REASONS (weighing harms, alternatives and
  // the people affected; Saunders & Rennie 2013), and the feedback says why.
  // The 3Rs (Russell & Burch 1959) frame the care of creatures.
  { id: 'eth_outlier', title: 'The note that does not fit', when: (c) => described(c.st) >= 1,
    run: (c) => ({ pages: [`Your assistant points at your notebook: "Your rule for the ${c.species().name} fits 11 notes... but this 12th one breaks it. Shall I just leave it out of the paper?"`], choice: { q: 'What do you do?', options: [
      { text: 'Leave it out: it is probably a mistake.', good: false, obs: 'eth_integrity', then: ['If it was a real case, your paper is now false, and nobody can find out why. Data you dislike are still data.'] },
      { text: 'Keep it, report it, and test that case again.', good: true, obs: 'eth_integrity', then: ['Good. If the case repeats, your rule is wrong and you just saved the field from an error. If not, you report it as an odd case. Honest either way.'] },
      { text: 'Change it so it fits: nobody will check.', good: false, obs: 'eth_integrity', then: ['That is fabrication: the worst sin in science. Other researchers would build on a lie.'] },
    ] } }) },
  { id: 'eth_credit', title: 'Whose data?', when: (c) => (c.st.papers || 0) >= 1,
    run: (c) => ({ pages: ['A student from the field station hands you a notebook: "I counted creatures around the station for my class project. Maybe it helps your next paper?" The counts are exactly what you needed.'], choice: { q: 'How do you use the counts?', options: [
      { text: 'Use them, name the student, and say where the data came from.', good: true, obs: 'eth_credit', then: ['The student beams when the paper comes out with her name on it. Credit is how science says thank you, and how readers know whom to ask.'] },
      { text: 'Use them as if you had counted them yourself.', good: false, obs: 'eth_credit', then: ['That is plagiarism. And if her counts had a problem, nobody would know where to look.'] },
      { text: 'Do not use them: only your own data count.', good: false, obs: 'eth_credit', then: ['Shared data are a gift to science. Use them, with credit, and check them like any data.'] },
    ] } }) },
  { id: 'eth_capture', title: 'The stress study', when: (c) => described(c.st) >= 2,
    run: (c) => ({ pages: [`A colleague plans a study: "Let's catch 40 ${c.species().name}s and keep them in cages for a month, to see how stress changes their behaviour."`], choice: { q: 'What do you suggest?', options: [
      { text: '"More animals always means better science. Catch 40."', good: false, obs: 'eth_care', then: ['A sample should be as big as the question NEEDS, not bigger. Every extra animal in a cage pays the price.'] },
      { text: '"Use the field notes we have, swab a few in the wild, and only cage the fewest you need, briefly."', good: true, obs: 'eth_care', then: ['That is the 3Rs: REPLACE (old data), REDUCE (fewer animals), REFINE (less stress). Good science and less harm.'] },
      { text: '"Never study animals at all."', good: false, obs: 'eth_care', then: ['Studying creatures can protect them too: think of disease, habitats, food. The question is HOW to study them with the least harm.'] },
    ] } }) },
  { id: 'eth_waste', title: 'The leftover brew', when: (c) => (c.st.notes?.Chemistry || 0) >= 1 || c.st.playTime > 1200,
    run: (c) => ({ pages: ['After a day of brewing experiments you have a flask of strong acid left over. A stream runs right past your camp.'], choice: { q: 'What do you do with it?', options: [
      { text: 'Pour it in the stream: the water will dilute it.', good: false, obs: 'eth_safety', then: ['Downstream, the creatures you study drink that water. "Diluted" is not the same as "harmless".'] },
      { text: 'Keep it in your bag, unlabelled, for later.', good: false, obs: 'eth_safety', then: ['An unlabelled acid is a trap for the next person who opens your bag.'] },
      { text: 'Neutralise it with chalk, check it, and dispose of it at the station.', good: true, obs: 'eth_safety', then: ['Safe for people and for the stream. Planning for waste is part of every experiment.'] },
    ] } }) },
  { id: 'eth_dualuse', title: 'The secret buyer', when: (c) => (c.st.papers || 0) >= 2,
    run: (c) => ({ pages: ['A stranger in a long coat: "Your glowing creatures... their light could power a town. Or blind an army. I will pay 300 cr for your notes, if you never publish them."'], choice: { q: 'What do you answer?', options: [
      { text: 'Take the money: what he does with it is not your business.', good: false, obs: 'eth_society', then: ['Scientists share responsibility for foreseeable uses of their work. You never learn what the notes were used for.'] },
      { text: 'Refuse, publish openly, and raise the risks with the town council.', good: true, obs: 'eth_society', then: ['Open science lets everyone check the work and its uses; the council can make rules for the dangerous ones.'] },
      { text: 'Burn your notes so nobody ever uses them.', good: false, obs: 'eth_society', then: ['The danger stays in the world, and so does the good the light could do. Someone else will find it, maybe without thinking of the risks.'] },
    ] } }) },
  { id: 'eth_sacred', title: 'The sacred grove', when: (c) => described(c.st) >= 2,
    run: (c) => ({ pages: [`In a village the ${c.species().name} is sacred. The elders do not want strangers to take samples. You need DNA from this population.`], choice: { q: 'What do you do?', options: [
      { text: 'Swab a few at night: science is more important.', good: false, obs: 'eth_society', then: ['Research that breaks trust costs everyone after you. And the elders\' knowledge of the grove is lost to you.'] },
      { text: 'Meet the elders, explain the study, listen, and accept their answer.', good: true, obs: 'eth_society', then: ['They tell you stories of the creature that no notebook holds, and allow two swabs from shed feathers. Consent and respect, and better science.'], reward: (st) => { give(st, 'swab', 1); } },
      { text: 'Leave without saying anything.', good: false, obs: 'eth_society', then: ['No harm done, but no conversation either. Asking respectfully often opens doors.'] },
    ] } }) },
  { id: 'eth_fishing', title: 'Twenty ways to look', when: (c) => (c.st.papers || 0) >= 1 && c.st.playTime > 900,
    run: (c) => ({ pages: ['A colleague grins: "My data showed nothing. So I tried 20 different ways of splitting it, and one split shows an effect! Paper time?"'], choice: { q: 'What do you tell her?', options: [
      { text: '"Great: publish the split that worked."', good: false, obs: 'eth_integrity', then: ['With 20 tries, chance alone will hand you one "effect". Publishing only that one misleads every reader.'] },
      { text: '"Report all 20 tries, or test that split again on NEW data."', good: true, obs: 'eth_integrity', then: ['Right. Honest reporting includes how many things you tried. A real effect will show up again in new data.'] },
    ] } }) },
  { id: 'eth_release', title: 'Far from home', when: (c) => c.st.playTime > 1500,
    run: (c) => ({ pages: [`A trader offers to carry some ${c.species().name}s to the next continent: "Set them free there! More creatures for everyone to study."`], choice: { q: 'Is that a good idea?', options: [
      { text: 'No: a species moved to a new place can harm the creatures living there.', good: true, obs: 'eth_safety', then: ['Exactly. Released species can spread disease or outcompete locals. Study them where they live.'] },
      { text: 'Yes: more creatures is always good.', good: false, obs: 'eth_safety', then: ['Many islands lost their own species to newcomers. A release is an experiment that cannot be undone.'] },
    ] } }) },
];

// v4 (cycle 28): after every ethics dilemma, one open question to think about
// or to discuss in class (Saunders & Rennie 2013: ethical inquiry is a
// conversation among several perspectives). Never scored; the log keeps it so a
// teacher can pick it up.
const REFLECT = {
  eth_outlier: 'Who would be hurt if a "cleaned" result were wrong: other scientists, farmers, the creatures?',
  eth_credit: 'How would you feel if your own summer of counting appeared under someone else\'s name?',
  eth_capture: 'How would you decide how much harm a question is worth? Who should help decide?',
  eth_waste: 'Who lives downstream of your experiments, even in your own town?',
  eth_dualuse: 'Should scientists stop research that could be misused, or keep going and help make rules? Why?',
  eth_sacred: 'Can two views of the same creature, sacred and scientific, both be respected? How?',
  eth_fishing: 'Why might someone be tempted to report only the analysis that "worked"? What would stop you?',
  eth_release: 'Can you think of a real species that was moved to a new place? What happened?',
};
for (const s of STORIES) {
  const q = REFLECT[s.id];
  if (!q) continue;
  const run = s.run;
  s.run = (c) => {
    const out = run(c);
    out.choice?.options.forEach((o) => { o.then = [...o.then, `THINK ABOUT IT: ${q}`]; });
    logEvent(c.st, `Reflection question: ${q}`);
    return out;
  };
}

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
    mod: (m, n) => { S.mod = { ...m, until: ticks(st) + n, clock: true }; },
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
const MOODS = { eth_dualuse: 'tense', eth_fishing: 'tense', eclipse: 'dark', storm: 'tense', skeptic: 'tense', smuggler: 'tense', too_good: 'tense', fair: 'bright', bloom: 'bright', migration: 'warm', darwin_letter: 'warm' };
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
