// THE AIR: the light of each hour, lamps, clouds, rain, snow and falling
// leaves. Nothing here is remembered: every drop follows from the time.
import { unit } from '../kernel/random.js';

const W = 240, H = 160;
// Colour of the light through the day; everything on the map is multiplied by it.
const HOURS = [[0, 110, 122, 198], [4.8, 118, 126, 198], [6.2, 236, 178, 176], [7.6, 255, 238, 214], [9.5, 255, 255, 255], [16, 255, 255, 255], [18, 255, 222, 172], [19.6, 238, 160, 150], [21, 122, 126, 198], [24, 110, 122, 198]];
export function lightOf(hour) {
  const i = HOURS.findIndex(([h]) => h > hour), [h0, ...a] = HOURS[Math.max(0, i - 1)], [h1, ...b] = HOURS[i < 0 ? HOURS.length - 1 : i], f = h1 === h0 ? 0 : (hour - h0) / (h1 - h0);
  return a.map((v, k) => Math.round(v + (b[k] - v) * f));
}
export const isDim = ([r, g, b]) => r + g + b < 620;

let layer = null;
// `lamps`: { x, y, r, colour: [r, g, b], tall } — pools of light that push the dark away.
export function shine(g, light, lamps) {
  if (light.every((v) => v > 253)) return;
  layer ??= Object.assign(document.createElement('canvas'), { width: W, height: H }).getContext('2d');
  const c = layer;
  c.globalCompositeOperation = 'source-over'; c.fillStyle = `rgb(${light})`; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'lighter';
  if (isDim(light)) for (const { x, y, r, colour = [255, 196, 110], flat = 1 } of lamps) {
    // steps, not a smooth fade: light made of pixels, like everything else
    for (let k = 3; k > 0; k--) { c.fillStyle = `rgba(${colour},${0.2 + (3 - k) * 0.04})`; c.beginPath(); c.ellipse(Math.round(x), Math.round(y), (r * k) / 3, ((r * k) / 3) * flat, 0, 0, 7); c.fill(); }
  }
  c.globalCompositeOperation = 'source-over';
  g.globalCompositeOperation = 'multiply'; g.drawImage(c.canvas, 0, 0); g.globalCompositeOperation = 'source-over';
}

// What falls from the sky here today.
export function weatherOf(biome, day, rx, ry) {
  const roll = unit(day, rx, ry, 61);
  if (biome === 'taiga' || biome === 'tundra' || biome === 'frozenLake') return roll < 0.7 ? 'snow' : 'clear';
  if (biome === 'volcano') return 'ash';
  if (biome === 'desert' || biome === 'beach') return roll < 0.3 && biome === 'desert' ? 'dust' : 'clear';
  if (day > 1 && roll < (biome === 'jungle' || biome === 'swamp' ? 0.4 : 0.18)) return 'rain'; // the first day is always fair
  return biome === 'forest' ? 'leaves' : biome === 'jungle' || biome === 'swamp' ? 'spores' : 'pollen';
}
const wrap = (v, n) => ((v % n) + n) % n;
export function drawWeather(g, kind, t, left, top) {
  const each = (n, vx, vy, near, paint) => { for (let i = 0; i < n; i++) { const deep = 0.7 + unit(i, 3) * near; paint(Math.round(wrap(unit(i, 1) * 260 + t * vx * deep - left * deep, 260) - 10), Math.round(wrap(unit(i, 2) * 180 + t * vy * deep - top * deep, 180) - 10), i); } };
  const box = (colour) => (x, y, w, h) => { g.fillStyle = colour; g.fillRect(x, y, w, h); };
  if (kind === 'rain') {
    g.fillStyle = 'rgba(60,84,130,0.2)'; g.fillRect(0, 0, W, H);
    const drop = box('rgba(206,228,250,0.6)');
    each(70, -60, 260, 0.6, (x, y) => { drop(x, y, 1, 4); drop(x - 1, y + 4, 1, 3); });
    for (let i = 0; i < 16; i++) { const k = Math.floor(t * 3 + unit(i, 4)), f = (t * 3 + unit(i, 4)) % 1; box(`rgba(220,238,250,${0.5 - f * 0.5})`)(wrap(Math.round(unit(i, k, 5) * W), W), Math.round(unit(i, k, 6) * H), 2 + Math.round(f * 3), 1); }
  }
  if (kind === 'snow') each(60, -14, 26, 0.6, (x, y, i) => box(i % 3 ? 'rgba(255,255,255,0.9)' : 'rgba(214,230,248,0.9)')(x + Math.round(Math.sin(t + i) * 3), y, i % 4 ? 1 : 2, i % 4 ? 1 : 2));
  if (kind === 'ash') each(26, 8, 14, 0.5, (x, y, i) => box(i % 4 ? 'rgba(70,64,76,0.8)' : 'rgba(255,150,70,0.9)')(x + Math.round(Math.sin(t * 0.8 + i) * 4), y, i % 3 ? 1 : 2, 1));
  if (kind === 'dust') { g.fillStyle = 'rgba(236,196,130,0.16)'; g.fillRect(0, 0, W, H); each(34, 120, 8, 0.8, (x, y, i) => box('rgba(255,236,190,0.6)')(x, y, 3 + (i % 5), 1)); }
  if (kind === 'leaves') each(12, 16, 20, 0.5, (x, y, i) => { const flip = Math.sin(t * 3 + i * 2) > 0; box(['#d8a040', '#c86838', '#8fbc50'][i % 3])(x + Math.round(Math.sin(t * 1.3 + i) * 7), y, flip ? 3 : 1, flip ? 1 : 2); });
  if (kind === 'pollen') each(9, 9, -3, 0.5, (x, y, i) => { if (Math.sin(t * 1.5 + i * 2) > -0.3) box('rgba(255,250,210,0.85)')(x, y + Math.round(Math.sin(t + i) * 4), 1, 1); });
  if (kind === 'spores') each(16, -5, -8, 0.5, (x, y, i) => { if (Math.sin(t * 1.2 + i * 2) > -0.2) box(i % 2 ? 'rgba(214,255,170,0.75)' : 'rgba(255,240,190,0.75)')(x + Math.round(Math.sin(t * 0.7 + i) * 5), y, 1, 1); });
}

let cloud = null;
// Shadows of clouds crossing the land by day.
export function drawCloudShadows(g, t, left, top) {
  if (!cloud) {
    cloud = Object.assign(document.createElement('canvas'), { width: 150, height: 80 }); const c = cloud.getContext('2d'); c.fillStyle = '#1c2a60';
    for (const [x, y, rx, ry] of [[50, 44, 44, 22], [92, 36, 42, 26], [70, 54, 58, 18], [116, 50, 28, 16]]) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, 7); c.fill(); }
  }
  g.globalAlpha = 0.11;
  for (let i = 0; i < 3; i++) g.drawImage(cloud, Math.round(wrap(i * 210 + t * 6 - left, 620) - 160), Math.round(wrap(i * 137 + t * 2 - top, 420) - 90));
  g.globalAlpha = 1;
}
// Butterflies over the meadow; each keeps to its own corner of the world.
export function drawButterflies(g, t, left, top, lives) {
  for (let j = Math.floor(top / 80) - 1; j <= Math.floor((top + H) / 80); j++) for (let i = Math.floor(left / 80) - 1; i <= Math.floor((left + W) / 80); i++) {
    if (unit(i, j, 71) > 0.42) continue;
    const x = i * 80 + 40 + Math.sin(t * 0.5 + i * 3) * 24 + Math.sin(t * 1.7 + j) * 6, y = j * 80 + 40 + Math.cos(t * 0.6 + j * 2) * 18 + Math.sin(t * 4) * 2;
    if (!lives(Math.floor(x / 16), Math.floor(y / 16))) continue;
    const a = Math.round(x) - left, b = Math.round(y) - top, open = Math.sin(t * 16 + i) > 0;
    g.fillStyle = 'rgba(20,26,58,0.2)'; g.fillRect(a - 1, b + 9, 3, 1);
    g.fillStyle = ['#ffffff', '#ffd860', '#8fc8ff', '#ff9ac0'][Math.floor(unit(i, j, 72) * 4)];
    if (open) { g.fillRect(a - 2, b - 1, 2, 3); g.fillRect(a + 1, b - 1, 2, 3); } else g.fillRect(a, b - 2, 1, 3);
    g.fillStyle = '#2c2440'; g.fillRect(a, b, 1, 2);
  }
}
