// Bodies, drawn from a genome: a shape filled on a small grid, mirrored,
// then outlined. Digital life is drawn as what it is: rows of its own rule.
import { Dice } from '../kernel/random.js';

const drawn = new Map();
export function creature(sp) {
  const key = `${sp.seed}:${sp.id}`;
  if (!drawn.has(key)) drawn.set(key, paint(sp));
  return drawn.get(key);
}
const tone = (h, s, l) => `hsl(${h},${s}%,${l}%)`;

function paint(sp) {
  if (sp.look === 'automaton') return automaton(sp);
  const N = 32, grid = new Map(), g = sp.genome, C = N / 2;
  const sat = sp.look === 'fossil' ? 12 : sp.look === 'deep' ? 50 : 58, lit = sp.look === 'deep' ? 34 : 52;
  const base = tone(g.hue, sat, lit), light = tone(g.hue, sat, Math.min(88, lit + 20)), dark = tone(g.hue, sat, lit - 20), accent = tone(g.accent, 60, 60);
  const dot = (x, y, c) => { grid.set(`${Math.round(x)},${Math.round(y)}`, c); };
  const both = (x, y, c) => { dot(C + x, y, c); dot(C - 1 - x, y, c); };
  const oval = (cy, rx, ry, c) => { for (let y = -ry; y <= ry; y++) for (let x = 0; x <= rx; x++) if (((x + 0.4) / (rx + 0.5)) ** 2 + (y / (ry + 0.4)) ** 2 <= 1) both(x, cy + y, typeof c === 'function' ? c(x, y) : c); };
  const skin = (x, y) => (g.marks === 1 && (x + y + 40) % 4 === 0 ? dark : g.marks === 2 && (y + 40) % 3 === 0 ? light : g.marks === 3 && (x * 7 + y * 13 + g.grain) % 11 === 0 ? accent : y < -1 ? light : base);
  const eyes = (y, gap) => { for (let e = 0; e < g.eye; e++) both(gap, y + e, '#1d2b26'); };

  if (sp.look === 'plant' || sp.look === 'flower') {
    const top = 28 - g.stem;
    for (let y = top; y < 30; y++) dot(C, y, '#4a8a3c');
    for (let k = 0; k < 3; k++) for (let x = 1; x < 6 - k; x++) both(x, 27 - k * 3 - Math.floor(x / 2), x % 2 ? '#5fae4c' : '#4a8a3c');
    for (let p = 0; p < g.petals; p++) {
      const a = (p / g.petals) * Math.PI * 2;
      for (let r = 2; r < 6; r++) for (const s of [-0.25, 0, 0.25]) dot(C + Math.cos(a + s) * r, top + Math.sin(a + s) * r * 0.9, r > 4 ? light : base);
    }
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [1, 1], [-1, 0]]) dot(C + x, top + y, accent);
  } else if (sp.person) {
    oval(26, 4, 3, '#4a5068'); oval(20, 5, 4, base); oval(11, 4, 4, tone(26, 45, 58)); oval(8, 4, 1, '#3a2a1a'); eyes(11, 1);
  } else if (['germ', 'microbe'].includes(sp.look)) {
    oval(17, g.width + 2, g.height + 2, skin);
    for (let a = 0; a < 12; a++) { const t = (a / 12) * Math.PI * 2; for (let r = 1; r < 4; r++) dot(C + Math.cos(t) * (g.width + 2 + r), 17 + Math.sin(t) * (g.height + 2 + r), accent); }
    oval(17, 2, 2, dark);
  } else if (sp.look === 'worm') {
    for (let x = 0; x < 26; x++) for (let y = -2; y <= 2; y++) dot(3 + x, 18 + y + Math.sin(x / 3) * 4, x % 4 === 0 ? dark : skin(x, y));
    dot(27, 18 + Math.sin(8) * 4, '#1d2b26');
  } else {
    const floor = 29, belly = floor - g.leg - g.height, headY = belly - g.height - g.neck + 1;
    if (g.legs && sp.look !== 'deep') for (let y = belly; y <= floor; y++) { both(Math.max(1, g.width - 3), y, dark); both(Math.max(2, g.width - 2), y, dark); if (g.legs === 4) both(1, y, dark); }
    if (sp.look === 'insect') for (let y = -5; y < 3; y++) for (let x = 0; x < 6 + y / 2; x++) both(g.width + x, belly + y, x % 3 ? 'rgba(220,240,250,0.95)' : light);
    oval(belly, g.width, g.height, skin);
    for (let y = headY; y < belly; y++) both(1, y, base);
    oval(headY, g.head, g.head, (x, y) => (y < -1 ? light : base));
    if (g.ears) for (let k = 0; k < 2 + g.ears; k++) both(g.head - 1 + (g.ears === 3 ? 0 : Math.floor(k / 2)), headY - g.head - k + 1, g.ears === 2 ? accent : base);
    if (g.tail) for (let k = 0; k < 5; k++) dot(C + g.width + k, belly - (g.tail === 2 ? k : -1), k === 4 ? accent : base);
    if (sp.look === 'deep') for (let k = 0; k < 6; k++) dot(C + k, headY - g.head - 5 + Math.abs(k - 3), k === 5 ? '#c8ffe0' : base);
    eyes(headY, 2);
    if (sp.look === 'fossil') for (let y = -g.height + 1; y < g.height; y += 2) for (let x = 1; x < g.width; x++) both(x, belly + y, '#efe6d0');
  }
  return outline(grid, N);
}

function outline(grid, N) {
  const canvas = Object.assign(document.createElement('canvas'), { width: N + 2, height: N + 2 }), c = canvas.getContext('2d');
  c.fillStyle = '#1d2b26';
  for (const at of grid.keys()) { const [x, y] = at.split(',').map(Number); c.fillRect(x, y + 1, 3, 1); c.fillRect(x + 1, y, 1, 3); }
  for (const [at, colour] of grid) { const [x, y] = at.split(',').map(Number); c.fillStyle = colour; c.fillRect(x + 1, y + 1, 1, 1); }
  return canvas;
}

function automaton(sp) {
  const N = 31, canvas = Object.assign(document.createElement('canvas'), { width: N + 3, height: N + 3 }), c = canvas.getContext('2d');
  const rule = sp.laws.cell?.params.n ?? 90, dice = new Dice(sp.genome.grain);
  let row = Array.from({ length: N }, (_, x) => (sp.generation ? dice.next() < 0.3 : x === N >> 1));
  c.fillStyle = '#1d2b26'; c.fillRect(0, 0, N + 3, N + 3);
  c.fillStyle = '#e8f4ee'; c.fillRect(1, 1, N + 1, N + 1);
  for (let y = 0; y < N; y++) {
    row.forEach((on, x) => { if (on) { c.fillStyle = `hsl(${sp.genome.hue},55%,${28 + (y / N) * 22}%)`; c.fillRect(x + 1, y + 1, 1, 1); } });
    row = row.map((_, x) => !!((rule >> ((row[x - 1] ? 4 : 0) + (row[x] ? 2 : 0) + (row[x + 1] ? 1 : 0))) & 1));
  }
  return canvas;
}
