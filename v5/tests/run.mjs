// node v5/tests/run.mjs : the promises the architecture makes, checked.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PARTS, WORDS } from '../src/text/words/index.js';
import { write, slotsOf, LANGUAGES, isWords, msg } from '../src/text/message.js';
import { PHENOMENA, phenomenaOf } from '../src/inquiry/phenomena.js';
import { SCHOOLS, SUBJECTS, GUILDS, GUILD_IDS } from '../src/inquiry/subjects.js';
import * as Say from '../src/inquiry/say.js';
import { REASONING, FROM_PHENOMENA, concept } from '../src/inquiry/questions.js';
import { Dice } from '../src/kernel/random.js';
import { World } from '../src/world/world.js';
import { HABITATS } from '../src/world/tiles.js';
import { species, meetGuild, meetWild } from '../src/life/species.js';
import { newGame, sleep, clock, HOTEL_PRICE } from '../src/life/game-state.js';
import { page, observe, propose, review, missing } from '../src/life/notebook.js';
import { settle, growFarms, tenant, keepable, HARVEST_EVERY } from '../src/life/farming.js';
import { CHAPTERS, IDEAS, newStory, chapter, isReady, isOver, hasChapter, turnPage, goalPlace } from '../src/life/story.js';
import { GROUND } from '../src/view/palette.js';
import { STANDS, BRUSHY } from '../src/view/props.js';
import { UNDER } from '../src/view/terrain.js';
import { TILES } from '../src/world/tiles.js';
import { SKILLS, LEVELS, show, level } from '../src/life/skills.js';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');
let failures = 0, checks = 0, start = 0;
const ok = (good, what) => { checks++; if (!good) { failures++; if (failures - start < 8) console.log('  FAIL', what); } };
const group = (title, body) => { const before = (start = failures); try { body(); } catch (e) { failures++; console.log('  FAIL', e.stack.split('\n').slice(0, 4).join('\n')); } console.log(failures === before ? 'ok  ' : 'BAD ', title); };
const files = fs.readdirSync(SRC, { recursive: true }).filter((f) => f.endsWith('.js')).map((f) => ({ f: f.replaceAll('\\', '/'), code: fs.readFileSync(path.join(SRC, f), 'utf8') }));
const outside = files.filter(({ f }) => !f.startsWith('text/words/'));

group('every line has three languages with the same slots', () => {
  ok(Object.values(PARTS).reduce((n, p) => n + Object.keys(p).length, 0) === Object.keys(WORDS).length, 'a key is defined twice');
  for (const [key, entry] of Object.entries(WORDS)) {
    ok(entry.length === 3 && entry.every((s) => typeof s === 'string' && s.trim()), `${key}: three texts`);
    const [en, es, zh] = entry.map((s) => slotsOf(s ?? '').join());
    ok(en === es && en === zh, `${key}: slots ${en} / ${es} / ${zh}`);
  }
});
const SLOTS = /\{[^}#]*(#[^}]*)?\}/g;
const ENGLISH = /\b(the|you|your|and|with|of|is|are|it|its|this|that|what|which|from|to|in|for)\b/i;
group('no English inside Spanish or Chinese', () => {
  for (const [key, [en, es, zh]] of Object.entries(WORDS)) {
    ok(!ENGLISH.test(es.replace(SLOTS, '')), `${key} (es): ${es}`);
    ok(!/[a-z]{3,}/i.test(zh.replace(SLOTS, '').replace(/ENTER|SHIFT|INFINITY DARWIN|Nila|Ivo/g, '')), `${key} (zh): ${zh}`);
    if (en === es && /[a-z]{4,}/i.test(en.replace(SLOTS, ''))) ok(['title.game', 'place.hotel', 'climate.tropical'].includes(key), `${key}: Spanish equals English`);
  }
});
group('Spanish is gender-neutral about the player and people', () => {
  for (const [key, [, es]] of Object.entries(WORDS)) ok(!/\b((?<!la )bienvenid[oa]|cansad[oa]|investigador|científic[oa]s\b|los científicos|alumno|el jugador|voluntarios)\b/i.test(es), `${key}: ${es}`);
});
group('the code holds no sentences', () => {
  for (const { f, code } of outside) {
    const clean = code.replace(/\/\/.*$/gm, '').replace(/\/\*[\s\S]*?\*\//g, '').replace(/new (Type)?Error\([^;]*;/g, '');
    for (const [, , s] of clean.matchAll(/(['"`])((?:(?!\1)[^\\\n]|\\.)*)\1/g)) {
      const words = s.replace(/\$\{[^}]*\}/g, '').match(/\b[A-Za-z]{3,}\b/g) ?? [];
      ok(!(words.length > 2 && /[a-z]{3,} [a-z]{2,}/i.test(s)) || /Consolas|rgba/.test(s), `${f}: "${s}"`);
    }
  }
});
group('every key in the code has words', () => {
  for (const { f, code } of outside) for (const [, key] of code.matchAll(/msg\('([^'$]+)'/g)) ok(WORDS[key], `${f}: ${key}`);
});
group('layers only look down', () => {
  const allowed = { kernel: [], text: [], inquiry: ['kernel', 'text'], world: ['kernel', 'inquiry'], life: ['kernel', 'inquiry', 'world'], view: ['kernel', 'world', 'text'], services: ['inquiry', 'life', 'world', 'text', 'scenes', 'kernel'], scenes: ['kernel', 'text', 'inquiry', 'world', 'life', 'view', 'services'] };
  for (const { f, code } of outside) {
    const layer = f.split('/')[0];
    if (!allowed[layer]) continue;
    for (const [, to] of code.matchAll(/from '(\.[^']+)'/g)) { const target = path.posix.normalize(path.posix.join(path.posix.dirname(f), to)).split('/')[0]; ok(target === layer || allowed[layer].includes(target), `${f} -> ${target}`); }
  }
});
const say = (m) => { ok(isWords(m), 'a message'); for (const l of LANGUAGES) { const s = write(m, l); ok(s && !/[{}]|undefined|NaN|\[object/.test(s), `${m.key} (${l}): ${s}`); } };
group('every law, case and result can be said', () => {
  for (const ph of PHENOMENA) {
    [Say.titleOf(ph), Say.sceneOf(ph), Say.whyOf(ph)].forEach(say);
    for (const idea of ph.ideas) say(Say.lawText(ph, idea));
    for (const given of ph.cases) for (const idea of ph.ideas) { const seen = ph.predict(idea, given); ok(typeof seen === 'string' || (Number.isInteger(seen) && seen >= 0), `${ph.id}: ${seen}`); say(Say.noteText(ph, { given, seen })); }
  }
});
group('every myth can be refuted, and no law is a myth in disguise', () => {
  for (const ph of PHENOMENA) for (const m of ph.ideas.filter((i) => ph.isMyth(i))) for (const t of ph.ideas.filter((i) => !ph.isMyth(i))) ok(!ph.agree(m, t), `${ph.id}: ${m.law} = ${t.law}`);
});
group('the ideas on offer always need checking against the notes', () => {
  const d = new Dice(11);
  for (const ph of PHENOMENA) for (let i = 0; i < 30; i++) {
    const truth = d.pick(ph.ideas.filter((x) => !ph.isMyth(x))), notes = d.shuffle(ph.cases).slice(0, 4).map((given) => ({ given, seen: ph.predict(truth, given) })), rivals = ph.rivals(truth, notes, d), offer = ph.offer(rivals, notes, d);
    ok(offer.some((o) => ph.agree(o, truth)), `${ph.id}: the truth is missing`);
    ok(offer.length >= Math.min(3, ph.ideas.length), `${ph.id}: only ${offer.length} on offer`);
    ok(rivals.every((r) => ph.explains(r, notes)), `${ph.id}: a rival that does not fit`);
  }
});
group('keys built from ids have words', () => {
  const want = [...SUBJECTS.map((s) => `subject.${s}`), ...GUILD_IDS.flatMap((g) => [`guild.${g}`, `habitat.${GUILDS[g].habitat}`]), ...HABITATS.map((h) => `habitat.${h}`), ...SKILLS.map((s) => `skill.${s}`), ...LEVELS.flatMap((l) => [`level.${l}`, `title.${l}`]),
    ...['n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'].map((w) => `way.${w}`), ...['mild', 'cold', 'tropical', 'dry', 'rainy', 'frozen'].map((c) => `climate.${c}`), ...['station', 'library', 'market', 'hotel', 'clinic', 'house'].map((p) => `place.${p}`),
    ...['never', 'studio', 'unknown', 'already', 'full', 'money', 'noRoom'].map((r) => `refused.${r}`), ...['farm', 'reserve', 'studio', 'never'].map((k) => `keep.${k}`), ...['harvest', 'sick', 'fellSick'].map((e) => `farm.${e}`), ...['pen', 'garden', 'reserve'].map((p) => `sign.empty.${p}`),
    ...['confirmations', 'risk', 'individuals'].map((x) => `missing.${x}`), ...['refuted', 'safe', 'survived', 'alone', 'ready'].map((v) => `verdict.${v}`), ...['open', 'ready', 'published'].map((x) => `status.${x}`), ...[0, 1, 2, 3, 4, 5].map((i) => `folk.${i}`), ...[0, 1, 2, 3].map((i) => `home.${i}`),
    ...['plant', 'table', 'goods', 'bench', 'counter'].map((x) => `room.${x}`), ...['story', 'journal', 'map', 'farms', 'skills', 'language', 'screen', 'save', 'close'].map((x) => `menu.${x}`), 'site.farm', 'site.park', ...['atlas.keys', 'intro.controls'].flatMap((k) => [k, `${k}.touch`]), ...['auto', 'phone', 'laptop'].map((m) => `screen.${m}`), ...['early', 'ideas', 'lamps', 'after'].map((k) => `ivo.${k}`), ...['open', 'out', 'holds'].map((k) => `idea.${k}`), 'recap.start', ...['half', 'all', 'ask', 'all.why', 'ask.why'].map((k) => `design.${k}`)];
  for (const k of want) ok(WORDS[k], k);
});
group('a guild species has its guild\'s subject and nothing else', () => {
  for (const guild of GUILD_IDS) for (let i = 0; i < 40; i++) {
    const d = new Dice(i, 3), sp = meetGuild(i * 77 + 1, guild, i * 90, i * 30, d);
    ok(sp.subject === GUILDS[guild].subject && !SCHOOLS.includes(sp.subject), `${guild}: ${sp.subject}`);
    ok(sp.phenomena.length && sp.phenomena.every((p) => phenomenaOf(sp.subject).some((x) => x.id === p)), `${guild}: ${sp.phenomena}`);
  }
  ok(meetGuild(1, 'computing', 28, 28, new Dice(1)).subject === 'computerScience', 'automata are computer science');
});
group('wild species belong to one of the four schools', () => {
  const w = new World(9), d = new Dice(2);
  for (let i = 0; i < 300; i++) { const sp = meetWild(9, w.geography, i * 13, i * 7, d.pick(HABITATS), d); ok(SCHOOLS.includes(sp.subject), sp.id); ok(sp.phenomena.every((p) => !PHENOMENA.find((x) => x.id === p).isMyth(sp.laws[p])), `${sp.id} follows a myth`); }
});
group('questions: one right answer, no repeated options', () => {
  const d = new Dice(5), all = [];
  for (let i = 0; i < 60; i++) for (const make of Object.values(REASONING)) all.push(make(d));
  for (let i = 0; i < 25; i++) for (const ph of PHENOMENA) { const made = Object.values(FROM_PHENOMENA).map((make) => make(d, ph)).filter(Boolean); ok(made.length, `${ph.id}: no question`); all.push(...made); }
  for (const s of SUBJECTS) all.push(concept(d, s));
  for (const q of all) {
    [q.prompt, q.why, ...q.data, ...q.options].forEach(say);
    ok(q.answer >= 0 && q.options.length >= 3, `${q.prompt.key}: ${q.options.length} options`);
    for (const l of LANGUAGES) ok(new Set(q.options.map((o) => write(o, l))).size === q.options.length, `${q.prompt.key} (${l}) repeats: ${q.options.map((o) => write(o, l)).join(' | ')}`);
  }
});
group('the world: hotels, farms and rangers', () => {
  for (const seed of [1, 7, 42, 99, 12345]) {
    const w = new World(seed), near = w.sitesNear(28, 28, 6), towns = near.filter((s) => s.kind === 'town');
    ok(towns.length > 8, `${seed}: towns`);
    for (const t of towns) { for (const need of ['hotel', 'library', 'station', 'market', 'clinic']) ok(t.buildings.filter((b) => b.kind === need).length === 1, `${seed} ${t.name}: ${need}`); for (const b of t.buildings) ok(w.tile(b.door.x, b.door.y).id === 'door' && !w.tile(b.door.x, b.door.y + 1).solid, `${t.name}: way out of ${b.kind}`); }
    const farms = near.filter((s) => s.kind === 'farm');
    ok(farms.some((s) => s.vacant) && farms.some((s) => !s.vacant), `${seed}: empty and busy farms`);
    for (const s of near) for (const p of s.people) ok(!w.tile(p.x, p.y).solid, `${s.kind}: ${p.role} stands in a wall`);
    // the start is dry, and the first sites can be walked to
    const seen = new Set(['28,28']), queue = [[w.site(0, 0).x, w.site(0, 0).y]], goals = [[1, 0], [0, 1], [-1, 0], [0, -1]].map(([i, j]) => w.site(i, j)), found = new Set();
    while (queue.length && seen.size < 40000) { const [x, y] = queue.shift(); for (const g of goals) if (g.x === x && g.y === y) found.add(g.key); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const k = `${x + dx},${y + dy}`; if (seen.has(k) || Math.abs(x) > 130 || Math.abs(y) > 130) continue; seen.add(k); const t = w.tile(x + dx, y + dy); if (!t.solid && !t.wet) queue.push([x + dx, y + dy]); } }
    ok(found.size === 4, `${seed}: reached ${[...found]}`);
  }
});
group('from a first meeting to a farm', () => {
  for (const seed of [3, 8, 21]) {
    const w = new World(seed), state = newGame(seed, {}), d = new Dice(seed), kinds = new Set();
    state.money = 1000;
    for (const habitat of HABITATS) for (let i = 0; i < 6; i++) {
      const sp = meetWild(seed, w.geography, 40, 40, habitat, d);
      for (const id of sp.phenomena) {
        const ph = PHENOMENA.find((p) => p.id === id), study = page(state, sp, ph);
        for (let guard = 0; study.status !== 'published' && guard < 80; guard++) {
          if (!study.idea) { observe(sp, ph, study, d.pick(ph.cases), 1); const rivals = ph.rivals(sp.laws[id], study.notes, d); propose(study, d.pick(rivals), rivals); }
          const deciding = ph.deciding([study.idea, ...study.rivals]);
          observe(sp, ph, study, d.pick(deciding.length && !study.risky ? deciding : ph.cases), guard % 3);
          if (study.status === 'ready') { ok(missing(study).length === 0, 'ready but missing'); review(sp, ph, study); }
        }
        ok(study.status === 'published' && ph.agree(study.idea, sp.laws[id]), `${sp.id} ${id}: ${study.status} ${missing(study)}`);
      }
      const r = settle(state, w, sp);
      if (r.refused) continue;
      kinds.add(r.purpose);
      ok(r.site.kind === (r.purpose === 'farm' ? 'farm' : 'park') && r.purpose === keepable(sp), 'the right kind of place');
      ok(tenant(state, w, r.site, r.plot).all.some((x) => x.id === sp.id), 'it lives there');
      ok(r.site.people.length === 1, 'someone looks after it');
    }
    ok(kinds.has('farm'), `${seed}: ${[...kinds]}`);
    const farm = state.farms[0]; state.steps = farm.since + HARVEST_EVERY;
    ok(growFarms(state, () => 1).some((n) => n.event === 'harvest') && state.produce[farm.species] > 0, 'a harvest');
    ok(growFarms(state, () => 0).some((n) => n.event === 'fellSick') || farm.purpose === 'reserve', 'illness');
  }
});
group('the story can be followed from beginning to end', () => {
  for (const c of CHAPTERS) { ok(WORDS[`goal.${c.id}`] && WORDS[`recap.${c.id}`], c.id); }
  for (const i of IDEAS) ok(WORDS[`suspect.${i.id}`], i.id);
  const lines = fs.readFileSync(path.join(SRC, 'services/story.js'), 'utf8').match(/LINES = \{(.*?)\}/)[1];
  for (const [, id, voices] of lines.matchAll(/(\w+): '([^']+)'/g)) { const n = [...voices].filter((v) => v !== '?').length; for (let i = 1; i <= n; i++) ok(WORDS[`story.${id}.${i}`], `story.${id}.${i}`); ok(!WORDS[`story.${id}.${n + 1}`], `${id}: a line nobody says`); }
  for (let seed = 1; seed <= 60; seed++) {
    const w = new World(seed), s = newGame(seed, {}), order = [];
    s.story = newStory(s);
    const names = ['1,0', '-1,0', '0,1'].map((k) => w.siteByKey(k).people[0]?.name);
    ok(new Set([...names, 'Nila', 'Ivo']).size === 5 && names.every(Boolean), `${seed}: ${names}`);
    for (let guard = 0; !isOver(s) && guard < 20; guard++) {
      const c = chapter(s);
      if (c.needs === 'notes') s.journal.x = { studies: { a: { notes: [1, 2, 3], status: 'ready' } } };
      if (c.needs === 'paper') { ok(!isReady(s), 'a paper is needed'); ok(goalPlace(s, w), 'the way to the station'); s.journal.x.studies.a.status = 'published'; }
      if (c.needs === 'night') { ok(!isReady(s), 'a night is needed'); ok(goalPlace(s, w), 'the way to the hotel'); sleep(s); }
      const site = w.siteByKey(c.site), who = site.people.find((p) => p.role === c.who), place = goalPlace(s, w);
      ok(who && hasChapter(s, site, who) && place?.x === who.x, `${seed} ${c.id}: nobody to talk to`);
      order.push(c.id); turnPage(s);
    }
    ok(order.length === CHAPTERS.length && goalPlace(s, w) === null, `${seed}: ${order}`);
  }
});
group('a night at the hotel ends at dawn', () => {
  const s = newGame(1, {}); s.steps = 777; s.rest = 5; sleep(s);
  ok(clock(s).hour === 6 && s.rest === 100 && clock(s).day === 3 && HOTEL_PRICE > 0, JSON.stringify(clock(s)));
});
group('levels follow the evidence', () => {
  const good = newGame(1, {}), bad = newGame(1, {});
  for (let i = 0; i < 25; i++) { show(good, 'riskyTest', true); show(bad, 'riskyTest', i % 3 === 0); }
  ok(level(good, 'evidence') >= 2 && level(bad, 'evidence') < level(good, 'evidence') && level(newGame(1, {}), 'evidence') === 0, `${level(good, 'evidence')} ${level(bad, 'evidence')}`);
});
group('every kind of ground can be painted', () => {
  for (const { id, habitat, wet } of TILES) {
    ok(GROUND[UNDER[id] ?? id], `ground under ${id}`);
    if (habitat && !wet) ok(BRUSHY.has(id), `${id}: creatures live here, so it must look tall`);
    if (UNDER[id] && !['building', 'door', 'fence'].includes(id)) ok(STANDS.has(id) || BRUSHY.has(id), `${id} stands on the ground`);
  }
});
group('the opening keeps the digital creatures a surprise', () => {
  const { code } = files.find(({ f }) => f === 'scenes/title.js');
  ok(!/computerScience/.test(code) && /drawDarwin/.test(code), 'title');
});
group('the screen refuses plain text', () => {
  let refused = 0;
  for (const x of ['hello', { key: 'ui.yes' }, null]) try { write(x, 'es'); } catch { refused++; }
  try { write(msg('hotel.offer', {}), 'es'); } catch { refused++; }
  try { write(msg('no.such.key'), 'es'); } catch { refused++; }
  ok(refused === 5, refused);
});
console.log(`${checks} checks, ${failures} failures, ${Object.keys(WORDS).length} lines × 3 languages`);
process.exit(failures ? 1 : 0);
