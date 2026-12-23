// The opening landscape: a sunset at sea, a ship at anchor, a grassy shore.
import { Pixels, ellipse } from './pixels.js';
import { unit } from '../kernel/random.js';

const W = 240, H = 160, SEA = 84;
let scene = null;
function paint() {
  const p = new Pixels(W, H), sky = ['#ffd98a', '#fdb56c', '#f58a62', '#d3627a', '#8f4f8c', '#54468c', '#2f3a78', '#1f2a5c'], sea = ['#22306a', '#34508c', '#5a78a8', '#e08a78', '#ffcf8a'];
  p.fill(`M0 0H${W}V${SEA}H0Z`, sky, (x, y) => 1 - y / SEA, { blend: 1 });
  for (let i = 0; i < 40; i++) p.dot(Math.floor(unit(i, 1) * W), Math.floor(unit(i, 2) ** 2 * 40), unit(i, 3) > 0.7 ? '#fff6d8' : '#a8a4d8');
  p.fill(ellipse(124, 72, 18, 18), ['#ffe9a0', '#fffbe0'], (x, y) => 1 - (y - 54) / 36);
  // clouds lit from below
  for (const [x, y, w] of [[20, 52, 46], [86, 44, 30], [150, 40, 60], [206, 58, 40]]) p.fill(`M${x} ${y}h${w}l-6 3h-${w * 0.7}z M${x + w * 0.2} ${y - 2}h${w * 0.5}v2h-${w * 0.5}z`, ['#ffc890', '#e07a80', '#a85a90'], (_, b) => 0.4 + (y - b) / 6);
  // islands
  p.fill(`M0 ${SEA}L0 72L14 66L22 68L34 60L42 62L56 74L70 78L84 ${SEA}Z`, ['#3a3568', '#574578', '#80567e'], (x, y) => (y - 60) / 26);
  p.fill(`M150 ${SEA}L170 76L190 66L198 67L214 76L240 72V${SEA}Z`, ['#4a3f74', '#6d4f80'], (x, y) => (y - 64) / 22);
  p.fill(`M0 ${SEA}H${W}V120H0Z`, sea, (x, y) => 0.5 - (y - SEA) / 60 - Math.abs(x - 124) / 120 + (unit(Math.floor(x / 5), y, 6) - 0.5) * 0.5 + (Math.abs(x - 124) < 20 - (y - SEA) * 0.3 ? 0.4 : 0), { blend: 0.5 });
  // a ship like the Beagle, three masts, sails furled
  const s = '#241f44';
  p.fill('M100 79H124L121 85H103Z', [s], () => 0).line([[124, 79], [130, 76]], s);
  for (const [x, top] of [[105, 68], [112, 65], [119, 68]]) { p.line([[x, 79], [x, top]], s); for (const dy of [2, 6]) p.dot(x - 3, top + dy, s, 7, 1); p.line([[x, top + 1], [x - 5, 79]], '#4a3a66'); }
  // the shore
  const grass = ['#17363a', '#1f4c40', '#2f6a44', '#4f8f48', '#86b850', '#c8d468'];
  p.fill(`M0 104C30 98 70 98 110 103C150 107 200 100 240 104V${H}H0Z`, grass, (x, y) => 0.78 - (y - 100) / 70 + (unit(x, Math.floor(y / 2), 9) - 0.5) * 0.3, { blend: 0.8 });
  for (let i = 0; i < 90; i++) { const x = Math.floor(unit(i, 11) * W), y = 103 + Math.floor(unit(i, 12) * 55), h = 2 + Math.floor(unit(i, 13) * 4); p.dot(x, y - h, grass[4], 1, h).dot(x + 1, y - h + 1, grass[2], 1, h); }
  for (let i = 0; i < 26; i++) { const x = Math.floor(unit(i, 21) * W), y = 108 + Math.floor(unit(i, 22) * 48); p.dot(x, y, ['#ff9ab0', '#ffe070', '#f4f0ff'][i % 3], 2, 2).dot(x, y + 2, grass[1], 1, 2); }
  return p.canvas;
}
export function drawEvening(g, t) {
  scene ??= paint();
  g.drawImage(scene, 0, 0);
  // light on the water
  for (let i = 0; i < 16; i++) if (Math.sin(t * 2 + i * 1.9) > 0.2) { g.fillStyle = '#ffeab0'; g.fillRect(Math.round(110 + unit(i, 31) * 28), SEA + 1 + Math.floor(unit(i, 32) * 20), 3 + (i % 3), 1); }
}
export function drawFireflies(g, t) {
  for (let i = 0; i < 14; i++) {
    if (Math.sin(t * (0.8 + (i % 4) * 0.2) + i * 2.1) < 0) continue;
    const x = Math.round(unit(i, 41) * W + Math.sin(t * 0.5 + i) * 8), y = Math.round(84 + unit(i, 42) * 66 + Math.cos(t * 0.4 + i * 1.3) * 5);
    g.fillStyle = 'rgba(214,255,120,0.3)'; g.fillRect(x - 1, y - 1, 4, 4); g.fillStyle = '#f4ffb0'; g.fillRect(x, y, 2, 2);
  }
}
