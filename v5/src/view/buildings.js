// BUILDINGS. Each service has a shape of its own, so a town can be read at a
// glance: the station has a dome, the library columns, the market an awning.
// The picture is wider and taller than the tiles it stands on. Most stand on
// 4 x 3 tiles; those with most to do inside, on 7 x 3 (see halls.js).
import { Pixels, round } from './pixels.js';
import { NIGHT, tonesOf } from './palette.js';
import { unit } from '../kernel/random.js';
import { HALLS, HALL_PANES, HALL_SIGN } from './halls.js';

const HOUSE = { width: 72, height: 70, left: 4, up: 22 }, HALL = { width: 120, height: 84, left: 4, up: 36 }; // `left` and `up`: how far it reaches beyond its tiles
export const sizeOf = (w = 4) => (w > 4 ? HALL : HOUSE);
export const SERVICE_COLOURS = { station: '#3f7fd0', library: '#8458c0', market: '#e07838', hotel: '#c44a88', clinic: '#2f9f88', guild: '#46466a', museum: '#a83c4c', house: '#c4503f', farmhouse: '#b04a3a', cabin: '#6a7a44' };
const WALLS = { house: ['#f0e0c0', '#e8cfa8', '#ecd8d0', '#d4e0d8'], cabin: ['#a87850'], farmhouse: ['#c8584a'], library: ['#e8e0d4'], clinic: ['#f4f4ee'], station: ['#dce4ea'], guild: ['#b8b0bc'], hotel: ['#f4dcc8'], museum: ['#dcdcc8'], market: ['#f0dcb4'] };
const ROOFS = { house: ['#c4503f', '#4f7fa8', '#b8783c', '#5f8f58'] };
const EMBLEM = {
  station: ['00111100', '00011000', '00011000', '00100100', '01111110', '11111111'],
  library: ['11100111', '11111111', '10011001', '11111111', '10011001', '01100110'],
  market: ['00111100', '01000010', '11111111', '10101011', '01010110', '00111100'],
  hotel: ['10000000', '10000000', '11100000', '11111111', '11111111', '10000001'],
  clinic: ['00011000', '00011000', '01111110', '01111110', '00011000', '00011000'],
  museum: ['00111000', '01101100', '01100110', '00110011', '10011001', '11111111'],
  guild: ['00011000', '11111111', '01111110', '00111100', '01111110', '01100110'],
};
const TRIM = ['#4a3440', '#7c5848', '#ac8058', '#d8b080'], GLASS = ['#3a6a94', '#6aa8cc', '#a4d8ec', '#e0f8ff'];

// Where the windows are: they shine at night.
const PANES = {
  station: [[43, 51], [55, 51]], library: [[43, 51], [57, 51]], market: [[48, 50]], hotel: [[8, 51], [43, 51], [55, 51], [20, 27], [34, 27], [48, 27]], clinic: [[8, 51], [43, 51], [55, 51]],
  guild: [[8, 51], [43, 51], [55, 51]], museum: [[43, 51], [57, 51]], house: [[8, 51], [44, 51], [56, 51]], farmhouse: [[8, 51], [48, 51]], cabin: [[8, 51], [48, 51]],
};
const drawn = new Map();
export function buildingImage(kind, tone, w = 4) { const key = `${kind}${tone}:${w}`; if (!drawn.has(key)) drawn.set(key, w > 4 ? hall(kind) : paint(kind, tone)); return drawn.get(key); }
// Only what shines after dark.
export function litWindows(kind, w = 4) {
  const key = `lit${kind}${w}`;
  if (!drawn.has(key)) { const p = new Pixels(sizeOf(w).width, sizeOf(w).height); for (const [x, y, a = 7, b = 7] of (w > 4 ? HALL_PANES : PANES)[kind]) { p.dot(x, y, '#ffcf70', a, b).dot(x + 1, y + 1, '#fff0b0', a - 3, b - 3).dot(x + (a >> 1), y, '#a8703c', 1, b).dot(x, y + (b >> 1), '#a8703c', a, 1); } drawn.set(key, p.canvas); }
  return drawn.get(key);
}

function paint(kind, tone) {
  const p = new Pixels(HOUSE.width, HOUSE.height), pick = (list) => list[tone % list.length];
  const wall = tonesOf(pick(WALLS[kind]), 5, 16), roof = tonesOf(pick(ROOFS[kind] ?? [SERVICE_COLOURS[kind]]), 5, 20), foot = 69;
  // walls, darker under the eaves and at the right
  p.fill(`M6 40H66V${foot}H6Z`, wall, (x, y) => (y < 45 ? 0.18 : 0.8 - (x - 6) / 130));
  if (kind === 'cabin') for (let y = 44; y < foot; y += 5) p.dot(6, y, wall[0], 60, 1).dot(6, y + 1, wall[4], 60, 1);
  if (kind === 'farmhouse') for (let x = 11; x < 66; x += 5) p.dot(x, 42, wall[1], 1, foot - 42);
  if (['house', 'hotel'].includes(kind)) for (let i = 0; i < 9; i++) { const x = 9 + Math.floor(unit(i, tone, 1) * 52), y = 47 + Math.floor(unit(i, tone, 2) * 14); p.dot(x, y, wall[1], 4, 1).dot(x, y + 1, wall[4], 3, 1); }
  p.fill(`M6 ${foot - 5}H66V${foot}H6Z`, ['#4c4658', '#6e6674', '#948a90'], (x, y) => (Math.floor(x / 6) % 2 ? 0.8 : 0.45) - (y === foot - 1 ? 0.4 : 0));
  // corner posts
  if (['house', 'hotel', 'cabin'].includes(kind)) for (const x of [6, 63]) p.dot(x, 42, TRIM[1], 3, foot - 42).dot(x, 42, TRIM[2], 1, foot - 42);
  ({ station: dome, library: temple, museum: temple, market: stall }[kind] ?? gable)(p, kind, roof);
  for (const [x, y] of PANES[kind]) window(p, x, y, kind);
  door(p, 21, kind);
  if (EMBLEM[kind]) plaque(p, kind);
  p.outline(NIGHT);
  return p.canvas;
}
function hall(kind) {
  const p = new Pixels(HALL.width, HALL.height);
  HALLS[kind](p, tonesOf(WALLS[kind][0], 5, 16), tonesOf(SERVICE_COLOURS[kind], 5, 20));
  for (const [x, y, w, h] of HALL_PANES[kind]) {
    p.dot(x - 1, y - 1, TRIM[0], w + 2, h + 2).dot(x - 1, y + h + 1, TRIM[3], w + 2, 1);
    p.fill(`M${x} ${y}H${x + w}V${y + h}H${x}Z`, GLASS, (a, b) => 0.35 + ((a - x) - (b - y) + h) / (w + h + 6)); p.dot(x + (w >> 1), y, TRIM[2], 1, h).dot(x, y + (h >> 1), TRIM[2], w, 1);
  }
  door(p, 53, kind, HALL.height - 1); plaque(p, kind, HALL_SIGN[kind]);
  return p.outline(NIGHT).canvas;
}
function shingles(p, path, tones, y0, y1) {
  p.fill(path, tones, (x, y) => { const row = Math.floor((y - y0) / 5), f = (y - y0) - row * 5, u = x + (row % 2) * 4, tile = Math.floor(u / 8); return 0.78 - (y - y0) / (y1 - y0) * 0.34 - (x / 72) * 0.12 + (unit(tile, row, 3) - 0.5) * 0.22 - (f === 4 ? 0.42 : 0) - (u % 8 === 0 && f > 1 ? 0.25 : 0) + (f === 0 ? 0.12 : 0); }, { blend: 0.2 });
}
function gable(p, kind, roof) {
  if (kind !== 'guild') { p.fill('M52 6H60V24H52Z', ['#6c4840', '#94644c', '#b88460'], (x, y) => (y % 4 === 0 ? 0 : 0.9 - (x - 52) / 12)); p.dot(51, 5, '#4a3440', 10, 3).dot(51, 5, '#94644c', 10, 1); }
  shingles(p, 'M12 12H60L71 43H1Z', roof, 12, 43);
  p.dot(11, 11, roof[4], 50, 1).dot(12, 12, roof[3], 48, 2);
  p.dot(1, 42, roof[0], 70, 2).dot(2, 41, roof[4], 68, 1);
  if (kind === 'hotel') for (const x of [17, 31, 45]) { p.fill(`M${x} 36V25L${x + 6} 19L${x + 13} 25V36Z`, ['#e0b8a0', '#f8e4d0'], () => 0.8); p.fill(`M${x - 2} 27L${x + 6.5} 18L${x + 15} 27L${x + 13} 28L${x + 6.5} 21L${x} 28Z`, roof, () => 0.95); }
  if (kind === 'guild') { p.dot(1, 40, '#e8b850', 70, 2).dot(11, 10, '#f8d878', 50, 2); for (const x of [6, 62]) p.fill(`M${x - 2} 45H${x + 6}V62L${x + 2} 58L${x - 2} 62Z`, ['#8a2f4a', '#c84a5a', '#f08070'], (a) => 0.9 - (a - x + 2) / 9); }
  if (kind === 'farmhouse') { p.fill('M28 24H44V38H28Z', ['#6a2f30', '#f4e8d0'], (x, y) => (x < 30 || x > 41 || y < 26 || y > 35 || Math.abs((x - 36) * 0.75 - (y - 31)) < 1 || Math.abs((x - 36) * 0.75 + (y - 31)) < 1 ? 1 : 0)); }
  if (kind === 'cabin') for (let i = 0; i < 7; i++) p.dot(8 + i * 8, 24 + ((i * 5) % 13), '#7fae5a', 5, 2);
}
function dome(p, kind, roof) {
  p.fill('M2 34H70V43H2Z', roof, (x, y) => 0.7 - (y - 34) / 14 - x / 200); p.dot(2, 34, roof[4], 68, 1);
  p.fill('M6 34A20 22 0 0 1 46 34Z', ['#7c98b0', '#a8c0d0', '#d0e0e8', '#f8ffff'], round(26, 32, 21, 23, 0.62, 0.75));
  p.fill('M23 12H31V34H23Z', ['#2c3450', '#4c5c84'], (x) => 1 - (x - 23) / 8);
  p.fill('M24 24L36 6L41 9L30 27Z', ['#8a5c30', '#d89a48', '#ffd888'], (x, y) => 0.9 - (x + y - 40) / 24); p.dot(35, 5, '#fff0c0', 3, 1);
  p.dot(58, 14, '#4a5474', 1, 20).dot(54, 17, '#4a5474', 9, 1).dot(55, 21, '#4a5474', 7, 1).dot(57, 12, '#ff6a5a', 3, 3);
}
function temple(p, kind, roof) {
  const stone = ['#8a8494', '#b4acb4', '#d8d0cc', '#f8f4ec'];
  p.fill('M36 10L70 32H2Z', roof, (x, y) => 0.75 - (y - 10) / 60 - x / 300); p.fill('M36 15L59 30H13Z', stone, (x, y) => 0.75 - (y - 15) / 50);
  p.fill('M1 32H71V41H1Z', stone, (x, y) => (y < 34 ? 1 : 0.6 - (y - 34) / 20)); p.dot(1, 40, stone[0], 70, 2);
  for (const x of [6, 14, 37, 50, 64]) { p.fill(`M${x} 43H${x + 5}V64H${x}Z`, stone, (a) => 0.95 - Math.abs(a - x - 1.2) / 5); p.dot(x - 1, 42, stone[3], 7, 2).dot(x - 1, 63, stone[2], 7, 2); }
}
function stall(p, kind, roof) {
  shingles(p, 'M10 14H62L68 32H4Z', tonesOf('#a86a44', 5, 18), 14, 32); p.dot(10, 13, '#dca070', 52, 1);
  p.dot(2, 32, roof[1], 68, 6);
  // a striped awning, scalloped at the edge
  for (let i = 0; i < 9; i++) { const x = i * 8, tones = i % 2 ? ['#c8b89c', '#f0e4cc', '#ffffff'] : roof; p.fill(`M${x + 2} 32H${x + 6}L${x + 8} 44A4 4 0 0 1 ${x} 44Z`, tones, (_, y) => 0.9 - (y - 32) / 26); p.fill(`M${x} 38H${x + 8}V44A4 4 0 0 1 ${x} 44Z`, tones, (_, y) => 0.75 - (y - 38) / 18); }
  p.dot(4, 31, '#fff0d0', 64, 1);
  // crates of fruit
  for (const [x, a, b] of [[7, '#e85a48', '#ffa088'], [57, '#f0a838', '#ffe090']]) { p.fill(`M${x} 59H${x + 11}V68H${x}Z`, TRIM, (u, y) => (y === 63 ? 0.1 : 0.75)); for (let i = 0; i < 4; i++) p.dot(x + i * 3 - (i > 2 ? 1 : 0), 56 + (i % 2), a, 3, 3).dot(x + i * 3 - (i > 2 ? 1 : 0), 56 + (i % 2), b, 1, 1); }
}
function window(p, x, y, kind) {
  p.dot(x - 1, y - 1, TRIM[0], 9, 9).dot(x - 1, y + 8, TRIM[3], 9, 1);
  p.fill(`M${x} ${y}H${x + 7}V${y + 7}H${x}Z`, GLASS, (a, b) => 0.35 + ((a - x) - (b - y) + 7) / 20);
  p.dot(x + 3, y, TRIM[2], 1, 7).dot(x, y + 3, TRIM[2], 7, 1);
  if (['house', 'farmhouse', 'cabin'].includes(kind)) { p.dot(x - 1, y + 9, '#7c5040', 9, 2); for (let i = 0; i < 4; i++) p.dot(x - 1 + i * 2 + (i % 2), y + 7, ['#ff7a90', '#ffd860', '#ffffff', '#ff9a60'][i], 2, 2); }
}
function door(p, x, kind, foot = 69) {
  const tones = tonesOf({ clinic: '#3f9f94', station: '#4a6fa8', guild: '#5a3a6a', library: '#7a4a5a', museum: '#6a5a3a' }[kind] ?? '#94603c', 5, 18);
  p.fill(`M${x - 2} ${foot}V${foot - 18}Q${x + 6} ${foot - 24} ${x + 14} ${foot - 18}V${foot}Z`, ['#5a4a54', '#8a7a78', '#c8b8a4'], (a) => 0.9 - (a - x) / 18);
  p.fill(`M${x} ${foot}V${foot - 16}Q${x + 6} ${foot - 21} ${x + 12} ${foot - 16}V${foot}Z`, tones, (a) => 0.75 - (a - x) / 22 - ((a - x) % 4 === 0 ? 0.3 : 0));
  p.dot(x + 9, foot - 9, '#ffd870', 2, 2).dot(x - 1, foot - 1, '#c8b8a4', 14, 1);
}
function plaque(p, kind, at) {
  const [cx, cy] = at ?? { station: [57, 34], library: [36, 23], museum: [36, 23], market: [36, 23], hotel: [36, 9], clinic: [36, 27], guild: [36, 26] }[kind];
  p.fill(`M${cx - 11} ${cy - 8}H${cx + 11}V${cy + 8}H${cx - 11}Z`, tonesOf(SERVICE_COLOURS[kind], 5, 20), (x, y) => (x < cx - 10 || y < cy - 7 ? 1 : x > cx + 9 || y > cy + 6 ? 0 : 0.25));
  return emblem(p, kind, cx - 8, cy - 6);
}
const emblem = (p, kind, x, y) => EMBLEM[kind].forEach((row, j) => [...row].forEach((on, i) => { if (on === '1') p.dot(x + i * 2, y + j * 2 + 1, 'rgba(20,20,50,0.5)', 2, 2).dot(x + i * 2, y + j * 2, '#fffaf0', 2, 2); }));
