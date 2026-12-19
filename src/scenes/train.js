// Railway stations: travel quickly to other towns with a station, near and far.
// Farther stations mean more evolved generations of species (and pricier tickets).
import { REGION } from '../config.js';
import { TIER_DISTANCE } from '../species.js';
import { ChoiceScene } from './dialog.js';
import { audio } from '../audio.js';
import { money, addMoney, moneyBox, CURRENCY } from './market.js';
import { evidence, once, logEvent } from '../ecd/model.js';
import { saveGame } from '../save.js';
import { hash32 } from '../rng.js';
import { coastDistance } from '../gen/geo.js';
import { railLeg, stationSpur } from '../gen/rails.js';
import { InteriorScene } from './interior.js';
import { playerPal } from '../avatar.js';
import { T as tr } from '../i18n.js';

// a compass point in the player's language ("compass NE" keys: a bare "N" or "S" would be too easy to mistake)
const dirName = (x) => { const t = tr(`compass ${x}`); return t === `compass ${x}` ? x : t; };
const COMPASS = (dx, dy) => {
  const a = Math.atan2(dy, dx) * 180 / Math.PI;
  return ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][Math.round(((a + 360) % 360) / 45) % 8];
};

// Stations reachable from `town`: the 4 nearest lines plus one EXPRESS far away.
export function destinations(world, town) {
  const rx0 = Math.floor(town.x / REGION), ry0 = Math.floor(town.y / REGION);
  const found = [];
  const R = 12;
  for (let ry = ry0 - R; ry <= ry0 + R; ry++) {
    for (let rx = rx0 - R; rx <= rx0 + R; rx++) {
      if (rx === rx0 && ry === ry0) continue;
      const t = world.node(rx, ry).town;
      if (!t || !t.train) continue;
      if (t === town) continue;
      if (world.node(rx, ry).continent !== world.node(rx0, ry0).continent) continue; // no railway across the sea
      const d = Math.hypot(rx - rx0, ry - ry0);
      found.push({ town: t, d, dir: COMPASS(rx - rx0, ry - ry0) });
    }
  }
  found.sort((a, b) => a.d - b.d);
  const near = found.slice(0, 4);
  const far = found.filter((f) => f.d >= 7);
  if (far.length) near.push({ ...far[Math.floor(far.length / 2)], express: true });
  // every station has a line to the capital
  const cap = found.find((f) => f.town.capital);
  if (cap && !near.some((f) => f.town === cap.town)) near.unshift(cap);
  return near.map((f) => ({ ...f, fare: Math.round(8 + f.d * (f.express ? 5 : 6)) }));
}

export function openTrain(game, interior) {
  const st = game.state;
  const here = interior.town;
  const list = destinations(game.world, here);
  if (!list.length) { game.say('The tracks are being repaired. No trains today.'); return; }
  const o = game.world.origin;
  const genOf = (t) => Math.floor(Math.hypot(t.x - o.x, t.y - o.y) / TIER_DISTANCE);
  // the end of the line: beyond it, only the sea (and older lineages on other continents)
  const far = (t) => Math.hypot(t.x - o.x, t.y - o.y);
  const edge = list.every((f) => far(f.town) <= far(here) + 20);
  const hello = edge
    ? ['Welcome aboard! This is as far out as the railway goes.', 'Beyond the coast lie other continents, with whole families of creatures you have never seen. The rails do not cross the sea: take the FERRY from a HARBOUR on the coast.', 'Where would you like to go?']
    : ['Welcome aboard! Where would you like to go?'];
  game.say(hello, () => game.push(new ChoiceScene(game, {
    x: 4, y: 26, w: 168, size: 6, lineH: 11,
    options: [...list.map((f) => `${f.express ? `${tr('EXPRESS')} ` : ''}${f.town.name} ${dirName(f.dir)}`.slice(0, 24)), 'CANCEL'],
    drawExtra: (ui, cur) => {
      moneyBox(ui, st);
      ui.text(`PASSES: ${st.bag.pass || 0}`, 110, 9, { size: 6 });
      list.forEach((f, i) => ui.text(`${f.fare}`, 150, 32 + i * 11, { size: 6, color: '#97640f' }));
      const f = list[cur];
      ui.box(0, 104, 176, 40);
      if (f) {
        ui.text(`${Math.round(f.d * REGION)} tiles ${dirName(f.dir)} - ${f.express ? 'express line' : 'local line'}`, 8, 110, { size: 6 });
        ui.text(`Fare ${f.fare} ${CURRENCY} or 1 PASS. Species there: SPLIT ${genOf(f.town)}`, 8, 121, { size: 6, color: '#736e62' });
      }
    },
    onSelect: (i) => {
      const f = list[i];
      if (!f) return;
      const pay = () => {
        if ((st.bag.pass || 0) > 0) { st.bag.pass--; return 'You show your TRAIN PASS.'; }
        if (money(st) >= f.fare) { addMoney(st, -f.fare); return `You pay ${f.fare} ${CURRENCY}.`; }
        return null;
      };
      const how = pay();
      if (!how) { game.say(`The ticket costs ${f.fare} ${CURRENCY}. Publish papers or apply for funding at a LIBRARY computer.`); return; }
      game.say([how, `All aboard for ${f.town.name}!`], () => travel(game, interior, f.town));
    },
  })));
}

// ---------------------------------------------------------------- the ride
// The train runs on the railway's own lines (gen/rails.js): out of the
// station's side wall along its spur, then from junction to junction (a
// shortest path over the rail grid), and in along the other town's spur.
export function railRoute(world, from, to) {
  const [x0, y0, x1, y1] = [from.rx, from.ry, to.rx, to.ry];
  const lo = { x: Math.min(x0, x1) - 3, y: Math.min(y0, y1) - 3 }, hi = { x: Math.max(x0, x1) + 3, y: Math.max(y0, y1) + 3 };
  const key = (i, j) => `${i},${j}`, prev = new Map([[key(x0, y0), null]]), q = [[x0, y0]];
  while (q.length) {
    const [i, j] = q.shift();
    if (i === x1 && j === y1) break;
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const ni = i + di, nj = j + dj;
      if (ni < lo.x || nj < lo.y || ni > hi.x || nj > hi.y || prev.has(key(ni, nj))) continue;
      const L = railLeg(world, i, j, di, dj);
      if (!L) continue;
      prev.set(key(ni, nj), { i, j, L });
      q.push([ni, nj]);
    }
  }
  const sa = stationSpur(from), sz = stationSpur(to);
  if (!prev.has(key(x1, y1)) || !sa || !sz) return null;
  const legs = [];
  for (let k = key(x1, y1), p; (p = prev.get(k)); k = key(p.i, p.j)) legs.unshift(p.L);
  const out = [...sa];
  for (const L of legs) out.push(...L.slice(1));
  out.push(...sz.slice().reverse().slice(1));
  return out;
}

// The ferry sails from berth to berth over open water: a breadth-first search
// on a coarse grid of the sea, keeping a tile or more off the coast (only near
// the two piers may it come close), then the string is pulled straight.
const STEP = 3;
export function seaRoute(world, fromB, toB) {
  const a = fromB.berth, z = toB.berth;
  if (!a || !z) return null;
  const cdc = new Map();
  const cd = (x, y) => { const k = x * 65536 + y; let v = cdc.get(k); if (v === undefined) cdc.set(k, (v = coastDistance(world.seed, x, y))); return v; };
  const nearPier = (x, y) => Math.max(Math.abs(x - a.x), Math.abs(y - a.y)) <= 6 || Math.max(Math.abs(x - z.x), Math.abs(y - z.y)) <= 6;
  const ok = (x, y) => { const c = cd(x, y); return c < -1.5 || (c < 0 && nearPier(x, y)); };
  const clear = (p, q2) => { const n = Math.max(1, Math.ceil(Math.hypot(q2.x - p.x, q2.y - p.y) * 1.5)); for (let s = 0; s <= n; s++) if (!ok(Math.round(p.x + (q2.x - p.x) * s / n), Math.round(p.y + (q2.y - p.y) * s / n))) return false; return true; };
  const M = 40, gx0 = Math.min(a.x, z.x) - M, gy0 = Math.min(a.y, z.y) - M;
  const GW = Math.ceil((Math.abs(a.x - z.x) + 2 * M) / STEP) + 1, GH = Math.ceil((Math.abs(a.y - z.y) + 2 * M) / STEP) + 1;
  if (GW * GH > 200000) return null;
  const pt = (k) => ({ x: gx0 + (k % GW) * STEP, y: gy0 + Math.floor(k / GW) * STEP });
  const wet = new Int8Array(GW * GH).fill(-1), prev = new Int32Array(GW * GH).fill(-2);
  const isWet = (k) => { if (wet[k] < 0) { const p = pt(k); wet[k] = ok(p.x, p.y) ? 1 : 0; } return wet[k] === 1; };
  const cellsNear = (p) => {
    const out = [], ci = Math.round((p.x - gx0) / STEP), cj = Math.round((p.y - gy0) / STEP);
    for (let dj = -2; dj <= 2; dj++) for (let di = -2; di <= 2; di++) { const i = ci + di, j = cj + dj; if (i >= 0 && j >= 0 && i < GW && j < GH) out.push(j * GW + i); }
    return out;
  };
  const q = [];
  for (const k of cellsNear(a)) if (isWet(k) && clear(a, pt(k))) { prev[k] = -1; q.push(k); }
  const goal = new Set(cellsNear(z).filter((k) => isWet(k) && clear(pt(k), z)));
  let found = -1;
  for (let h = 0; h < q.length && found < 0; h++) {
    const k = q[h], i = k % GW, j = (k - i) / GW;
    if (goal.has(k)) { found = k; break; }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj, nk = nj * GW + ni;
      if (ni < 0 || nj < 0 || ni >= GW || nj >= GH || prev[nk] !== -2 || !isWet(nk)) continue;
      prev[nk] = k; q.push(nk);
    }
  }
  if (found < 0) return null;
  const P = [];
  for (let k = found; k >= 0; k = prev[k]) P.unshift(pt(k));
  P.unshift(a); P.push(z);
  // pull the string: from each kept point, jump to the farthest point in clear water
  const out = [a];
  for (let i = 0; i < P.length - 1;) {
    let j = i + 1;
    for (let k = Math.min(P.length - 1, i + 60); k > i + 1; k--) if (clear(P[i], P[k])) { j = k; break; }
    out.push(P[j]); i = j;
  }
  return out;
}

// Ride along a path on the overworld (the scene draws the train or the boat).
function ride(game, interior, kind, path, done) {
  const ow = interior.outside;
  game.fade(() => {
    game.pop(); // out of the station or the harbour
    ow.startRide(kind, path, done);
  }, 0.5);
}

function travel(game, interior, town) {
  const st = game.state;
  const path = railRoute(game.world, interior.town, town);
  const station = town.buildings.find((b) => b.train);
  const welcome = () => {
    st.trips = (st.trips || 0) + 1;
    if (once(st, `town:${town.rx},${town.ry}`)) evidence(st, 'explore', true, `${town.name} (train)`);
    logEvent(st, `Took the train to ${town.name}`);
    saveGame(st);
    game.say([`Choo choo! You arrive in ${town.name}.`]);
  };
  // you step off the train onto the platform of the other station
  const arrive = () => {
    const ow = interior.outside;
    ow.teleport(station.door.x, station.door.y + 1);
    ow.player.dir = 'down';
    game.push(new InteriorScene(game, ow, town, station, playerPal(st), { arriving: welcome }));
  };
  audio.sfx('confirm');
  if (!path) { game.fade(() => { game.pop(); arrive(); }, 0.9); return; }
  // the train pulls in, you walk on board, it pulls out: then the trip on the map
  interior.boardTrain(() => ride(game, interior, 'train', path, () => game.fade(arrive, 0.4)));
}

// ---------------------------------------------------------------- the ferry
// Harbours in reach: the nearest ones along this coast and across the sea.
export function harbours(world, town) {
  const rx0 = town.rx, ry0 = town.ry, R = 9, out = [];
  const cont = world.node(rx0, ry0).continent;
  for (let ry = ry0 - R; ry <= ry0 + R; ry++) for (let rx = rx0 - R; rx <= rx0 + R; rx++) {
    if (rx === rx0 && ry === ry0) continue;
    const t = world.node(rx, ry).town;
    if (!t?.boathouse?.ferry) continue;
    const d = Math.hypot(rx - rx0, ry - ry0);
    out.push({ town: t, d, dir: COMPASS(rx - rx0, ry - ry0), abroad: world.node(rx, ry).continent !== cont });
  }
  out.sort((a, b) => a.d - b.d);
  const list = [...out.filter((f) => !f.abroad).slice(0, 3), ...out.filter((f) => f.abroad).slice(0, 3)];
  return list.sort((a, b) => a.d - b.d).map((f) => ({ ...f, fare: Math.round(10 + f.d * 7) }));
}

export function openFerry(game, interior) {
  const st = game.state, here = interior.town;
  // only the harbours the ferry can really sail to (open water all the way)
  const list = harbours(game.world, here).map((f) => ({ ...f, path: seaRoute(game.world, interior.building, f.town.boathouse) })).filter((f) => f.path);
  if (!list.length) { game.say('"No ferry sails from this harbour: the open sea here is too wide for our boats."'); return; }
  game.say(['"Welcome aboard! The ferry sails along the coast, and across the sea to other lands."', '"Where would you like to go?"'], () => game.push(new ChoiceScene(game, {
    x: 4, y: 26, w: 168, size: 6, lineH: 11,
    options: [...list.map((f) => `${f.abroad ? `${tr('ACROSS:')} ` : ''}${f.town.name} ${dirName(f.dir)}`.slice(0, 24)), 'CANCEL'],
    drawExtra: (ui, cur) => {
      moneyBox(ui, st);
      list.forEach((f, i) => ui.text(`${f.fare}`, 150, 32 + i * 11, { size: 6, color: '#97640f' }));
      const f = list[cur];
      ui.box(0, 104, 176, 40);
      if (f) {
        ui.text(`${Math.round(f.d * REGION)} tiles ${dirName(f.dir)}${f.abroad ? ', another continent' : ', along the coast'}`, 8, 110, { size: 6 });
        ui.text(`Fare ${f.fare} ${CURRENCY}.${f.abroad ? ' New families of creatures there.' : ''}`, 8, 121, { size: 6, color: '#736e62' });
      }
    },
    onSelect: (i) => {
      const f = list[i];
      if (!f) return;
      if (money(st) < f.fare) { game.say(`The crossing costs ${f.fare} ${CURRENCY}. Publish papers or apply for funding at a LIBRARY computer.`); return; }
      const path = f.path;
      addMoney(st, -f.fare);
      const to = f.town.boathouse, here = interior.building;
      const arrive = () => {
        const ow = interior.outside, e = to.pierEnd;
        ow.teleport(e.x, e.y);
        ow.player.dir = e.x < to.berth.x ? 'left' : e.x > to.berth.x ? 'right' : e.y < to.berth.y ? 'up' : 'down'; // back toward the shore
        ow.player.dir = { left: 'right', right: 'left', up: 'down', down: 'up' }[ow.player.dir];
        ow.showBanner?.(`${f.town.name} HARBOUR`);
        st.trips = (st.trips || 0) + 1;
        if (once(st, `town:${f.town.rx},${f.town.ry}`)) evidence(st, 'explore', true, `${f.town.name} (ferry)`);
        logEvent(st, `Took the ferry to ${f.town.name}`);
        saveGame(st);
        game.say([`The ferry docks at the ${f.town.name} harbour.${f.abroad ? ' A new land: its creatures belong to families you have never seen.' : ''}`]);
      };
      // out of the office, down the jetty to the pier, on board, and away
      const walk = here.walk;
      audio.sfx('confirm');
      game.say([`You pay ${f.fare} ${CURRENCY}.`, `All aboard for ${f.town.name}! The ferry is waiting at the end of the pier.`], () => {
        const ow = interior.outside;
        game.fade(() => {
          game.pop();
          ow.teleport(walk[0].x, walk[0].y);
          ow.startRide('walk', walk, () => ow.startRide('boat', path, arrive, { from: here.berth, to: to.berth }));
        }, 0.5);
      });
    },
  })));
}
