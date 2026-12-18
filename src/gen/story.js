// STORIES (v3): short sagas built on the hero's journey, about the species
// YOU are studying, in the places YOU are, aimed at the skill you need most.
//
// A saga has six chapters, played some minutes apart:
//   I CALL       someone brings news about a species in your notes
//   II MENTOR    a naturalist with a quirk helps, with advice for your weakest skill
//   III THRESHOLD you go out to that species' habitat (the chapter waits for you there)
//   IV TRIAL     two ideas both fit YOUR notes: pick the test that settles it
//                (the result is a real observation added to your notes)
//   V ORDEAL     things go wrong: a rival, a storm, a confounder... a scientist's choice
//   VI RETURN    in town: celebration, reward, and the story's loose ends tied up
//
// COHERENCE FILTER (validate): before each chapter is played it is checked:
//  - every person or thing a chapter mentions was introduced before
//    (or the chapter introduces it), so nobody appears out of nowhere;
//  - the target species still makes sense (if you solved it meanwhile, the
//    story notices and says so, or moves to the next mystery in your notes);
//  - places exist and are reachable from where you are;
//  - names never clash with you, Darwin or each other;
//  - the mood follows the hero's-journey curve (light, warm, tense, tense,
//    dark, bright), which also sets the stage lighting;
//  - variants already used in an earlier saga are avoided.
import { RNG, hash32 } from '../rng.js';
import { behaviourFor, buildCandidates, ruleOf } from '../behaviours.js';
import { speciesById, HABITATS } from '../species.js';
import { continentAt } from './geo.js';
import { nearestTown } from './wanderers.js';
import { randomPal } from './towns.js';
import { evidence, logEvent, summary, CONSTRUCTS } from '../ecd/model.js';
import { playerName } from '../avatar.js';
import { adoptPet, petName, petCandidate, FRIEND_HINT } from '../pet.js';
import { T } from '../tiles.js';
import { ticks, advance, DAY } from '../clock.js';
import { pronounOf, withPronoun, v } from './pronouns.js';

// the same table as the overworld's HAB_TILE (copied: importing it would be circular)
const TILE_HAB = { [T.TALL]: 'grass', [T.FERN]: 'forest', [T.SCRUB]: 'desert', [T.WATER]: 'water',
  [T.SNOWBUSH]: 'snow', [T.REEDS]: 'swamp', [T.JUNGLE]: 'jungle', [T.DRYGRASS]: 'grass', [T.KELP]: 'reef' };

export const STAGES = ['CALL', 'MENTOR', 'THRESHOLD', 'TRIAL', 'ORDEAL', 'RETURN'];
export const CHAPTER = ['I. The Call', 'II. The Mentor', 'III. The Threshold', 'IV. The Trial', 'V. The Ordeal', 'VI. The Return'];
export const MOOD = ['light', 'warm', 'tense', 'tense', 'dark', 'bright'];

// ---------------------------------------------------------------- context
export function storyContext(scene) {
  const st = scene.game.state, p = scene.player, world = scene.world;
  const town = world.townAtTile(p.x, p.y);
  const near = nearestTown(world, p.x, p.y);
  const cont = continentAt(world.seed, p.x, p.y);
  const tile = world.tile(p.x, p.y);
  const studied = [], solved = [];
  for (const [id, e] of Object.entries(st.journal || {})) {
    if (!e.beh) continue;
    const sp = speciesById(st.seed, id);
    if (sp.kind === 'plant') continue;
    for (const [key, rec] of Object.entries(e.beh)) {
      if (rec.status === 'done') solved.push({ sp, key });
      else if (rec.obs?.length) studied.push({ sp, key, rec, n: rec.obs.length });
    }
  }
  studied.sort((a, b) => b.n - a.n);
  // the skill with the least evidence or the lowest estimate (game sense aside)
  const skills = CONSTRUCTS.filter((c) => c.id !== 'GAME').map((c) => ({ c, s: summary(st, c.id) }));
  skills.sort((a, b) => (a.s.n < 3) - (b.s.n < 3) || a.s.level - b.s.level || a.s.n - b.s.n);
  return {
    st, world, x: p.x, y: p.y, town, near, continent: cont, tile, habitatHere: TILE_HAB[tile] || null,
    studied, solved, weakest: skills[0]?.c || CONSTRUCTS[0],
    name: playerName(st), papers: st.papers || 0, t: st.playTime || 0,
  };
}

// ---------------------------------------------------------------- cast
const FIRST = ['Ada', 'Imre', 'Nell', 'Oskar', 'Tove', 'Rafi', 'Mina', 'Bram', 'Lio', 'Suki', 'Teodor', 'Wren', 'Pia', 'Ezra', 'Yara', 'Cato', 'Ines', 'Hugo'];
const LAST = ['Quill', 'Fenwick', 'Moss', 'Arden', 'Pike', 'Lark', 'Thorn', 'Vale', 'Reed', 'Ashby', 'Marsh', 'Hollow'];
// The mentor's quirk, written for any pronoun (p from gen/pronouns.js).
const QUIRKS = [
  { intro: (p) => `A beetle peeks out of ${p.pos} hat. "That is Gerald. Gerald has opinions."`, back: () => 'Gerald the beetle waves a leg at you. Gerald approves.' },
  { intro: (p) => `"Did you know? Have you noticed? Isn't it marvellous?" ${p.Sub} ${v(p, 'talks', 'talk')} in questions when ${p.sub} ${v(p, 'is', 'are')} excited.`, back: () => '"Did we do it? Did we really? Isn\'t it marvellous?"' },
  { intro: (p) => `${p.Sub} ${v(p, 'collects', 'collect')} a spoon from every town. "Science AND cutlery. A full life."`, back: (p) => `${p.Sub} ${v(p, 'has', 'have')} bought a commemorative spoon. Of course ${p.sub} ${v(p, 'has', 'have')}.` },
  { intro: (p) => `${p.Sub} ${v(p, 'calls', 'call')} ${p.pos} compass "Captain" and ${v(p, 'asks', 'ask')} it for advice. It always points north.`, back: () => '"Captain says this was a fine voyage." Captain still points north.' },
  { intro: (p) => `${p.Sub} ${v(p, 'hums', 'hum')} sea shanties while ${p.sub} ${v(p, 'thinks', 'think')}. Loudly.`, back: (p) => `${p.Sub} ${v(p, 'hums', 'hum')} a brand-new shanty. It is about you. It rhymes "hypothesis" with "lots of this".` },
  { intro: (p) => `${p.Sub} ${v(p, 'is', 'are')} terrified of moths. ${p.Sub} ${v(p, 'studies', 'study')} moths anyway. "Courage is data."`, back: (p) => `A moth lands on ${p.pos} sleeve. ${p.Sub} ${v(p, 'does', 'do')} not scream. Growth!` },
];
const P = (person) => pronounOf(person?.name || '');
// sagas saved before v4 kept the quirk's text itself
const quirkOf = (s) => (typeof s.quirk === 'number' ? QUIRKS[s.quirk] || QUIRKS[0] : { intro: () => s.quirk?.intro || '', back: () => s.quirk?.back || '' });
function person(r, used, role) {
  for (let k = 0; k < 40; k++) {
    const name = `${r.pick(FIRST)} ${r.pick(LAST)}`;
    const first = name.split(' ')[0];
    if (used.has(first)) continue;
    used.add(first);
    return { name, first, pal: { ...randomPal(r), ...(role === 'mentor' ? { coat: '#c8c8c0' } : role === 'rival' ? { coat: '#5a3a3a' } : {}) } };
  }
  return { name: 'Sam Moss', first: 'Sam', pal: randomPal(r) };
}

// ---------------------------------------------------------------- templates
// Each template is the spine of a saga: what is at stake, how it starts and ends.
const TEMPLATES = {
  lost_notes: {
    title: () => 'The Lost Field Notes',
    cast: ['mentor', 'lost', 'messenger'],
    introduces: ['messenger', 'mentor', 'lost'], // all named in the message
    call: (s, c) => [
      { who: 'messenger', act: 'enter', text: `A message for ${c.name}! From ${withPronoun(s.cast.mentor.name)}, the naturalist.` },
      { who: 'messenger', text: `${P(s.cast.mentor).Pos} old partner, ${withPronoun(s.cast.lost.name)}, went to study the ${s.spName} in ${s.where}... and never came back.` },
      { who: 'messenger', emote: '!', text: `${s.cast.lost.first} was close to cracking its ${s.behLabel.toLowerCase()}. ${s.cast.mentor.first} says you are the one to finish it.` },
    ],
    ret: (s, c) => [
      { who: 'narrator', text: `People from ${s.townName} have been searching ${s.where} with lanterns since the message came. Your notes on where the ${s.spName} lives tell them where to look.` },
      { who: 'lost', act: 'enter', emote: '!', text: `"${c.name}? The searchers said you knew where the ${s.spName} goes. I followed one too far, lost the path and sprained my ankle. I lived on berries and kept writing."` },
      { who: 'lost', text: `"Here: my field notes. One idea I DID rule out: ${s.hint ? `it is NOT '${s.hint}'` : 'nothing new, sadly'}."` },
    ],
  },
  rival_race: {
    title: (s) => `The Race for the ${s.spName}`,
    cast: ['mentor', 'rival'],
    introduces: ['rival'],
    call: (s, c) => [
      { who: 'rival', act: 'enter', text: `"So YOU are ${c.name}. I am ${s.cast.rival.name}, ${P(s.cast.rival).tag}, and I will crack the ${s.spName} before you do."` },
      { who: 'rival', emote: '♪', text: `"Its ${s.behLabel.toLowerCase()} will be MY paper. The station will name a lecture hall after me."` },
      { who: 'player', emote: '?', text: 'A race? Science is not a race... is it?' },
    ],
    ret: (s, c) => [
      { who: 'rival', act: 'enter', text: `"${c.name}." ${s.cast.rival.first} looks at your notes for a long time. "...They are better than mine."` },
      { who: 'rival', emote: '♥', text: '"Shall we publish TOGETHER next time? Two notebooks see more than one."' },
    ],
  },
  festival: {
    title: (s) => `The ${s.townName} Festival`,
    cast: ['mentor', 'mayor'],
    introduces: ['mayor'],
    call: (s, c) => [
      { who: 'mayor', act: 'enter', text: `"Ah, the famous ${c.name}! I am ${s.cast.mayor.name}, ${P(s.cast.mayor).tag}, mayor of ${s.townName}."` },
      { who: 'mayor', text: `"Our festival play is about the ${s.spName}. But nobody knows how its ${s.behLabel.toLowerCase()} works! The actors are improvising. Badly."` },
      { who: 'mayor', emote: '!', text: '"Find out the truth and the town will put it on stage. Real science, real theatre!"' },
    ],
    ret: (s, c) => [
      { who: 'mayor', act: 'enter', emote: '♪', text: `"The play is ready! Act three: ${c.name} designs the perfect test!"` },
      { who: 'crowd', emote: '♥', text: 'The crowd cheers. Someone in a cardboard costume plays the ' + s.spName + '. It is surprisingly accurate.' },
    ],
  },
};

// ---------------------------------------------------------------- chapter variants
// needs(c, s): the context allows it. uses: cast or facts it mentions.
// introduces: what it brings in. Every variant of a stage shares the stage's mood.
const GIFT = { HYP: 'lens', EVI: 'lens', REV: 'lens', EXP: 'bait', SAMP: 'swab', STAT: 'swab', EVO: 'swab', GAME: 'bait' };
const ITEM_NAME = { lens: 'a LENS', bait: '2 BAITS', swab: '2 DNA SWABS' };
const ADVICE = {
  HYP: 'Collect a few cases before you propose, and make sure your idea fits EVERY one.',
  EXP: 'Change one thing at a time, and test where rival ideas disagree.',
  EVI: 'Test your idea where it could FAIL. Only a risky test is real evidence.',
  SAMP: 'One individual can fool you. Watch several, in different encounters.',
  REV: 'When a case breaks your idea, that case is a gift: use it to find a better one.',
  STAT: 'When a few cases disagree, ask which idea fits MOST of them, and check DNA.',
  EVO: 'Relatives share DNA. Sequence a species with its cousins and its lineage appears.',
};

const VARIANTS = {
  MENTOR: [
    { id: 'roadside', uses: ['mentor'], introduces: ['mentor'], needs: () => true,
      lines: (s, c) => [
        { who: 'mentor', act: 'enter', text: `"${c.name}! I am ${s.cast.mentor.name}, ${P(s.cast.mentor).tag}." ${quirkOf(s).intro(P(s.cast.mentor))}` },
        { who: 'mentor', text: `"I have read your notes on the ${s.spName}. A word of advice: ${ADVICE[c.weakest.id] || ADVICE.HYP}"` },
        { who: 'mentor', emote: '!', text: `"And take this. You will need it." ${P(s.cast.mentor).Sub} ${v(P(s.cast.mentor), 'hands', 'hand')} you ${ITEM_NAME[GIFT[c.weakest.id] || 'lens']}.` },
      ],
      effect: (s, c) => { const it = GIFT[c.weakest.id] || 'lens'; c.st.bag[it] = (c.st.bag[it] || 0) + (it === 'lens' ? 1 : 2); } },
  ],
  THRESHOLD: [
    { id: 'fog', uses: ['mentor'], needs: (c) => !c.town,
      lines: (s) => [
        { who: 'narrator', act: 'fog', text: `A thick fog rolls into ${s.where}. Somewhere in it, a ${s.spName} calls.` },
        { who: 'player', emote: '?', text: 'Every step could be the wrong one...' },
        { who: 'mentor', act: 'enter', text: `"Steady! Fog is like ignorance: you walk through it one careful step at a time."` },
      ] },
    { id: 'river', uses: [], needs: (c) => !c.town,
      lines: (s) => [
        { who: 'narrator', text: `A swollen river cuts across ${s.where}. The ${s.spName} is on the other side.` },
        { who: 'player', emote: '!', text: 'There! Stepping stones. Slippery ones.' },
        { who: 'narrator', text: 'You cross, one stone at a time. Your boots are wet. Your notebook is not. Priorities.' },
      ] },
    { id: 'night', uses: [], needs: () => true,
      lines: (s, c) => [
        { who: 'narrator', act: 'night', text: `Night falls over ${s.where}. A thousand small eyes shine in the dark.` },
        { who: 'player', emote: '?', text: `Which of them belong to a ${s.spName}?` },
        { who: 'narrator', text: 'You wait until dawn. Patience is also a scientific instrument.', effect: () => { if (c?.st) { const t = ticks(c.st); advance(c.st, (Math.floor(t / DAY) + 1) * DAY - t); } } },
      ] },
  ],
  ORDEAL: [
    { id: 'rival_claim', uses: ['rival'], introduces: ['rival'], needs: (c, s) => !!s.wrongClaim,
      lines: (s) => [
        ...(s.introduced.includes('rival') ? [] : [{ who: 'rival', act: 'enter', text: `A stranger in a dark coat blocks the path. "${s.cast.rival.name}, ${P(s.cast.rival).tag}. Remember the name."` }]),
        { who: 'rival', act: 'enter', emote: '♪', text: `"Too late! I have sent my paper: '${s.wrongClaim.text}'. I watched one ${s.spName}. ONE is enough."` },
      ],
      choice: (s) => ({ q: `What do you answer ${s.cast.rival.first}?`, options: [
        { text: `"My note says ${s.wrongClaim.note}. Your idea fails there."`, good: true, obs: 'sur_evidence',
          then: [{ who: 'rival', emote: '!', text: '"...Oh. One counterexample, and my idea is gone."' },
            { who: 'narrator', text: `That evening ${s.cast.rival.first} sends a RETRACTION to the journal: "My claim was wrong, and here is the case that shows it." Retracting takes courage. Science corrects itself.` }] },
        { text: '"Then I must publish mine first! Quick!"', good: false, obs: 'sur_evidence',
          then: [{ who: 'narrator', text: 'A race of two rushed papers. The reviewers sigh. Your own notes already held the answer.' }] },
        { text: '"Fine. You win."', good: false, obs: 'sur_evidence',
          then: [{ who: 'narrator', text: 'You walk away... but your notes contradicted ${P(s.cast.rival).pos} claim all along. Evidence beats confidence.' }] },
      ] }) },
    { id: 'storm_pages', uses: [], needs: (c) => !c.town,
      lines: (s) => [
        { who: 'narrator', act: 'storm', text: 'Lightning! A gust tears your notebook open and the pages fly into the rain.' },
        { who: 'player', emote: '!', text: `My notes on the ${s.spName}!` },
        { who: 'narrator', text: 'You catch some pages. Others are smudged beyond reading.' },
      ],
      choice: () => ({ q: 'How do you rebuild your notes?', options: [
        { text: 'Keep only what is readable; mark the rest "to check again".', good: true, obs: 'sur_evidence',
          then: [{ who: 'player', emote: '♪', text: 'Fewer notes, but every one of them true. You can always observe again.' }] },
        { text: 'Fill the gaps from memory. You remember it well enough.', good: false, obs: 'sur_evidence',
          then: [{ who: 'narrator', text: 'Memory fills gaps with what we expect to see. A note you did not observe is not data.' }] },
      ] }) },
    { id: 'bell', uses: ['mentor'], needs: () => true,
      lines: (s) => [
        { who: 'narrator', text: `A villager runs up: "The ${s.spName} only comes out when the temple bell rings! The bell CALLS them!"` },
        { who: 'mentor', act: 'enter', emote: '?', text: '"The bell rings at noon... and at noon the ground is warmest. Hmm."' },
      ],
      choice: () => ({ q: 'Does the bell call them?', options: [
        { text: 'Not proven: noon warmth could explain both. Ring it at dawn and see.', good: true, obs: 'sur_cause',
          then: [{ who: 'narrator', text: 'They ring it at dawn. Nothing comes. At noon, without the bell, they come anyway. It was the warmth!' }] },
        { text: 'Yes: they come every time it rings.', good: false, obs: 'sur_cause',
          then: [{ who: 'mentor', text: '"Things that happen together are not always cause and effect. We could have tested it."' }] },
      ] }) },
  ],
};

// ---------------------------------------------------------------- the filter
export function validate(s, stage, variant, c) {
  const problems = [];
  const known = new Set(s.introduced);
  for (const u of variant?.uses || []) if (!known.has(u) && !(variant.introduces || []).includes(u)) problems.push(`${u} not introduced`);
  if (variant && !variant.needs(c, s)) problems.push('context does not fit');
  if (s.usedVariants?.includes(variant?.id) && stage !== 'MENTOR') problems.push('already used');
  if (stage === 'TRIAL' && !c.st.journal[s.spId]) problems.push('target unknown');
  const names = Object.values(s.cast).map((p) => p.first);
  if (new Set(names).size !== names.length || names.includes(c.name.split(' ')[0]) || names.includes('Darwin')) problems.push('name clash');
  return problems;
}

// ---------------------------------------------------------------- starting a saga
export function startSaga(c) {
  const st = c.st;
  const S = (st.story ||= { saga: null, done: 0, usedTpl: [], usedVariants: [] });
  if (!c.studied.length) return null;
  const pick = c.studied[0];
  const r = new RNG(hash32(st.seed, Math.floor(c.t), S.done, 1313));
  const tpls = Object.keys(TEMPLATES).filter((k) => !S.usedTpl.slice(-2).includes(k) && (k !== 'festival' || c.near));
  const tpl = r.pick(tpls.length ? tpls : Object.keys(TEMPLATES));
  const used = new Set(['Darwin', c.name.split(' ')[0]]);
  const cast = {};
  for (const role of TEMPLATES[tpl].cast) cast[role] = role === 'messenger' ? { name: 'The messenger', first: 'Messenger', pal: randomPal(r) } : person(r, used, role);
  const B = behaviourFor(pick.sp, pick.key);
  const s = {
    tpl, stage: 0, spId: pick.sp.id, key: pick.key, spName: pick.sp.name, behLabel: B.label(pick.sp),
    where: (HABITATS[pick.sp.habitat] ? `the ${HABITATS[pick.sp.habitat].name}` : 'the wild'), habitat: pick.sp.habitat,
    townName: c.near?.town.name || c.town?.name || 'the town', cast, introduced: [], usedVariants: S.usedVariants.slice(),
    quirk: r.int(0, QUIRKS.length - 1), lastAt: c.t, setAt: { x: c.x, y: c.y }, seed: r.int(1, 1e9),
  };
  if (!cast.rival) cast.rival = person(r, used, 'rival'); // may appear in the ordeal
  s.introduced.push(...TEMPLATES[tpl].introduces);
  S.saga = s;
  S.usedTpl.push(tpl);
  logEvent(st, `Story begins: ${TEMPLATES[tpl].title(s)}`);
  return s;
}

// Is the next chapter ready to play here and now?
export function chapterReady(s, c) {
  if (c.t - s.lastAt < 75) return false;
  const stage = STAGES[s.stage];
  if (stage === 'THRESHOLD') {
    const far = Math.hypot(c.x - s.setAt.x, c.y - s.setAt.y) >= 12;
    const inHabitat = c.habitatHere === s.habitat || (s.habitat === 'reef' && c.habitatHere === 'water');
    return (far && inHabitat) || c.t - s.lastAt > 600; // after 10 minutes the story finds you anyway
  }
  if (stage === 'RETURN') return !!c.town || c.t - s.lastAt > 900;
  if (stage === 'MENTOR') return !c.town || c.t - s.lastAt > 600; // on the road, or it finds you
  return true;
}

// Builds the next chapter as a stage script. Returns { title, chapter, mood, cast, script, done }.
export function nextChapter(s, c) {
  const st = c.st, stage = STAGES[s.stage];
  const r = new RNG(hash32(s.seed, s.stage, 77));
  const T = TEMPLATES[s.tpl];
  const sp = speciesById(st.seed, s.spId);
  const B = behaviourFor(sp, s.key);
  const rec = st.journal[s.spId]?.beh?.[s.key];
  let script = [], variant = null;
  // the target may have been solved meanwhile: the story notices
  if (rec?.status === 'done' && (stage === 'TRIAL' || stage === 'THRESHOLD')) {
    script.push({ who: 'player', emote: '♪', text: `Wait... I already cracked the ${s.spName}'s ${s.behLabel.toLowerCase()}! The story got ahead of itself.` });
    const other = c.studied.find((x) => x.sp.id !== s.spId);
    if (other) {
      Object.assign(s, { spId: other.sp.id, key: other.key, spName: other.sp.name, behLabel: behaviourFor(other.sp, other.key).label(other.sp), habitat: other.sp.habitat, where: (HABITATS[other.sp.habitat] ? `the ${HABITATS[other.sp.habitat].name}` : 'the wild') });
      script.push({ who: 'narrator', text: `But there is still a mystery in your notes: the ${s.spName}. The journey goes on!` });
    } else { s.stage = 5; return nextChapter(s, c); }
  }
  if (stage === 'CALL') script.push(...T.call(s, c));
  else if (stage === 'TRIAL') {
    const trial = buildTrial(s, c, r);
    if (!trial) { s.stage++; return nextChapter(s, c); }
    script.push(...trial);
  } else if (stage === 'RETURN') {
    s.hint = hintFor(s, c, r);
    script.push(...T.ret(s, c));
    if (s.cast.mentor && s.introduced.includes('mentor')) script.push({ who: 'mentor', act: 'enter', emote: '♥', text: quirkOf(s).back(P(s.cast.mentor)) });
    const prize = 30 + 10 * (sp.tier || 0);
    const cand = !st.pet && r.next() < 0.6 && petCandidate(st);
    if (cand) {
      const psp = cand.sp, nm = petName(psp, s.seed);
      script.push(
        { who: 'narrator', emote: '?', text: psp.automaton
          ? `Back in town, your field computer flickers: a ${psp.name} pattern has been redrawing itself in a corner of the screen the whole way.`
          : cand.from === 'farm'
          ? `Back in town, a familiar face: one of the ${psp.name}s from your farm escaped to welcome you home.`
          : `On the way back, a ${psp.name} (you met its kind before) trotted after you the whole way.` },
        { choice: { q: `Take the ${psp.name} along on your travels?`, options: [
          { text: 'Yes! Be my friend.', then: [{ who: 'player', emote: '♥', text: `You name it ${nm}! Your new FRIEND will follow you and watch the creatures with you.`, effect: () => adoptPet(st, psp, s.seed) }, { who: 'narrator', text: FRIEND_HINT }] },
          { text: cand.from === 'farm' ? 'No: back to the farm with you.' : 'No: it belongs in the wild.', then: [{ who: 'narrator', text: 'It looks at you for a long moment, then trots off. Maybe another time.' }] },
        ] } },
      );
    }
    script.push({ who: 'narrator', text: `THE END. You earn ${prize} cr and the respect of ${s.townName}.`, effect: () => { st.money = (st.money || 0) + prize; st.notes[sp.disc] = (st.notes[sp.disc] || 0) + 5; } });
  } else {
    // pick a variant the filter accepts (MENTOR, THRESHOLD, ORDEAL)
    if (stage === 'ORDEAL') s.wrongClaim = wrongClaim(s, c, r);
    const pool = (VARIANTS[stage] || []).slice();
    for (let i = pool.length - 1; i > 0; i--) { const j = r.int(0, i); [pool[i], pool[j]] = [pool[j], pool[i]]; }
    const ok = pool.filter((v) => !validate(s, stage, v, c).length);
    variant = ok[0] || pool.find((v) => v.needs(c, s) && !(v.uses || []).some((u) => !s.introduced.includes(u))) || null;
    if (!variant) { s.stage++; return nextChapter(s, c); }
    script.push(...variant.lines(s, c));
    for (const u of [...(variant.uses || []), ...(variant.introduces || [])]) if (!s.introduced.includes(u)) s.introduced.push(u);
    variant.effect?.(s, c);
    if (variant.choice) script.push({ choice: variant.choice(s, c) });
    s.usedVariants.push(variant.id);
    st.story.usedVariants.push(variant.id);
  }
  const chapter = { title: T.title(s), chapter: CHAPTER[s.stage], mood: MOOD[s.stage], cast: castFor(s, c, script), script, habitat: stage === 'RETURN' ? 'town' : (c.town ? 'town' : c.habitatHere || s.habitat) };
  s.stage++;
  s.lastAt = c.t;
  s.setAt = { x: c.x, y: c.y };
  if (s.stage >= STAGES.length) { st.story.saga = null; st.story.done++; logEvent(st, `Story ends: ${T.title(s)}`); }
  return chapter;
}

function castFor(s, c, script) {
  const who = new Set(script.flatMap((l) => (l.choice ? l.choice.options.flatMap((o) => o.then.map((t) => t.who)) : [l.who])));
  const cast = [{ id: 'player', kind: 'person', pal: null, name: c.name }];
  for (const role of ['mentor', 'rival', 'lost', 'mayor', 'messenger']) if (who.has(role) && s.cast[role]) cast.push({ id: role, kind: 'person', pal: s.cast[role].pal, name: role === 'messenger' ? s.cast[role].name : withPronoun(s.cast[role].name) });
  if (who.has('crowd')) cast.push({ id: 'crowd', kind: 'crowd', name: 'The crowd' });
  cast.push({ id: 'species', kind: 'species', spId: s.spId, name: s.spName });
  return cast;
}

// TRIAL: two ideas that both fit the player's own notes; the test that tells them apart.
function buildTrial(s, c, r) {
  const st = c.st, sp = speciesById(st.seed, s.spId), B = behaviourFor(sp, s.key);
  const rec = st.journal[s.spId]?.beh?.[s.key];
  const truth = ruleOf(sp, s.key);
  const known = (rec?.obs || []).slice(-12);
  const fitsAll = (d) => known.every((o) => B.outcome(d, o.i) === o.o);
  const cands = buildCandidates(B, sp, truth, known, r, 4).filter(fitsAll);
  if (cands.length < 2) return null;
  // not always the true rule: the test refutes one idea, the other only survives for now
  let a = cands[0], b = cands[1];
  const others = cands.filter((d) => d !== truth);
  if (others.length >= 2 && r.next() < 0.5) [a, b] = [others[0], others[1]];
  const ins = B.inputs();
  const split = ins.filter((i) => B.outcome(a, i) !== B.outcome(b, i));
  const same = ins.filter((i) => B.outcome(a, i) === B.outcome(b, i));
  if (!split.length || same.length < 2) return null;
  const good = r.pick(split);
  const opts = [good, r.pick(same), r.pick(same)];
  for (let i = 2; i > 0; i--) { const j = r.int(0, i); [opts[i], opts[j]] = [opts[j], opts[i]]; }
  const label = (i) => B.obsText(sp, { i, o: true })[0];
  const speakerA = s.introduced.includes('mentor') ? 'mentor' : 'player';
  const speakerB = s.introduced.includes('rival') ? 'rival' : s.tpl === 'festival' ? 'mayor' : 'narrator';
  const lineB = speakerB === 'narrator'
    ? (s.tpl === 'lost_notes' ? `${s.cast.lost.first}'s last letter said something else: "${B.ruleText(sp, b)}."` : `Or is it: "${B.ruleText(sp, b)}"?`)
    : `"No, no! ${B.ruleText(sp, b)}."`;
  const result = B.outcome(truth, good);
  const out = B.obsText(sp, { i: good, o: result })[1];
  const survivor = B.outcome(a, good) === result ? a : b;
  return [
    { who: 'species', act: 'enter', text: `There it is: a ${s.spName}, ${B.verb(sp)}.` },
    { who: speakerA, emote: '?', text: `"I think: ${B.ruleText(sp, a)}."` },
    { who: speakerB, emote: '!', text: lineB },
    { who: 'narrator', text: 'Both ideas fit every note you have. Only one test will tell them apart.' },
    { choice: { q: 'Which test do you run?', options: opts.map((i) => ({
      text: label(i), good: i === good, obs: 'test_discrim',
      then: [
        ...(i === good ? [] : [{ who: 'narrator', text: `On that test both ideas predict the same. Whatever happens, nothing is settled. The one that splits them: ${label(good)}.` }]),
        { who: 'species', emote: '!', text: `You try ${label(good)}: ${out}.`, effect: () => { rec?.obs.push({ i: good, o: result, src: 'story' }); } },
        { who: 'narrator', text: `"${B.ruleText(sp, survivor)}" survives, for now. The note is in your journal.`, effect: () => { if (i === good) st.notes[sp.disc] = (st.notes[sp.disc] || 0) + 4; } },
      ],
    })) } },
  ];
}

// ORDEAL (rival): a claim that one of the player's own notes contradicts.
function wrongClaim(s, c, r) {
  const st = c.st, sp = speciesById(st.seed, s.spId), B = behaviourFor(sp, s.key);
  const rec = st.journal[s.spId]?.beh?.[s.key];
  const known = rec?.obs || [];
  if (!known.length) return null;
  for (let k = 0; k < 60; k++) {
    const d = B.makeRule(r, sp, sp.tier);
    const bad = known.find((o) => B.outcome(d, o.i) !== o.o);
    if (bad) { const [l, rr] = B.obsText(sp, bad); return { text: B.ruleText(sp, d), note: `${l} -> ${rr}` }; }
  }
  return null;
}

// RETURN (lost notes): an idea that the player's notes have not ruled out yet, but is wrong.
function hintFor(s, c, r) {
  const st = c.st, sp = speciesById(st.seed, s.spId), B = behaviourFor(sp, s.key);
  const rec = st.journal[s.spId]?.beh?.[s.key];
  const known = rec?.obs || [], truth = ruleOf(sp, s.key);
  const cands = buildCandidates(B, sp, truth, known, r, 4).filter((d) => d !== truth && known.every((o) => B.outcome(d, o.i) === o.o));
  return cands[0] ? B.ruleText(sp, cands[0]) : null;
}

export { evidence };
