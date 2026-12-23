// FACES: whoever is speaking, close up (48 x 48), from the same look that
// draws them on the map.
import { Pixels, ellipse, round } from './pixels.js';
import { tonesOf, NIGHT } from './palette.js';
import { hairStyle } from './people.js';

export const FACE = 48;
const drawn = new Map();
export function portrait(look) {
  const key = `${look.hair}${look.skin}${look.shirt}${look.wears ?? ''}`;
  if (!drawn.has(key)) drawn.set(key, paint(look));
  return drawn.get(key);
}
function paint(look) {
  const p = new Pixels(FACE, FACE), skin = tonesOf(look.skin, 5, 17), hair = tonesOf(look.hair, 5, 18), shirt = tonesOf(look.shirt, 5, 20), style = hairStyle(look), X = 23, grey = look.hair === '#d0d0d0';
  const strands = (x, y) => 0.6 - (x - X) / 60 - (y - 14) / 70 + Math.sin(x * 1.1 + y * 0.35) * 0.14;
  // hair behind
  if (style === 'long') p.fill('M8 18C6 32 7 40 10 44H36C40 38 40 28 38 18Z', hair, (x, y) => strands(x, y) - 0.25);
  if (style === 'bun') p.fill(ellipse(24, 5, 7, 5), hair, round(23, 4, 8, 6, 0.6));
  // shoulders and neck
  p.fill('M3 48C4 40 11 38 17 37H29C36 38 43 40 44 48Z', shirt, (x, y) => 0.75 - (x - 4) / 70 - (y - 37) / 40 + (Math.abs(x - X) < 1 ? -0.3 : 0));
  p.fill('M17 30H29V37L23 42L17 37Z', skin, (x, y) => 0.36 - (x - X) / 40 - (y < 34 ? 0.2 : 0)); p.line([[16, 37], [23, 43], [30, 37]], shirt[4]);
  // face
  p.fill(ellipse(9.5, 23, 3, 4), skin, () => 0.55); p.fill(ellipse(36.5, 23, 3, 4), skin, () => 0.3);
  p.fill('M23 7C33 7 37 14 36 22C35 30 30 35 23 35C16 35 11 30 10 22C9 14 13 7 23 7Z', skin, round(22, 21, 15, 16, 0.66, 0.5), { blend: 0.5 });
  for (const [x, side] of [[17, 1], [29, 0]]) {
    p.dot(x - 3, 20, NIGHT, 6, 1).dot(x - 3, 21, '#ffffff', 6, 5).dot(x - 1, 21, '#5a4038', 3, 5).dot(x, 22, NIGHT, 2, 3).dot(x - 1, 21, '#ffffff', 1, 2).dot(x - 2, 26, skin[1], 4, 1);
    p.dot(x - 3, 17, hair[grey ? 1 : 0], 6, 1).dot(x - (side ? 2 : 3), 16, hair[grey ? 1 : 0], 5, 1);
  }
  p.dot(23, 24, skin[4], 1, 3).dot(22, 27, skin[1], 3, 1); p.dot(20, 31, '#8a3c3c', 6, 1).dot(19, 30, '#8a3c3c').dot(26, 30, '#8a3c3c').dot(21, 32, skin[4], 4, 1);
  p.fill(ellipse(13.5, 28, 2.4, 1.6), ['#e88a78', '#f4a890'], () => 0.5); p.fill(ellipse(32, 28, 2.4, 1.6), ['#d87a6c', '#e8988a'], () => 0.5);
  if (grey) { p.line([[12, 25], [14, 26]], skin[1]).line([[32, 26], [34, 25]], skin[1]).line([[17, 29], [16, 31]], skin[1]).line([[29, 29], [30, 31]], skin[1]); }
  // hair in front
  const fringe = {
    short: 'M9 21C6 8 14 2 24 2C35 2 40 9 37 21L34 15C30 14 26 11 22 11C18 15 13 14 12 16Z', long: 'M9 26C5 8 13 2 24 2C35 2 41 9 37 26L35 16C30 14 26 10 20 9C17 14 13 15 12 18Z', bun: 'M9 20C8 8 14 4 23 4C33 4 38 9 37 20C33 14 29 10 23 9C17 10 13 14 9 20Z',
    curls: 'M9 22C4 18 6 12 9 11C8 5 14 3 17 4C20 0 27 0 29 4C34 2 38 6 37 11C41 14 40 19 37 22L35 15C31 15 29 12 26 13C22 15 19 12 16 14C13 14 12 17 11 19Z', tuft: 'M10 20C7 9 14 5 19 5C18 2 24 -1 28 1C26 2 27 4 28 5C35 6 39 11 36 20L34 13C28 13 24 10 21 13C17 11 13 13 12 16Z',
  }[style];
  p.fill(fringe, hair, strands, { blend: 0.4 });
  if (look.wears === 'straw' || look.wears === 'ranger') {
    const straw = look.wears === 'straw', felt = tonesOf(straw ? '#e4b860' : '#8a7448', 5, 20);
    p.fill('M11 13C11 2 16 0 23 0C31 0 35 2 35 13Z', felt, (x, y) => 0.8 - (x - 11) / 50 + (straw && (x + y) % 3 === 0 ? -0.16 : 0)); p.dot(11, 10, straw ? '#c84a48' : '#3f6a44', 24, 3);
    p.fill('M1 14C10 11 36 11 46 14C46 17 38 18 23 17C8 18 1 17 1 14Z', felt, (x, y) => 0.8 - (y - 12) / 9 + (straw && (x + y) % 3 === 0 ? -0.16 : 0)); p.fill('M10 18H36V19H10Z', skin, () => 0.05);
  }
  return p.outline(NIGHT).canvas;
}
