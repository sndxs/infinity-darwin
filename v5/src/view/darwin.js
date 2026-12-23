// CHARLES DARWIN, late in life: the great forehead, the deep eyes, the white
// beard and the cape. A finch sits on his shoulder, and in his hands is the
// notebook where he drew the first tree of life (1837).
import { Pixels, ellipse, round } from './pixels.js';
import { unit } from '../kernel/random.js';

export const DARWIN = { width: 120, height: 150 };
const SKIN = ['#6e3f34', '#94583f', '#bb7a55', '#dba077', '#f0c096', '#fbdcb6'];
const HAIR = ['#6f7391', '#9a9db4', '#c3c5d0', '#e2e1e2', '#f7f3e9', '#ffffff'];
const CAPE = ['#12131f', '#1c2033', '#2a3049', '#3d4663', '#566180'];
const PAPER = ['#b08e60', '#d8bb88', '#efdcb0', '#fbf0d0'], LEATHER = ['#3c1f18', '#5e3020', '#84482a'];
const INK = '#171522';

// Beard and hair are locks that follow a flow: `u` says which lock a pixel is in.
const locks = (u, y, width, seed) => { const k = u * width + Math.sin(y * 0.16 + seed) * 1.6, i = Math.floor(k), f = k - i; return (unit(i + 500, seed) - 0.5) * 0.34 + Math.sin(f * Math.PI) * 0.34 - 0.14; };

let portrait = null;
function paint() {
  const p = new Pixels(DARWIN.width, DARWIN.height), X = 62;
  // the cape, with its collar
  p.fill('M4 150 C5 122 12 106 32 98 L48 90 L78 90 L94 98 C112 106 118 124 119 150 Z', CAPE, (x, y) => 0.5 - (x - 40) / 130 - (y - 100) / 260 + Math.sin(x * 0.33 + y * 0.05) * 0.16);
  p.fill('M30 99 L46 84 L58 118 L48 126 Z', CAPE, (x, y) => 0.78 - (x - 30) / 90 - (y - 90) / 120);
  p.fill('M96 99 L80 84 L68 118 L78 126 Z', CAPE, (x) => 0.45 - (x - 70) / 90);
  p.line([[48, 126], [44, 150]], CAPE[0]).line([[78, 126], [83, 150]], CAPE[0]);
  // hair behind the ears
  p.fill('M30 40 C22 44 20 58 25 70 C28 78 36 80 40 74 L40 38 Z', HAIR, (x, y) => 0.62 + locks((x - 20) / 20, y, 6, 3));
  p.fill('M94 40 C102 44 104 58 99 70 C96 78 88 80 84 74 L84 38 Z', HAIR, (x, y) => 0.36 + locks((x - 84) / 20, y, 6, 4));
  // ears
  p.fill(ellipse(32.5, 53, 4, 7), SKIN, round(32, 52, 6, 9, 0.6)); p.fill(ellipse(91.5, 53, 4, 7), SKIN, round(88, 50, 7, 9, 0.35));
  p.line([[32, 50], [33, 53], [32, 56]], SKIN[1]).line([[92, 50], [91, 53], [92, 56]], SKIN[0]);
  // head: a high, wide dome
  p.fill('M62 3 C82 3 93 18 92 38 C92 54 89 68 80 78 L44 78 C35 68 32 54 32 38 C31 18 42 3 62 3 Z', SKIN, (x, y) => round(X, 40, 31, 40, 0.6, 0.62)(x, y) + (Math.hypot(x - 50, (y - 16) * 1.3) < 9 ? 0.16 : 0));
  // temples, cheeks and the hollows of the eyes
  p.fill(ellipse(36, 44, 4, 9), SKIN, () => 0.42); p.fill(ellipse(89, 44, 4, 10), SKIN, () => 0.2);
  p.fill('M39 46 C43 42 54 42 58 47 L57 56 C52 60 43 60 39 55 Z', SKIN, (x, y) => 0.22 + (y - 45) / 38);
  p.fill('M66 47 C70 42 81 42 85 46 L85 55 C81 60 72 60 67 56 Z', SKIN, (x, y) => 0.14 + (y - 45) / 42);
  p.fill(ellipse(43, 63, 7, 5), SKIN, round(41, 61, 9, 7, 0.72)); p.fill(ellipse(81, 63, 7, 5), SKIN, round(80, 62, 9, 7, 0.46));
  // lines of thought
  p.line([[43, 27], [49, 25], [57, 26], [66, 25], [75, 26], [81, 28]], SKIN[2]).line([[42, 32], [50, 30], [60, 31], [70, 30], [82, 33]], SKIN[2]).line([[47, 36], [54, 35]], SKIN[2]).line([[70, 35], [78, 36]], SKIN[1]);
  p.line([[37, 53], [35, 55]], SKIN[1]).line([[37, 56], [35, 59]], SKIN[1]).line([[87, 53], [89, 55]], SKIN[0]).line([[87, 56], [89, 59]], SKIN[0]);
  // eyes
  for (const [ex, tone] of [[49, 1], [75, 0]]) {
    p.fill(`M${ex - 6} 52 C${ex - 3} 48 ${ex + 3} 48 ${ex + 6} 52 C${ex + 3} 55 ${ex - 3} 55 ${ex - 6} 52 Z`, ['#d8ccc4', '#f8f2ea'], () => (tone ? 0.9 : 0.55));
    p.dot(ex - 3, 49, '#3f5f78', 5, 5).dot(ex - 2, 50, '#6d93a8', 3, 3).dot(ex - 1, 50, INK, 2, 3).dot(ex - 2, 50, '#ffffff', 1, 1);
    p.line([[ex - 7, 52], [ex - 4, 49], [ex + 3, 49], [ex + 6, 52]], '#4a2620');
    p.line([[ex - 5, 57], [ex, 58], [ex + 5, 57]], SKIN[1]);
  }
  // nose
  p.fill('M59 44 L65 44 L67 60 C71 62 71 68 66 69 L58 69 C53 68 53 62 57 60 Z', SKIN, (x, y) => 0.86 - (x - 57) / 15 - (y > 66 ? 0.25 : 0));
  p.line([[67, 58], [70, 62], [70, 66], [67, 69]], SKIN[1]).line([[57, 60], [54, 63], [55, 67]], SKIN[2]);
  p.dot(57, 68, SKIN[0], 3, 1).dot(64, 68, SKIN[0], 3, 1).dot(59, 61, SKIN[5], 2, 3);
  // brows: heavy, white, untidy
  p.fill('M35 50 C38 41 49 37 59 41 L59 45 C51 42 43 46 37 53 Z', HAIR, (x, y) => 0.72 + locks((x - 36) / 24, y * 3, 9, 7));
  p.fill('M89 50 C86 41 75 37 65 41 L65 45 C73 42 81 46 87 53 Z', HAIR, (x, y) => 0.5 + locks((x - 64) / 24, y * 3, 9, 8));
  // the beard: wide at the cheeks, long, ending in points
  const beard = 'M31 58 C36 66 42 68 48 70 C53 66 58 69 62 70 C66 69 71 66 76 70 C82 68 88 66 93 58 C98 74 97 92 90 106 L86 104 L84 116 L78 112 L74 127 L68 120 L62 134 L57 121 L51 127 L47 113 L41 117 L39 105 L34 107 C27 92 26 74 31 58 Z';
  p.fill(beard, HAIR, (x, y) => { const spread = 34 - Math.max(0, y - 80) * 0.3; return 0.72 - (x - X) / 110 - Math.max(0, y - 92) / 130 + locks((x - X) / spread, y, 11, 1); }, { blend: 0.55 });
  p.fill('M37 83 C45 90 56 88 62 81 C68 88 79 90 87 83 C80 94 70 92 62 87 C54 92 44 94 37 83 Z', HAIR, (x, y) => 0.26 + (y - 82) / 26 + locks((x - X) / 20, y, 7, 12) * 0.5);
  // moustache, and the smile it hides
  p.fill('M62 70 C54 66 46 72 38 84 C46 86 56 84 62 77 Z', HAIR, (x, y) => 0.84 + locks((x + y * 0.8) / 30, y, 7, 5) * 0.8);
  p.fill('M62 70 C70 66 78 72 86 84 C78 86 68 84 62 77 Z', HAIR, (x, y) => 0.62 + locks((x - y * 0.8) / 30, y, 7, 6) * 0.8);
  // the notebook, open at the tree of life, and the hands that hold it
  p.fill('M27 131 L62 135 L97 131 L99 150 L25 150 Z', LEATHER, (x) => 0.8 - (x - 25) / 100);
  p.fill('M30 129 C42 126 54 128 62 133 L62 150 L29 150 Z', PAPER, (x) => 0.95 - (x - 30) / 60); p.fill('M94 129 C82 126 70 128 62 133 L62 150 L95 150 Z', PAPER, (x) => 0.45 + (x - 62) / 55);
  p.line([[62, 133], [62, 150]], PAPER[0]);
  p.line([[72, 149], [72, 143], [68, 139], [65, 138]], INK).line([[68, 139], [69, 134]], INK).line([[72, 143], [77, 139], [83, 138]], INK).line([[77, 139], [76, 133]], INK).line([[74, 141], [84, 143]], INK);
  for (const y of [134, 137, 140, 143, 146]) p.line([[35, y], [45 + ((y * 7) % 11), y + 1]], '#8a7458');
  for (const [hx, dir] of [[27, 1], [97, -1]]) {
    p.fill(ellipse(hx, 144, 8, 9), SKIN, round(hx, 142, 11, 12, dir > 0 ? 0.62 : 0.42));
    for (let k = 0; k < 4; k++) { const y = 137 + k * 4; p.fill(ellipse(hx + dir * 7, y, 5, 2.2), SKIN, () => (dir > 0 ? 0.72 : 0.52) - k * 0.04); p.line([[hx + dir * 3, y + 2], [hx + dir * 10, y + 2]], SKIN[1]); }
    p.fill(dir > 0 ? 'M10 150 L14 139 L22 137 L23 150 Z' : 'M114 150 L110 139 L102 137 L101 150 Z', CAPE, () => (dir > 0 ? 0.8 : 0.45));
  }
  return p.outline(INK).canvas;
}
// A finch: strong beak, warm breast.
const finches = [];
function finch(turned) {
  if (finches[turned]) return finches[turned];
  const p = new Pixels(26, 24), h = turned ? 1 : 0, back = ['#3a2c26', '#5c463a', '#7d6350'], breast = ['#a8683c', '#d09a58', '#efcf90'];
  p.fill('M18 14 L25 19 L24 21 L15 18 Z', back, () => 0.3);
  p.fill(ellipse(13, 14, 7, 5.5), breast, round(11, 13, 9, 7, 0.65)); p.fill('M11 10 C17 8 21 13 21 17 C16 18 12 16 11 10 Z', back, (x, y) => 0.6 - (y - 10) / 16);
  p.line([[14, 14], [19, 16]], back[0]);
  p.fill(ellipse(8, 7 + h, 5, 4.6), back, round(7, 6, 6, 6, 0.7)); p.fill(ellipse(7, 9.5 + h, 3, 2), breast, () => 0.7);
  p.fill(`M4 ${5 + h} L0 ${8 + h} L4 ${10 + h} Z`, ['#6a5a48', '#c8a860'], () => 0.8); p.dot(6, 6 + h, '#ffffff', 2, 2).dot(6, 6 + h, INK, 1, 2);
  p.dot(11, 19, '#6a4a30', 1, 3).dot(14, 19, '#6a4a30', 1, 3);
  return (finches[turned] = p.outline(INK).canvas);
}
// Draws him with his feet out of sight; he blinks, and the finch looks about.
export function drawDarwin(g, x, y, t = 0) {
  portrait ??= paint();
  g.drawImage(portrait, x, y);
  if (t % 4.7 > 4.55) for (const ex of [49, 75]) { g.fillStyle = SKIN[ex === 49 ? 2 : 1]; g.fillRect(x + ex - 6, y + 49, 12, 5); g.fillStyle = '#4a2620'; g.fillRect(x + ex - 6, y + 53, 12, 1); }
  g.drawImage(finch(Math.sin(t * 1.3) + Math.sin(t * 0.7) > 0.8 ? 1 : 0), x + 6, y + 80);
}
