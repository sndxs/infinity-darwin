// Keyboard input with Game Boy style buttons.
import { getPrefs } from './prefs.js';
const MAP = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down',
  ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Space: 'a', KeyJ: 'a',
  KeyX: 'b', Escape: 'b', Backspace: 'b', KeyK: 'b',
  Enter: 'start', ShiftLeft: 'run', ShiftRight: 'run',
  KeyM: 'map', KeyN: 'mute', KeyC: 'code', F3: 'debug', Backquote: 'debug',
};
const DIRS = ['up', 'down', 'left', 'right'];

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
    return false;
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
