// Buttons, from the keyboard or a gamepad.
const KEYS = {
  ArrowUp: 'up', KeyW: 'up', ArrowDown: 'down', KeyS: 'down', ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right',
  KeyZ: 'a', Space: 'a', KeyJ: 'a', KeyX: 'b', Escape: 'b', Backspace: 'b', KeyK: 'b', KeyQ: 'b',
  Enter: 'start', KeyE: 'start', KeyM: 'map', KeyL: 'language', ShiftLeft: 'run', ShiftRight: 'run',
};
const PAD = ['a', 'b', 'b', 'a', 'run', 'run', null, null, 'map', 'start', null, null, 'up', 'down', 'left', 'right'];
export const DIRECTIONS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

export class Input {
  constructor(target) {
    this.held = new Map();   // key code -> button
    this.queue = [];         // presses not yet seen, one per frame
    this.now = null;
    this.pad = new Set();
    target.addEventListener('keydown', (e) => {
      const button = KEYS[e.code];
      if (!button || e.ctrlKey || e.metaKey || e.altKey) return;
      e.preventDefault();
      if (e.repeat) return;
      this.held.delete(e.code);
      this.held.set(e.code, button);
      this.press(button);
    });
    target.addEventListener('keyup', (e) => this.held.delete(e.code));
    target.addEventListener('blur', () => this.held.clear());
  }
  press(button) { if (this.queue.length < 4) this.queue.push(button); }
  // For controls on the screen: a finger goes down, a finger goes up.
  hold(id, button) { this.held.delete(id); this.held.set(id, button); this.press(button); }
  release(id) { this.held.delete(id); }
  beginFrame() {
    const pads = globalThis.navigator?.getGamepads?.() ?? [];
    const down = new Set();
    for (const pad of pads) {
      if (!pad) continue;
      pad.buttons.forEach((b, i) => { if (b.pressed && PAD[i]) down.add(PAD[i]); });
      const [x = 0, y = 0] = pad.axes;
      if (Math.max(Math.abs(x), Math.abs(y)) > 0.5) down.add(Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down'));
    }
    for (const b of down) if (!this.pad.has(b)) this.press(b);
    this.pad = down;
    this.now = this.queue.shift() ?? null;
  }
  pressed(button) { return this.now === button; }
  down(button) { return this.pad.has(button) || [...this.held.values()].includes(button); }
  // A direction held, or tapped so briefly that no frame saw it held.
  heading() { return [this.now, ...this.held.values(), ...this.pad].filter((b) => b in DIRECTIONS).pop() ?? null; }
}
