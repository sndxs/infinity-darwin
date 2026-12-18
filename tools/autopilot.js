// AUTOPILOT: a playtest bot for Infinity Darwin.
//
// It plays with real key events (the same path as a person: arrows, Z, X,
// SHIFT), shows what it is doing in an overlay, and records friction: long
// dialogs, dead ends, money and supplies over time. It is a development tool:
// it is not part of the game and is not loaded by index.html.
//
// Use (dev server, browser console):
//   const A = await import('/tools/autopilot.js');
//   await A.newGame(4242);            // optional: fresh game
//   A.run({ cycles: 3 });             // field -> town tour -> field ...
//   A.report()                        // friction + stats so far
//   A.stop()
//
// Strategy per cycle
//   1. FIELD: walk tall grass; in each encounter observe, propose the first
//      idea that fits the notes, then TEST looking for a RISKY case (one where
//      a rival idea predicts otherwise), take a DNA sample, leave. Until two
//      rules are ready for review (or 8 encounters).
//   2. TOWN TOUR, the "money farm": FIELD STATION (sequence DNA, publish =
//      prize money), MARKET (sell spare remnants and products, then buy DNA
//      SWABS, but only as many as there are species still without DNA, and
//      never below a reserve for a build), BIOTECH LAB (build when a family is
//      ready, otherwise ask what is missing), then once each: testing station, railway station, notice
//      board (take an adventure) and two houses (gifts).
//   3. Repeat.
//
// run({ strategy: 'farm' }) changes the town tour: after the station it starts
// FARMS / RESERVES for every species that is ready (all behaviours published,
// DNA for farms), keeps 40 cr for the next farm, and at the BIOTECH LAB runs
// the MACHINES on spare parts; the market then sells the products. Money and swabs are logged after every step.
import { HAB_TILE } from '/src/scenes/overworld.js';
import { nearestTown } from '/src/gen/wanderers.js';
import { T } from '/src/tiles.js';
import { workableFamilies, missing, techLevel, familyKnowledge, RECIPE, MAX_LEVEL, essencePiles, mixResult, essenceKnown } from '/src/gen/gadgets.js';
import { stewardKnowledge, stewardOf, FARM_COST } from '/src/gen/farming.js';
import { money } from '/src/scenes/market.js'; // reads START_MONEY (60) on a new game
import { speciesById, TIER_DISTANCE } from '/src/species.js';
import { destinations } from '/src/scenes/train.js';
import { continentAt, isOcean } from '/src/gen/geo.js';
import { summary, CONSTRUCTS } from '/src/ecd/model.js';
import { behaviourFor, speciesBehaviours } from '/src/behaviours.js';

const g = () => window.game;
// S.pace > 1 when the game runs faster (tools/record.js): waits shrink to match
const sleep = (ms) => new Promise((r) => setTimeout(r, ms / (S.pace || 1)));
const CODES = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'KeyZ', b: 'KeyX', run: 'ShiftLeft', start: 'Enter', code: 'KeyC', map: 'KeyM' };
const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const SWAB_PRICE = 15, RESERVE = 25; // keep enough for a first BIOTECH build

const S = { log: [], friction: [], presses: 0, stats: { encounters: 0, claims: 0, buildings: {}, money: [], swabsBought: 0, gifts: 0 }, stopped: false, hurry: false, texts: [], seen: new WeakSet() };
export const state = S;

// ---------------------------------------------------------------- overlay & log
let box;
function show() {
  if (!box) { box = document.createElement('div'); box.id = 'apbox'; document.body.appendChild(box); }
  box.style.cssText = 'position:fixed;right:6px;top:6px;width:260px;max-height:96vh;overflow:hidden;font:11px/1.35 monospace;background:rgba(10,20,16,.88);color:#cfe;padding:6px;z-index:999;border-radius:6px;pointer-events:none';
  const st = g().state;
  box.innerHTML = `<b style="color:#8f8">AUTOPILOT</b> <span style="color:#fd8">${st ? money(st) : 0} cr · ${st?.bag?.swab ?? 0} swabs</span><br>` + S.log.slice(-24).map((l) => l.replace(/</g, '&lt;')).join('<br>');
}
const say = (s) => { S.log.push(s); show(); };
const friction = (s) => { if (!S.friction.includes(s)) { S.friction.push(s); say('⚠ ' + s); } };
const ledger = (label) => {
  const st = g().state;
  const farmed = (st.farms || []).reduce((a, f) => a + f.n, 0);
  S.stats.money.push({ t: Math.round(st.playTime), steps: st.steps || 0, label, money: money(st), swabs: st.bag.swab || 0, farmed, products: (st.products || []).length });
  show();
};

// ---------------------------------------------------------------- input
const down = (k) => dispatchEvent(new KeyboardEvent('keydown', { code: CODES[k] }));
const up = (k) => dispatchEvent(new KeyboardEvent('keyup', { code: CODES[k] }));
async function press(k, hold = 60, after = 110) { S.presses++; down(k); await sleep(hold); up(k); await sleep(after); }
const top = () => g().top;
const ow = () => g().scenes.find((s) => s.teleport);
const name = (s) => s?.constructor?.name;

function capture() {
  const t = top();
  if (t?.pages && !S.seen.has(t)) { S.seen.add(t); S.texts.push(t.pages.map((p) => p.join(' ')).join(' ')); }
}

// Clear dialogs and menus until `home` is on top. `pick(options)` chooses in
// menus (default: the exit option). Other screens are closed with B.
const EXIT = /^(BYE|BACK|LEAVE|CANCEL|KEEP|STAY|NO)\b/;
const exitIndex = (opts) => { const i = opts.findIndex((o) => EXIT.test(o.trim())); return i >= 0 ? i : opts.length - 1; };
async function settle(home, pick = exitIndex, limit = 150) {
  let n = 0;
  while (!S.stopped && top() !== home && n++ < limit) {
    const t = top();
    if (g().fading) { await sleep(80); continue; }
    if (t.pages) { capture(); await press('a', 50, 170); continue; }
    if (t.q) { await notebook(t); continue; }
    if (name(t) === 'StageScene') {
      if (t.choice) {
        // a fairly good scientist: the sound option 3 times in 4; adopts a pet when offered
        const opts = t.choice.options, good = opts.findIndex((o) => o.good || /^Yes/.test(o.text));
        const i = good >= 0 && Math.random() < 0.75 ? good : Math.floor(Math.random() * opts.length);
        (S.stats.stories ||= []).push(`${t.title} / ${t.chapter}: ${opts[i].text.slice(0, 40)}${opts[i].good ? ' (good)' : ''}`);
        let k = 0; while (t.choice && t.choice.cursor !== i && k++ < 6) await press('down', 40, 90);
      }
      await press('a', 50, 120);
      continue;
    }
    if (t.options?.[0] === "LET'S GO") { await press('a', 60, 400); continue; }
    if (t.options) {
      let i = pick(t.options.map(String));
      if (i == null || i < 0) i = exitIndex(t.options);
      let s = 0; while (t.cursor !== i && s++ < 20) await press(t.cursor < i ? 'down' : 'up', 40, 90);
      await press('a', 60, 350);
      continue;
    }
    if (name(t) === 'EncounterScene') { await encounter(); continue; }
    await press('b', 60, 300); // lists, profile, tree of life, readers...
  }
  if (n >= limit) friction(`stuck in ${name(top())}`);
  return n;
}

// ---------------------------------------------------------------- moving
function bfs(start, goal, blocked, maxN = 9000) {
  const key = (x, y) => `${x},${y}`;
  const prev = new Map([[key(start.x, start.y), null]]), q = [[start.x, start.y]];
  while (q.length && prev.size < maxN) {
    const [x, y] = q.shift();
    if (goal(x, y)) { const out = []; let k = key(x, y); while (prev.get(k)) { out.unshift(k); k = prev.get(k); } return out.map((s) => s.split(',').map(Number)); }
    for (const [dx, dy] of Object.values(DIRV)) {
      const nx = x + dx, ny = y + dy, k = key(nx, ny);
      if (prev.has(k) || blocked(nx, ny)) continue;
      prev.set(k, key(x, y)); q.push([nx, ny]);
    }
  }
  return null;
}
const dirTo = (p, x, y) => (x > p.x ? 'right' : x < p.x ? 'left' : y > p.y ? 'down' : 'up');
async function step(scene, x, y) {
  const p = scene.player, d = dirTo(p, x, y);
  for (let tries = 0; tries < 3; tries++) {
    if (top() !== scene || S.stopped) return false;
    if (S.hurry) down('run');
    down(d); S.presses++;
    const t0 = performance.now();
    while (performance.now() - t0 < 450 && !(p.x === x && p.y === y)) await sleep(16);
    up(d);
    while (p.moving) await sleep(16);
    if (S.hurry) up('run');
    if (p.x === x && p.y === y) return true;
  }
  return false;
}
// Walk in the overworld to a tile satisfying goal; encounters on the way are played.
async function walkTo(goal, label) {
  for (let k = 0; k < 60 && !S.stopped; k++) {
    const o = ow();
    if (top() !== o) { await settle(o); continue; }
    if (goal(o.player.x, o.player.y)) return true;
    const r = bfs(o.player, goal, (x, y) => o.blocked(x, y, o.player));
    if (!r) { friction(`no path to ${label}`); return false; }
    for (const [x, y] of r) if (!(await step(o, x, y))) break;
  }
  return false;
}
async function face(scene, d) { if (scene.player.dir !== d) await press(d, 30, 200); }

// ---------------------------------------------------------------- encounters
async function encounter() {
  const e = top();
  S.stats.encounters++;
  const waitMenu = async () => { let n = 0; while (top() === e && e.mode !== 'menu' && n < 60) { if (e.mode === 'msg') { S.texts.push(e.msg); await press('a', 50, 150); n++; } else await sleep(60); } return n; };
  const goMenu = async (idx) => {
    let s = 0;
    while (e.menuIdx !== idx && s++ < 8) {
      const r = Math.floor(e.menuIdx / 2), c = e.menuIdx % 2, tr = Math.floor(idx / 2), tc = idx % 2;
      await press(r < tr ? 'down' : r > tr ? 'up' : c !== tc ? 'right' : 'down', 40, 110);
    }
    await press('a', 60, 300);
  };
  const intro = await waitMenu();
  say(`ENCOUNTER ${e.sp.name} (${e.key}) · intro ${intro}`);
  // S.quick (recorded tours): an encounter on the road is not the point, step away
  if (S.quick) { await goMenu(5); let s = 0; while ((top() === e || top().pages) && s++ < 80) { if (top().pages || e.mode === 'msg') await press('a', 50, 150); else await sleep(80); } return; }
  for (let turn = 0; turn < 16 && top() === e && !S.stopped; turn++) {
    const rec = e.rec;
    if (rec.status !== 'open' || e.patience <= 0) break;
    const live = e.candidates.map((c, i) => [i, e.fit(c).ok]).filter((x) => x[1]).map((x) => x[0]);
    if (!rec.hyp && (rec.obs.length >= 3 || live.length === 1)) {
      const i = live[0] ?? 0;
      await goMenu(3);
      let s = 0; while (e.theoryIdx !== i && s++ < 10) await press('down', 40, 100);
      await press('a', 60, 300);
    } else if (!rec.hyp) await goMenu(0);
    else {
      await goMenu(1);
      const rows = e.B.rows(e.sp);
      for (let k = 0; k < 25 && !e.isRisky(e.testInput); k++) {
        const r = Math.floor(Math.random() * rows.length);
        let s = 0; while (e.row !== r && s++ < 8) await press('down', 30, 60);
        await press(Math.random() < 0.5 ? 'left' : 'right', 30, 70);
      }
      await press('a', 60, 300);
    }
    await waitMenu();
    if (e.rec.status === 'claim') { S.stats.claims++; say(`ready for review: ${e.sp.name}`); }
    // enough evidence from this one: only another individual can help now
    if (/Still needed: another individual\.$/.test(S.texts[S.texts.length - 1] || '')) { say('needs another individual: moving on'); break; }
  }
  if (top() === e && (g().state.bag.swab || 0) > 0 && !e.sampled.has(e.ind.id) && e.patience > 0) { await goMenu(2); await waitMenu(); }
  if ((g().state.bag.swab || 0) === 0) S.stats.encountersWithoutSwab = (S.stats.encountersWithoutSwab || 0) + 1;
  if (top() === e) { await waitMenu(); await goMenu(5); }
  let s = 0; while ((top() === e || top().pages) && s++ < 80) { if (top().pages || e.mode === 'msg') await press('a', 50, 150); else await sleep(80); }
}

async function field(maxClaims = 2, maxEnc = 8) {
  const c0 = S.stats.claims, e0 = S.stats.encounters, t0 = performance.now();
  say(`— FIELD (until ${maxClaims} rules or ${maxEnc} encounters) —`);
  S.hurry = false;
  while (!S.stopped && S.stats.claims - c0 < maxClaims && S.stats.encounters - e0 < maxEnc) {
    const o = ow();
    if (top() !== o) { await settle(o); continue; }
    const p = o.player, here = HAB_TILE[o.world.tile(p.x, p.y)];
    if (here && here !== 'water') {
      const ok = Object.values(DIRV).filter(([dx, dy]) => HAB_TILE[o.world.tile(p.x + dx, p.y + dy)] && !o.blocked(p.x + dx, p.y + dy, p));
      if (!ok.length) { // a lone patch: go find a bigger one
        const x0 = p.x, y0 = p.y;
        await walkTo((x, y) => { const h = HAB_TILE[o.world.tile(x, y)]; return h && h !== 'water' && Math.abs(x - x0) + Math.abs(y - y0) > 3; }, 'more tall grass');
        continue;
      }
      const [dx, dy] = ok[Math.floor(Math.random() * ok.length)];
      if (!(await step(o, p.x + dx, p.y + dy))) S.stuck = (S.stuck || 0) + 1;
    } else await walkTo((x, y) => { const h = HAB_TILE[o.world.tile(x, y)]; return h && h !== 'water'; }, 'tall grass');
  }
  ledger('after field');
  say(`field: ${S.stats.claims - c0} rules in ${S.stats.encounters - e0} encounters, ${Math.round((performance.now() - t0) / 1000)}s`);
}

// ---------------------------------------------------------------- buildings
async function enter(town, bd, label) {
  const o = ow();
  if (!(await walkTo((x, y) => x === bd.door.x && y === bd.door.y + 1, label))) return null;
  await face(o, 'up');
  await press('up', 250, 300);
  let room = null;
  for (let k = 0; k < 30 && !(room && !g().fading); k++) { room = g().scenes.find((s) => name(s) === 'InteriorScene'); await sleep(100); }
  if (room) {
    // v4 clock: at night the town offers a bed; the autopilot sleeps
    for (let k = 0; k < 5 && !g().top.options?.includes('REST TILL DAWN'); k++) await sleep(60);
    const ch = g().top;
    if (ch.options?.includes('REST TILL DAWN')) { g().pop(); ch.onSelect(0); await sleep(100); while (g().top !== room && g().top.pages) g().pop(); }
    await settle(room);
  }
  if (!room) friction(`could not enter ${label}`);
  return room;
}
async function talk(room, role) {
  const npc = room.npcs.find((n) => n.role === role) || (role === 'resident' && room.npcs[0]);
  if (!npc) return false;
  const spots = [];
  for (const [d, [dx, dy]] of Object.entries(DIRV)) {
    spots.push([npc.x - dx, npc.y - dy, d]);
    if (room.room.tile(npc.x - dx, npc.y - dy) === T.COUNTER) spots.push([npc.x - 2 * dx, npc.y - 2 * dy, d]);
  }
  const r = bfs(room.player, (x, y) => spots.some((s) => s[0] === x && s[1] === y), (x, y) => room.blocked(x, y, room.player) || room.room.tile(x, y) === T.MAT, 2000);
  if (!r) { friction(`cannot reach the ${role}`); return false; }
  for (const [x, y] of r) await step(room, x, y);
  const spot = spots.find((s) => s[0] === room.player.x && s[1] === room.player.y);
  if (!spot) return false;
  await face(room, spot[2]);
  await press('a', 60, 400);
  return true;
}
// The field-station microscope: classify every cell slide. The bot plays a
// competent biology student who gets about 4 in 5 right.
const CELL_PROOF = ['A nucleus, but no cell wall', 'A cell wall and chloroplasts', 'A cell wall and a nucleus, but no chloroplasts', 'No nucleus'];
async function microscope(room) {
  const st = g().state;
  let done = 0;
  while (!S.stopped && (st.cells || []).length && done < 8) {
    const scopes = [];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 10; x++) if (room.room.tile(x, y) === T.MICROSCOPE) scopes.push([x, y]);
    const spots = scopes.flatMap(([x, y]) => Object.entries(DIRV).map(([d, [dx, dy]]) => [x - dx, y - dy, d]));
    const r = bfs(room.player, (x, y) => spots.some((s) => s[0] === x && s[1] === y), (x, y) => room.blocked(x, y, room.player) || room.room.tile(x, y) === T.MAT, 2000);
    if (!r) { friction('cannot reach the microscope'); return; }
    for (const [x, y] of r) await step(room, x, y);
    const spot = spots.find((s) => s[0] === room.player.x && s[1] === room.player.y);
    if (!spot) { friction('microscope: blocked on the way'); return; }
    await face(room, spot[2]);
    const kind = st.cells[0].kind, sure = Math.random() < 0.8;
    const n0 = st.cells.length;
    await press('a', 60, 400);
    await settle(room, (opts) => {
      if (opts[0] === 'ANIMAL CELL') return sure ? kind : (kind + 1) % 4;
      const i = opts.findIndex((o) => o.startsWith(CELL_PROOF[kind]));
      return sure ? i : (i + 1) % opts.length;
    });
    if (st.cells.length >= n0) { friction('microscope did not take the slide'); return; }
    done++;
    S.stats.cells = (S.stats.cells || 0) + 1;
  }
  if (done) say(`microscope: ${done} slide${done > 1 ? 's' : ''} classified`);
}
async function leave(room) {
  await settle(room);
  const r = bfs(room.player, (x, y) => room.room.tile(x, y) === T.MAT, (x, y) => room.blocked(x, y, room.player), 2000);
  for (const [x, y] of r || []) if (!(await step(room, x, y))) break;
  await sleep(900);
  await settle(ow());
}

// One visit: enter, talk, follow a menu plan, leave. Logs money, swabs, presses.
async function visit(town, bd, label, role, plan) {
  const st = g().state, m0 = money(st), s0 = st.bag.swab || 0, p0 = S.presses, t0 = performance.now(), n0 = S.texts.length;
  S.hurry = true;
  const room = await enter(town, bd, label);
  S.hurry = false;
  if (!room) return;
  if (await talk(room, role)) {
    if (role === 'engineer') { await biotech(room); if (S.strategy === 'farm') { await machines(room); await mixEssences(); await biotechOption('BYE'); } }
    if (role === 'clerk' && S.strategy === 'farm') await sellMedicines();
    await settle(room, plan);
    if (role === 'scientist') await microscope(room);
  }
  await leave(room);
  const B = (S.stats.buildings[label] ||= { visits: 0, presses: 0, money: 0, swabs: 0, secs: 0 });
  B.visits++; B.presses += S.presses - p0; B.money += money(st) - m0; B.swabs += (st.bag.swab || 0) - s0; B.secs += Math.round((performance.now() - t0) / 1000);
  B.said = S.texts.slice(n0).join(' | ').slice(0, 400);
  say(`${label}: ${money(st) - m0 >= 0 ? '+' : ''}${money(st) - m0} cr, ${(st.bag.swab || 0) - s0 >= 0 ? '+' : ''}${(st.bag.swab || 0) - s0} swabs, ${S.presses - p0} presses`);
  ledger(label);
}

// Menu plans: return the index to choose for a given list of options.
function planner(steps) {
  const queue = steps.slice();
  return (opts) => {
    while (queue.length) {
      const want = queue[0];
      const i = typeof want === 'function' ? want(opts) : opts.findIndex((o) => o.trim().startsWith(want));
      if (i != null && i >= 0) { if (typeof want !== 'function' || i === exitIndex(opts)) queue.shift(); return i; }
      queue.shift();
    }
    return exitIndex(opts);
  };
}
// Swabs are worth buying for species whose genome is still unknown (first
// sequencing = big points, evolution evidence, monographs). Extra samples
// only add a little, so the target is: unsequenced species seen + 2 spare.
function swabTarget() {
  const st = g().state;
  const unseq = Object.entries(st.journal).filter(([, e]) => e.seen && !e.dna?.inds?.length).length;
  return unseq + 2;
}
const buySwabs = (opts) => {
  const st = g().state, i = opts.findIndex((o) => o.startsWith('DNA SWAB'));
  if (i < 0) return -1;
  const reserve = S.strategy === 'farm' ? FARM_COST : RESERVE;
  if (money(st) - SWAB_PRICE >= reserve && (st.bag.swab || 0) < swabTarget()) { S.stats.swabsBought++; return i; }
  return exitIndex(opts);
};

// BIOTECH: open BUILD, pick a family that is ready (or the first, to hear
// what is missing), then leave.
async function biotech(room) {
  const st = g().state, fams = workableFamilies(st);
  const ready = fams.findIndex((f) => missing(st, f).length === 0);
  for (let n = 0; n < 30 && !top().options; n++) { if (top().pages) { capture(); await press('a', 50, 170); } else await sleep(80); }
  if (!top().options?.includes('BUILD')) return;
  let c = 0; while (top().cursor !== 0 && c++ < 10) await press('up', 40, 90);
  await press('a', 60, 400);
  const list = top();
  if (name(list) !== 'ListScene') return;
  const want = ready >= 0 ? ready : 0;
  let s = 0; while ((list.cursor ?? 0) !== want && s++ < 20) await press('down', 40, 90);
  const before = Object.keys(st.techs || {}).length;
  await press('a', 60, 400);
  let n = 0; while (top().pages && n++ < 20) { capture(); await press('a', 50, 170); }
  if (Object.keys(st.techs || {}).length > before) { S.stats.built = (S.stats.built || 0) + 1; say('BUILT a technology!'); }
  else say(`biotech: not yet (${missing(st, fams[want]).join(', ')})`);
}

// ---------------------------------------------------------------- farming strategy
// FARMS (start menu): start a farm or reserve for every species that is ready.
async function farms() {
  const o = ow(), st = g().state;
  const ready = Object.keys(st.journal).map((id) => speciesById(st.seed, id)).filter((sp) => stewardKnowledge(st, sp).ready && !stewardOf(st, sp.id));
  if (!ready.length) return;
  const m0 = money(st), f0 = (st.farms || []).length, p0 = S.presses;
  await press('start', 60, 250);
  const menu = top();
  if (!menu.options) { friction('start menu did not open'); return; }
  const fi = menu.options.indexOf('FARMS');
  let c = 0; while (menu.cursor !== fi && c++ < 12) await press('down', 40, 90);
  await press('a', 60, 400);
  for (let tries = 0; tries < 8; tries++) {
    const list = top();
    if (name(list) !== 'ListScene') { if (list.pages) { capture(); await press('a', 50, 170); continue; } break; }
    const want = list.items.findIndex((it) => it !== 'how' && it.k.ready && !it.on && (!it.k.farm || money(st) >= FARM_COST));
    if (want < 0) { await press('b', 60, 300); break; }
    let s = 0; while (list.cursor !== want && s++ < 20) await press('down', 40, 90);
    await press('a', 60, 400);
    let n = 0; while (top().pages && n++ < 20) { capture(); await press('a', 50, 170); }
  }
  await settle(o);
  const made = (st.farms || []).length - f0;
  if (made) { S.stats.farmsStarted = (S.stats.farmsStarted || 0) + made; say(`FARMS: started ${made} (${st.farms.map((f) => `${speciesById(st.seed, f.sp).name} ${f.kind}`).join(', ')}), ${money(st) - m0} cr, ${S.presses - p0} presses`); }
  ledger('farms');
}

// Parts to keep for the next build of a family: only when that build can be
// paid for now. (The first version kept them whenever rules and DNA were in
// hand, so the machines never ran: every part waited for a build.)
function keepParts(st, fam) {
  const lv = techLevel(st, fam);
  if (lv >= MAX_LEVEL) return 0;
  const R = RECIPE[lv + 1], k = familyKnowledge(st, fam);
  return k.rules >= R.rules && k.dna >= R.dna && money(st) >= R.cost ? R.parts : 0;
}
// Back to the BIOTECH menu (from a list or a message) and choose an option.
async function biotechOption(opt) {
  for (let n = 0; n < 30; n++) {
    const t = top();
    if (t.options?.includes(opt)) break;
    if (t.pages) { capture(); await press('a', 50, 170); }
    else if (name(t) === 'ListScene') await press('b', 60, 300);
    else await sleep(80);
  }
  const menu = top();
  if (!menu.options?.includes(opt)) { friction(`biotech: could not reach ${opt}`); return false; }
  const mi = menu.options.indexOf(opt);
  let c = 0; while (menu.cursor !== mi && c++ < 10) await press(menu.cursor < mi ? 'down' : 'up', 40, 90);
  await press('a', 60, 400);
  return true;
}

// BIOTECH > MIX: essences from different families. Prefer a set whose known
// properties should react; otherwise try an unknown pair (that is how you
// learn the properties).
async function mixEssences() {
  const st = g().state;
  for (let round = 0; round < 4; round++) {
    const piles = essencePiles(st);
    if (piles.length < 2) return;
    let best = null;
    for (let i = 0; i < piles.length; i++) for (let j = i + 1; j < piles.length; j++) {
      if (piles[i].sp.family === piles[j].sp.family) continue;
      const pair = [i, j], sps = pair.map((k) => piles[k].sp);
      const known = sps.every((sp) => essenceKnown(st, sp.family));
      const score = known ? (mixResult(sps).length ? 3 : 0) : 1;
      if (!best || score > best.score) best = { pair, score };
    }
    if (!best || best.score === 0) return;
    if (!(await biotechOption('MIX'))) return;
    const list = top();
    if (name(list) !== 'ListScene') return;
    for (const k of best.pair) { let s = 0; while (list.cursor !== k && s++ < 20) await press('down', 40, 90); await press('a', 50, 150); }
    const items0 = JSON.stringify(st.items || {});
    await press('start', 60, 400);
    let n = 0; while (top().pages && n++ < 10) { capture(); await press('a', 50, 150); }
    const made = JSON.stringify(st.items || {}) !== items0;
    S.stats.mixes = (S.stats.mixes || 0) + 1;
    if (made) S.stats.mixed = (S.stats.mixed || 0) + 1;
    say(`mix ${best.pair.map((k) => piles[k].sp.name).join('+')}: ${made ? 'made ' + Object.keys(st.items).join(', ') : 'sludge (properties learned)'}`);
  }
}

// MARKET > PHARMACY > SELL MEDICINES: sell mixed medicines, keeping one of
// each to treat sick animals.
async function sellMedicines() {
  const st = g().state;
  for (let n = 0; n < 30 && !top().options?.includes('PHARMACY'); n++) { if (top().pages) { capture(); await press('a', 50, 170); } else await sleep(80); }
  const menu = top();
  if (!menu.options?.includes('PHARMACY')) return;
  const extra = () => Object.entries(st.items || {}).filter(([, n]) => n > 1).length;
  if (!extra()) return;
  const m0 = money(st);
  let c = 0; while (menu.cursor !== 1 && c++ < 10) await press(menu.cursor < 1 ? 'down' : 'up', 40, 90);
  await press('a', 60, 400);
  for (let n = 0; n < 10 && name(top()) !== 'ListScene'; n++) { if (top().pages) { capture(); await press('a', 50, 170); } else await sleep(80); }
  const list = top();
  if (name(list) !== 'ListScene') { friction('pharmacy list did not open'); return; }
  const si = list.items.indexOf('sell');
  let s = 0; while (list.cursor !== si && s++ < 20) await press('down', 40, 90);
  await press('a', 60, 400);
  for (let k = 0; k < 20; k++) {
    const ch = top();
    if (!ch.options) break;
    const want = ch.options.findIndex((o) => { const m = / x(\d+) /.exec(o); return m && Number(m[1]) > 1; });
    if (want < 0) { let b = 0; while (ch.cursor !== ch.options.length - 1 && b++ < 12) await press('down', 40, 90); await press('a', 60, 300); break; }
    let t = 0; while (ch.cursor !== want && t++ < 12) await press(ch.cursor < want ? 'down' : 'up', 40, 90);
    await press('a', 60, 300);
  }
  if (name(top()) === 'ListScene') await press('b', 60, 300);
  S.stats.medsSold = (S.stats.medsSold || 0) + (money(st) - m0);
  say(`pharmacy: sold medicines for ${money(st) - m0} cr (kept ${Object.entries(st.items || {}).map(([k, n]) => `${k} x${n}`).join(', ')})`);
}

// BIOTECH > MACHINES: turn spare parts into products.
async function machines(room) {
  const st = g().state;
  if (!(await biotechOption('MACHINES'))) return;
  let made = 0;
  for (let k = 0; k < 40; k++) {
    const list = top();
    if (name(list) !== 'ListScene') { if (list.pages) { capture(); await press('a', 50, 170); continue; } break; }
    const want = list.items.findIndex((fam) => familyKnowledge(st, fam).parts > keepParts(st, fam));
    if (want < 0) { await press('b', 60, 300); break; }
    let s = 0; while (list.cursor !== want && s++ < 20) await press('down', 40, 90);
    await press('a', 60, 350);
    made++;
    let n = 0; while (top().pages && n++ < 10) { capture(); await press('a', 50, 150); }
  }
  if (made) { S.stats.products = (S.stats.products || 0) + made; say(`machines: ${made} products (${(st.products || []).reduce((a, p) => a + p.value, 0)} cr held)`); }
}

async function townTour(first) {
  const o = ow(), n = nearestTown(o.world, o.player.x, o.player.y);
  if (!n) { friction('no town nearby'); return; }
  const town = n.town, B = town.buildings;
  say(`— TOWN TOUR: ${town.name} (${n.d} steps ${n.dir}) —`);
  const lab = B.find((b) => b.lab), shop = B.find((b) => b.shop), bio = B.find((b) => b.bio), test = B.find((b) => b.test), train = B.find((b) => b.train);
  if (lab) await visit(town, lab, 'field station', 'scientist', planner(['PUBLISH', 'BYE']));
  if (S.strategy === 'farm') {
    await farms();
    if (bio) await visit(town, bio, 'biotech lab', 'engineer', exitIndex);
    if (shop) await visit(town, shop, 'market', 'clerk', planner(['SELL PRODUCTS', 'SELL ALL', 'SELL SPARES', 'BUY', buySwabs, 'BYE']));
  } else {
    if (shop) await visit(town, shop, 'market', 'clerk', planner(['SELL SPARES', 'SELL PRODUCTS', 'SELL ALL', 'BUY', buySwabs, 'BYE']));
    if (bio) await visit(town, bio, 'biotech lab', 'engineer', exitIndex);
  }
  if (first) {
    if (test) await visit(town, test, 'testing station', 'assessor', planner(['MY PROFILE', 'BYE'])); // never EXPORT (it downloads a file)
    if (train) await visit(town, train, 'railway station', 'ticket', planner(['CANCEL']));
    await noticeBoard(town);
    const houses = B.filter((b) => !b.lab && !b.shop && !b.bio && !b.test && !b.train).slice(0, 2);
    for (const h of houses) {
      const gifts = Object.keys(g().state.gifts || {}).length;
      await visit(town, h, 'house', 'resident', exitIndex);
      if (Object.keys(g().state.gifts || {}).length > gifts) S.stats.gifts++;
    }
  }
}

async function noticeBoard(town) {
  const o = ow();
  let spot = null;
  for (let y = town.bounds.y0; y <= town.bounds.y1 && !spot; y++) for (let x = town.bounds.x0; x <= town.bounds.x1; x++) if (o.world.tile(x, y) === T.BOARD_Q) { spot = [x, y]; break; }
  if (!spot) { friction('town has no notice board'); return; }
  const p0 = S.presses, n0 = S.texts.length;
  S.hurry = true;
  const ok = await walkTo((x, y) => x === spot[0] && y === spot[1] + 1, 'notice board');
  S.hurry = false;
  if (!ok) return;
  await face(o, 'up');
  await press('a', 60, 400);
  let took = false;
  await settle(o, (opts) => { if (!took && opts.length > 1 && !opts[0].startsWith('[taken]') && !EXIT.test(opts[0])) { took = true; return 0; } return exitIndex(opts); });
  S.stats.buildings['notice board'] = { visits: 1, presses: S.presses - p0, took, said: S.texts.slice(n0).join(' | ').slice(0, 300) };
  say(`notice board: ${took ? 'took an adventure' : 'nothing taken'}`);
}

// ---------------------------------------------------------------- long game
// Darwin's notebook: the bot reads the page like a careful student would.
// Refutation questions: the new note breaks the idea (NO). Diagnosis: examine
// until one disease fits every symptom seen, then name it. Otherwise it reads
// the rows it can check, and guesses the rest (logged as guesses).
async function notebook(nb) {
  const q = nb.q;
  let pick = Math.floor(Math.random() * q.options.length), how = 'guess';
  if (q.options.join() === 'YES,NO') { pick = 1; how = 'refute'; }
  const seen = nb.sections.find((x) => x.label === 'SYMPTOMS SEEN')?.rows.map((r) => r.text) || [];
  const table = nb.sections.find((x) => x.label === 'DISEASES AND THEIR SYMPTOMS')?.rows.map((r) => r.text) || [];
  const fit = table.map((t, i) => [i, t]).filter(([, t]) => seen.every((s) => t.split(': ')[1].split(', ').includes(s)));
  if (q.options.join() === 'EXAMINE,DIAGNOSE') { pick = fit.length > 1 ? 0 : 1; how = 'diag'; }
  else if (table.length && q.options.length === table.length) { pick = fit[0]?.[0] ?? 0; how = 'diag'; }
  (S.stats.notebook ||= []).push({ q: q.prompt.slice(0, 60), how });
  let s = 0; while (q.cursor !== pick && s++ < 8) await press('down', 40, 90);
  await press('a', 60, 350);
}

async function meetDarwin() {
  const o = ow(), d = o.darwin;
  if (!d || top() !== o) return;
  const st = g().state, D = st.darwin || {};
  const ok = await walkTo((x, y) => Math.abs(x - d.x) + Math.abs(y - d.y) === 1, 'Darwin');
  if (!ok || !o.darwin || top() !== o) { await settle(o); return; }
  await face(o, dirTo(o.player, d.x, d.y));
  const c0 = (D.challenges?.count ?? 0);
  await press('a', 60, 400);
  await settle(o);
  S.stats.darwin = (S.stats.darwin || 0) + 1;
  const last = (st.log || []).slice(-4).map((e) => e.text || e).join(' | ');
  say(`DARWIN: ${last.slice(0, 120)}`);
}

const genAt = (x, y) => { const o = g().world.origin; return Math.floor(Math.hypot(x - o.x, y - o.y) / TIER_DISTANCE); };

// Take a train to the farthest station we can afford (keeping a reserve).
async function trainFar(reserve = 30) {
  const o = ow(), n = nearestTown(o.world, o.player.x, o.player.y), town = n.town;
  const bd = town.buildings.find((b) => b.train);
  if (!bd) { friction(`${town.name} has no railway station`); return false; }
  const st = g().state, list = destinations(g().world, town);
  const O = g().world.origin, far = (t) => Math.hypot(t.x - O.x, t.y - O.y);
  const options = list.map((f) => ({ f, gen: genAt(f.town.x, f.town.y), r: far(f.town) })).filter((x) => (st.bag.pass || 0) > 0 || money(st) - x.f.fare >= reserve);
  if (!options.length) { friction(`cannot afford a train from ${town.name} (${money(st)} cr)`); return false; }
  options.sort((a, b) => b.r - a.r); // always outward, away from the first outpost
  if (options[0].r <= far(town) + 20) { say(`no station farther out than ${town.name}`); return 'edge'; }
  if (options[0].r <= far(town)) say(`no station farther out than ${town.name}: ${list.map((f) => `${f.town.name} ${Math.round(far(f.town))}`).join(', ')} vs ${Math.round(far(town))}`);
  const want = options[0], label = `${want.f.express ? 'EXPRESS ' : ''}${want.f.town.name} ${want.f.dir}`.slice(0, 24);
  S.hurry = true;
  const room = await enter(town, bd, 'railway station');
  S.hurry = false;
  if (!room) return false;
  if (!(await talk(room, 'ticket'))) { await leave(room); return false; }
  const m0 = money(st);
  await settle(o, (opts) => { const i = opts.indexOf(label); return i >= 0 ? i : exitIndex(opts); });
  await sleep(1200);
  // v4: the train pulls in, you board, it rides along the map, and you step
  // off onto the other platform: wait for all of it, then leave the station
  const landed = () => g().scenes.some((x) => name(x) === 'InteriorScene' && x.town === want.f.town && !x.script && !x.train);
  for (let k = 0; k < 400 && !landed(); k++) await sleep(200);
  await settle(o);
  const off = g().scenes.find((x) => name(x) === 'InteriorScene');
  if (off) await leave(off);
  const now = nearestTown(o.world, o.player.x, o.player.y).town;
  const ok = now.name === want.f.town.name;
  say(`TRAIN ${town.name} -> ${want.f.town.name} (gen ${want.gen}, ${m0 - money(st)} cr): ${ok ? 'arrived' : 'FAILED'}`);
  if (!ok) { friction(`train to ${want.f.town.name} failed`); const r = g().scenes.find((x) => name(x) === 'InteriorScene'); if (r) await leave(r); }
  return ok;
}

// What the world looks like at this stop: species met here and how hard their rules are.
function snapshot(label) {
  const st = g().state, o = ow(), p = o.player;
  const here = Object.entries(st.journal).map(([id, e]) => ({ sp: speciesById(st.seed, id), e })).filter((x) => x.sp.kind !== 'plant');
  const tiers = here.map((x) => x.sp.tier);
  const open = here.flatMap((x) => Object.entries(x.e.beh || {}).map(([k, r]) => ({ sp: x.sp, k, r })));
  const done = open.filter((x) => x.r.status === 'done');
  const skills = Object.fromEntries(CONSTRUCTS.map((c) => { const s = summary(st, c.id); return [c.id, s.n >= 3 ? s.label : `(${s.n})`]; }));
  const row = { label, t: Math.round(st.playTime), gen: genAt(p.x, p.y), town: nearestTown(o.world, p.x, p.y).town.name, money: money(st), farms: (st.farms || []).length,
    species: here.length, maxTier: Math.max(0, ...tiers), rulesDone: done.length, rulesOpen: open.length - done.length, papers: st.papers || 0,
    hardest: done.sort((a, b) => b.sp.tier - a.sp.tier)[0] ? `${done[0].sp.name} t${done[0].sp.tier}: ${behaviourFor(done[0].sp, done[0].k).ruleText(done[0].sp, done[0].r.hyp || {})}`.slice(0, 120) : '', skills, trips: st.trips || 0, pet: st.pet?.name || '' };
  (S.journey ||= []).push(row);
  say(`STOP ${label}: gen ${row.gen} @${row.town}, ${row.money} cr, rules ${row.rulesDone}/${row.rulesDone + row.rulesOpen}, max tier ${row.maxTier}`);
  return row;
}

// ---------------------------------------------------------------- crossing the sea
const swimPick = (opts) => (opts.includes('SWIM') ? opts.indexOf('SWIM') : opts.includes('SNORKEL') ? opts.indexOf('STAY') : exitIndex(opts));
async function startSwim(o, d) {
  await face(o, d);
  await press('a', 60, 300);
  await settle(o, swimPick);
  for (let k = 0; k < 20 && o.player.moving; k++) await sleep(60);
  return o.player.swimming;
}
// Long-distance travel, overland and by swimming, in legs of ~18 tiles.
async function travelTo(tx, ty, label, until = null, maxLegs = 400) {
  const t0 = performance.now(), st = g().state;
  for (let leg = 0; leg < maxLegs && !S.stopped; leg++) {
    const o = ow();
    if (top() !== o) { await settle(o, swimPick); continue; }
    const p = o.player;
    if (until?.(p.x, p.y) || Math.hypot(tx - p.x, ty - p.y) < 4) { say(`${label}: arrived in ${Math.round((performance.now() - t0) / 1000)}s`); return true; }
    const dx = tx - p.x, dy = ty - p.y, dist = Math.hypot(dx, dy), k = Math.min(1, 18 / dist);
    const wx = Math.round(p.x + dx * k), wy = Math.round(p.y + dy * k);
    const passable = (x, y) => { const t = o.world.tile(x, y); return t === T.WATER ? false : o.blocked(x, y, p); };
    const r = bfs(p, (x, y) => Math.abs(x - wx) + Math.abs(y - wy) <= 3, (x, y) => (o.world.tile(x, y) === T.WATER ? !!o.npcs.find((n) => n.x === x && n.y === y) : o.blocked(x, y, p)), 5000);
    if (!r) { friction(`${label}: no way forward at ${p.x},${p.y}`); return false; }
    for (const [x, y] of r) {
      if (top() !== o) break;
      if (o.world.tile(x, y) === T.WATER && !p.swimming) {
        if (!(await startSwim(o, dirTo(p, x, y)))) { friction(`${label}: could not start swimming`); return false; }
        S.stats.swims = (S.stats.swims || 0) + 1;
        if (p.x === x && p.y === y) continue;
      }
      if (!(await step(o, x, y))) break;
      if (until?.(p.x, p.y)) break;
    }
    if (leg % 10 === 9) say(`${label}: ${Math.round(Math.hypot(tx - p.x, ty - p.y))} tiles to go (${p.swimming ? 'swimming' : 'on foot'}, ${continentAt(g().world.seed, p.x, p.y).name})`);
  }
  friction(`${label}: gave up`);
  return false;
}

// Swim to the next continent outward, then walk to its nearest town.
async function crossSea() {
  const o = ow(), p = o.player, W = g().world, O = W.origin;
  const home = continentAt(W.seed, p.x, p.y);
  let hx = p.x - O.x, hy = p.y - O.y; const n = Math.hypot(hx, hy);
  if (n < 50) { hx = -1; hy = 0; } else { hx /= n; hy /= n; }
  const tx = Math.round(p.x + hx * 900), ty = Math.round(p.y + hy * 900);
  say(`— CROSSING THE SEA from ${home.name} heading ${hx.toFixed(2)},${hy.toFixed(2)} —`);
  const landed = (x, y) => { const c = continentAt(W.seed, x, y); return c.name !== home.name && !isOcean(W.seed, x, y) && W.tile(x, y) !== T.WATER; };
  const ok = await travelTo(tx, ty, 'sea crossing', landed, 600);
  if (!ok) return false;
  const c = continentAt(W.seed, o.player.x, o.player.y);
  say(`LANDED on ${c.name} (${c.climate}), gen ${genAt(o.player.x, o.player.y)}`);
  (S.stats.continents ||= []).push(c.name);
  const nt = nearestTown(W, o.player.x, o.player.y);
  if (!nt) { friction(`no town found on ${c.name}`); return true; }
  const door = nt.town.buildings.find((b) => b.lab)?.door || { x: nt.town.x, y: nt.town.y };
  await travelTo(door.x, door.y + 2, `walk to ${nt.town.name}`, null, 120);
  return true;
}

// FOCUS on the species met most often (2-3 of them), like a player would from the journal.
function setFocus(n = 3) {
  const st = g().state;
  const list = Object.entries(st.journal).map(([id, e]) => ({ sp: speciesById(st.seed, id), e })).filter((x) => x.sp.kind !== 'plant' && !stewardOf(st, x.sp.id));
  list.sort((a, b) => (b.e.seen || 0) - (a.e.seen || 0));
  st.focus = list.slice(0, n).map((x) => x.sp.id);
  say(`FOCUS: ${list.slice(0, n).map((x) => x.sp.name).join(', ')}`);
}

export async function longRun({ early = 6, hops = 10, fieldsPerStop = 2 } = {}) {
  S.stopped = false; S.strategy = 'farm';
  const t0 = performance.now();
  window.addEventListener('error', (e) => friction('JS error: ' + e.message));
  window.addEventListener('unhandledrejection', (e) => friction('JS rejection: ' + (e.reason?.message || e.reason)));
  try {
    await settle(ow());
    // EARLY: meet things, focus, farm
    for (let c = 0; c < early && !S.stopped; c++) {
      say(`===== EARLY ${c + 1} =====`);
      await field(2, 8);
      if (c === 0 || (g().state.focus || []).every((id) => stewardOf(g().state, id))) setFocus(3);
      await meetDarwin();
      await townTour(c === 0);
      snapshot(`early ${c + 1}`);
      if ((g().state.farms || []).length >= 3) break;
    }
    // MID / LATE: travel ever farther
    for (let h = 0; h < hops && !S.stopped; h++) {
      say(`===== HOP ${h + 1} =====`);
      g().state.focus = [];
      const moved = await trainFar();
      if (moved === 'edge' || !moved) { if (!(await crossSea())) { await field(2, 8); await townTour(false); continue; } }
      const town = nearestTown(ow().world, ow().player.x, ow().player.y).town;
      await noticeBoard(town);
      for (let k = 0; k < fieldsPerStop && !S.stopped; k++) { await field(2, 8); await meetDarwin(); }
      await townTour(false);
      snapshot(`hop ${h + 1}`);
    }
  } catch (err) { say('ERROR ' + err.message); friction('ERROR ' + err.message); console.error(err); }
  S.stats.secs = Math.round((performance.now() - t0) / 1000);
  S.finished = true;
  return report();
}

// ---------------------------------------------------------------- public
export async function newGame(seed = 4242) {
  localStorage.removeItem('infinity-darwin-save-v4-papers');
  const f = await import('/src/scenes/flow.js');
  f.newGame(g(), seed);
  await sleep(400);
}

export async function run({ cycles = 3, strategy = 'papers' } = {}) {
  S.stopped = false;
  S.strategy = strategy;
  const t0 = performance.now();
  try {
    await settle(ow());
    ledger('start');
    for (let c = 0; c < cycles && !S.stopped; c++) {
      say(`===== CYCLE ${c + 1} =====`);
      await field(2, 8);
      await townTour(c === 0);
    }
  } catch (err) { say('ERROR ' + err.message); console.error(err); }
  S.stats.secs = Math.round((performance.now() - t0) / 1000);
  say(`done: ${S.stats.secs}s, ${S.presses} presses`);
  S.finished = true;
  return report();
}

// Just the money end of the farm loop: biotech (machines) and market (sell).
export async function sell() {
  S.stopped = false; S.strategy = 'farm';
  const o = ow(), n = nearestTown(o.world, o.player.x, o.player.y), B = n.town.buildings;
  const bio = B.find((b) => b.bio), shop = B.find((b) => b.shop);
  if (bio) await visit(n.town, bio, 'biotech lab', 'engineer', exitIndex);
  if (shop) await visit(n.town, shop, 'market', 'clerk', planner(['SELL PRODUCTS', 'SELL ALL', 'BYE']));
  return report();
}

export function stop() { S.stopped = true; }
// The moving parts, for scripted runs (tools/record.js tours).
export const H = { press, settle, walkTo, enter, talk, leave, face, step, bfs, travelTo, startSwim, sleep, ow, top, planner, encounter, say };
export function report() {
  const st = g().state;
  return { journey: S.journey, friction: S.friction, stats: S.stats, presses: S.presses, money: money(st), swabs: st.bag.swab, papers: st.papers, published: st.published };
}
