// THE LARGE BUILDINGS: seven tiles wide, for the places with most to do inside.
// Each keeps the silhouette of its trade: columns, a dome, a cross, banners.
import { round } from './pixels.js';
import { tonesOf } from './palette.js';
import { unit } from '../kernel/random.js';

const STONE = ['#8a8494', '#b4acb4', '#d8d0cc', '#f8f4ec'], FOOT = 83;
// Where the windows are, [x, y, width, height].
export const HALL_PANES = {
  library: [11, 23, 84, 96].map((x) => [x, 58, 9, 16]),
  station: [[12, 60, 14, 10], [31, 60, 14, 10], [76, 60, 10, 10], [94, 60, 10, 10]],
  clinic: [[12, 63, 9, 9], [27, 63, 9, 9], [82, 63, 9, 9], [97, 63, 9, 9], [12, 43, 9, 9], [27, 43, 9, 9], [82, 43, 9, 9], [97, 43, 9, 9]],
  guild: [[9, 60, 8, 12], [103, 60, 8, 12], [33, 60, 9, 11], [77, 60, 9, 11], [9, 34, 8, 9], [103, 34, 8, 9]],
  market: [[33, 65, 11, 8], [78, 65, 11, 8]],
};
export const HALL_SIGN = { library: [60, 32], station: [90, 41], clinic: [60, 33], guild: [60, 34], market: [60, 25] };

const wallTo = (p, x0, x1, y, wall) => {
  p.fill(`M${x0} ${y}H${x1}V${FOOT}H${x0}Z`, wall, (x, b) => (b < y + 4 ? 0.2 : 0.8 - (x - x0) / ((x1 - x0) * 2.2)));
  p.fill(`M${x0} ${FOOT - 5}H${x1}V${FOOT}H${x0}Z`, ['#4c4658', '#6e6674', '#948a90'], (x, b) => (Math.floor(x / 6) % 2 ? 0.8 : 0.45) - (b === FOOT - 1 ? 0.4 : 0));
};
const tiled = (p, path, tones, y0, y1) => p.fill(path, tones, (x, y) => { const row = Math.floor((y - y0) / 5), f = (y - y0) % 5, u = x + (row % 2) * 4; return 0.8 - ((y - y0) / (y1 - y0)) * 0.34 - (x / 120) * 0.12 + (unit(Math.floor(u / 8), row, 3) - 0.5) * 0.2 - (f === 4 ? 0.42 : 0) - (u % 8 === 0 && f > 1 ? 0.25 : 0); }, { blend: 0.2 });

export const HALLS = {
  // Two wings of tall windows, and a temple front with its steps.
  library(p, wall, roof) {
    wallTo(p, 6, 114, 48, wall);
    tiled(p, 'M10 34H110L117 48H3Z', roof, 34, 48); p.dot(3, 47, roof[0], 114, 2).dot(10, 33, roof[4], 100, 1);
    p.fill('M60 8L96 42H24Z', roof, (x, y) => 0.8 - (y - 8) / 70 - (x - 24) / 300); p.fill('M60 14L86 40H34Z', STONE, (x, y) => 0.8 - (y - 14) / 50);
    p.fill('M24 42H96V51H24Z', STONE, (x, y) => (y < 44 ? 1 : 0.6 - (y - 44) / 22)); p.dot(24, 50, STONE[0], 72, 2);
    p.fill('M34 52H86V78H34Z', ['#6c5a78', '#8c7894', '#b09cb0'], (x, y) => 0.2 + (y - 52) / 50);
    for (const x of [35, 44, 70, 79]) { p.fill(`M${x} 53H${x + 6}V77H${x}Z`, STONE, (a) => 0.95 - Math.abs(a - x - 1.4) / 6); p.dot(x - 1, 52, STONE[3], 8, 2).dot(x - 1, 76, STONE[2], 8, 2); }
    for (let i = 0; i < 3; i++) p.dot(32 - i * 2, 77 + i * 2, STONE[3 - i], 56 + i * 4, 2);
  },
  // A long laboratory, a great dome with its telescope, a glasshouse.
  station(p, wall, roof) {
    wallTo(p, 6, 114, 50, wall);
    p.fill('M2 41H118V51H2Z', roof, (x, y) => 0.75 - (y - 41) / 16 - x / 320); p.dot(2, 41, roof[4], 116, 1).dot(2, 50, roof[0], 116, 1);
    p.fill('M8 41A25 31 0 0 1 58 41Z', ['#7c98b0', '#a8c0d0', '#d0e0e8', '#f8ffff'], round(32, 38, 27, 31, 0.62, 0.75));
    for (const x of [20, 45]) p.fill(`M${x} 41Q${x < 32 ? x + 2 : x - 2} 20 32 11L33 12Q${x < 32 ? x + 4 : x} 22 ${x + 1.4} 41Z`, ['#7c98b0', '#90a8bc'], () => 0.4);
    p.fill('M28 14H38V41H28Z', ['#2c3450', '#4c5c84'], (x) => 1 - (x - 28) / 10);
    p.fill('M29 30L46 5L53 10L37 34Z', ['#8a5c30', '#d89a48', '#ffd888'], (x, y) => 0.95 - (x + y - 54) / 30); p.dot(45, 4, '#fff0c0', 4, 1).dot(47, 5, '#8cd8f0', 5, 3);
    p.dot(109, 14, '#4a5474', 1, 27).dot(104, 18, '#4a5474', 11, 1).dot(106, 23, '#4a5474', 7, 1).dot(108, 12, '#ff6a5a', 3, 3);
    p.fill('M68 41V34H76V41Z', ['#647090', '#94a4bc', '#d0dce8'], (x) => 0.9 - (x - 68) / 9);
  },
  // Two floors, a flat roof, everything clean and easy to find.
  clinic(p, wall, roof) {
    wallTo(p, 6, 114, 26, wall);
    p.fill('M2 18H118V27H2Z', roof, (x, y) => 0.75 - (y - 18) / 14 - x / 320); p.dot(2, 18, roof[4], 116, 1).dot(2, 26, roof[0], 116, 1);
    p.dot(6, 56, roof[3], 108, 2).dot(6, 58, roof[1], 108, 1);
    p.fill('M42 12H78V56H42Z', STONE, (x, y) => (y < 14 ? 1 : 0.8 - (x - 42) / 70)); p.fill('M40 9H80V13H40Z', roof, (x, y) => 1 - (y - 9) / 4);
    p.fill('M44 57H76L80 64H40Z', roof, (x, y) => (Math.floor(x / 5) % 2 ? 0.95 : 0.5) - (y - 57) / 30); p.dot(40, 64, roof[0], 40, 1);
    for (const x of [9, 98]) p.fill(`M${x} 76H${x + 13}V83H${x}Z`, ['#2f6a48', '#4a9a58', '#84c870'], (a, b) => 0.9 - (b - 76) / 9 - unit(a, b) * 0.3);
  },
  // A great hall between two towers, with the banners of its trade.
  guild(p, wall, roof) {
    wallTo(p, 24, 96, 46, wall);
    tiled(p, 'M34 12H86L101 48H19Z', roof, 12, 48); p.dot(33, 10, '#f8d878', 54, 2).dot(19, 46, '#e8b850', 82, 2);
    for (const x of [4, 98]) {
      wallTo(p, x, x + 18, 24, wall);
      for (let y = 30; y < 76; y += 7) for (let k = 0; k < 2; k++) p.dot(x + 2 + k * 9 + (y % 2) * 3, y, wall[1], 5, 1);
      p.fill(`M${x + 9} 3L${x + 21} 25H${x - 3}Z`, roof, (a, b) => 0.95 - (a - x + 3) / 26 - ((b % 5) === 0 ? 0.3 : 0)); p.dot(x - 2, 25, '#e8b850', 22, 1);
      p.dot(x + 8, 0, '#4a3440', 1, 6).dot(x + 9, 0, '#c84a5a', 6, 3);
    }
    for (const x of [45, 68]) p.fill(`M${x} 50H${x + 7}V70L${x + 3.5} 66L${x} 70Z`, ['#8a2f4a', '#c84a5a', '#f08070'], (a) => 0.9 - (a - x) / 9);
  },
  // Three stalls under one awning.
  market(p, wall, roof) {
    wallTo(p, 6, 114, 46, wall);
    tiled(p, 'M16 16H104L112 40H8Z', tonesOf('#a86a44', 5, 18), 16, 40); p.dot(16, 15, '#dca070', 88, 1);
    for (let i = 0; i < 15; i++) { const x = i * 8, tones = i % 2 ? ['#c8b89c', '#f0e4cc', '#ffffff'] : roof; p.fill(`M${x + (i < 7 ? 2 : 0)} 40H${x + 7}L${x + 8} 54A4 4 0 0 1 ${x} 54Z`, tones, (_, y) => 0.95 - (y - 40) / 24); }
    p.dot(4, 39, '#fff0d0', 112, 1);
    for (const [x, a, b] of [[9, '#e85a48', '#ffa088'], [20, '#6cb050', '#b4e080'], [92, '#f0a838', '#ffe090'], [103, '#b070d0', '#e0b0f4']]) { p.fill(`M${x} 73H${x + 10}V82H${x}Z`, ['#4a3440', '#7c5848', '#ac8058', '#d8b080'], (u, y) => (y === 77 ? 0.1 : 0.75)); for (let i = 0; i < 4; i++) p.dot(x + i * 2.5, 70 + (i % 2), a, 3, 3).dot(x + i * 2.5, 70 + (i % 2), b, 1, 1); }
  },
};
