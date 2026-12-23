// PAINTING WITH PIXELS: shapes with hard edges, shaded with a few tones.
//
// `fill(path, tones, light)` colours every pixel inside the path. `light(x, y)`
// says how bright it is there, 0 to 1, and a fine pattern (dithering) blends
// one tone into the next, as artists did when consoles had few colours.
const PATTERN = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16 - 0.5);
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export class Pixels {
  constructor(width, height) {
    this.canvas = Object.assign(document.createElement('canvas'), { width, height });
    this.c = this.canvas.getContext('2d', { willReadFrequently: true });
    this.stencil = Object.assign(document.createElement('canvas'), { width, height }).getContext('2d', { willReadFrequently: true });
    this.width = width; this.height = height;
  }
  // Which pixels lie inside a path (SVG path text).
  mask(path, rule = 'nonzero') {
    const { stencil: s, width, height } = this;
    s.clearRect(0, 0, width, height); s.fillStyle = '#000'; s.fill(new Path2D(path), rule);
    const data = s.getImageData(0, 0, width, height).data;
    return Uint8Array.from({ length: width * height }, (_, i) => (data[i * 4 + 3] > 127 ? 1 : 0));
  }
  fill(path, tones, light = () => 0.5, { blend = 0.7, rule } = {}) { this.paint(typeof path === 'string' ? this.mask(path, rule) : path, tones, light, blend); return this; }
  paint(mask, tones, light, blend = 0.7) {
    const { c, width, height } = this, image = c.getImageData(0, 0, width, height), colours = tones.map(rgb), last = tones.length - 1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = y * width + x;
      if (!mask[i]) continue;
      const t = Math.round(Math.max(0, Math.min(1, light(x, y))) * last + PATTERN[(y & 3) * 4 + (x & 3)] * blend);
      const [r, g, b] = colours[Math.max(0, Math.min(last, t))];
      image.data.set([r, g, b, 255], i * 4);
    }
    c.putImageData(image, 0, 0);
  }
  dot(x, y, colour, w = 1, h = 1) { this.c.fillStyle = colour; this.c.fillRect(x, y, w, h); return this; }
  // A one-pixel line through points.
  line(points, colour) {
    for (let k = 1; k < points.length; k++) {
      const [x0, y0] = points[k - 1], [x1, y1] = points[k], n = Math.max(1, Math.abs(x1 - x0), Math.abs(y1 - y0));
      for (let i = 0; i <= n; i++) this.dot(Math.round(x0 + ((x1 - x0) * i) / n), Math.round(y0 + ((y1 - y0) * i) / n), colour);
    }
    return this;
  }
  // A dark edge all around what is painted so far.
  outline(colour, thick = 1) {
    for (let k = 0; k < thick; k++) {
      const { c, width, height } = this, image = c.getImageData(0, 0, width, height), on = (x, y) => x >= 0 && y >= 0 && x < width && y < height && image.data[(y * width + x) * 4 + 3] > 0, edge = [];
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (!on(x, y) && (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1))) edge.push([x, y]);
      for (const [x, y] of edge) this.dot(x, y, colour);
    }
    return this;
  }
}
export const ellipse = (x, y, rx, ry) => `M${x - rx} ${y}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0z`;
// Light on a round thing, from the upper left.
export const round = (cx, cy, rx, ry, base = 0.55, strength = 0.5) => (x, y) => { const u = (x - cx) / rx, v = (y - cy) / ry; return base - (u * 0.55 + v * 0.6) * strength - Math.max(0, u * u + v * v - 0.6) * 0.25; };
