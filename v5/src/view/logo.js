// THE LOGO: INFINITY above, DARWIN below in heavy letters, and the
// infinity sign as a loop of DNA that never ends.
import { Pixels } from './pixels.js';

export const LOGO = { width: 146, height: 56 };
const NIGHT = '#1a1c38';
// Letters drawn by hand in a box 20 wide and 24 high.
const BIG = {
  D: [20, 'M0 0H11C17 0 20 5 20 12C20 19 17 24 11 24H0V20H2V4H0Z M8 5V19H10C13 19 14 17 14 12C14 7 13 5 10 5Z'],
  A: [22, 'M7 0H15L21 20H22V24H13V20H14L13.4 17H8.4L7.8 20H9V24H0V20H1Z M9.3 12.5H12.6L11 6Z'],
  R: [21, 'M0 0H12C17 0 19 3 19 7C19 10 17.5 12.5 15 13.5L19 20H21V24H14L9 14.5H8V20H10V24H0V20H2V4H0Z M8 5V10.5H10.5C12.5 10.5 13 9.5 13 7.7C13 6 12.5 5 10.5 5Z'],
  W: [28, 'M0 0H10V4H8L10 15L12 4H16L18 15L20 4H18V0H28V4H26L21.5 24H16L14 14L12 24H6.5L2 4H0Z'],
  I: [10, 'M0 0H10V4H8V20H10V24H0V20H2V4H0Z'],
  N: [22, 'M0 0H8L15 13V4H13V0H22V4H20V24H14L7 11V20H9V24H0V20H2V4H0Z'],
};
const SMALL = {
  I: [6, 'M0 0H6V3H5V10H6V13H0V10H1V3H0Z'], N: [12, 'M0 0H4L8 7V3H7V0H12V3H11V13H8L4 6V10H5V13H0V10H1V3H0Z'],
  F: [10, 'M0 0H10V3H5V6H9V8H5V10H6V13H0V10H1V3H0Z'], T: [11, 'M0 0H11V5H8V3H7V10H8V13H3V10H4V3H3V5H0Z'], Y: [12, 'M0 0H5V3H4.5L6 6L7.5 3H7V0H12V3H11L8 8V10H9V13H3V10H4V8L1 3H0Z'],
};

let words = null;
function paint() {
  const p = new Pixels(LOGO.width, LOGO.height), gold = ['#c2442a', '#e8702c', '#f8a838', '#ffd860', '#fff3b8'];
  // One word: bright upper edges, dark lower ones, a metal that darkens downwards.
  const word = (text, letters, x, top, height, gap, tones) => {
    for (const letter of text) {
      const [w, path] = letters[letter], s = p.stencil;
      s.clearRect(0, 0, p.width, p.height); s.save(); s.translate(x, top); s.fill(new Path2D(path), 'evenodd'); s.restore();
      const data = s.getImageData(0, 0, p.width, p.height).data, mask = Uint8Array.from({ length: p.width * p.height }, (_, i) => (data[i * 4 + 3] > 127 ? 1 : 0)), inside = (a, b) => mask[b * p.width + a];
      p.paint(mask, tones, (a, b) => (!inside(a, b - 1) || !inside(a - 1, b) ? 1 : !inside(a, b + 1) || !inside(a + 1, b) ? 0 : 0.88 - (b - top) / (height * 1.4)), 0.8);
      x += w + gap;
    }
  };
  word('DARWIN', BIG, 4, 25, 24, 2, gold);
  word('INFINITY', SMALL, 5, 6, 13, 2, ['#3a78a8', '#6ab0d0', '#a8dcec', '#e0f6fa', '#ffffff']);
  p.outline(NIGHT, 2);
  const done = document.createElement('canvas'); done.width = LOGO.width; done.height = LOGO.height;
  const c = done.getContext('2d');
  // a solid shadow gives the letters weight
  c.drawImage(p.canvas, 1, 2); c.globalCompositeOperation = 'source-in'; c.fillStyle = '#0d0e20'; c.fillRect(0, 0, LOGO.width, LOGO.height); c.globalCompositeOperation = 'source-over';
  c.drawImage(p.canvas, 0, 0);
  return done;
}
// The infinity sign as a double helix that never stops turning.
function helix(g, cx, cy, t) {
  const N = 150, R = 20, TURNS = 5;
  const curve = (a) => { const d = 1 + Math.sin(a) ** 2; return [(R * Math.cos(a)) / d, (R * 1.25 * Math.sin(a) * Math.cos(a)) / d]; };
  const at = (i, side) => {
    const a = (i / N) * Math.PI * 2, [x, y] = curve(a), [x2, y2] = curve(a + 0.01), l = Math.hypot(x2 - x, y2 - y), twist = a * TURNS + t * 1.5, r = Math.sin(twist) * side * 2.2;
    return { x: cx + x - ((y2 - y) / l) * r, y: cy + y + ((x2 - x) / l) * r, front: Math.cos(twist) * side > 0 };
  };
  const dot = (p, colour, s) => { g.fillStyle = colour; g.fillRect(Math.round(p.x - s / 2), Math.round(p.y - s / 2), s, s); };
  for (let i = 0; i < N; i++) for (const s of [1, -1]) dot(at(i, s), NIGHT, 5);
  // the second half passes over the first, where the loop crosses itself
  for (const [from, to] of [[0, N / 2], [N / 2, N]]) {
    for (let i = from; i < to; i++) if (Math.abs(i - (from + N / 4)) < 5) for (const s of [1, -1]) dot(at(i, s), NIGHT, 4);
    for (const front of [false, true]) for (const s of [1, -1]) for (let i = from; i < to; i++) { const p = at(i, s); if (p.front === front) dot(p, s > 0 ? (front ? '#6ff5b8' : '#2c9c7c') : (front ? '#ff9ec4' : '#b44c7c'), 2); }
  }
}
export function drawLogo(g, x, y, t = 0) {
  words ??= paint();
  g.drawImage(words, x, y);
  helix(g, x + 121, y + 12, t);
}
