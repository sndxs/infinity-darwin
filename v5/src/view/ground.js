// The ground, 16 x 16 per tile, and the buildings that stand on it.
import { TILES } from '../world/tiles.js';
import { hash, unit } from '../kernel/random.js';

const S = 16, sheets = new Map();
export function tileImage(tile, x, y, wave = 0) {
  const variant = hash(x, y, 5) % 3, key = `${tile.id}${variant}${tile.wet ? wave : ''}`;
  if (!sheets.has(key)) sheets.set(key, paint(tile, variant, wave));
  return sheets.get(key);
}

const UNDER = { tree: 'grass', flower: 'grass', tall: 'grass', fern: 'grass', cactus: 'sand', scrub: 'sand', pine: 'snow', snowbrush: 'snow', palm: 'grass', jungle: 'grass', rock: 'dirt', reeds: 'mud', fence: 'grass', sign: 'grass', building: 'grass', door: 'plaza' };
const colourOf = (id) => TILES.find((t) => t.id === id).colour;

function paint(tile, variant, wave) {
  const canvas = Object.assign(document.createElement('canvas'), { width: S, height: S }), c = canvas.getContext('2d');
  const r = (x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
  r(0, 0, S, S, colourOf(UNDER[tile.id] ?? tile.id));
  for (let i = 0; i < 9; i++) r(Math.floor(unit(variant, i, 1) * 15), Math.floor(unit(variant, i, 2) * 15), 2, 1, i % 2 ? 'rgba(255,255,255,0.16)' : 'rgba(0,0,0,0.07)');
  const blades = (dark, light) => { for (let x = 1; x < 15; x += 4) for (const y of [2, 9]) { r(x, y + 1, 1, 5, dark); r(x + 1, y, 1, 6, light); r(x + 2, y + 2, 1, 4, dark); } };
  const crown = (dark, mid, light) => { r(2, 2, 12, 9, '#1d3a2a'); r(3, 1, 10, 11, '#1d3a2a'); r(3, 2, 10, 8, mid); r(4, 2, 6, 3, light); r(4, 8, 8, 2, dark); r(6, 11, 4, 4, '#6a4a2a'); };
  switch (tile.id) {
    case 'deep': case 'water': r((wave * 5 + variant * 4) % 12, 4, 4, 1, 'rgba(255,255,255,0.4)'); r((wave * 5 + 7) % 12, 11, 4, 1, 'rgba(255,255,255,0.28)'); break;
    case 'tall': blades('#3f8238', '#8fd070'); break;
    case 'fern': blades('#2f6a38', '#6fb860'); break;
    case 'jungle': blades('#1f6a30', '#5fc058'); break;
    case 'reeds': blades('#5a6a30', '#a8b060'); r(3, 1, 2, 4, '#7a4a28'); r(11, 7, 2, 4, '#7a4a28'); break;
    case 'scrub': blades('#8a7a38', '#d8c880'); break;
    case 'snowbrush': blades('#7a9a98', '#ffffff'); break;
    case 'flower': for (const [x, y, k] of [[3, 4, '#e86a8a'], [10, 9, '#f0c040'], [7, 12, '#ffffff']]) { r(x, y + 1, 3, 1, k); r(x + 1, y, 1, 3, k); } break;
    case 'tree': crown('#2f6a38', '#4a9a48', '#74c060'); break;
    case 'pine': for (let k = 0; k < 6; k++) r(7 - k, 1 + k * 2, 2 + 2 * k, 2, k % 2 ? '#2f6058' : '#468070'); r(7, 13, 2, 3, '#5a4030'); r(6, 1, 4, 1, '#ffffff'); break;
    case 'palm': r(7, 6, 2, 10, '#8a6038'); for (const [x, y, w] of [[1, 3, 6], [9, 3, 6], [3, 1, 10], [2, 6, 4], [10, 6, 4]]) r(x, y, w, 2, '#2f9048'); break;
    case 'cactus': r(6, 2, 4, 13, '#4a8a48'); r(2, 5, 2, 5, '#4a8a48'); r(3, 9, 4, 2, '#4a8a48'); r(12, 4, 2, 5, '#4a8a48'); r(9, 8, 4, 2, '#4a8a48'); r(7, 3, 1, 10, '#7ab870'); break;
    case 'rock': r(1, 4, 14, 11, '#5a5048'); r(2, 4, 12, 9, '#a09488'); r(4, 5, 6, 3, '#c4b8aa'); break;
    case 'bridge': for (let y = 0; y < S; y += 4) r(0, y, S, 1, '#7a5430'); break;
    case 'plaza': r(0, 0, S, 1, 'rgba(0,0,0,0.08)'); r(variant * 5, 0, 1, S, 'rgba(0,0,0,0.08)'); break;
    case 'soil': for (let y = 1; y < S; y += 4) r(0, y, S, 2, '#7a5434'); break;
    case 'fence': r(0, 5, S, 2, '#a8784a'); r(0, 10, S, 2, '#a8784a'); r(2, 3, 3, 12, '#7a5030'); r(11, 3, 3, 12, '#7a5030'); break;
    case 'sign': r(7, 8, 2, 7, '#7a5030'); r(2, 2, 12, 7, '#5a3820'); r(3, 3, 10, 5, '#d0a868'); r(4, 4, 7, 1, '#5a3820'); r(4, 6, 5, 1, '#5a3820'); break;
    default:
  }
  return canvas;
}

export const SERVICE_COLOURS = { station: '#3d7fd6', library: '#8a5cc8', market: '#e07a30', hotel: '#c8408a', clinic: '#2fa08a', guild: '#3a3a4a', house: '#c04838', farmhouse: '#b05a30', cabin: '#5a7a3a' };
// A building is drawn whole, so its roof has no seams. An emblem says what it is.
const EMBLEM = {
  station: ['00111100', '00011000', '00011000', '00100100', '01111110', '11111111'],
  library: ['11100111', '11111111', '10011001', '11111111', '10011001', '01100110'],
  market: ['00111100', '01000010', '11111111', '10101011', '01010110', '00111100'],
  hotel: ['10000000', '10000000', '11100000', '11111111', '11111111', '10000001'],
  clinic: ['00011000', '00011000', '01111110', '01111110', '00011000', '00011000'],
  guild: ['00011000', '11111111', '01111110', '00111100', '01111110', '01100110'],
};
const houses = new Map();
export function buildingImage(kind, tone) {
  const key = `${kind}${tone}`;
  if (houses.has(key)) return houses.get(key);
  const W = 64, H = 48, canvas = Object.assign(document.createElement('canvas'), { width: W, height: H }), c = canvas.getContext('2d');
  const r = (x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
  r(1, 0, 62, 48, '#1d2b26'); r(2, 24, 60, 23, ['#f0e4c8', '#e4d4b0', '#e8dcd0', '#dce4dc'][tone]);
  r(0, 4, 64, 21, '#1d2b26'); r(1, 1, 62, 23, SERVICE_COLOURS[kind]);
  for (let y = 5; y < 24; y += 5) r(1, y, 62, 1, 'rgba(0,0,0,0.18)');
  r(1, 1, 62, 3, 'rgba(255,255,255,0.25)');
  r(17, 31, 14, 17, '#1d2b26'); r(18, 32, 12, 16, '#7a4a2a'); r(27, 40, 2, 2, '#e8c050');
  for (const x of [5, 38, 50]) { r(x, 30, 9, 9, '#1d2b26'); r(x + 1, 31, 7, 7, kind === 'hotel' ? '#ffe08a' : '#a8d8ec'); r(x + 4, 31, 1, 7, '#1d2b26'); }
  if (EMBLEM[kind]) r(40, 6, 20, 16, 'rgba(0,0,0,0.3)');
  EMBLEM[kind]?.forEach((row, y) => [...row].forEach((on, x) => { if (on === '1') r(42 + x * 2, 8 + y * 2, 2, 2, '#ffffff'); }));
  houses.set(key, canvas);
  return canvas;
}
