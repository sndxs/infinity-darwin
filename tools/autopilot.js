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
import { speciesById } from '/src/species.js';

const g = () => window.game;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const CODES = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', a: 'KeyZ', b: 'KeyX', run: 'ShiftLeft', start: 'Enter' };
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
      const [dx, dy] = ok[Math.floor(Math.random() * ok.length)] || [0, 1];
      await step(o, p.x + dx, p.y + dy);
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
  if (room) await settle(room);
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

// ---------------------------------------------------------------- public
export async function newGame(seed = 4242) {
  localStorage.removeItem('infinity-darwin-save-v3-oceana');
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
export function report() {
  const st = g().state;
  return { friction: S.friction, stats: S.stats, presses: S.presses, money: money(st), swabs: st.bag.swab, papers: st.papers, published: st.published };
}
