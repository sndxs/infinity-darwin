// Towns (research outposts) — generated per road node, then stamped into chunks.
import { CHUNK, REGION, CAPITAL } from '../config.js';
import { T, isSolid } from '../tiles.js';
import { townName, TAGLINES } from './names.js';
import { RNG, hash32 } from '../rng.js';

const HAIR = ['#3a2a1a', '#8a5a2a', '#e0c050', '#c04030', '#303030', '#d0d0d0', '#2a4a8a'];
const SKIN = ['#f8d0a8', '#e0a878', '#a86a48', '#f0c098', '#7a4a30'];
const SHIRT = ['#d05050', '#5070d0', '#50a050', '#e0a030', '#9050b0', '#40a0a0', '#f4f4ee'];
const PANTS = ['#404858', '#5a4030', '#303030', '#405a40', '#584070'];

export function randomPal(r) {
  return { hair: r.pick(HAIR), skin: r.pick(SKIN), shirt: r.pick(SHIRT), pants: r.pick(PANTS) };
}

export function buildTown(seed, node, r) {
  const { x, y } = node;
  const town = {
    rx: node.rx, ry: node.ry, x, y,
    name: townName(r), tagline: r.pick(TAGLINES),
    bounds: { x0: x - 13, y0: y - 7, x1: x + 13, y1: y + 6 },
  };
  // The four inner slots are the original layout; the outer four were added
  // later for markets and railway stations (and more houses).
  const slots = [[-7, -5], [3, -5], [-7, 2], [3, 2], [-12, -5], [8, -5], [-12, 2], [8, 2]];
  const lab = r.int(0, 3);
  town.buildings = slots.map(([dx, dy], i) => ({
    x: x + dx, y: y + dy, lab: i === lab, door: { x: x + dx + 1, y: y + dy + 2 },
  }));
  // Every town has every service: field station, TESTING STATION, market,
  // railway station and BIOTECH LAB. The rolls that once decided whether a
  // town had them are still drawn, so the layout of older towns is kept.
  const tr = new RNG(hash32(seed, node.rx, node.ry, 313));
  if ((node.rx === 0 && node.ry === 0) || tr.next() < 2) {
    const options = [0, 1, 2, 3].filter((i) => i !== lab);
    town.buildings[options[tr.int(0, options.length - 1)]].test = true;
  }
  const origin = node.rx === 0 && node.ry === 0;
  const outer = [4, 5, 6, 7];
  const take = () => outer.splice(tr.int(0, outer.length - 1), 1)[0];
  const capital = node.rx === CAPITAL.rx && node.ry === CAPITAL.ry;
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
  if (outer.length && (origin || capital || br.next() < 2)) town.buildings[outer.splice(br.int(0, outer.length - 1), 1)[0]].bio = true;
  town.train = town.buildings.some((bd) => bd.train);
  const st = town.buildings[lab];
  town.stationFront = { x: st.door.x, y: st.door.y + 1 };
  town.sign = { x: x - 2, y: y - 1 };
  town.board = { x: x + 2, y: y - 1 }; // notice board with adventures
  town.flowers = new Set();
  for (let i = 0; i < 8; i++) town.flowers.add(`${r.int(x - 8, x + 8)},${r.int(y - 6, y + 5)}`);
  for (let i = 0; i < 6; i++) town.flowers.add(`${tr.int(x - 12, x + 12)},${tr.int(y - 6, y + 5)}`);

  town.npcDefs = [];
  const want = r.int(2, 4);
  for (let tries = 0; tries < 60 && town.npcDefs.length < want; tries++) {
    const nx = r.int(x - 8, x + 8), ny = r.int(y - 6, y + 5);
    if (isSolid(townTile(town, nx, ny, T.GRASS))) continue;
    if (nx === x && (ny === y + 1 || ny === y)) continue;
    if (town.npcDefs.some((d) => d.x === nx && d.y === ny)) continue;
    if (town.buildings.some((b) => b.door.x === nx && b.door.y + 1 === ny)) continue;
    town.npcDefs.push({ x: nx, y: ny, pal: randomPal(r), lineSeed: r.int(0, 1e9) });
  }
  return town;
}

export function townTile(town, x, y, cur) {
  const b = town.bounds;
  if (x === b.x0 || x === b.x1 || y === b.y0 || y === b.y1) {
    return cur === T.PATH || cur === T.BRIDGE ? T.PATH : T.TREE; // gaps where roads enter
  }
  for (const bd of town.buildings) {
    if (x >= bd.x && x < bd.x + 4 && y >= bd.y && y < bd.y + 3) {
      const ly = y - bd.y;
      if (bd.tower) return ly < 2 ? T.TOWER : x - bd.x === 1 ? T.DOOR : T.TOWER;
      if (ly < 2) return bd.lab ? T.ROOF_LAB : bd.test ? T.ROOF_TEST : bd.shop ? T.ROOF_SHOP : bd.train ? T.ROOF_TRAIN : bd.bio ? T.ROOF_BIO : T.ROOF;
      return [T.WINDOW, T.DOOR, T.WALL, T.WINDOW][x - bd.x];
    }
  }
  if (x === town.sign.x && y === town.sign.y) return T.SIGN;
  if (town.board && x === town.board.x && y === town.board.y) return T.BOARD_Q;
  if (x === town.x || y === town.y) return T.PATH;
  for (const bd of town.buildings) {
    if (y === bd.door.y + 1 && x >= Math.min(bd.door.x, town.x) && x <= Math.max(bd.door.x, town.x)) return T.PATH;
  }
  if (town.flowers.has(`${x},${y}`)) return T.FLOWER;
  return T.GRASS;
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
