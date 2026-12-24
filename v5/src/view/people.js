// PEOPLE: 16 x 24, four directions, a four-step walk. The body is written out
// below, one letter per pixel; hair, hats and bags go on top.
import { Pixels } from './pixels.js';
import { tonesOf, NIGHT } from './palette.js';
import { hashText } from '../kernel/random.js';

export const PERSON = { width: 16, height: 24 };
// k outline, h hair (H light, j dark), s skin (S shade), e eye, t shirt (T, d), p trousers, b boots
const BODY = {
  down: [
    '................', '.....kkkkkk.....', '...kkHHHHhhkk...', '..khHHHHhhhhhk..', '..khHHhhhhhhjk..', '.khhhhhhhhhhhjk.', '.khhhsshshhhhjk.', '.khhssssssssjjk.', '.khsessssessSjk.', '.kjsessssessSjk.', '..kssssssssSSk..', '...kSssssssSk...',
    '....kkSSSSkk....', '...kTTttttddk...', '..kTTttttttddk..', '..kTkttttttkdk..', '..kskttttttkSk..', '...kkttttddkk...', '....kppppppk....'],
  up: [
    '................', '.....kkkkkk.....', '...kkHHHHhhkk...', '..khHHHHhhhhhk..', '..khHHhhhhhhjk..', '.khhhhhhhhhhhjk.', '.khhhhhhhhhhhjk.', '.khhhhhhhhhhjjk.', '.khhhhhhhhhhjjk.', '.kjhhhhhhhhjjjk.', '..kjhhhhhhjjjk..', '...kjjhhjjjjk...',
    '....kkSSSSkk....', '...kTTttttddk...', '..kTTttttttddk..', '..kTkttttttkdk..', '..kskttttttkSk..', '...kkttttddkk...', '....kppppppk....'],
  left: [
    '................', '.....kkkkkk.....', '...kkHHHhhhkk...', '..kHHHHhhhhhjk..', '..kHHhhhhhhhjk..', '..khhhhhhhhhjjk.', '..kshhshhhhhjjk.', '..kssssshhhhjjk.', '..kssesssShhjk..', '..kssesssShjjk..', '..kssssssSSkk...', '...kssssSSSk....',
    '....kkSSSkk.....', '....kTTtddk.....', '...kTTtttddk....', '...kTtkktddk....', '...kttksktdk....', '....ktkkkddk....', '....kppppppk....'],
};
const STAND = { down: ['....kppkkppk....', '....kbbkkbbk....', '....kkk..kkk....'], left: ['....kpppppk.....', '....kbbbbbk.....', '....kkkkkkk.....'] };
const STEP = {
  down: [['....kppkkbbk....', '....kbbk.kk.....', '....kkk.........'], ['....kbbkkppk....', '.....kk.kbbk....', '.........kkk....']],
  left: [['...kppk.kppk....', '..kbbk...kbbk...', '..kkk.....kk....'], ['.....kpppk......', '.....kbbbk......', '.....kkkkk......']],
};
const STYLES = ['short', 'long', 'bun', 'curls', 'tuft'];
const styleOf = (look) => look.style ?? STYLES[hashText(`${look.hair}${look.skin}${look.shirt}`) % STYLES.length];
export const hairStyle = styleOf;

const drawn = new Map();
// step: 0 standing, 1 and 3 mid-stride, 2 passing
export function person(look, facing = 'down', step = 0) {
  const key = `${look.hair}${look.skin}${look.shirt}${look.wears ?? ''}${facing}${step}`;
  if (!drawn.has(key)) drawn.set(key, facing === 'right' ? mirror(paint(look, 'left', step)) : paint(look, facing, step));
  return drawn.get(key);
}
function mirror(canvas) {
  const out = Object.assign(document.createElement('canvas'), { width: canvas.width, height: canvas.height }), c = out.getContext('2d');
  c.translate(canvas.width, 0); c.scale(-1, 1); c.drawImage(canvas, 0, 0);
  return out;
}
function paint(look, facing, step) {
  const p = new Pixels(PERSON.width, PERSON.height), hair = tonesOf(look.hair, 3, 13), skin = tonesOf(look.skin, 3, 10), shirt = tonesOf(look.shirt, 3, 14), legs = facing === 'left' ? 'left' : 'down';
  const INKS = { k: NIGHT, h: hair[1], H: hair[2], j: hair[0], s: skin[1], S: skin[0], e: '#20182c', t: shirt[1], T: shirt[2], d: shirt[0], p: '#4a5480', b: '#6a4438' };
  const lift = step % 2 ? 1 : 0, put = (rows, top) => rows.forEach((row, y) => [...row].forEach((ch, x) => { if (ch !== '.') p.dot(x, y + top, INKS[ch]); }));
  put(step % 2 ? STEP[legs][step >> 1] : STAND[legs], 20);
  put(BODY[facing], 1 + lift);
  dress(p, look, facing, 1 + lift, hair);
  return p.canvas;
}
function dress(p, look, facing, y, hair) {
  const style = styleOf(look), [dark, mid, light] = hair;
  if (style === 'long') { for (const x of facing === 'left' ? [11] : [1, 12]) p.dot(x, y + 9, NIGHT, 3, 6).dot(x + (x > 6 ? 0 : 1), y + 9, mid, 2, 5).dot(x + (x > 6 ? 1 : 1), y + 12, dark, 1, 2); if (facing === 'up') p.dot(3, y + 10, NIGHT, 10, 5).dot(4, y + 10, mid, 8, 4).dot(9, y + 10, dark, 3, 4); }
  if (style === 'bun') { const x = facing === 'left' ? 9 : 6; p.dot(x, y - 1, NIGHT, 5, 4).dot(x + 1, y, mid, 3, 2).dot(x + 1, y, light, 1, 1); }
  if (style === 'curls') for (const [x, dy] of [[2, 3], [4, 1], [7, 0], [10, 1], [12, 3], [1, 6], [13, 6]]) p.dot(x, y + dy, NIGHT, 3, 3).dot(x, y + dy + 1, mid, 2, 2).dot(x, y + dy + 1, light);
  if (style === 'tuft') p.dot(7, y - 1, NIGHT, 4, 3).dot(8, y, light, 2, 2).dot(9, y - 1, mid, 1, 1);
  if (look.wears === 'straw' || look.wears === 'ranger') {
    const [a, b, c] = look.wears === 'straw' ? ['#b07c3c', '#e4b860', '#fce498'] : ['#5a4a34', '#8a7448', '#b89c64'];
    p.dot(3, y, NIGHT, 10, 5).dot(4, y + 1, b, 8, 4).dot(4, y + 1, c, 4, 2).dot(4, y + 4, look.wears === 'straw' ? '#c84a48' : '#3f6a44', 8, 1);
    p.dot(0, y + 5, NIGHT, 16, 3).dot(1, y + 5, b, 14, 1).dot(2, y + 5, c, 7, 1).dot(1, y + 6, a, 14, 1);
  }
  if (look.wears === 'cap') { p.dot(3, y, NIGHT, 10, 5).dot(4, y + 1, '#34508c', 8, 3).dot(4, y + 1, '#6c8cd0', 5, 1).dot(4, y + 4, '#f4c450', 8, 1); if (facing !== 'up') p.dot(facing === 'left' ? 1 : 3, y + 5, NIGHT, facing === 'left' ? 9 : 10, 2); }
  if (look.wears === 'bag') { // a field bag
    if (facing === 'up') p.dot(4, y + 13, NIGHT, 8, 6).dot(5, y + 13, '#b0784a', 6, 5).dot(5, y + 13, '#dca468', 6, 1).dot(7, y + 15, '#6a4030', 2, 2);
    else if (facing === 'left') p.dot(9, y + 13, NIGHT, 5, 6).dot(10, y + 14, '#b0784a', 3, 4).dot(10, y + 14, '#dca468', 3, 1);
    else p.dot(5, y + 13, '#7a4c34', 1, 4).dot(10, y + 13, '#7a4c34', 1, 4).dot(5, y + 13, '#dca468');
  }
}
