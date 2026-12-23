// Furniture for the inside of buildings, 16 x 16 each.
const drawn = new Map();
export function furniture(id) {
  if (!drawn.has(id)) drawn.set(id, paint(id));
  return drawn.get(id);
}
function paint(id) {
  const canvas = Object.assign(document.createElement('canvas'), { width: 16, height: 16 }), c = canvas.getContext('2d');
  const r = (x, y, w, h, colour) => { c.fillStyle = colour; c.fillRect(x, y, w, h); };
  const ink = '#1d2b26';
  switch (id) {
    case 'floor': r(0, 0, 16, 16, '#d8b888'); for (let y = 0; y < 16; y += 5) r(0, y, 16, 1, '#c4a070'); break;
    case 'wall': r(0, 0, 16, 16, '#efe4cc'); r(0, 13, 16, 3, '#a87a4a'); break;
    case 'mat': r(0, 0, 16, 16, '#d8b888'); r(1, 2, 14, 12, '#b84848'); r(3, 4, 10, 8, '#d87060'); break;
    case 'counter': r(0, 0, 16, 16, ink); r(0, 1, 16, 7, '#c08850'); r(0, 9, 16, 6, '#8a5a32'); break;
    case 'shelf': r(0, 0, 16, 16, ink); r(1, 1, 14, 14, '#6a4528'); for (const y of [2, 9]) ['#c84848', '#3d7fd6', '#e0a030', '#3f9f4a', '#8a5cc8', '#f0e4c8'].forEach((k, i) => r(2 + i * 2, y, 2, 5, k)); break;
    case 'mapComputer': case 'testComputer': r(1, 0, 14, 11, ink); r(2, 1, 12, 9, id === 'mapComputer' ? '#2f6fb4' : '#20302a'); if (id === 'mapComputer') { r(3, 3, 5, 4, '#9ccf74'); r(9, 5, 4, 3, '#ecd9a0'); } else { r(4, 3, 8, 1, '#8fe0a0'); r(4, 5, 6, 1, '#8fe0a0'); r(4, 7, 7, 1, '#8fe0a0'); } r(0, 11, 16, 5, '#8a5a32'); r(3, 12, 10, 2, '#d8d8d0'); break;
    case 'bed': r(1, 0, 14, 16, ink); r(2, 1, 12, 4, '#ffffff'); r(2, 5, 12, 10, '#c8408a'); r(2, 5, 12, 2, '#e888b8'); break;
    case 'plant': r(5, 10, 6, 6, '#b86038'); r(3, 2, 10, 8, '#3f8a48'); r(5, 1, 5, 4, '#6fc070'); break;
    case 'table': r(1, 3, 14, 9, ink); r(2, 4, 12, 7, '#c08850'); r(3, 12, 2, 4, ink); r(11, 12, 2, 4, ink); break;
    case 'goods': r(0, 2, 16, 14, ink); r(1, 3, 14, 12, '#a87a4a'); r(3, 4, 4, 4, '#e07a30'); r(9, 4, 4, 4, '#3f9f4a'); r(3, 10, 10, 4, '#e8dcc0'); break;
    case 'bench': r(0, 4, 16, 12, ink); r(1, 5, 14, 5, '#d8e4e8'); r(3, 0, 3, 7, '#6a7a88'); r(9, 1, 2, 5, '#5ac0a0'); r(12, 2, 2, 4, '#d87060'); break;
    default: throw new Error(`no furniture "${id}"`);
  }
  return canvas;
}
