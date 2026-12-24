// INSIDE: floors, walls and furniture. Furniture stands taller than its tile,
// like everything outdoors. Each kind of building has its own colours.
import { Pixels, ellipse, round } from './pixels.js';
import { tonesOf, NIGHT } from './palette.js';
import { unit } from '../kernel/random.js';

const STYLE = {
  station: { wall: '#b8ccd8', floor: '#8c9cac', rug: '#3f7fd0', tiled: true }, library: { wall: '#7c5a84', floor: '#a87850', rug: '#8458c0' }, market: { wall: '#e8c890', floor: '#c49860', rug: '#e07838' },
  hotel: { wall: '#d49aa8', floor: '#a86c50', rug: '#c44a88' }, clinic: { wall: '#d4ece4', floor: '#c4d8d4', rug: '#2f9f88', tiled: true }, guild: { wall: '#5c5880', floor: '#7c6470', rug: '#c89838' }, museum: { wall: '#8c9c84', floor: '#b0a090', rug: '#a83c4c' }, house: { wall: '#e4cc9c', floor: '#b88454', rug: '#c4503f' },
};
const WOOD = ['#4c3034', '#744c3c', '#a06c48', '#c4905c', '#e4b880'], METAL = ['#3c4460', '#647090', '#94a4bc', '#d0dce8'];
const drawn = new Map();
const keep = (key, make) => { if (!drawn.has(key)) drawn.set(key, make()); return drawn.get(key); };

// The empty room: a floor of w x h tiles whose first row is the wall.
export const shell = (kind, w, h) => keep(`${kind}${w}x${h}`, () => {
  const s = STYLE[kind], W = w * 16 + 12, T = 18, p = new Pixels(W, h * 16 + T + 6), wall = tonesOf(s.wall, 5, 13), floor = tonesOf(s.floor, 5, 13), foot = T + 16;
  p.fill(`M0 0H${W}V${h * 16 + T + 6}H0Z`, tonesOf(s.wall, 5, 10).map((_, i) => ['#241c34', '#342a48', '#483a5c', '#5c4c70', '#746088'][i]), (x, y) => (x === 0 || y === 0 ? 1 : 0.45));
  p.fill(`M6 5H${W - 6}V${foot}H6Z`, wall, (x, y) => (y < 7 ? 0.1 : 0.72 - (y - 5) / 110 + (Math.floor((x - 6) / 8) % 2 ? 0.1 : -0.06)));
  p.fill(`M6 ${foot - 11}H${W - 6}V${foot}H6Z`, WOOD, (x, y) => (y === foot - 11 ? 1 : y > foot - 3 ? 0.15 : (x - 6) % 10 === 0 ? 0.15 : 0.55));
  p.fill(`M6 ${foot}H${W - 6}V${h * 16 + T}H6Z`, floor, (x, y) => {
    const a = x - 6, b = y - foot, shade = b < 4 ? -0.35 : 0;
    if (s.tiled) return 0.5 + ((Math.floor(a / 8) + Math.floor(b / 8)) % 2 ? 0.16 : -0.08) + (a % 8 === 0 || b % 8 === 0 ? 0.12 : 0) + shade;
    const row = Math.floor(b / 5), board = Math.floor((a + row * 17) / 28); return 0.5 + (unit(row, board, 4) - 0.5) * 0.34 - (b % 5 === 0 ? 0.35 : 0) - ((a + row * 17) % 28 === 0 ? 0.3 : 0) + shade;
  }, { blend: 0.15 });
  // windows, with the light they let in
  const half = Math.floor(w / 2);
  for (const tx of w > 11 ? [1, 4, w - 5, w - 2] : [1, w - 2]) { const x = 6 + tx * 16; p.dot(x + 1, 7, WOOD[1], 14, 14).dot(x + 2, 8, '#8cccec', 12, 11).dot(x + 2, 8, '#d8f4ff', 5, 5).dot(x + 7, 8, WOOD[3], 2, 11).dot(x, 20, WOOD[4], 16, 1); }
  if (kind !== 'library') { const x = 6 + half * 16; p.dot(x, 7, WOOD[1], 16, 11).dot(x + 1, 8, '#f4e4c0', 14, 9); p.fill(ellipse(x + 8, 13, 4, 3), tonesOf(s.rug, 4, 18), round(x + 7, 12, 5, 4)); }
  // a rug in the middle
  const rug = tonesOf(s.rug, 5, 18), rw = Math.min(w - 4, w > 11 ? 6 : 5) * 16, rx = Math.round((W - rw) / 2), ry = foot + (h - 4) * 16 + 2;
  p.fill(`M${rx} ${ry}H${rx + rw}V${ry + 26}H${rx}Z`, rug, (x, y) => { const e = Math.min(x - rx, rx + rw - 1 - x, y - ry, ry + 25 - y); return e < 1 ? 0.1 : e < 3 ? 0.95 : e === 4 ? 0.2 : (Math.abs(((x - rx) % 12) - 6) + Math.abs(((y - ry) % 12) - 6) < 3 ? 0.8 : 0.45); }, { blend: 0 });
  return p.canvas;
});
export const SHELL = { left: 6, top: 18 };

// One piece, with its foot at the bottom of a 16-wide picture. `joins` says
// whether the same thing goes on at the left and at the right.
export const furniture = (id, n = 0, joins = '') => keep(`${id}${n % 4}${joins}`, () => { const p = new Pixels(16, 32); PIECES[id](p, n % 4, joins); return p.canvas; });
const top = (p, y, h, joins, tones = WOOD) => { const a = joins.includes('l') ? 0 : 1, b = joins.includes('r') ? 16 : 15; p.dot(a - 1, y - 1, NIGHT, b - a + 2, h + 2); return { a, w: b - a, tones }; };
const PIECES = {
  mat(p) { p.dot(1, 19, NIGHT, 14, 12).dot(2, 20, '#8c3c48', 12, 10).dot(3, 21, '#c8645c', 10, 8).dot(5, 23, '#f0b080', 6, 4); },
  counter(p, n, joins) { const { a, w } = top(p, 12, 19, joins); p.dot(a, 12, WOOD[3], w, 7).dot(a, 12, WOOD[4], w, 1).dot(a, 18, WOOD[1], w, 1).dot(a, 19, WOOD[2], w, 12).dot(a + 2, 21, WOOD[1], w - 4, 8).dot(a + 3, 22, WOOD[2], w - 5, 6).dot(a, 30, WOOD[0], w, 1); if (n === 1) p.dot(4, 9, '#f8f0e0', 7, 5).dot(5, 10, '#8c7c94', 5, 1).dot(5, 12, '#8c7c94', 4, 1); if (n === 3) p.dot(5, 8, '#e8b850', 5, 4).dot(6, 7, '#fce49c', 3, 1).dot(4, 12, NIGHT, 7, 1); },
  shelf(p, n, joins) {
    const { a, w } = top(p, 1, 30, joins); p.dot(a, 1, WOOD[1], w, 30).dot(a, 1, WOOD[3], w, 2);
    for (const y of [4, 13, 22]) { p.dot(a, y, '#2c1c28', w, 7).dot(a, y + 7, WOOD[3], w, 1).dot(a, y + 8, WOOD[0], w, 1); for (let i = 0, x = a + 1; x < a + w - 1; i++) { const k = unit(i, y, n, 5), b = k < 0.2 ? 1 : 2, h = 5 + (k > 0.6 ? 1 : 0), hue = ['#d8584c', '#4c8cd0', '#e8b040', '#58a860', '#9c6cc8', '#f0e0c0', '#e88848'][Math.floor(unit(i, y, n, 6) * 7)]; if (k > 0.1) p.dot(x, y + 7 - h, hue, b, h).dot(x, y + 8 - h, '#fff4d0', b, 1); x += b; } }
  },
  mapComputer(p, n, joins) { screen(p, joins, '#2c68b0'); p.dot(3, 7, '#8cd070', 4, 4).dot(5, 10, '#8cd070', 3, 3).dot(10, 6, '#f0d890', 3, 3).dot(9, 11, '#8cd070', 4, 2); },
  testComputer(p, n, joins) { screen(p, joins, '#183840'); for (const [y, w] of [[7, 9], [9, 6], [11, 8], [13, 5]]) p.dot(3, y, '#7cf0b0', w, 1); },
  bed(p) { p.dot(0, 7, NIGHT, 16, 25).dot(1, 8, WOOD[2], 14, 6).dot(1, 8, WOOD[4], 14, 1).dot(2, 12, '#ffffff', 12, 6).dot(2, 16, '#c8d4e8', 12, 2).dot(1, 18, '#c44a88', 14, 11).dot(1, 18, '#f098c0', 14, 2).dot(3, 22, '#e070a4', 3, 3).dot(9, 24, '#e070a4', 3, 3).dot(1, 29, WOOD[1], 14, 2); },
  plant(p, n) { p.dot(4, 22, NIGHT, 8, 9).dot(5, 23, '#c87048', 6, 7).dot(5, 23, '#f0a878', 6, 1).dot(9, 24, '#944c3c', 2, 6); const g = ['#1f5c48', '#348850', '#5cb05c', '#a0dc74']; for (const [x, y, r] of [[4, 17, 3.6], [12, 17, 3.6], [8, 19, 4], [5, 12, 3.6], [11, 12, 3.6], [8, 9, 4]]) p.fill(ellipse(x, y - (n % 2), r, r), g, round(x, y - (n % 2), r, r, 0.6, 0.7)); },
  table(p, n, joins) { const { a, w } = top(p, 15, 8, joins); p.dot(a, 15, WOOD[3], w, 6).dot(a, 15, WOOD[4], w, 1).dot(a, 21, WOOD[1], w, 2); if (!joins.includes('l')) p.dot(1, 23, NIGHT, 4, 8).dot(2, 23, WOOD[2], 2, 7); if (!joins.includes('r')) p.dot(11, 23, NIGHT, 4, 8).dot(12, 23, WOOD[2], 2, 7); if (n % 2) p.dot(5, 13, '#f8f0e0', 7, 4).dot(8, 13, '#c8b8a0', 1, 4); else p.dot(6, 12, NIGHT, 5, 5).dot(7, 13, '#f0f4f8', 3, 3).dot(8, 11, '#ffffff', 1, 1); },
  goods(p, n) { p.dot(0, 13, NIGHT, 16, 18).dot(1, 16, WOOD[2], 14, 14).dot(1, 16, WOOD[4], 14, 1).dot(1, 22, WOOD[0], 14, 1).dot(1, 23, WOOD[3], 14, 1); const [a, b] = [['#e85a48', '#ffa890'], ['#f0b040', '#ffe49c'], ['#6cb050', '#b4e080'], ['#b070d0', '#e0b0f4']][n]; for (let i = 0; i < 5; i++) p.dot(1 + i * 3 - (i > 3 ? 1 : 0), 12 + (i % 2), a, 3, 4).dot(1 + i * 3 - (i > 3 ? 1 : 0), 12 + (i % 2), b, 1, 1); },
  bench(p, n, joins) { const { a, w } = top(p, 16, 15, joins); p.dot(a, 16, METAL[3], w, 5).dot(a, 21, METAL[1], w, 1).dot(a, 22, METAL[2], w, 9).dot(a + 2, 24, METAL[1], w - 4, 1); if (n % 2) p.dot(4, 6, METAL[0], 3, 11).dot(5, 5, METAL[1], 6, 3).dot(9, 7, METAL[0], 2, 5).dot(3, 16, METAL[0], 8, 2).dot(5, 6, METAL[3], 1, 4); else p.dot(3, 11, '#d0f0f0', 1, 3).dot(2, 14, '#68d0a8', 4, 4).dot(8, 9, '#d0f0f0', 2, 8).dot(8, 13, '#f088a8', 2, 4).dot(12, 12, '#d0f0f0', 2, 5).dot(12, 14, '#f0c850', 2, 3); },
};
Object.assign(PIECES, {
  skillComputer(p, n, joins) { screen(p, joins, '#4a2c70'); for (const [i, h] of [3, 6, 4, 8].entries()) p.dot(3 + i * 3, 14 - h, '#e0a8ff', 2, h); },
  // a framed tree on the wall, across two tiles
  treeWall(p, n, joins) {
    const { a, w } = top(p, 1, 27, joins); p.dot(a, 1, '#e8b850', w, 27).dot(a, 1, '#fce49c', w, 1);
    const l = joins.includes('l') ? 0 : a + 2, r = joins.includes('r') ? 16 : a + w - 2; p.dot(l, 3, '#f8f0dc', r - l, 23);
    const y = (x, b, k, h = 1, c = '#3c6a48') => p.dot(x, b, c, k, h);
    if (joins.includes('l')) { y(0, 13, 1, 8); y(0, 9, 5, 1); y(4, 6, 1, 7); y(4, 6, 4); y(4, 12, 4); y(0, 20, 8); for (const [b, c] of [[5, '#e85a48'], [11, '#5070d0'], [19, '#e0a030']]) p.dot(8, b, c, 4, 3); } else { y(4, 14, 12, 1); y(4, 14, 1, 6); y(3, 14, 2, 2); y(4, 19, 5); p.dot(9, 18, '#58a860', 4, 3); y(15, 9, 1, 12); }
  },
  workshop(p, n, joins) { PIECES.table(p, 1, joins); if (joins.includes('l')) p.dot(3, 9, METAL[0], 8, 7).dot(4, 10, METAL[2], 6, 5).dot(4, 10, METAL[3], 6, 1).dot(6, 5, METAL[1], 2, 5); else p.dot(4, 11, '#c84a48', 7, 5).dot(4, 11, '#f08878', 7, 1).dot(6, 9, METAL[0], 3, 2); p.dot(0, 2, NIGHT, 16, 5).dot(0, 3, WOOD[2], 16, 3).dot(3, 4, METAL[3], 1, 4).dot(7, 4, METAL[2], 2, 3).dot(12, 4, METAL[3], 1, 5); },
  exhibit(p) { p.dot(0, 0, NIGHT, 16, 31).dot(1, 1, '#c89838', 14, 19).dot(1, 1, '#fce49c', 14, 1).dot(2, 2, '#f4ecd8', 12, 17).dot(1, 20, WOOD[2], 14, 10).dot(1, 20, WOOD[4], 14, 1).dot(4, 23, '#f8f0e0', 8, 4).dot(5, 24, '#8c7c94', 6, 1); },
  sequencer(p, n, joins) { const { a, w } = top(p, 8, 23, joins); p.dot(a, 8, METAL[2], w, 23).dot(a, 8, METAL[3], w, 2).dot(a, 29, METAL[0], w, 2); p.dot(a + 1, 12, '#101c30', w - 3, 9); for (let i = 0; i < 6; i++) for (let k = 0; k < 2; k++) p.dot(a + 2 + i * 2, 13 + k * 4, ['#ff6a5a', '#5cd078', '#5aa0ff', '#ffd050'][(i * 3 + k + n) % 4], 1, 3); p.dot(a + 2, 24, '#7cf0b0', 2, 2).dot(a + 6, 24, METAL[1], w - 9, 3); },
  hearth(p, n, joins) {
    const { a, w } = top(p, 1, 30, joins), brick = ['#6c3c3c', '#94544c', '#bc7860']; p.dot(a, 1, brick[1], w, 30);
    for (let y = 3; y < 30; y += 4) for (let x = (y % 8 === 3 ? 0 : 4); x < 16; x += 8) p.dot(Math.max(a, x), y, brick[2], Math.min(6, a + w - x), 2);
    p.dot(a, 9, WOOD[4], w, 1).dot(a, 10, WOOD[2], w, 3);
    const l = joins.includes('l') ? 0 : a + 4, r = joins.includes('r') ? 16 : a + w - 4; p.dot(l, 15, '#241420', r - l, 16);
    const x = joins.includes('l') ? 0 : 9; p.dot(x, 27, WOOD[1], 7, 3).dot(x, 22, '#f07030', 6, 6).dot(x + 1, 20, '#ffb040', 4, 7).dot(x + 2, 23, '#fff0a0', 2, 4);
  },
  chair(p) { p.dot(1, 10, NIGHT, 14, 21).dot(2, 11, '#8c3c58', 12, 12).dot(2, 11, '#d0708c', 12, 2).dot(1, 18, NIGHT, 14, 1).dot(2, 19, '#b85474', 3, 10).dot(11, 19, '#b85474', 3, 10).dot(5, 20, '#e08ca4', 6, 5).dot(5, 25, '#a04864', 6, 4).dot(2, 29, WOOD[0], 3, 1).dot(11, 29, WOOD[0], 3, 1); },
  basket(p, n) { p.dot(0, 16, NIGHT, 16, 15).dot(1, 19, '#a87848', 14, 11).dot(1, 19, '#d8a868', 14, 2); for (let x = 2; x < 14; x += 3) p.dot(x, 23, '#805438', 1, 6); p.dot(2, 17, '#e8f4f4', 12, 5).dot(2, 17, '#ffffff', 12, 2); if (n % 2) p.dot(4, 13, NIGHT, 8, 7).dot(5, 14, '#c89460', 6, 5).dot(5, 14, '#e8bc88', 5, 2).dot(4, 12, '#c89460', 2, 3).dot(10, 12, '#c89460', 2, 3).dot(6, 16, NIGHT, 1, 1).dot(9, 16, NIGHT, 1, 1); },
});
function screen(p, joins, colour) { p.dot(0, 3, NIGHT, 16, 14).dot(1, 4, METAL[2], 14, 12).dot(1, 4, METAL[3], 14, 1).dot(2, 5, colour, 12, 10).dot(2, 5, 'rgba(255,255,255,0.25)', 5, 2); p.dot(6, 17, METAL[0], 4, 2); const { a, w } = top(p, 19, 12, joins); p.dot(a, 19, WOOD[3], w, 5).dot(a, 24, WOOD[1], w, 1).dot(a, 25, WOOD[2], w, 6).dot(3, 20, METAL[3], 10, 2).dot(3, 22, METAL[1], 10, 1); }
