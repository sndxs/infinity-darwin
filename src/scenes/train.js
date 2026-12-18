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
import { isOcean } from '../gen/geo.js';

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
    ? ['Welcome aboard! This is as far out as the railway goes.', 'Beyond the coast lie other continents, with more evolved species. The rails do not cross the sea: take the FERRY from a HARBOUR on the coast.', 'Where would you like to go?']
    : ['Welcome aboard! Where would you like to go?'];
  game.say(hello, () => game.push(new ChoiceScene(game, {
    x: 4, y: 26, w: 168, size: 6, lineH: 11,
    options: [...list.map((f) => `${f.express ? 'EXPRESS ' : ''}${f.town.name} ${f.dir}`.slice(0, 24)), 'CANCEL'],
    drawExtra: (ui, cur) => {
      moneyBox(ui, st);
      ui.text(`PASSES: ${st.bag.pass || 0}`, 110, 9, { size: 6 });
      list.forEach((f, i) => ui.text(`${f.fare}`, 150, 32 + i * 11, { size: 6, color: '#a06a10' }));
      const f = list[cur];
      ui.box(0, 104, 176, 40);
      if (f) {
        ui.text(`${Math.round(f.d * REGION)} tiles ${f.dir} - ${f.express ? 'express line' : 'local line'}`, 8, 110, { size: 6 });
        ui.text(`Fare ${f.fare} ${CURRENCY} or 1 PASS. Species there: GEN ${genOf(f.town)}`, 8, 121, { size: 6, color: '#9a9488' });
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
// The train runs on the rails laid along the roads (render.js draws them):
// from the station, down the main street, then from road node to road node.
// The route is a shortest path over the road grid, using only stretches that
// stay on land (the rails do not cross the sea).
const landCache = new Map();
function edgeLand(world, a, b, flip) {
  const k = `${a.rx},${a.ry}>${b.rx},${b.ry}`;
  if (landCache.has(k)) return landCache.get(k);
  let ok = !a.sea && !b.sea;
  const pts = legPoints(a, b, flip);
  for (let i = 0; ok && i < pts.length - 1; i++) {
    const p = pts[i], q = pts[i + 1], n = Math.max(1, Math.abs(q.x - p.x), Math.abs(q.y - p.y));
    for (let s = 0; s <= n && ok; s += 2) if (isOcean(world.seed, Math.round(p.x + (q.x - p.x) * s / n), Math.round(p.y + (q.y - p.y) * s / n))) ok = false;
  }
  if (landCache.size > 4000) landCache.clear();
  landCache.set(k, ok);
  return ok;
}
// the L-shaped road from node a to its east or south neighbour b (roads.js)
const legPoints = (a, b, flip) => (flip ? [{ x: a.x, y: a.y }, { x: b.x, y: a.y }, { x: b.x, y: b.y }] : [{ x: a.x, y: a.y }, { x: a.x, y: b.y }, { x: b.x, y: b.y }]);
function leg(world, i, j, di, dj) {
  // the road between (i, j) and its neighbour; roads are stored east/south
  const [ai, aj, bi, bj] = di + dj > 0 ? [i, j, i + di, j + dj] : [i + di, j + dj, i, j];
  const a = world.node(ai, aj), b = world.node(bi, bj);
  const flip = hash32(world.seed, ai, aj, bi > ai ? 1 : 2) & 1;
  if (!edgeLand(world, a, b, flip)) return null;
  const pts = legPoints(a, b, flip);
  return di + dj > 0 ? pts : pts.reverse();
}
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
      const L = leg(world, i, j, di, dj);
      if (!L) continue;
      prev.set(key(ni, nj), { i, j, L });
      q.push([ni, nj]);
    }
  }
  if (!prev.has(key(x1, y1))) return null;
  const legs = [];
  for (let k = key(x1, y1), p; (p = prev.get(k)); k = key(p.i, p.j)) legs.unshift(p.L);
  const out = [];
  const stationPath = (town) => { const st = town.buildings.find((b) => b.train); return [{ x: st.door.x, y: st.door.y + 1 }, { x: town.x, y: st.door.y + 1 }, { x: town.x, y: town.y }]; };
  out.push(...stationPath(from));
  for (const L of legs) out.push(...L.slice(1));
  out.push(...stationPath(to).reverse().slice(1));
  return out;
}

// The ferry: from the jetty out to sea, then along open water (a breadth-first
// search on a coarse grid of the ocean), to the other harbour.
const STEP = 3;
function nearestSea(world, x, y) {
  for (let r = 0; r <= 16; r++) for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
    if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
    if (isOcean(world.seed, x + dx, y + dy)) return { x: x + dx, y: y + dy };
  }
  return null;
}
const dockOf = (b) => ({ x: b.door.x, y: b.door.y + 1 + Math.max(0, (b.jetty || 0)) });
export function seaRoute(world, fromB, toB) {
  const a = nearestSea(world, dockOf(fromB).x, dockOf(fromB).y), z = nearestSea(world, dockOf(toB).x, dockOf(toB).y);
  if (!a || !z) return null;
  const M = 40, gx0 = Math.min(a.x, z.x) - M, gy0 = Math.min(a.y, z.y) - M;
  const GW = Math.ceil((Math.abs(a.x - z.x) + 2 * M) / STEP) + 1, GH = Math.ceil((Math.abs(a.y - z.y) + 2 * M) / STEP) + 1;
  if (GW * GH > 200000) return null;
  const cell = (x, y) => [Math.round((x - gx0) / STEP), Math.round((y - gy0) / STEP)];
  const wet = new Int8Array(GW * GH).fill(-1), prev = new Int32Array(GW * GH).fill(-2);
  const isWet = (i, j) => { const k = j * GW + i; if (wet[k] < 0) wet[k] = isOcean(world.seed, gx0 + i * STEP, gy0 + j * STEP) ? 1 : 0; return wet[k] === 1; };
  const [si, sj] = cell(a.x, a.y), [ti, tj] = cell(z.x, z.y);
  const q = [sj * GW + si]; prev[q[0]] = -1;
  let found = false;
  for (let h = 0; h < q.length; h++) {
    const k = q[h], i = k % GW, j = (k - i) / GW;
    if (Math.abs(i - ti) <= 1 && Math.abs(j - tj) <= 1) { found = k; break; }
    for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      const ni = i + di, nj = j + dj, nk = nj * GW + ni;
      if (ni < 0 || nj < 0 || ni >= GW || nj >= GH || prev[nk] !== -2 || !isWet(ni, nj)) continue;
      prev[nk] = k; q.push(nk);
    }
  }
  if (found === false) return null;
  const cells = [];
  for (let k = found; k >= 0; k = prev[k]) cells.unshift({ x: gx0 + (k % GW) * STEP, y: gy0 + Math.floor(k / GW) * STEP });
  // pull the string: keep a point only when the straight line past it would touch land
  const clear = (p, q2) => { const n = Math.max(1, Math.ceil(Math.hypot(q2.x - p.x, q2.y - p.y))); for (let s = 0; s <= n; s++) if (!isOcean(world.seed, Math.round(p.x + (q2.x - p.x) * s / n), Math.round(p.y + (q2.y - p.y) * s / n))) return false; return true; };
  const water = [a];
  for (let k = 1; k < cells.length; k++) if (!clear(water[water.length - 1], cells[k]) && k > 1) water.push(cells[k - 1]);
  water.push(z);
  const front = (b) => ({ x: b.door.x, y: b.door.y + 1 });
  return [front(fromB), dockOf(fromB), ...water, dockOf(toB), front(toB)];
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
  const arrive = () => {
    const station = town.buildings.find((b) => b.train);
    interior.outside.teleport(station.door.x, station.door.y + 1);
    interior.outside.player.dir = 'down';
    st.trips = (st.trips || 0) + 1;
    if (once(st, `town:${town.rx},${town.ry}`)) evidence(st, 'explore', true, `${town.name} (train)`);
    logEvent(st, `Took the train to ${town.name}`);
    saveGame(st);
    game.say([`Choo choo! You arrive in ${town.name}.`]);
  };
  audio.sfx('confirm');
  if (!path) { game.fade(() => { game.pop(); arrive(); }, 0.9); return; }
  ride(game, interior, 'train', path, arrive);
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
  const list = harbours(game.world, here);
  if (!list.length) { game.say('"No ferry sails from here this season. The sea is too wide."'); return; }
  game.say(['"Welcome aboard! The ferry sails along the coast, and across the sea to other lands."', '"Where would you like to go?"'], () => game.push(new ChoiceScene(game, {
    x: 4, y: 26, w: 168, size: 6, lineH: 11,
    options: [...list.map((f) => `${f.abroad ? 'ACROSS: ' : ''}${f.town.name} ${f.dir}`.slice(0, 24)), 'CANCEL'],
    drawExtra: (ui, cur) => {
      moneyBox(ui, st);
      list.forEach((f, i) => ui.text(`${f.fare}`, 150, 32 + i * 11, { size: 6, color: '#a06a10' }));
      const f = list[cur];
      ui.box(0, 104, 176, 40);
      if (f) {
        ui.text(`${Math.round(f.d * REGION)} tiles ${f.dir}${f.abroad ? ', another continent' : ', along the coast'}`, 8, 110, { size: 6 });
        ui.text(`Fare ${f.fare} ${CURRENCY}.${f.abroad ? ' New families of creatures there.' : ''}`, 8, 121, { size: 6, color: '#9a9488' });
      }
    },
    onSelect: (i) => {
      const f = list[i];
      if (!f) return;
      if (money(st) < f.fare) { game.say(`The crossing costs ${f.fare} ${CURRENCY}. Publish papers or apply for funding at a LIBRARY computer.`); return; }
      const path = seaRoute(game.world, interior.building, f.town.boathouse);
      if (!path) { game.say('"Not that way today: the channels are blocked. Pick another harbour."'); return; }
      addMoney(st, -f.fare);
      const arrive = () => {
        const b = f.town.boathouse;
        interior.outside.teleport(b.door.x, b.door.y + 1);
        interior.outside.player.dir = 'down';
        interior.outside.showBanner?.(`${f.town.name} HARBOUR`);
        st.trips = (st.trips || 0) + 1;
        if (once(st, `town:${f.town.rx},${f.town.ry}`)) evidence(st, 'explore', true, `${f.town.name} (ferry)`);
        logEvent(st, `Took the ferry to ${f.town.name}`);
        saveGame(st);
        game.say([`The ferry docks at the ${f.town.name} harbour.${f.abroad ? ' A new land: its creatures belong to families you have never seen.' : ''}`]);
      };
      audio.sfx('confirm');
      game.say([`You pay ${f.fare} ${CURRENCY}.`, `All aboard for ${f.town.name}!`], () => ride(game, interior, 'boat', path, arrive));
    },
  })));
}
