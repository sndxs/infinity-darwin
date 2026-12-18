// Keyboard input with Game Boy style buttons.
import { getPrefs } from './prefs.js';
const MAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Space: 'a', KeyJ: 'a',
  KeyX: 'b', Escape: 'b', Backspace: 'b', KeyK: 'b', KeyQ: 'b',
  Enter: 'start', KeyE: 'start', ShiftLeft: 'run', ShiftRight: 'run',
  KeyM: 'map', KeyN: 'mute', KeyC: 'code', F3: 'debug', Backquote: 'debug',
};
const DIRS = ['up', 'down', 'left', 'right'];

// MORE THAN ONE WAY TO PLAY (cycle 68). The Game Accessibility Guidelines and
// the Xbox Accessibility Guidelines ask games to support more than one input
// device and to allow one-handed play (Yuan, Folmer & Harris 2011). So:
//   - left hand alone: WASD to move, SPACE = A, Q = B, E = START, SHIFT = run
//   - right hand alone: arrows, J = A, K = B, ENTER = START
//   - any standard gamepad: d-pad or left stick, A/B (bottom/right face
//     buttons), START, SELECT = map, a shoulder button = run.
const PAD = { 0: 'a', 1: 'b', 2: 'b', 3: 'a', 4: 'run', 5: 'run', 8: 'map', 9: 'start', 12: 'up', 13: 'down', 14: 'left', 15: 'right' };

export class Input {
  constructor() {
    this.codes = new Set();
    this.just = new Set();
    this.queued = []; // presses that arrive while this frame already has one of that button
    this.dirStack = [];
    addEventListener('keydown', (e) => {
      if (e.target instanceof HTMLTextAreaElement || e.target instanceof HTMLInputElement) return;
      const k = MAP[e.code];
      if (!k) return;
      e.preventDefault();
      if (e.repeat) return;
      this.codes.add(e.code);
      if (k === 'run') this.runOn = !this.runOn; // RUN as a toggle (prefs.js)
      // two quick taps of the same button within one frame: keep the second for the next frame
      if (this.just.has(k)) this.queued.push(k); else this.just.add(k);
      if (DIRS.includes(k)) {
        this.dirStack = this.dirStack.filter((d) => d !== k);
        this.dirStack.push(k);
      }
    });
    addEventListener('keyup', (e) => {
      const k = MAP[e.code];
      if (!k) return;
      this.codes.delete(e.code);
      if (!this.down(k)) this.dirStack = this.dirStack.filter((d) => d !== k);
    });
    addEventListener('blur', () => { this.codes.clear(); this.dirStack = []; });
  }
  down(k) {
    if (k === 'run' && getPrefs().run === 'toggle') return !!this.runOn;
    for (const c of this.codes) if (MAP[c] === k) return true;
    return !!this.pad?.has(k);
  }
  // read the gamepads once a frame (main.js), before the scene updates
  poll() {
    let pads;
    try { pads = navigator.getGamepads?.() || []; } catch { return; }
    const now = new Set();
    for (const gp of pads) {
      if (!gp) continue;
      gp.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) now.add(PAD[i]); });
      const [x = 0, y = 0] = gp.axes;
      if (Math.abs(x) > 0.5 && Math.abs(x) >= Math.abs(y)) now.add(x < 0 ? 'left' : 'right');
      else if (Math.abs(y) > 0.5) now.add(y < 0 ? 'up' : 'down');
    }
    const was = this.pad || new Set();
    this.pad = now;
    for (const k of now) if (!was.has(k)) {
      if (k === 'run') this.runOn = !this.runOn;
      if (this.just.has(k)) this.queued.push(k); else this.just.add(k);
      if (DIRS.includes(k)) { this.dirStack = this.dirStack.filter((d) => d !== k); this.dirStack.push(k); }
    }
    for (const k of was) if (!now.has(k) && DIRS.includes(k) && !this.down(k)) this.dirStack = this.dirStack.filter((d) => d !== k);
  }
  pressed(k) { return this.just.has(k); }
  dirHeld() { return this.dirStack[this.dirStack.length - 1] || null; }
  endFrame() {
    this.just.clear();
    const q = this.queued;
    this.queued = [];
    if (q.length) { this.just.add(q.shift()); this.queued.push(...q); }
  }
}
