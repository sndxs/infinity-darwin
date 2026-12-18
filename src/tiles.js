// Tile types and their procedurally painted 16x16 pixel art.
import { TILE } from './config.js';
import { rand01 } from './rng.js';

export const T = {
  GRASS: 0, TALL: 1, TREE: 2, WATER: 3, SAND: 4, PATH: 5, ROCK: 6, DIRT: 7,
  FLOWER: 8, BRIDGE: 9, ROOF: 10, ROOF_LAB: 11, WALL: 12, DOOR: 13, WINDOW: 14, SIGN: 15,
  // interiors
  FLOOR: 16, FLOOR_LAB: 17, IWALL: 18, IWINDOW: 19, SHELF: 20, BED: 21, TABLE: 22, CHAIR: 23,
  PLANT: 24, STOVE: 25, RUG: 26, MAT: 27, COUNTER: 28, SEQUENCER: 29, TANK: 30, MICROSCOPE: 31,
  BOARD: 32, VOID: 33, IWALL_LAB: 34, ROOF_TEST: 35, TERMINAL: 36,
  ROOF_SHOP: 37, ROOF_TRAIN: 38, GOODS: 39, BENCH: 40, RAILMAP: 41, FLORA: 42, BOARD_Q: 43, TOWER: 44,
  FERN: 45, SCRUB: 46, CACTUS: 47, ROOF_BIO: 48, WORKBENCH: 49,
  // v3 Oceana biomes: tundra, swamp, jungle, savanna, volcanic, and the sea floor
  SNOW: 50, PINE: 51, SNOWBUSH: 52, ICE: 53, MUD: 54, REEDS: 55, PALM: 56, JUNGLE: 57,
  ASH: 58, BASALT: 59, DRYGRASS: 60, SEAFLOOR: 61, KELP: 62, CORAL: 63, REEFROCK: 64, DOCK: 65,
  // the library: a big, cozy reading room
  HEARTH_L: 66, HEARTH_R: 67, ARMCHAIR: 68, LAMP: 69, CARPET: 70, CHALK: 71, LIBFLOOR: 72, LIBWALL: 73, DESK: 74,
  // v4: hospitals, museums, gardens, animal shelters and boathouses
  ROOF_HOSP: 75, HOSP_CROSS: 76, ROOF_MUSEUM: 77, GLASS: 78, ROOF_SHELTER: 79, ROOF_BOAT: 80, DISPLAY: 81, ROCKCASE: 82,
  // v4: the railway (its own lines, apart from the roads) and the station platform
  RAIL: 83, RAILBRIDGE: 84, CROSSING: 85, TRACK: 86, PLATFORM: 87,
  // a pine standing on grass (highland towns, the edge of the snow): PINE is drawn on snow
  PINE_G: 88,
};
export const TILE_COUNT = 89;

const SOLID = new Set([T.TREE, T.WATER, T.ROCK, T.ROOF, T.ROOF_LAB, T.WALL, T.DOOR, T.WINDOW, T.SIGN,
  T.IWALL, T.IWINDOW, T.SHELF, T.BED, T.TABLE, T.PLANT, T.STOVE, T.COUNTER, T.SEQUENCER, T.TANK,
  T.MICROSCOPE, T.BOARD, T.VOID, T.IWALL_LAB, T.ROOF_TEST, T.TERMINAL, T.ROOF_SHOP, T.ROOF_TRAIN, T.GOODS, T.BENCH, T.RAILMAP, T.FLORA, T.BOARD_Q, T.TOWER, T.CACTUS, T.ROOF_BIO, T.WORKBENCH,
  T.PINE, T.PINE_G, T.PALM, T.BASALT, T.CORAL, T.REEFROCK,
  T.HEARTH_L, T.HEARTH_R, T.ARMCHAIR, T.LAMP, T.CHALK, T.LIBWALL, T.DESK,
  T.ROOF_HOSP, T.HOSP_CROSS, T.ROOF_MUSEUM, T.GLASS, T.ROOF_SHELTER, T.ROOF_BOAT, T.DISPLAY, T.ROCKCASE, T.TRACK]);
export const isSolid = (t) => SOLID.has(t);

export const C = {
  ink: '#1d2b26',
  grass: '#8ccf6a', grassL: '#b4e48c', grassD: '#68b052',
  tall: '#5fae4a', tallL: '#8fd06c', tallD: '#2f6f34',
  tree: '#3c8f45', treeL: '#6cbc5c', treeD: '#22603a', trunk: '#7a5230',
  water: '#4f8fdc', waterL: '#b6dcff', waterD: '#3a6fb8',
  sand: '#ecdca4', sandD: '#cdb67a',
  path: '#dcc796', pathL: '#efe0b8', pathD: '#b89f6e',
  dirt: '#c2a477', dirtD: '#9c7f55',
  rock: '#a59c92', rockL: '#d0c8be', rockD: '#6e665e',
  wood: '#b9824e', woodD: '#7a5230', woodL: '#d9a874',
  roof: '#5874c4', roofD: '#3a4f94', roofL: '#7c96dc',
  lab: '#2fa39a', labD: '#1d6e68', labL: '#6fd0c4',
  test: '#8a5cc8', testD: '#5e3a94', testL: '#b494e4',
  shop: '#e07a30', shopD: '#a85018', shopL: '#f4a860',
  train: '#6a6a74', trainD: '#44444c', trainL: '#9a9aa4',
  wall: '#f2ead8', wallD: '#c4b898',
  door: '#8a5a34', doorK: '#f0d070',
  glass: '#9fd0f0', glassL: '#e0f4ff',
  flowerY: '#f8d838', flowerR: '#e85060', flowerW: '#ffffff',
  floor: '#d8a868', floorD: '#a87840', floorL: '#e8c088',
  lab1: '#f2f4f0', lab2: '#d6ece6', labG: '#b8ccc6',
  paper: '#e8d8b8', paperD: '#d4c094', base: '#8a6040',
  paperLab: '#e4eef0', paperLabD: '#c8dce0',
  metal: '#b8c0c8', metalD: '#7a848e', metalL: '#e4e8ec',
  bedR: '#d05050', bedRD: '#a03838', white: '#ffffff', pot: '#c8643c', potD: '#90442a',
  leaf: '#3f9f4a', leafL: '#7ccc64', leafD: '#246a32', rug: '#b84848', rugL: '#e08860',
  screen: '#103830', screenL: '#40e0a0',
};

// Colours used on the world map (one pixel per tile).
export const MAP_COLORS = {
  [T.GRASS]: '#8ccf6a', [T.TALL]: '#4f9e3c', [T.TREE]: '#2a6e36', [T.WATER]: '#4f8fdc',
  [T.SAND]: '#ecdca4', [T.PATH]: '#e8d6a4', [T.ROCK]: '#7d756c', [T.DIRT]: '#c2a477',
  [T.FLOWER]: '#a8dc80', [T.BRIDGE]: '#b9824e', [T.ROOF]: '#5874c4', [T.ROOF_LAB]: '#2fa39a',
  [T.WALL]: '#f2ead8', [T.DOOR]: '#8a5a34', [T.WINDOW]: '#9fd0f0', [T.SIGN]: '#b9824e', [T.ROOF_TEST]: '#8a5cc8', [T.FLORA]: '#d860c0', [T.TOWER]: '#5a7a9a', [T.FERN]: '#2f7a3c', [T.SCRUB]: '#c8a85a', [T.CACTUS]: '#3f8a4a', [T.ROOF_BIO]: '#b04a4a', [T.WORKBENCH]: '#8a5a34', [T.BOARD_Q]: '#9a6a3a', [T.ROOF_SHOP]: '#e07a30', [T.ROOF_TRAIN]: '#6a6a74',
  [T.SNOW]: '#eef4f8', [T.PINE]: '#2f5a4a', [T.PINE_G]: '#2f5a4a', [T.SNOWBUSH]: '#b8ccd4', [T.ICE]: '#bfe0f0', [T.MUD]: '#7a6a48', [T.REEDS]: '#8a9a48',
  [T.PALM]: '#1f7a3a', [T.JUNGLE]: '#2a8a40', [T.ASH]: '#5a5458', [T.BASALT]: '#2e2a2e', [T.DRYGRASS]: '#d8c070',
  [T.SEAFLOOR]: '#d8c890', [T.KELP]: '#3a8a5a', [T.CORAL]: '#e8708a', [T.REEFROCK]: '#6a7a8a', [T.DOCK]: '#a8784a',
  [T.ROOF_HOSP]: '#f4f4ee', [T.HOSP_CROSS]: '#e04040', [T.ROOF_MUSEUM]: '#c8bca8', [T.GLASS]: '#a8e0d0', [T.ROOF_SHELTER]: '#c8a040', [T.ROOF_BOAT]: '#9a7a5a', [T.DISPLAY]: '#9fd0f0', [T.ROCKCASE]: '#a59c92',
  [T.RAIL]: '#5a4a44', [T.RAILBRIDGE]: '#5a4a44', [T.CROSSING]: '#5a4a44', [T.TRACK]: '#5a4a44', [T.PLATFORM]: '#b8b4aa',
};

// A snowy pine; ground() paints what it stands on (snow, or grass for PINE_G).
const pine = (x, y, ground) => {
  const w = Math.max(0, (y - 1) * 0.55);
  if (y <= 12 && Math.abs(x - 7.5) <= w && y >= 1) {
    if (Math.abs(x - 7.5) > w - 1) return C.ink;
    if (y % 4 === 0 && x % 3 !== 1) return '#f4f8fc';
    return x < 7 ? '#3a6e5a' : '#244a3e';
  }
  if (y >= 13 && x >= 6 && x <= 9) return x === 6 || x === 9 || y === 15 ? C.ink : C.trunk;
  return ground();
};
const grass = (x, y) => { const h = rand01(11, x, y); return h < 0.06 ? C.grassD : h < 0.11 ? C.grassL : C.grass; };
const dirt = (x, y) => (rand01(15, x, y) < 0.09 ? C.dirtD : C.dirt);

const TUFT = [
  '........',
  '..d...d.',
  '.dLd.dLd',
  '.dLd.dLd',
  'dLLLdLLL',
  'dLLLdLLL',
  'dddddddd',
  '........',
];

function roof(base, dark, light) {
  return (x, y) => {
    if (y % 4 === 3) return dark;
    if ((x + (Math.floor(y / 4) % 2) * 2) % 4 === 0) return dark;
    return y % 4 === 0 ? light : base;
  };
}

const wall = (x, y) => (y === 0 || x % 8 === 0 ? C.wallD : C.wall);

const DRAW = {
  [T.GRASS]: grass,
  [T.TALL]: (x, y) => {
    const row = Math.floor(y / 8);
    const ch = TUFT[y % 8][(x + row * 4) % 8];
    return ch === 'd' ? C.tallD : ch === 'L' ? C.tallL : C.tall;
  },
  [T.TREE]: (x, y) => {
    const dx = x - 7.5, dy = y - 6.5, d = Math.sqrt(dx * dx + dy * dy);
    if (d <= 7) {
      if (d > 6.1) return C.ink;
      if ((x - 5) ** 2 + (y - 4) ** 2 < 5) return C.treeL;
      if (dx + dy > 4) return C.treeD;
      return rand01(12, x, y) < 0.12 ? C.treeD : C.tree;
    }
    if (y >= 13 && x >= 6 && x <= 9) return x === 6 || x === 9 || y === 15 ? C.ink : C.trunk;
    return grass(x, y);
  },
  [T.WATER]: (x, y, f) => {
    if (y % 8 === 3 && (x + f * 4 + Math.floor(y / 8) * 3) % 8 < 3) return C.waterL;
    return rand01(13, x, y) < 0.04 ? C.waterD : C.water;
  },
  [T.SAND]: (x, y) => (rand01(14, x, y) < 0.1 ? C.sandD : C.sand),
  [T.PATH]: (x, y) => { const h = rand01(16, x, y); return h < 0.08 ? C.pathD : h < 0.13 ? C.pathL : C.path; },
  [T.DIRT]: dirt,
  [T.ROCK]: (x, y) => {
    const dx = (x - 7.5) / 7.5, dy = (y - 8.5) / 6.8, d = dx * dx + dy * dy;
    if (d <= 1) {
      if (d > 0.76) return C.ink;
      if (dx + dy < -0.6) return C.rockL;
      if (dx + dy > 0.5) return C.rockD;
      return rand01(17, x, y) < 0.08 ? C.rockD : C.rock;
    }
    return dirt(x, y);
  },
  [T.FLOWER]: (x, y, f) => {
    const spots = [[3, 3, C.flowerR], [11, 5, C.flowerW], [5, 11, C.flowerW], [12, 12, C.flowerR]];
    for (const [sx, sy, col] of spots) {
      const dx = x - sx - (f && col === C.flowerR ? 1 : 0), dy = y - sy;
      if (dx === 0 && dy === 0) return C.flowerY;
      if (Math.abs(dx) + Math.abs(dy) === 1) return col;
    }
    return grass(x, y);
  },
  // a rare plant worth studying: a leafy bush with a big bloom
  [T.FLORA]: (x, y, f) => {
    const dx = x - 7.5, dy = y - 9;
    const sway = f ? 1 : 0;
    const fx = x - 7.5 - sway * 0.5, fy = y - 4;
    if (fx * fx + fy * fy <= 4) return fx * fx + fy * fy <= 1 ? '#f8e058' : '#e050b8';
    if (Math.abs(x - 7.5) < 1 && y >= 6 && y <= 13) return '#2a7a34';
    if (dx * dx / 30 + (y - 11) * (y - 11) / 9 <= 1) return (x + y) % 3 ? '#3fae48' : '#2a8a38';
    if (dx * dx / 34 + (y - 11) * (y - 11) / 11 <= 1) return C.ink;
    return grass(x, y);
  },
  // the Darwin Tower: a glass and steel high-rise (drawn as a facade of windows)
  [T.TOWER]: (x, y) => {
    if (x === 0 || x === 15) return '#3a4a5a';
    if (y % 8 === 0) return '#3a4a5a';
    if (x % 5 === 0) return '#6a7a8a';
    return (y % 8) < 3 ? '#bfe0f8' : (x + y) % 7 === 0 ? '#ffffff' : '#7fb0d8';
  },
  // forest undergrowth: dense ferns (encounters with forest species)
  [T.FERN]: (x, y) => {
    const ch = TUFT[(y + 2) % 8][(x + Math.floor(y / 8) * 3) % 8];
    if (ch === 'd') return '#1f5a2c';
    if (ch === 'L') return (x + y) % 3 ? '#3f9a48' : '#6fc06a';
    return '#2f7a3c';
  },
  // desert scrub: dry bushes on sand (encounters with desert species)
  [T.SCRUB]: (x, y) => {
    const ch = TUFT[y % 8][(x + Math.floor(y / 8) * 4) % 8];
    if (ch === 'd') return '#7a5a22';
    if (ch === 'L') return (x * 7 + y) % 4 ? '#a8883a' : '#c8b060';
    return rand01(14, x, y) < 0.1 ? C.sandD : C.sand;
  },
  [T.CACTUS]: (x, y) => {
    const body = x >= 6 && x <= 9 && y >= 2 && y <= 14;
    const armL = x >= 2 && x <= 4 && y >= 5 && y <= 9, armL2 = x >= 2 && x <= 6 && y >= 9 && y <= 10;
    const armR = x >= 11 && x <= 13 && y >= 3 && y <= 7, armR2 = x >= 9 && x <= 13 && y >= 7 && y <= 8;
    if (body || armL || armL2 || armR || armR2) return (x === 6 || x === 2 || x === 11 || y === 2) ? '#2a6a34' : (x + y) % 4 === 0 ? '#e8f0c0' : '#3f8a4a';
    return rand01(14, x, y) < 0.1 ? C.sandD : C.sand;
  },
  // ---- v3 Oceana biomes
  [T.SNOW]: (x, y) => { const h = rand01(81, x, y); return h < 0.05 ? '#c8d8e4' : h < 0.09 ? '#ffffff' : '#eef4f8'; },
  [T.PINE]: (x, y) => pine(x, y, () => (rand01(81, x, y) < 0.06 ? '#c8d8e4' : '#eef4f8')),
  [T.PINE_G]: (x, y) => pine(x, y, () => grass(x, y)),
  [T.SNOWBUSH]: (x, y) => {
    const ch = TUFT[y % 8][(x + Math.floor(y / 8) * 4) % 8];
    if (ch === 'd') return '#5a7a84';
    if (ch === 'L') return (x + y) % 3 ? '#9ab8c0' : '#ffffff';
    return '#eef4f8';
  },
  [T.ICE]: (x, y) => ((x + 2 * y) % 11 === 0 ? '#ffffff' : rand01(82, x, y) < 0.05 ? '#9ccce4' : '#bfe0f0'),
  [T.MUD]: (x, y) => { const h = rand01(83, x, y); return h < 0.08 ? '#5e5034' : h < 0.12 ? '#948258' : '#7a6a48'; },
  [T.REEDS]: (x, y, f) => {
    const stalk = (x + (f && y < 6 ? 1 : 0)) % 4 === 1 && y >= 2;
    if (stalk) return y < 5 ? '#7a4a2a' : '#6a8a30';
    if (x % 4 === 2 && y >= 6) return '#4e6a24';
    return rand01(83, x, y) < 0.1 ? '#5e5034' : '#7a6a48';
  },
  [T.PALM]: (x, y) => {
    const fr = [[7.5, 4, 7, 2.2], [4, 5.5, 3.5, 2], [11, 5.5, 3.5, 2]];
    for (const [cx, cy, rx, ry] of fr) { const d = ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2; if (d <= 1) return d > 0.7 ? '#145a28' : (x + y) % 3 ? '#2a9a44' : '#5cc860'; }
    if (x >= 7 && x <= 8 && y >= 6) return y % 2 ? '#8a6234' : '#6a4824';
    return '#3a9a40';
  },
  [T.JUNGLE]: (x, y) => {
    const ch = TUFT[(y + 4) % 8][(x * 2 + Math.floor(y / 8)) % 8];
    if (ch === 'd') return '#14502a';
    if (ch === 'L') return (x * 3 + y) % 5 ? '#3aaa48' : '#e0d040';
    return '#2a8a40';
  },
  [T.ASH]: (x, y) => { const h = rand01(84, x, y); return h < 0.05 ? '#d86a30' : h < 0.12 ? '#423e42' : '#5a5458'; },
  [T.BASALT]: (x, y) => {
    const dx = (x - 7.5) / 7.5, dy = (y - 8.5) / 6.8, d = dx * dx + dy * dy;
    if (d <= 1) { if (d > 0.76) return C.ink; if (dx + dy < -0.6) return '#4a444a'; return rand01(85, x, y) < 0.06 ? '#e86a28' : '#2e2a2e'; }
    return rand01(84, x, y) < 0.1 ? '#423e42' : '#5a5458';
  },
  [T.DRYGRASS]: (x, y) => {
    const ch = TUFT[y % 8][(x + Math.floor(y / 8) * 4) % 8];
    return ch === 'd' ? '#8a6a28' : ch === 'L' ? '#f0d888' : '#d8c070';
  },
  [T.SEAFLOOR]: (x, y, f) => {
    if ((x + y * 3 + f * 5) % 23 === 0) return '#f4ecc8';
    return rand01(86, x, y) < 0.08 ? '#b8a870' : '#d8c890';
  },
  [T.KELP]: (x, y, f) => {
    const sway = f ? Math.round(Math.sin(y / 3)) : -Math.round(Math.sin(y / 3));
    if ((x + sway) % 5 === 1 || (x + sway) % 5 === 2) return (y + x) % 4 ? '#2e7a4a' : '#5cb070';
    return rand01(86, x, y) < 0.08 ? '#b8a870' : '#d8c890';
  },
  [T.CORAL]: (x, y) => {
    const blobs = [[5, 6, 4, '#e8708a'], [11, 9, 3.5, '#f0a040'], [6, 12, 3, '#a060d0']];
    for (const [cx, cy, r, col] of blobs) { const d = Math.hypot(x - cx, y - cy); if (d <= r) return d > r - 1 ? C.ink : (x * y) % 5 === 0 ? '#ffffff' : col; }
    return rand01(86, x, y) < 0.08 ? '#b8a870' : '#d8c890';
  },
  [T.REEFROCK]: (x, y) => {
    const dx = (x - 7.5) / 7.5, dy = (y - 8.5) / 6.8, d = dx * dx + dy * dy;
    if (d <= 1) { if (d > 0.76) return C.ink; if (dx + dy < -0.6) return '#9aaaba'; return rand01(87, x, y) < 0.1 ? '#4a8a6a' : '#6a7a8a'; }
    return '#d8c890';
  },
  [T.DOCK]: (x, y) => {
    if (y % 4 === 3) return C.woodD;
    if (x === 0 || x === 15) return C.ink;
    return (x + Math.floor(y / 4) * 5) % 9 === 0 ? C.woodD : C.wood;
  },
  [T.WORKBENCH]: (x, y) => {
    if (y >= 12) return y === 15 ? C.ink : '#6a4024';
    if (y >= 9) return y === 9 ? C.ink : '#8a5a34';
    if (y >= 4 && y < 9 && x >= 3 && x <= 6) return y === 4 ? C.ink : '#a0a8b0';
    if (y >= 6 && y < 9 && x >= 9 && x <= 13) return (x + y) % 2 ? '#d8b040' : '#b08830';
    return '#e6d6b0';
  },
  // a town notice board for adventures
  [T.BOARD_Q]: (x, y) => {
    if (y >= 11 && (x === 3 || x === 12)) return C.woodD;
    if (y >= 2 && y <= 10 && x >= 1 && x <= 14) {
      if (y === 2 || y === 10 || x === 1 || x === 14) return C.woodD;
      if ((x >= 3 && x <= 6 && y >= 4 && y <= 8) || (x >= 9 && x <= 12 && y >= 4 && y <= 7)) return (y === 5 || y === 7) && x % 2 ? '#a0a0a0' : '#f4f0e0';
      return C.wood;
    }
    return null; // see-through: render.js lays the ground around it underneath
  },
  // the railway: a bed of gravel (render.js lays the sleepers and the rails
  // on top, joined toward the neighbouring rail tiles)
  [T.RAIL]: (x, y) => { const h = rand01(83, x, y); return h < 0.18 ? '#7f766a' : h < 0.3 ? '#b3a998' : '#9a8f80'; },
  [T.RAILBRIDGE]: (x, y) => {
    if (x === 0 || x === 15 || y === 0 || y === 15) return '#3a2a1e';
    return (x + y * 3) % 7 === 0 ? '#4a3424' : '#6a4a2e';
  },
  [T.CROSSING]: (x, y) => { const h = rand01(16, x, y); return h < 0.08 ? C.pathD : h < 0.13 ? C.pathL : C.path; },
  // inside a station: the track along the platform, and the platform edge
  [T.TRACK]: (x, y) => {
    if (y === 5 || y === 10) return '#c8ced6';
    if (y === 6 || y === 11) return '#6a7078';
    if (y >= 3 && y <= 12 && x % 4 === 1) return y === 12 ? '#3a2818' : '#6a4a2a';
    const h = rand01(86, x, y); return h < 0.2 ? '#5a524a' : '#7a7066';
  },
  [T.PLATFORM]: (x, y) => {
    if (y <= 1) return y === 0 ? '#3a3a40' : '#e8c840';
    return rand01(87, x, y) < 0.08 ? '#a8a49a' : '#c4c0b6';
  },
  [T.BRIDGE]: (x, y) => {
    if (y === 0 || y === 15) return C.ink;
    if (y === 1 || y === 14) return C.woodD;
    if (x % 4 === 0) return C.woodD;
    return y % 5 === 2 ? C.woodL : C.wood;
  },
  [T.ROOF]: roof(C.roof, C.roofD, C.roofL),
  [T.ROOF_LAB]: roof(C.lab, C.labD, C.labL),
  [T.ROOF_TEST]: roof(C.test, C.testD, C.testL),
  [T.ROOF_SHOP]: roof(C.shop, C.shopD, C.shopL),
  [T.ROOF_BIO]: roof('#b04a4a', '#7a2a2a', '#d87a6a'),
  [T.ROOF_TRAIN]: roof(C.train, C.trainD, C.trainL),
  [T.ROOF_HOSP]: roof('#f4f4ee', '#c4c4bc', '#ffffff'),
  [T.HOSP_CROSS]: (x, y) => {
    if ((x >= 6 && x <= 9 && y >= 2 && y <= 13) || (y >= 6 && y <= 9 && x >= 2 && x <= 13)) {
      const edge = (x === 6 || x === 9) && (y < 6 || y > 9) || (y === 6 || y === 9) && (x < 6 || x > 9) || y === 2 || y === 13 || x === 2 || x === 13;
      return edge ? '#a02020' : '#e04040';
    }
    return roof('#f4f4ee', '#c4c4bc', '#ffffff')(x, y);
  },
  [T.ROOF_MUSEUM]: (x, y) => {
    if (y === 15) return '#6a6050';
    if (y < 4) return y === 0 ? '#e8dcc8' : y === 3 ? '#8a7e6a' : '#c8bca8';
    return x % 8 === 1 || x % 8 === 6 ? '#8a7e6a' : x % 8 === 0 || x % 8 === 7 ? '#a89c88' : '#e8dcc8'; // columns
  },
  [T.GLASS]: (x, y) => {
    if (x % 8 === 0 || y % 8 === 0) return '#4a7a5a';
    if ((x % 8) + (y % 8) < 5) return '#e0f8f0';
    return (x * 7 + y * 3) % 23 === 0 ? '#5aa860' : '#a8e0d0'; // plants behind the panes
  },
  [T.ROOF_SHELTER]: roof('#c8a040', '#8a6a20', '#e8c870'),
  [T.ROOF_BOAT]: (x, y) => (y % 4 === 3 ? '#5a4a3a' : x % 6 === 0 ? '#6a5a48' : y % 4 === 0 ? '#b89a78' : '#9a7a5a'),
  [T.WALL]: wall,
  [T.DOOR]: (x, y) => {
    if (x >= 4 && x <= 11 && y >= 4) {
      if (x === 4 || x === 11 || y === 4) return C.ink;
      if (x === 9 && y === 10) return C.doorK;
      return C.door;
    }
    return wall(x, y);
  },
  [T.WINDOW]: (x, y) => {
    if (x >= 3 && x <= 12 && y >= 3 && y <= 11) {
      if (x === 3 || x === 12 || y === 3 || y === 11 || y === 7) return C.ink;
      return x + y < 12 ? C.glassL : C.glass;
    }
    return wall(x, y);
  },
  [T.SIGN]: (x, y) => {
    if (x >= 2 && x <= 13 && y >= 2 && y <= 9) {
      if (x === 2 || x === 13 || y === 2 || y === 9) return C.ink;
      if ((y === 5 || y === 7) && x >= 4 && x <= 11) return C.woodD;
      return C.woodL;
    }
    if (x >= 7 && x <= 8 && y >= 10) return x === 7 ? C.woodD : C.wood;
    return null; // see-through: render.js lays the ground around it underneath
  },
};

// ---------------------------------------------------------------- interiors
const floor = (x, y) => {
  if (y % 4 === 3) return C.floorD;
  if ((x + (Math.floor(y / 4) % 2) * 8) % 16 === 0) return C.floorD;
  return rand01(21, x, y) < 0.06 ? C.floorL : C.floor;
};
const labFloor = (x, y) => (x % 8 === 0 || y % 8 === 0 ? C.labG : (Math.floor(x / 8) + Math.floor(y / 8)) % 2 ? C.lab2 : C.lab1);
const iwall = (x, y) => (y >= 13 ? (y === 13 ? C.ink : C.base) : x % 4 === 0 ? C.paperD : C.paper);
const iwallLab = (x, y) => (y >= 13 ? (y === 13 ? C.ink : C.metalD) : y % 8 === 0 ? C.paperLabD : C.paperLab);
// Draws `fn` over a background; fn returns null for "transparent".
// Furniture is drawn with a transparent background; the room draws its floor or wall underneath.
const over = (bg, fn) => (x, y, f) => fn(x, y, f) ?? null;
const box = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;
const edge = (x, y, x0, y0, x1, y1) => box(x, y, x0, y0, x1, y1) && (x === x0 || x === x1 || y === y0 || y === y1);
const BOOKS = ['#c04040', '#4060c0', '#40a050', '#e0b030', '#9050b0', '#e07030'];

Object.assign(DRAW, {
  [T.FLOOR]: floor,
  [T.FLOOR_LAB]: labFloor,
  [T.IWALL]: iwall,
  [T.IWALL_LAB]: iwallLab,
  [T.VOID]: () => '#000000',
  [T.IWINDOW]: over(iwall, (x, y) => {
    if (!box(x, y, 2, 2, 13, 11)) return null;
    if (edge(x, y, 2, 2, 13, 11) || x === 7 || x === 8) return x === 8 && !edge(x, y, 2, 2, 13, 11) ? C.woodL : C.woodD;
    return x + y < 12 ? C.glassL : C.glass;
  }),
  [T.BOARD]: over(iwallLab, (x, y) => {
    if (!box(x, y, 1, 2, 14, 11)) return null;
    if (edge(x, y, 1, 2, 14, 11)) return C.metalD;
    if (y === 5 && x > 3 && x < 12) return '#3d7fd6';
    if (y === 8 && x > 2 && x < 9) return '#d04040';
    if ((y === 6 || y === 7) && x === 11) return '#2e9a46';
    return C.white;
  }),
  [T.SHELF]: over(floor, (x, y) => {
    if (!box(x, y, 1, 0, 14, 15)) return null;
    if (x === 1 || x === 14 || y === 0 || y === 5 || y === 10 || y === 15) return C.woodD;
    if (y === 1 || y === 6 || y === 11) return C.ink;
    const col = BOOKS[(Math.floor(x / 2) + Math.floor(y / 5) * 3) % BOOKS.length];
    return x % 2 === 0 ? col : (rand01(22, x, Math.floor(y / 5)) < 0.2 ? C.ink : col);
  }),
  [T.BED]: over(floor, (x, y) => {
    if (!box(x, y, 1, 0, 14, 15)) return null;
    if (edge(x, y, 1, 0, 14, 15)) return C.ink;
    if (y <= 4) return x === 2 || x === 13 || y === 1 ? C.woodD : C.white;
    if (y === 5) return C.bedRD;
    return (x + y) % 6 === 0 ? C.bedRD : C.bedR;
  }),
  [T.TABLE]: over(floor, (x, y) => {
    if (box(x, y, 0, 2, 15, 10)) return y === 2 || y === 10 ? C.ink : y === 3 ? C.woodL : y === 9 ? C.woodD : C.wood;
    if (y >= 11 && y <= 14 && (x === 2 || x === 13)) return C.woodD;
    return null;
  }),
  [T.CHAIR]: over(floor, (x, y) => {
    if (edge(x, y, 4, 6, 11, 11)) return C.ink;
    if (box(x, y, 4, 6, 11, 11)) return y === 7 ? C.woodL : C.wood;
    if (y >= 12 && y <= 14 && (x === 5 || x === 10)) return C.woodD;
    return null;
  }),
  [T.PLANT]: over(floor, (x, y, f) => {
    if (box(x, y, 4, 10, 11, 15)) return edge(x, y, 4, 10, 11, 15) ? C.ink : y === 11 ? C.pot : C.potD;
    const dx = x - 7.5 - (f ? 0.5 : 0), dy = y - 5.5;
    const d = dx * dx / 36 + dy * dy / 25;
    if (d <= 1) return d > 0.75 ? C.ink : (x + y) % 5 === 0 ? C.leafL : dx > 1 ? C.leafD : C.leaf;
    return null;
  }),
  [T.STOVE]: over(floor, (x, y, f) => {
    if (!box(x, y, 1, 1, 14, 15)) return null;
    if (edge(x, y, 1, 1, 14, 15) || y === 7) return C.ink;
    if (y < 7) {
      for (const cx of [4.5, 10.5]) { const d = (x - cx) ** 2 + (y - 4) ** 2; if (d < 5) return d < 2 && f ? '#e86030' : C.ink; }
      return C.metalL;
    }
    return box(x, y, 3, 9, 12, 13) ? (y === 9 ? C.metalD : '#404850') : C.metal;
  }),
  [T.RUG]: (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? C.rugL : (Math.abs(x - 7.5) + Math.abs(y - 7.5)) % 6 < 1.5 ? C.rugL : C.rug),
  [T.MAT]: over(floor, (x, y) => (box(x, y, 1, 4, 14, 13) ? (y % 3 === 0 ? '#3f6a3a' : '#5a8a50') : null)),
  [T.COUNTER]: (x, y) => {
    if (y <= 5) return y === 5 ? C.ink : y === 0 ? C.metalL : C.lab1;
    return x % 8 === 0 ? C.labD : y === 6 ? C.labL : C.lab;
  },
  [T.SEQUENCER]: over(labFloor, (x, y, f) => {
    if (!box(x, y, 1, 0, 14, 15)) return null;
    if (edge(x, y, 1, 0, 14, 15)) return C.ink;
    if (box(x, y, 3, 2, 12, 8)) {
      if (edge(x, y, 3, 2, 12, 8)) return C.metalD;
      return (x + f * 2 + (y % 2) * 3) % 4 === 0 ? C.screenL : C.screen;
    }
    if (y === 11 && x === 4) return f ? '#ff5040' : '#602020';
    if (y === 11 && x === 6) return f ? '#602020' : '#40e060';
    return y > 12 ? C.metalD : C.metal;
  }),
  [T.DISPLAY]: over(floor, (x, y, f) => {
    if (!box(x, y, 0, 2, 15, 15)) return null;
    if (y >= 11) return y === 11 || y === 15 || x === 0 || x === 15 ? C.woodD : C.wood;
    if (x === 0 || x === 15 || y === 2 || y === 10) return C.ink;
    if ((x === 4 && y >= 5 && y <= 7) || (x === 10 && y >= 4 && y <= 6)) return C.ink; // pins
    if ((x >= 3 && x <= 5 && y >= 6 && y <= 8) || (x >= 9 && x <= 11 && y >= 5 && y <= 7)) return x < 8 ? '#5a3a2a' : '#8a7a5a';
    return x + y < 9 + f ? C.glassL : C.glass;
  }),
  [T.ROCKCASE]: over(floor, (x, y) => {
    if (!box(x, y, 0, 2, 15, 15)) return null;
    if (y >= 11) return y === 11 || y === 15 || x === 0 || x === 15 ? C.woodD : C.wood;
    if (x === 0 || x === 15 || y === 2 || y === 10) return C.ink;
    const d1 = (x - 4.5) ** 2 + (y - 7.5) ** 2, d2 = (x - 10.5) ** 2 + (y - 7) ** 2;
    if (d1 < 7) return d1 > 4 ? '#5a5248' : (x + y) % 3 ? '#a59c92' : '#d0c8be'; // a rock
    if (d2 < 9) return Math.abs(Math.atan2(y - 7, x - 10.5) * 2 + Math.sqrt(d2) * 1.5) % 3 < 1 ? '#6a5a40' : '#c8b088'; // a spiral fossil
    return x + y < 9 ? C.glassL : C.glass;
  }),
  [T.TANK]: over(labFloor, (x, y, f) => {
    if (!box(x, y, 0, 1, 15, 15)) return null;
    if (edge(x, y, 0, 1, 15, 15) || y === 13) return y >= 13 ? C.metalD : C.ink;
    if (y > 13) return C.metalD;
    if (y === 2) return C.waterL;
    if ((x === 4 || x === 10) && (y + f * 2 + x) % 5 === 0) return C.white;
    if (box(x, y, 6, 8, 10, 11)) return (x === 9 && y === 9) ? C.ink : '#e09040';
    return y < 5 ? '#6aa8e8' : C.water;
  }),
  [T.GOODS]: over(floor, (x, y) => {
    if (!box(x, y, 1, 0, 14, 15)) return null;
    if (x === 1 || x === 14 || y === 0 || y === 7 || y === 15) return C.woodD;
    const row = y < 7 ? 0 : 1, lx = x - 2, ly = y - (row ? 8 : 1);
    // jars, crates and swab boxes
    const k = Math.floor(lx / 4), ix = lx % 4;
    if (ix === 3 || ly < 1) return C.wood;
    const col = [['#f0d070', '#e05050', '#4080e0'], ['#60c060', '#f4f4ee', '#c080e0']][row][k % 3];
    if (ly === 1) return C.ink;
    return ix === 0 && ly === 2 ? C.white : col;
  }),
  [T.BENCH]: over(floor, (x, y) => {
    if (box(x, y, 0, 5, 15, 9)) return y === 5 || y === 9 ? C.ink : y === 6 ? C.woodL : C.wood;
    if (y >= 10 && y <= 13 && (x === 2 || x === 13)) return C.ink;
    if (box(x, y, 0, 1, 15, 3)) return y === 1 ? C.ink : C.woodD;
    return null;
  }),
  [T.RAILMAP]: over(iwall, (x, y) => {
    if (!box(x, y, 1, 1, 14, 11)) return null;
    if (edge(x, y, 1, 1, 14, 11)) return C.woodD;
    if (y === 6 && x > 1 && x < 14) return C.ink;
    if (x === 7 && y > 2 && y < 10) return C.ink;
    if ((x === 3 || x === 12 || x === 7) && (y === 6) || (x === 7 && (y === 3 || y === 9))) return '#e04838';
    return '#e8f0d8';
  }),
  [T.TERMINAL]: over(labFloor, (x, y, f) => {
    if (box(x, y, 0, 10, 15, 12)) return y === 10 || y === 12 ? C.ink : C.metalL;
    if (y >= 13 && (x === 1 || x === 14)) return C.metalD;
    if (box(x, y, 2, 0, 13, 8)) {
      if (edge(x, y, 2, 0, 13, 8)) return C.ink;
      if (y === 2 && x > 3 && x < 10) return C.testL;
      if ((y === 4 || y === 6) && x > 3 && x < 4 + ((x * 3 + y + f * 3) % 8)) return y === 4 ? '#40e0a0' : '#e0c040';
      return '#20183a';
    }
    if (y === 9 && x >= 6 && x <= 9) return C.metalD;
    return null;
  }),
  [T.MICROSCOPE]: over(labFloor, (x, y) => {
    if (box(x, y, 0, 9, 15, 12)) return y === 9 || y === 12 ? C.ink : C.metalL;
    if (y >= 13 && (x === 1 || x === 14)) return C.metalD;
    if (box(x, y, 5, 7, 10, 8)) return C.ink;
    if (box(x, y, 8, 1, 9, 6)) return C.ink;
    if (box(x, y, 6, 3, 7, 4)) return C.metalD;
    if (box(x, y, 7, 0, 10, 1)) return C.ink;
    return null;
  }),
});


// ---------------------------------------------------------------- library
const LIB = {
  wall: '#355a46', wallD: '#2c4c3b', trim: '#d9a874', panel: '#8a5a34', panelD: '#6e4422',
  plank: '#9a6a44', plankA: '#946440', plankD: '#86593a', seam: '#6a4630',
  stone: '#b0a69a', stoneD: '#857b70', stoneL: '#d4cbbf', soot: '#2a2220',
  velvet: '#a83a3a', velvetL: '#d05a4a', velvetD: '#742626',
  shade: '#f8e08a', shadeD: '#e0b44a', glow: '#fff4c0', brass: '#b8903a',
  carpet: '#8a3442', carpetD: '#742a38', carpetL: '#c8906a', carpetG: '#3a6a5a',
  board: '#2f5a44', chalk: '#e4ecd8',
};
const libWall = (x, y) => {
  if (y < 10) return x % 4 === 0 ? LIB.wallD : LIB.wall;
  if (y === 10) return LIB.trim;
  return x % 8 === 0 || y === 15 ? LIB.panelD : LIB.panel;
};
const libFloor = (x, y) => {
  // long, muted floorboards: 4-pixel rows, few joints, faint grain
  const row = Math.floor(y / 4);
  if (y % 4 === 3) return LIB.seam;
  if (row % 3 === 1 && x === (row * 5) % 16) return LIB.seam;
  if (y % 4 === 1 && rand01(33, x >> 2, row) < 0.35) return LIB.plankD; // grain
  return row % 2 ? LIB.plank : LIB.plankA;
};
function hearth(side) {
  // two tiles: a stone fireplace with a mantel and a crackling fire
  return (x, y, f) => {
    const gx = side ? x + 16 : x;               // x over the 32-pixel fireplace
    if (gx < 2 || gx > 29) return libWall(x, y);
    if (y <= 2) return y === 0 ? LIB.panelD : LIB.trim;          // mantel
    if (gx < 7 || gx > 24 || y < 6) {                              // stone surround
      const bx = Math.floor((gx + (Math.floor(y / 3) % 2) * 2) / 4);
      return y % 3 === 2 || (gx + (Math.floor(y / 3) % 2) * 2) % 4 === 0 ? LIB.stoneD : rand01(41, bx, Math.floor(y / 3)) < 0.3 ? LIB.stoneL : LIB.stone;
    }
    // the opening and the fire
    const cx = 15.5, h = 15 - y, w = Math.abs(gx - cx);
    if (y >= 14) return w < 7 ? (((gx + y) % 3) ? '#5a3a20' : '#3a2412') : LIB.soot; // logs
    const flick = f ? 1 : 0;
    const tongue = 7 - w * 0.6 + Math.sin(gx * 1.7 + flick * 2) * 1.5;
    if (h < tongue - 3) return '#f8d838';
    if (h < tongue - 1) return '#f08030';
    if (h < tongue) return '#d04020';
    return LIB.soot;
  };
}
Object.assign(DRAW, {
  [T.LIBWALL]: libWall,
  [T.LIBFLOOR]: libFloor,
  [T.HEARTH_L]: hearth(0),
  [T.HEARTH_R]: hearth(1),
  [T.CARPET]: (x, y) => {
    const a = (x + y) % 8, b = (x - y + 16) % 8;
    if (a === 0 || b === 0) return LIB.carpetL;
    if ((a === 4 && b === 4)) return LIB.carpetG;
    return (Math.floor(x / 4) + Math.floor(y / 4)) % 2 ? LIB.carpet : LIB.carpetD;
  },
  [T.ARMCHAIR]: (x, y) => {
    if (y >= 14 && (x === 3 || x === 12)) return C.woodD;                     // legs
    if (box(x, y, 1, 6, 14, 13)) {                                             // arms and seat
      if (edge(x, y, 1, 6, 14, 13)) return C.ink;
      if (x <= 3 || x >= 12) return y === 7 ? LIB.velvetL : LIB.velvet;
      return y <= 8 ? LIB.velvetD : y === 9 ? LIB.velvetL : LIB.velvet;
    }
    if (box(x, y, 3, 1, 12, 6)) {                                              // back
      if (edge(x, y, 3, 1, 12, 6)) return C.ink;
      return (x === 6 || x === 9) && y === 3 ? LIB.brass : y === 2 ? LIB.velvetL : LIB.velvet;
    }
    return null;
  },
  [T.LAMP]: (x, y, f) => {
    if (box(x, y, 3, 1, 12, 6)) {                                              // shade
      const inset = Math.floor((6 - y) / 2);
      if (x < 3 + inset || x > 12 - inset) return null;
      if (y === 1 || y === 6 || x === 3 + inset || x === 12 - inset) return C.ink;
      return y >= 5 ? LIB.shadeD : LIB.shade;
    }
    if (y === 7 && box(x, y, 5, 7, 10, 7)) return f ? LIB.glow : LIB.shade;    // warm light
    if (box(x, y, 7, 7, 8, 13)) return x === 7 ? LIB.brass : C.woodD;           // pole
    if (box(x, y, 4, 14, 11, 15)) return y === 14 ? LIB.brass : C.ink;          // base
    return null;
  },
  [T.DESK]: (x, y) => {
    // the librarian's wooden desk, with a little brass lamp-free top and panels
    if (y < 3) return null;
    if (y === 3) return C.ink;
    if (y <= 5) return y === 4 ? C.woodL : C.wood;
    if (y === 6 || y === 15) return C.ink;
    return x % 8 === 0 ? C.ink : (y === 7 ? LIB.panelD : x % 8 === 4 && y === 10 ? LIB.brass : LIB.panel);
  },
  [T.CHALK]: (x, y) => {
    if (!box(x, y, 0, 2, 15, 12)) return libWall(x, y);
    if (y === 2 || y === 12) return C.woodD;
    if (y === 11) return C.woodL; // chalk ledge
    // a few chalk marks: an arrow, a formula, a little graph (seamless across 3 tiles)
    const marks = (y === 4 && x % 7 < 4) || (y === 6 && (x * 5) % 9 < 3) || (y === 8 && x % 5 === 1) || (x % 11 === 3 && y > 4 && y < 9);
    return marks ? LIB.chalk : LIB.board;
  },
});

// Tileset canvas: column = tile id, row = animation frame (0 or 1).
export function buildTileset() {
  const c = document.createElement('canvas');
  c.width = TILE_COUNT * TILE;
  c.height = TILE * 2;
  const g = c.getContext('2d');
  for (let t = 0; t < TILE_COUNT; t++) {
    for (let f = 0; f < 2; f++) {
      const fn = DRAW[t];
      for (let y = 0; y < TILE; y++) {
        for (let x = 0; x < TILE; x++) {
          const col = fn(x, y, f);
          if (col == null) continue;
          g.fillStyle = col;
          g.fillRect(t * TILE + x, f * TILE + y, 1, 1);
        }
      }
    }
  }
  return c;
}
