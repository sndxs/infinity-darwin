// People: 16 x 16, four directions, two steps.
const drawn = new Map();
export function person(look, facing = 'down', step = 0) {
  const key = `${look.hair}${look.skin}${look.shirt}${facing}${step}`;
  if (!drawn.has(key)) drawn.set(key, paint(look, facing, step));
  return drawn.get(key);
}
function paint({ hair, skin, shirt }, facing, step) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }), c = canvas.getContext('2d');
  const r = (x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
  const ink = '#1d2b26', side = facing === 'left' || facing === 'right';
  r(4, 0, 8, 1, ink); r(3, 1, 10, 7, ink); r(4, 8, 8, 5, ink); r(3, 9, 10, 3, ink);
  r(4, 1, 8, 6, facing === 'up' ? hair : skin); r(4, 1, 8, facing === 'up' ? 5 : 2, hair); r(4, 1, 1, 4, hair); r(11, 1, 1, 4, hair);
  if (facing === 'down') { r(6, 4, 1, 2, ink); r(9, 4, 1, 2, ink); }
  if (side) { r(facing === 'left' ? 5 : 10, 4, 1, 2, ink); r(facing === 'left' ? 8 : 4, 2, 4, 3, hair); }
  r(4, 8, 8, 4, shirt); r(4, 10, 1, 2, skin); r(11, 10, 1, 2, skin);
  const lift = step ? 1 : 0;
  r(5, 12, 2, 3 - lift, '#404858'); r(9, 12, 2, 2 + lift, '#404858'); r(5, 15 - lift, 2, 1, ink); r(9, 14 + lift, 2, 1, ink);
  return canvas;
}
