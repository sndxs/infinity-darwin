// The water under the surface, and whoever swims in it.
import { Pixels, ellipse, round } from './pixels.js';
import { NIGHT } from './palette.js';
import { unit } from '../kernel/random.js';

const W = 240, H = 160, BANDS = [[0, '#58b8dc'], [40, '#3a94c8'], [120, '#2668a8'], [240, '#1a4480'], [400, '#122c5c'], [640, '#0a183c']];
const mix = (a, b, k) => `rgb(${[1, 3, 5].map((i) => { const u = parseInt(a.slice(i, i + 2), 16), v = parseInt(b.slice(i, i + 2), 16); return Math.round(u + (v - u) * k); }).join()})`;
const colourAt = (y) => { const i = Math.max(0, BANDS.findLastIndex(([at]) => y >= at)), [a, one] = BANDS[i], [b, two] = BANDS[Math.min(i + 1, BANDS.length - 1)]; return mix(one, two, b > a ? Math.min(1, Math.max(0, (y - a) / (b - a))) : 0); };
export function seaWater(g, left, top, deep, t) {
  for (let y = 0; y < H; y += 4) { g.fillStyle = top + y < 0 ? '#a8dcf0' : colourAt(top + y); g.fillRect(0, y, W, 4); }
  if (top < 0) { g.fillStyle = '#e8fcff'; for (let x = 0; x < W; x += 6) g.fillRect(x, -top + (Math.sin(x * 0.2 + t * 2) > 0 ? 0 : 1), 6, 2); }
  for (let i = 0; i < 5; i++) { const a = 0.13 - Math.max(0, top) / 1100; if (a > 0) { g.fillStyle = `rgba(220,250,255,${a})`; const x = i * 62 - (left % 62) + Math.sin(t * 0.5 + i) * 5; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 16, 0); g.lineTo(x - 20, H); g.lineTo(x - 46, H); g.fill(); } }
  // specks sink from above: the snow of the sea
  for (let i = 0; i < 34; i++) { const x = (((unit(i, 1) * W - left * 0.7) % W) + W) % W, y = (((unit(i, 2) * H - top + t * (4 + (i % 4))) % H) + H) % H; g.fillStyle = 'rgba(220,240,250,0.45)'; g.fillRect(Math.round(x), Math.round(y), i % 5 ? 1 : 2, 1); }
  const floor = deep - 14 - top;
  if (floor < H) { g.fillStyle = '#3c3a54'; g.fillRect(0, floor, W, H); for (let x = -8; x < W + 8; x += 7) { const h = 2 + Math.floor(unit(Math.floor((x + left) / 7), 5) * 7); g.fillStyle = '#4c4866'; g.fillRect(x - (left % 7), floor - h, 7, h); } }
}
let suit = null;
export function diver(g, x, y, way, t) {
  if (!suit) {
    const p = new Pixels(30, 22), yellow = ['#a86a20', '#e0a030', '#ffd060', '#fff0b0'];
    p.fill('M9 7H20V16H9Z', yellow, (a, b) => 0.9 - (b - 7) / 12); p.fill(ellipse(22, 9, 6, 6), yellow, round(21, 8, 6, 6, 0.7, 0.6)); p.fill(ellipse(24, 9, 3, 3.4), ['#2c5c80', '#78c0dc', '#e0f8ff'], round(23, 8, 3, 3));
    p.dot(8, 4, '#8c98ac', 9, 4).dot(8, 4, '#d4dce8', 9, 1); p.dot(3, 9, yellow[1], 7, 3).dot(3, 13, yellow[0], 7, 3).dot(0, 8, '#38708c', 4, 4).dot(0, 13, '#285870', 4, 4).dot(16, 13, yellow[2], 6, 3);
    suit = p.outline(NIGHT).canvas;
  }
  g.save(); g.translate(x, y + Math.round(Math.sin(t * 3))); if (way < 0) g.scale(-1, 1); g.drawImage(suit, -15, -11); g.restore();
  for (let i = 0; i < 3; i++) { const f = (t * 0.6 + i / 3) % 1; g.fillStyle = `rgba(230,250,255,${0.8 * (1 - f)})`; g.fillRect(x + way * 8 + Math.round(Math.sin(f * 9 + i) * 3), y - 10 - Math.round(f * 26), 2, 2); }
}
