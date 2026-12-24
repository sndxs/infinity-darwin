// The train, and the ferry.
import { Pixels } from './pixels.js';
import { NIGHT, tonesOf } from './palette.js';

const drawn = new Map();
const keep = (key, make) => { if (!drawn.has(key)) drawn.set(key, make()); return drawn.get(key); };
const GLASS = ['#3a6a94', '#6aa8cc', '#a4d8ec', '#e0f8ff'];
// 66 x 36, standing on its wheels; the front one pulls.
export const wagon = (front = false) => keep(`wagon${front}`, () => {
  const p = new Pixels(68, 36), body = tonesOf(front ? '#c4503f' : '#3f7f8f', 5, 20);
  p.fill(front ? 'M2 8H48L62 16V28H2Z' : 'M2 8H64V28H2Z', body, (x, y) => 0.95 - (y - 8) / 24); p.dot(2, 6, body[0], front ? 46 : 62, 3).dot(2, 6, body[4], front ? 46 : 62, 1).dot(2, 21, '#f4dca0', front ? 60 : 62, 2);
  for (const x of front ? [6, 18, 30] : [6, 18, 30, 42, 53]) p.fill(`M${x} 11H${x + 8}V18H${x}Z`, GLASS, (a, b) => 0.3 + (a - x - b + 18) / 16);
  if (front) p.fill('M46 11L58 17V19H46Z', GLASS, (a) => 0.4 + (a - 46) / 24).dot(60, 23, '#fff0a0', 3, 3);
  p.dot(4, 28, '#3c3448', 58, 2); for (const x of [9, 20, 43, 54]) p.dot(x, 28, '#2a2438', 7, 6).dot(x + 1, 29, '#8c8498', 5, 4).dot(x + 3, 30, '#2a2438', 1, 2);
  return p.outline(NIGHT).canvas;
});
export const boat = () => keep('boat', () => {
  const p = new Pixels(96, 56), white = ['#a8b0c4', '#d4dce4', '#f4f8f8', '#ffffff'], red = tonesOf('#c4503f', 5, 18);
  p.fill('M4 36H92L82 52H14Z', red, (x, y) => 0.9 - (y - 36) / 22); p.dot(5, 35, '#fff4dc', 86, 3);
  p.fill('M16 22H76V35H16Z', white, (x, y) => 0.95 - (y - 22) / 26); p.fill('M28 12H64V22H28Z', white, (x, y) => 0.9 - (y - 12) / 20);
  for (let x = 20; x < 72; x += 9) p.dot(x, 26, GLASS[1], 5, 5).dot(x, 26, GLASS[3], 2, 2); for (let x = 32; x < 60; x += 8) p.dot(x, 15, GLASS[1], 5, 4).dot(x, 15, GLASS[3], 2, 1);
  p.fill('M42 1H52V12H42Z', red, (x) => 0.9 - (x - 42) / 12); p.dot(42, 3, '#fff4dc', 10, 2);
  return p.outline(NIGHT).canvas;
});
