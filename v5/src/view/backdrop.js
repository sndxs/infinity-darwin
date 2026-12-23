// WHERE A MEETING HAPPENS: a painted landscape for each habitat, with a
// distance, a middle and a near ground, and some movement on top.
import { Pixels, ellipse, round } from './pixels.js';
import { prop, brushy } from './props.js';
import { buildingImage } from './buildings.js';
import { GROUND } from './palette.js';
import { unit, clouds } from '../kernel/random.js';

const W = 240, H = 160, LINE = 66;
const DAY = ['#c8ecf4', '#a4dcf0', '#80c8ec', '#5cacdf', '#4590d0'], DUSK = ['#f4a890', '#c47098', '#7c5490', '#46407c', '#2a2c60'];
// sky, two rows of hills, ground, and what grows on the horizon
const PLACES = {
  grass: { hills: [['#7cc0b0', '#98d4b4'], ['#58a878', '#7cc47c']], ground: GROUND.grass, trees: 'tree', few: 5, low: 'tall' },
  forest: { sky: ['#c4e8c0', '#98d0a4', '#6cae8c', '#4a8c78'], hills: [['#4a8c78', '#62a484'], ['#2c6458', '#3f7c60']], ground: GROUND.forest, trees: 'tree', few: 14, low: 'fern', beams: true },
  desert: { sky: ['#fce8b8', '#f8d8a0', '#a8d4d8', '#6cb4d4'], hills: [['#d8a478', '#ecc08c'], ['#dca868', '#f4cc88']], ground: GROUND.sand, trees: 'cactus', few: 6, low: 'scrub' },
  snow: { sky: ['#f0f4fc', '#d0e0f4', '#a4c4e8', '#7ca4d8'], hills: [['#8ca8d0', '#e4f0fc'], ['#a8c4e0', '#f4faff']], ground: GROUND.snow, trees: 'pine', few: 9, low: 'snowbrush', peaks: true },
  swamp: { sky: ['#e4e4b8', '#bccca0', '#8cac94', '#64888c'], hills: [['#6c9484', '#84a88c'], ['#48705c', '#608864']], ground: GROUND.mud, trees: 'tree', few: 6, low: 'reeds', pools: true },
  jungle: { sky: ['#dcf4c0', '#a0dcb0', '#64bc9c', '#3c9488'], hills: [['#3f9478', '#58b084'], ['#1f6850', '#308858']], ground: GROUND.jungle, trees: 'palm', few: 11, low: 'jungle', beams: true },
  canopy: { sky: ['#f0f8c0', '#c4e498', '#88c47c', '#58a070'], hills: [['#5cac70', '#7cc47c'], ['#388058', '#509c60']], ground: GROUND.jungle, trees: 'tree', few: 12, low: 'fern', beams: true },
  glasshouse: { sky: ['#f0fcf4', '#d4f0e4', '#b0dcd4', '#8cc4c4'], hills: [['#78b898', '#98d0a8'], ['#4c9468', '#68b074']], ground: GROUND.soil, trees: 'palm', few: 5, low: 'fern', panes: true },
  village: { hills: [['#8cc0a8', '#a8d4b0'], ['#68a878', '#88c480']], ground: GROUND.dirt, trees: 'tree', few: 4, low: 'tall', houses: true },
  water: { sea: true }, strata: { cave: ['#3c2c3c', '#5c4444', '#7c5c4c', '#a07c5c', '#c4a078'] }, deep: { abyss: ['#081030', '#0c1c48', '#143064', '#1c4c84', '#2c70a4'] },
  code: { grid: true }, host: { flesh: ['#7c2c44', '#a44454', '#cc6464', '#e88c7c', '#f8b8a0'] }, ward: { room: ['#a8c8cc', '#c8e0e0', '#e4f2f0', '#ffffff'] }, dish: { lens: ['#286870', '#3c9088', '#64b8a0', '#a0dcc0', '#d8f8e0'] },
};
const drawn = new Map();
function scenery(habitat, night) {
  const key = `${habitat}${night}`;
  if (!drawn.has(key)) drawn.set(key, paint(PLACES[habitat] ?? PLACES.grass, night, habitat));
  return drawn.get(key);
}
const ridge = (seed, base, high, step) => { let path = `M0 ${H}`; for (let x = 0; x <= W; x += step) path += `L${x} ${(base - clouds(seed, x / 46, 0, 3) * high).toFixed(1)}`; return `${path}L${W} ${H}Z`; };

function paint(place, night, habitat) {
  const p = new Pixels(W, H), all = `M0 0H${W}V${H}H0Z`, c = p.c;
  if (place.cave) {
    p.fill(all, place.cave, (x, y) => 0.5 + Math.sin(y * 0.16 + clouds(4, x / 40, y / 60) * 7) * 0.36 - Math.abs(x - 190) / 420);
    for (let i = 0; i < 9; i++) { const x = unit(i, 1) * W, y = 12 + unit(i, 2) * 60; p.fill(ellipse(x, y, 6, 5), ['#e8d8b8', '#8c6c54', '#e8d8b8', '#6c5044'], (a, b) => (Math.hypot(a - x, b - y) * 0.55 + Math.atan2(b - y, a - x) / 6.28) % 1); }
    p.fill(`M0 76Q120 68 240 76V160H0Z`, place.cave, (x, y) => 0.75 - (y - 72) / 90 + (unit(x, y, 3) - 0.5) * 0.2);
  } else if (place.abyss) {
    p.fill(all, place.abyss, (x, y) => 0.95 - y / 110 - Math.abs(x - 190) / 500);
    p.fill(ridge(8, 104, 40, 6), place.abyss.slice(0, 3), (x, y) => 0.8 - (y - 70) / 60);
    for (let i = 0; i < 12; i++) { const x = Math.round(unit(i, 3) * W), h = 12 + unit(i, 4) * 26; for (let k = 0; k < h; k++) p.dot(Math.round(x + Math.sin(k * 0.3 + i) * 2), 98 - k, i % 2 ? '#2c7c88' : '#a84c78', 2, 1); }
  } else if (place.grid) {
    p.fill(all, ['#080c1c', '#0c1830', '#102848', '#143c60'], (x, y) => 0.9 - Math.abs(y - LINE) / 80);
    for (let y = LINE; y < H; y += Math.max(2, Math.round((y - LINE) * 0.32))) p.dot(0, y, '#2c8c94', W, 1);
    for (let i = -14; i <= 14; i++) p.line([[190 + i * 9, LINE], [190 + i * 44, H]], '#1c5c70'); p.dot(0, LINE, '#8cf4e4', W, 1);
  } else if (place.flesh) {
    p.fill(all, place.flesh, (x, y) => 0.55 + Math.sin(x * 0.09 + clouds(5, x / 50, y / 40) * 8) * 0.2 - y / 400);
    for (let i = 0; i < 16; i++) { const x = unit(i, 6) * W, y = unit(i, 7) * 90, r = 5 + unit(i, 8) * 7; p.fill(ellipse(x, y, r, r * 0.8), place.flesh, round(x, y, r, r * 0.8, 0.5, 0.6)); p.fill(ellipse(x, y, r * 0.4, r * 0.3), place.flesh.slice(0, 2), () => 0.4); }
    p.fill('M0 82Q120 70 240 80V160H0Z', place.flesh, (x, y) => 0.7 - (y - 74) / 70);
  } else if (place.lens) {
    p.fill(all, ['#101828'], () => 0); p.fill(ellipse(190, 46, 58, 58), place.lens, round(182, 36, 62, 62, 0.72, 0.4));
    p.fill(ellipse(60, 60, 90, 80), place.lens, round(50, 40, 90, 90, 0.72, 0.4)); p.fill('M0 74H240V160H0Z', place.lens, (x, y) => 0.65 - (y - 74) / 90);
    for (let i = 0; i < 26; i++) p.fill(ellipse(unit(i, 9) * W, unit(i, 10) * 100, 1.5 + unit(i, 11) * 3, 1.5 + unit(i, 11) * 2.4), place.lens, () => 0.35 + unit(i, 12) * 0.6);
  } else if (place.room) {
    p.fill(all, place.room, (x, y) => (y > 72 ? 0.35 + ((Math.floor(x / 12) + Math.floor(y / 8)) % 2) * 0.3 : y > 48 ? ((x % 14 === 0 || y % 8 === 0) ? 0.2 : 0.6) : 0.85));
    p.dot(0, 46, '#4ca49c', W, 3); for (const x of [156, 206]) { p.dot(x, 10, '#7c98a4', 26, 26).dot(x + 2, 12, night ? '#2c3468' : '#94d4f0', 22, 22).dot(x + 12, 12, '#7c98a4', 2, 22); }
  } else if (place.sea) {
    p.fill(all, night ? DUSK : DAY, (x, y) => y / LINE, { blend: 1 });
    clouds3(p, night); p.fill('M150 66Q176 50 198 58Q220 52 240 66Z', ['#4c8c94', '#74b4a4'], (x, y) => 1 - (y - 50) / 18);
    p.fill(`M0 ${LINE}H${W}V${H}H0Z`, GROUND.water, (x, y) => 0.3 + (y - LINE) / 100 + (unit(Math.floor(x / 7), Math.floor(y / 2), 3) - 0.5) * 0.45);
  } else {
    p.fill(all, night && !place.sky ? DUSK : place.sky ?? DAY, (x, y) => 1 - y / (LINE + 8), { blend: 1 });
    if (!place.beams && !place.panes) clouds3(p, night);
    if (place.peaks) for (const [x, y, w] of [[168, 14, 60], [222, 24, 46], [60, 10, 70], [120, 26, 50]]) { p.fill(`M${x - w} ${LINE + 6}L${x} ${y}L${x + w} ${LINE + 6}Z`, ['#6c84b4', '#88a0cc', '#a8c0e0'], (a, b) => 0.8 - (a - x) / w - (b - y) / 200); p.fill(`M${x - w * 0.36} ${y + (LINE + 6 - y) * 0.36}L${x} ${y}L${x + w * 0.36} ${y + (LINE + 6 - y) * 0.36}L${x + w * 0.16} ${y + 15}L${x} ${y + 21}L${x - w * 0.16} ${y + 14}Z`, ['#c4d8f0', '#ffffff'], (a) => 0.7 - (a - x) / w); }
    place.hills.forEach((tones, i) => p.fill(ridge(habitat.length * 7 + i, LINE + 8 + i * 8, 40 - i * 12, 4), tones, (x, y) => 0.95 - (y - 34 - i * 14) / 34, { blend: 0.9 }));
    if (place.houses) [[150, 0], [204, 1], [96, 2]].forEach(([x, tone]) => { c.imageSmoothingEnabled = false; c.drawImage(buildingImage('house', tone), x - 18, 42, 36, 35); });
    if (place.panes) { for (let x = -20; x < W; x += 34) { p.line([[x, 0], [x + 30, 70]], '#f8ffff').line([[x + 30, 0], [x, 70]], '#a8d4cc'); p.dot(x, 0, '#f8ffff', 2, 70); } p.dot(0, 30, '#f8ffff', W, 2); }
    c.save(); // the trees at the edge of the clearing
    for (let i = 0; i < place.few; i++) { const x = 6 + ((i * 97 + 40) % 232), img = prop(place.trees, i * 3 + 1, habitat.length); if (x > 168 && x < 212 && place.few < 10) continue; c.globalAlpha = 1; c.drawImage(img, x - (img.width >> 1), LINE + 12 + (i % 3) * 3 - img.height); }
    c.restore();
    p.fill(`M0 ${LINE + 10}Q60 ${LINE + 6} 120 ${LINE + 11}Q190 ${LINE + 5} 240 ${LINE + 10}V${H}H0Z`, place.ground, (x, y) => 0.72 - (y - LINE - 8) / 100 + (clouds(3, x / 16, y / 6, 2) - 0.5) * 0.7, { blend: 0.3 });
    if (place.pools) for (const [x, y, r] of [[160, 92, 18], [226, 84, 14], [70, 94, 30]]) p.fill(ellipse(x, y, r, r * 0.22), ['#48787c', '#6ca49c', '#a8d0bc'], (a, b) => 0.3 + (b - y + 4) / 10);
    for (let i = 0; i < 12; i++) { const x = (i * 53) % 240, y = LINE + 14 + ((i * 7) % 9); if (x > 160 && x < 216) continue; c.drawImage(brushy(place.low, i, 3), x, y - 14); }
    // the clearing where it stands
    p.fill(ellipse(191, 86, 38, 9), place.ground, (x, y) => 0.95 - (y - 78) / 40);
  }
  if (night && !place.abyss && !place.grid && !place.lens) { c.globalCompositeOperation = 'multiply'; c.fillStyle = '#7c84c8'; c.fillRect(0, 0, W, H); c.globalCompositeOperation = 'source-over'; }
  return p.canvas;
}
function clouds3(p, night) { for (const [x, y, s] of [[166, 14, 1], [222, 26, 0.8], [40, 18, 1.1], [104, 30, 0.8]]) for (const [dx, dy, r] of [[-12, 2, 6], [0, -2, 9], [11, 1, 7]]) p.fill(ellipse(x + dx * s, y + dy * s, r * 1.4 * s, r * 0.7 * s), night ? ['#6c5c94', '#a47ca8'] : ['#c8e4f4', '#f4fcff', '#ffffff'], (a, b) => 0.9 - (b - y + 6) / 16); }

// The scenery with its movement. `shift` moves everything sideways.
export function drawBackdrop(g, habitat, night, t, shift = 0) {
  const place = PLACES[habitat] ?? PLACES.grass, image = scenery(habitat, night);
  g.drawImage(image, -shift, 0); if (shift) g.drawImage(image, W - shift, 0);
  const dots = (n, f) => { for (let i = 0; i < n; i++) f(i, unit(i, 81), unit(i, 82)); };
  if (place.beams && !night) { for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(255,250,200,${0.1 + Math.sin(t * 0.6 + i) * 0.05})`; g.beginPath(); const x = 24 + i * 62 - shift * 0.3; g.moveTo(x, 0); g.lineTo(x + 14, 0); g.lineTo(x - 14, 96); g.lineTo(x - 40, 96); g.fill(); } }
  if (place.sea || place.pools) dots(14, (i, a, b) => { if (Math.sin(t * 1.4 + i * 2) > 0) { g.fillStyle = 'rgba(240,252,255,0.7)'; g.fillRect(Math.round(a * W), LINE + 4 + Math.round(b * 28), 4 + (i % 4), 1); } });
  if (place.abyss || place.lens) dots(14, (i, a, b) => { g.fillStyle = 'rgba(190,240,250,0.6)'; g.fillRect(Math.round(a * W + Math.sin(t + i) * 3), Math.round((((b * 110 - t * (6 + (i % 5) * 2)) % 110) + 110) % 110), i % 3 ? 1 : 2, i % 3 ? 1 : 2); });
  if (place.grid) dots(16, (i, a, b) => { g.fillStyle = i % 2 ? 'rgba(140,244,228,0.8)' : 'rgba(255,150,220,0.7)'; g.fillRect(Math.round(a * W), Math.round((b * 66 + t * (10 + i)) % 66), 1, 3); });
  if (habitat === 'snow') dots(26, (i, a, b) => { g.fillStyle = '#ffffff'; g.fillRect(Math.round(a * W + Math.sin(t + i) * 4), Math.round((b * 100 + t * (9 + (i % 4) * 3)) % 100), i % 4 ? 1 : 2, i % 4 ? 1 : 2); });
  if (['grass', 'forest', 'jungle', 'canopy', 'glasshouse'].includes(habitat)) dots(9, (i, a, b) => { if (Math.sin(t * 1.3 + i * 2) > -0.2) { g.fillStyle = night ? '#e4ff98' : 'rgba(255,252,214,0.9)'; g.fillRect(Math.round(a * W + Math.sin(t * 0.6 + i) * 8), Math.round(12 + b * 76 + Math.cos(t * 0.5 + i) * 6), 1, 1); } });
}

