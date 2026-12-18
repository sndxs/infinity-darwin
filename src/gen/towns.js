// Towns (research outposts) — generated per road node, then stamped into chunks.
import { CHUNK, REGION, CAPITAL } from '../config.js';
import { T, isSolid } from '../tiles.js';
import { townName, uniqueTownName, LAND_LINES, PLACE_LINES } from './names.js';
import { nodeSpot } from './nodes.js';
import { townLand, lookOf } from './land.js';
import { isFundSeat } from './fund.js';
import { RNG, hash32 } from '../rng.js';
import { guildFor, PROFS } from './professions.js';
import { coastDistance, isOcean } from './geo.js';
import { spurInTown } from './rails.js';
import { cultureAt, dressPal } from './culture.js';
import { keepClear } from '../clearway.js';

const HAIR = ['#3a2a1a', '#8a5a2a', '#e0c050', '#c04030', '#303030', '#d0d0d0', '#2a4a8a'];
const SKIN = ['#f8d0a8', '#e0a878', '#a86a48', '#f0c098', '#7a4a30'];
const SHIRT = ['#d05050', '#5070d0', '#50a050', '#e0a030', '#9050b0', '#40a0a0', '#f4f4ee'];
const PANTS = ['#404858', '#5a4030', '#303030', '#405a40', '#584070'];

export function randomPal(r) {
  return { hair: r.pick(HAIR), skin: r.pick(SKIN), shirt: r.pick(SHIRT), pants: r.pick(PANTS) };
}

export const HARBOUR_REACH = 40; // a town this close to the coast has a harbour

export function buildTown(seed, node, r) {
  const { x, y } = node;
  const land = townLand(seed, node);
  const town = {
    rx: node.rx, ry: node.ry, x, y, land, look: lookOf(land),
    name: townName(r, land), tagline: '',
  };
  // (townName above only keeps the random draws as they were; the name itself
  // is chosen so that no nearby town shares it)
  town.name = uniqueTownName(seed, node.rx, node.ry, land, (rx, ry) => (nodeSpot(seed, rx, ry).town ? townLand(seed, { ...nodeSpot(seed, rx, ry), rx, ry }) : null));
  r.next(); // (the draw the old random tagline used: keeps the rest of the town as it was)
  // The four inner slots are the original layout; the outer four were added
  // later for markets and railway stations (and more houses).
  // v4: a HOSPITAL (a big building, so the town grows one tile) in about half
  // the towns, an ANIMAL SHELTER in some, and a secret guild in others.
  let gid = guildFor(seed, node);
  if (gid === 'marine' && !shoreSpot(seed, node)) gid = 'anth'; // no shore in reach after all: the teahouse instead
  const origin = node.rx === 0 && node.ry === 0;
  const capital = node.rx === CAPITAL.rx && node.ry === CAPITAL.ry;
  const hosp = gid === 'doctor' || origin || capital || hash32(seed, node.rx, node.ry, 7171) % 100 < 45;
  const shelter = gid === 'vet' || capital || hash32(seed, node.rx, node.ry, 7272) % 100 < 35;
  const slots = townSlots(seed, node, hosp);
  const { W, H0, H1 } = node.townBox;
  town.bounds = { x0: x - W, y0: y - H0, x1: x + W, y1: y + H1 };
  const lab = r.int(0, 3);
  town.buildings = slots.map(([dx, dy], i) => ({
    x: x + dx, y: y + dy, w: 4, h: 3, lab: i === lab, door: { x: x + dx + 1, y: y + dy + 2 },
  }));
  if (hosp) {
    const b5 = town.buildings[5];
    Object.assign(b5, { w: 5, h: 4, hospital: true, door: { x: b5.x + 2, y: b5.y + 3 } });
  }
  // Every town has every service: field station, LIBRARY, market,
  // railway station and BIOTECH LAB. The rolls that once decided whether a
  // town had them are still drawn, so the layout of older towns is kept.
  const tr = new RNG(hash32(seed, node.rx, node.ry, 313));
  if ((node.rx === 0 && node.ry === 0) || tr.next() < 2) {
    const options = [0, 1, 2, 3].filter((i) => i !== lab);
    town.buildings[options[tr.int(0, options.length - 1)]].test = true;
  }
  const outer = [4, 5, 6, 7].filter((i) => !town.buildings[i].hospital);
  const free = (bd) => !bd.lab && !bd.test && !bd.shop && !bd.train && !bd.bio && !bd.tower && !bd.hospital && !bd.shelter && !bd.museum && !bd.fund;
  // an outer slot if one is left, else an inner house
  const take = () => (outer.length ? outer.splice(tr.int(0, outer.length - 1), 1)[0] : town.buildings.findIndex(free));
  if (capital) {
    town.capital = true;
    town.name = CAPITAL.name;
    town.tagline = 'The capital: home of the Darwin Tower.';
    town.buildings[take()].tower = true;
  }
  if (origin || capital || tr.next() < 2) town.buildings[take()].shop = true;
  if (origin || capital || tr.next() < 2) town.buildings[take()].train = true;
  // BIOTECH LAB (own RNG so older towns keep their other buildings)
  const br = new RNG(hash32(seed, node.rx, node.ry, 919));
  if (origin || capital || br.next() < 2) { const i = outer.length ? outer.splice(br.int(0, outer.length - 1), 1)[0] : town.buildings.findIndex(free); town.buildings[i].bio = true; }
  town.train = town.buildings.some((bd) => bd.train);
  const homes = () => town.buildings.filter(free);
  const pickHome = (salt) => { const h = homes(); return h.length ? h[hash32(seed, node.rx, node.ry, salt) % h.length] : null; };
  if (shelter) { const h = pickHome(7373); if (h) h.shelter = true; }
  // the continent's SCIENCE FUND has its office here (gen/fund.js)
  if (isFundSeat(seed, node)) { const h = pickHome(7474) || town.buildings.find((bd) => bd.shelter); if (h) { h.shelter = false; h.fund = true; town.fund = true; } }
  // v4: a secret guild in some towns, behind the place where its science is
  // done: the field station (microbes), the hospital, the animal shelter, a
  // museum (insects or rocks), or an ordinary-looking shop. The marine
  // biologists keep a boathouse on the shore outside town.
  if (gid) {
    let gb = null;
    if (gid === 'micro') gb = town.buildings[lab];
    else if (gid === 'doctor') gb = town.buildings.find((bd) => bd.hospital);
    else if (gid === 'vet') gb = town.buildings.find((bd) => bd.shelter);
    else if (gid === 'marine') {
      const s = shoreSpot(seed, node);
      town.boathouse = harbourAt(seed, s, { prof: 'marine' });
    } else {
      gb = pickHome(4243);
      if (gb && (gid === 'ento' || gid === 'geo')) gb.museum = true;
    }
    if (gb) gb.prof = gid;
    if (gb || town.boathouse) { town.guild = gid; town.tagline = PROFS[gid].tagline; }
  }
  // v4: a coastal town has a HARBOUR on the nearest shore, with a FERRY to
  // other harbours (other continents too). In a marine-guild town the
  // boathouse is the harbour.
  if (!town.boathouse && coastDistance(seed, x, y) < HARBOUR_REACH) {
    const s = shoreSpot(seed, node);
    if (s && s.jetty) town.boathouse = harbourAt(seed, s, {});
  }
  const st = town.buildings[lab];
  town.stationFront = { x: st.door.x, y: st.door.y + 1 };
  town.sign = { x: x - 2, y: y - 1 };
  town.board = { x: x + 2, y: y - 1 }; // notice board with adventures
  town.flowers = new Set();
  for (let i = 0; i < 8; i++) town.flowers.add(`${r.int(x - 8, x + 8)},${r.int(y - 6, y + 5)}`);
  for (let i = 0; i < 6; i++) town.flowers.add(`${tr.int(x - 12, x + 12)},${tr.int(y - 6, y + 5)}`);

  town.biome = land.biome; // what you see from the windows
  town.style = townStyle(seed, node);
  // the tagline says something true: the guild's clue, or else the land, the
  // harbour or a building the town really has
  if (!town.tagline) {
    const facts = [...LAND_LINES[land.biome] || LAND_LINES.meadow];
    if (town.boathouse?.ferry) facts.push(...PLACE_LINES.harbour, ...PLACE_LINES.harbour);
    if (town.buildings.some((bd) => bd.hospital) && !origin) facts.push(...PLACE_LINES.hospital);
    if (town.buildings.some((bd) => bd.shelter)) facts.push(...PLACE_LINES.shelter);
    const green = ['meadow', 'forest', 'shore', 'jungle', 'swamp'].includes(land.biome); // an orchard of cactus feeds nobody
    if (PLACE_LINES[town.style.kind] && (green || town.style.kind === 'plaza')) facts.push(...PLACE_LINES[town.style.kind]);
    town.tagline = origin ? 'Where your fieldwork begins.' : facts[hash32(seed, node.rx, node.ry, 6161) % facts.length];
  }
  town.culture = cultureAt(seed, x, y); // how people here build and dress (gen/culture.js)
  town.npcDefs = [];
  const want = r.int(2, 4);
  for (let tries = 0; tries < 60 && town.npcDefs.length < want; tries++) {
    const nx = r.int(x - 8, x + 8), ny = r.int(y - 6, y + 5);
    if (isSolid(townTile(town, nx, ny, T.GRASS))) continue;
    if (nx === x && (ny === y + 1 || ny === y)) continue;
    if (town.npcDefs.some((d) => d.x === nx && d.y === ny)) continue;
    if (town.buildings.some((b) => b.door.x === nx && b.door.y + 1 === ny)) continue;
    if (keepClear((tx, ty) => townTile(town, tx, ty, T.GRASS), nx, ny)) continue; // off the streets and doorways
    town.npcDefs.push({ x: nx, y: ny, pal: dressPal(randomPal(r), town.culture, nx * 7 + ny), lineSeed: r.int(0, 1e9) });
  }
  return town;
}

// v3: every town has its own layout. Each building keeps to a column (inner or
// outer, left or right) and a row (above or below the main street), but its
// exact place shifts, so no two towns look alike. Constraints keep every door
// reachable: an outer building never sits higher than its inner neighbour.
function townSlots(seed, node, big = false) {
  const r = new RNG(hash32(seed, node.rx, node.ry, 5151));
  const W = r.int(13, 16), H0 = r.int(7, 9), H1 = r.int(6, 8); // the town's size varies too
  node.townBox = { W: W + (big ? 1 : 0), H0, H1 }; // a hospital (5 wide) needs one more column
  const top = () => r.int(-(H0 - 1), -5), bot = () => r.int(1, H1 - 4); // row y-1 stays free for the sign and board
  const oL = r.int(-(W - 1), -(W - 1) + 2), iL = r.int(Math.max(oL + 5, -9), -5);
  const oR = r.int(W - 6, W - 4), iR = r.int(2, Math.min(6, oR - 5));
  const tL = top(), tR = top(), bL = bot(), bR = bot();
  return [[iL, tL], [iR, tR], [iL, bL], [iR, bR],
    [oL, r.int(tL, -5)], [oR, r.int(tR, -5)], [oL, r.int(bL, H1 - 4)], [oR, r.int(bR, H1 - 4)]];
}

// Decoration: a plaza, a park or an orchard in the empty ground of the town.
function townStyle(seed, node) {
  const r = new RNG(hash32(seed, node.rx, node.ry, 5252));
  return { kind: r.pick(['plaza', 'park', 'orchard', 'plain']), salt: r.int(0, 1e6) };
}

export function townTile(town, x, y, cur) {
  const b = town.bounds;
  if (spurInTown(town).has(`${x},${y}`)) return T.RAIL; // the station's line, out through the tree ring
  if (x === b.x0 || x === b.x1 || y === b.y0 || y === b.y1) {
    return cur === T.PATH || cur === T.BRIDGE ? T.PATH : (town.look?.ring ?? T.TREE); // gaps where roads enter
  }
  for (const bd of town.buildings) {
    const v = buildingTile(bd, x, y);
    if (v != null) return v;
  }
  if (x === town.sign.x && y === town.sign.y) return T.SIGN;
  if (town.board && x === town.board.x && y === town.board.y) return T.BOARD_Q;
  if (x === town.x || y === town.y) return T.PATH;
  for (const bd of town.buildings) {
    if (y === bd.door.y + 1 && x >= Math.min(bd.door.x, town.x) && x <= Math.max(bd.door.x, town.x)) return T.PATH;
  }
  const look = town.look || lookOf(null);
  if (town.flowers.has(`${x},${y}`)) return look.flower;
  const st = town.style || (town.style = townStyle(0, town));
  const dx = x - town.x, dy = y - town.y;
  // keep a free ring around buildings and doors so nothing gets walled in
  const nearB = town.buildings.some((bd) => x >= bd.x - 1 && x <= bd.x + (bd.w || 4) && y >= bd.y - 1 && y <= bd.y + (bd.h || 3) + 1);
  if (st.kind === 'plaza' && !nearB && Math.abs(dx) <= 4 && Math.abs(dy) <= 3) return (dx + dy) % 2 ? T.PATH : T.DIRT;
  if (!nearB && Math.abs(dx) > 1 && Math.abs(dy) > 1) {
    const h = hash32(st.salt, x, y) % 100;
    if (st.kind === 'park' && h < 14) return look.tree;
    if (st.kind === 'orchard' && (x + y) % 3 === 0 && x % 2 === 0) return look.tree;
  }
  return look.ground;
}

// One building's tile at (x, y), or null when (x, y) is outside it.
export function buildingTile(bd, x, y) {
  const w = bd.w || 4, h = bd.h || 3;
  if (x < bd.x || x >= bd.x + w || y < bd.y || y >= bd.y + h) return null;
  const lx = x - bd.x, ly = y - bd.y;
  if (bd.tower) return ly < 2 ? T.TOWER : lx === 1 ? T.DOOR : T.TOWER;
  if (bd.hospital) {
    if (ly < 3) return lx === 2 && ly === 1 ? T.HOSP_CROSS : T.ROOF_HOSP;
    return [T.WINDOW, T.WINDOW, T.DOOR, T.WINDOW, T.WINDOW][lx];
  }
  if (ly < 2) {
    return bd.lab ? T.ROOF_LAB : bd.test ? T.ROOF_TEST : bd.shop ? T.ROOF_SHOP : bd.train ? T.ROOF_TRAIN : bd.bio ? T.ROOF_BIO
      : bd.museum || bd.fund ? T.ROOF_MUSEUM : bd.shelter ? T.ROOF_SHELTER : bd.boat ? T.ROOF_BOAT : bd.prof === 'bot' ? T.GLASS : T.ROOF;
  }
  return [T.WINDOW, T.DOOR, T.WALL, T.WINDOW][lx];
}

// A boathouse on the shore. With a jetty out over the sea it is also a
// HARBOUR: the ferry moors at its BERTH, the open water just past the end of
// the jetty, which widens there into a little pier.
// Jetties start next to the front path (relative to the building's corner).
const JETTIES = [{ sx: 1, sy: 4, dx: 0, dy: 1 }, { sx: -2, sy: 3, dx: -1, dy: 0 }, { sx: 5, sy: 3, dx: 1, dy: 0 }, { sx: -1, sy: 2, dx: 0, dy: -1 }];
function harbourAt(seed, s, extra) {
  const door = { x: s.x + 1, y: s.y + 2 };
  const b = { x: s.x, y: s.y, w: 4, h: 3, boat: true, ferry: false, berth: null, jetty: s.jetty, door, pier: [], ...extra };
  b.box = { x0: s.x - 2, y0: s.y - 1, x1: s.x + 5, y1: s.y + 4 };
  if (!s.J) return b;
  const J = s.J, sx = s.x + J.sx, sy = s.y + J.sy;
  for (let k = 0; k < s.jetty; k++) b.pier.push({ x: sx + J.dx * k, y: sy + J.dy * k });
  const end = b.pier[b.pier.length - 1];
  for (const p of b.pier.slice(-2)) b.pier.push({ x: p.x + J.dy, y: p.y + J.dx }, { x: p.x - J.dy, y: p.y - J.dx }); // the pier widens at the end
  // the walk from the door: along the front path, then out along the jetty
  const rootX = J.dy ? sx : sx - J.dx, py = s.y + 3;
  b.walk = [];
  for (let x = door.x; x !== rootX; x += Math.sign(rootX - door.x)) b.walk.push({ x, y: py });
  b.walk.push({ x: rootX, y: py });
  if (J.dy > 0) b.walk.pop(); // straight down from the door
  b.walk.push(...b.pier.slice(0, s.jetty));
  if (J.dy > 0) b.walk.unshift({ x: door.x, y: py });
  b.pierEnd = end;
  b.berth = isOcean(seed, end.x + J.dx, end.y + J.dy) ? { x: end.x + J.dx, y: end.y + J.dy } : null;
  b.ferry = !!b.berth;
  for (const p of b.pier) { b.box.x0 = Math.min(b.box.x0, p.x - 1); b.box.y0 = Math.min(b.box.y0, p.y - 1); b.box.x1 = Math.max(b.box.x1, p.x + 1); b.box.y1 = Math.max(b.box.y1, p.y + 1); }
  return b;
}

// The marine biologists' BOATHOUSE: on the shore nearest the town, inside the
// town's region, facing the sea. Null when the region has no shore (then no
// marine guild settles there). Cached per region.
const shoreCache = new Map();
export function shoreSpot(seed, node) {
  const key = `${seed}:${node.rx},${node.ry}`;
  if (shoreCache.has(key)) return shoreCache.get(key);
  const x0 = node.rx * REGION, y0 = node.ry * REGION;
  const cd = new Float32Array(REGION * REGION);
  for (let j = 0; j < REGION; j++) for (let i = 0; i < REGION; i++) cd[j * REGION + i] = coastDistance(seed, x0 + i, y0 + j);
  // (past the region's edge, ask the coast itself: the sea is not just 'out there')
  const at = (i, j) => (i < 0 || j < 0 || i >= REGION || j >= REGION ? coastDistance(seed, x0 + i, y0 + j) : cd[j * REGION + i]);
  // two tries: first a spot with the sea right in front of the door (the
  // boathouse faces it); else one with the sea beside it
  let best = null;
  for (const front of [true, false]) {
    let bd = 1e9;
    for (let j = 2; j < REGION - 7; j++) {
      for (let i = 2; i < REGION - 6; i++) {
        const x = x0 + i, y = y0 + j;
        // well outside the biggest town (and its tree ring)
        if (x + 5 > node.x - 24 && x - 1 < node.x + 24 && y + 5 > node.y - 15 && y < node.y + 14) continue;
        let ok = true;
        // the building and the strip in front of it on land, close to the sea
        for (let dy = 0; dy < 4 && ok; dy++) for (let dx = -1; dx < 5 && ok; dx++) { const c = at(i + dx, j + dy); if (c < 1.5 || c > 10) ok = false; }
        if (!ok) continue;
        const d = Math.hypot(x - node.x, y - node.y);
        if (front) {
          // a jetty from the front path to the sea, whichever side the sea is
          // on: down from the door, left or right along the path, or up beside
          // the building. Over the shore, then 2 tiles out over the water, with
          // open sea past its end for the ferry to moor.
          for (const J of JETTIES) {
            let n = 0;
            while (n < 10 && at(i + J.sx + J.dx * n, j + J.sy + J.dy * n) >= 0) n++;
            if (n >= 10) continue;
            const len = n + 2, ex = i + J.sx + J.dx * (len - 1), ey = j + J.sy + J.dy * (len - 1);
            if (at(ex + J.dx, ey + J.dy) >= -0.5 || at(ex + 2 * J.dx, ey + 2 * J.dy) >= -1) continue;
            const score = d + 6 * len; // near the town, right at the water's edge
            if (score < bd) { bd = score; best = { x, y, jetty: len, J }; }
          }
        } else {
          let sea = false;
          for (let dy = -3; dy < 5 && !sea; dy++) for (let dx = -3; dx < 7 && !sea; dx++) if (at(i + dx, j + dy) < 0) sea = true; // right behind or beside it
          if (sea && d < bd) { bd = d; best = { x, y, jetty: 0 }; }
        }
      }
    }
    if (best) break;
  }
  shoreCache.set(key, best);
  return best;
}

// Stamps the boathouse (and the shore path in front of it) into its chunk.
export function boathousePass(chunk, world) {
  const rx = Math.floor(chunk.x0 / REGION), ry = Math.floor(chunk.y0 / REGION);
  // a long jetty can reach into the next region
  for (let i = rx - 1; i <= rx + 1; i++) for (let j = ry - 1; j <= ry + 1; j++) {
    const b = world.node(i, j).town?.boathouse;
    if (b && !(b.box.x1 < chunk.x0 || b.box.x0 >= chunk.x0 + CHUNK || b.box.y1 < chunk.y0 || b.box.y0 >= chunk.y0 + CHUNK)) stampBoathouse(chunk, b);
  }
}
function stampBoathouse(chunk, b) {
  const set = (x, y, t) => { const lx = x - chunk.x0, ly = y - chunk.y0; if (lx >= 0 && ly >= 0 && lx < CHUNK && ly < CHUNK) chunk.tiles[ly * CHUNK + lx] = t; };
  for (let y = b.y; y < b.y + 3; y++) for (let x = b.x; x < b.x + 4; x++) set(x, y, buildingTile(b, x, y));
  for (let x = b.x - 1; x <= b.x + 4; x++) set(x, b.y + 3, T.DIRT); // a path along the front
  for (const p of b.pier) set(p.x, p.y, T.DOCK); // the jetty, out over the water
}

export function townPass(chunk, world) {
  const node = world.node(Math.floor(chunk.x0 / REGION), Math.floor(chunk.y0 / REGION));
  const town = node.town;
  if (!town) return;
  const b = town.bounds;
  for (let ly = 0; ly < CHUNK; ly++) {
    for (let lx = 0; lx < CHUNK; lx++) {
      const x = chunk.x0 + lx, y = chunk.y0 + ly;
      if (x < b.x0 || x > b.x1 || y < b.y0 || y > b.y1) continue;
      const i = ly * CHUNK + lx;
      chunk.tiles[i] = townTile(town, x, y, chunk.tiles[i]);
    }
  }
}
