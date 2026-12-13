import { TILE } from './config.js';

export const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
export const OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };

// Anything that walks tile-to-tile: the player and NPCs.
// x/y is the logical tile (already the destination while moving).
export class Mover {
  constructor(x, y, dir = 'down') {
    this.x = x; this.y = y; this.fromX = x; this.fromY = y;
    this.dir = dir; this.moving = false; this.t = 1; this.dur = 0.2; this.step = 1;
  }
  start(dx, dy, dur) {
    this.fromX = this.x; this.fromY = this.y;
    this.x += dx; this.y += dy;
    this.t = 0; this.dur = dur; this.moving = true;
    this.step = this.step === 1 ? 2 : 1;
  }
  advance(dt) {
    if (!this.moving) return false;
    this.t += dt / this.dur;
    if (this.t >= 1) { this.t = 1; this.moving = false; return true; }
    return false;
  }
  place(x, y) { this.x = this.fromX = x; this.y = this.fromY = y; this.moving = false; this.t = 1; }
  px() { return (this.fromX + (this.x - this.fromX) * this.t) * TILE; }
  py() { return (this.fromY + (this.y - this.fromY) * this.t) * TILE; }
  frame() { return this.moving && this.t < 0.5 ? this.step : 0; }
}
