// COLOUR. A material is a ramp of tones, dark to light. Shadows lean towards
// blue and lights towards yellow, as they do outdoors: that is what makes flat
// colours feel lit.
export const NIGHT = '#1b1c33';

const toHex = (h, s, l) => {
  s /= 100; l /= 100;
  const f = (n) => { const k = (n + h / 30) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, '0'); };
  return `#${f(0)}${f(8)}${f(4)}`;
};
const lean = (h, to, by) => { const d = ((to - h + 540) % 360) - 180; return (h + Math.sign(d) * Math.min(Math.abs(d), by) + 360) % 360; };
// `n` tones around a colour given as hue, saturation, lightness.
export function ramp(h, s, l, n = 5, spread = 26) {
  return Array.from({ length: n }, (_, i) => {
    const k = (i / (n - 1)) * 2 - 1;
    return toHex(lean(h, k < 0 ? 250 : 58, Math.abs(k) * 20), Math.max(0, Math.min(96, s - Math.abs(k) * 6)), Math.max(6, Math.min(96, l + k * spread)));
  });
}
export function hslOf(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255), max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min, l = (max + min) / 2;
  const h = !d ? 0 : max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? (d / (1 - Math.abs(2 * l - 1))) * 100 : 0, l * 100];
}
export const tonesOf = (hex, n = 5, spread = 22) => { const [h, s, l] = hslOf(hex); return ramp(h, s, l, n, spread); };

export const GROUND = {
  grass: ['#3a7d4c', '#4e9a50', '#63b058', '#7cc263', '#9ad472'],
  forest: ['#2b5f47', '#3a7a4c', '#4a8f50', '#5da558', '#79ba62'],
  jungle: ['#1f6548', '#2c8050', '#3a9a54', '#50b25a', '#76c866'],
  sand: ['#c49a62', '#dcb878', '#ebcd90', '#f4deaa', '#fcefca'],
  dirt: ['#8a6448', '#a67e58', '#bb956a', '#ceac80', '#dfc49c'],
  road: ['#a07850', '#c49c68', '#d8b67e', '#e6ca96', '#f2deb4'],
  mud: ['#54483e', '#6c5c48', '#806e54', '#948262', '#a89878'],
  snow: ['#a4bedc', '#c6daec', '#deebf5', '#eff6fb', '#ffffff'],
  ice: ['#7fb0d4', '#a2cce6', '#bfe0f0', '#d8eff8', '#f4fdff'],
  ash: ['#37323f', '#4a4450', '#5a5360', '#6c6470', '#837a84'],
  plaza: ['#8c7c78', '#b09c8c', '#c9b49e', '#dac8b0', '#eadcc6'],
  soil: ['#5a3a30', '#74503a', '#8e6446', '#a67a54', '#bb9068'],
  pasture: ['#4c9450', '#62ac58', '#7ac062', '#94d070', '#b0de84'],
  bridge: ['#5c3c30', '#80583c', '#a0744a', '#ba8e5c', '#d2aa74'],
  water: ['#2b63a8', '#3a7cc0', '#4c97d4', '#68b2e2', '#9cd6f0'],
  deep: ['#1e3f82', '#254e96', '#2d5da8', '#386db8', '#4c84c8'],
};
