// Game loop and scene stack.
import { SCREEN_W, SCREEN_H } from './config.js';
import { Input } from './input.js';
import { UI } from './ui.js';
import { buildTileset } from './tiles.js';
import { DialogScene } from './scenes/dialog.js';
import { TitleScene } from './scenes/title.js';
import { audio } from './audio.js';

class Game {
  constructor() {
    this.canvas = document.getElementById('screen');
    this.ctx = this.canvas.getContext('2d');
    this.low = document.createElement('canvas');
    this.low.width = SCREEN_W;
    this.low.height = SCREEN_H;
    this.lctx = this.low.getContext('2d');
    this.input = new Input();
    this.ui = new UI(this.ctx);
    this.tileset = buildTileset();
    this.scenes = [];
    this.state = null;
    this.world = null;
    this.debug = false;
    this.resize();
    addEventListener('resize', () => this.resize());
    this.push(new TitleScene(this));
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  resize() {
    const s = Math.max(1, Math.floor(Math.min(innerWidth / SCREEN_W, innerHeight / SCREEN_H)));
    this.scale = s;
    this.canvas.width = SCREEN_W * s;
    this.canvas.height = SCREEN_H * s;
    this.ui.scale = s;
  }

  push(s) { this.scenes.push(s); }
  pop() { return this.scenes.pop(); }
  get top() { return this.scenes[this.scenes.length - 1]; }
  say(pages, cb, speaker) { this.push(new DialogScene(this, pages, cb, speaker)); }

  // Fade to black, run `cb` (e.g. swap scenes) while dark, hold a moment so the
  // eyes can adjust, then fade back in. Input is ignored during the fade.
  fade(cb, hold = 0.25) {
    if (this.fading) return;
    this.fading = { phase: 'out', t: 0, cb, hold };
  }

  updateFade(dt) {
    const f = this.fading;
    f.t += dt;
    if (f.phase === 'out' && f.t >= 0.28) { f.phase = 'hold'; f.t = 0; f.cb?.(); }
    else if (f.phase === 'hold' && f.t >= f.hold) { f.phase = 'in'; f.t = 0; }
    else if (f.phase === 'in' && f.t >= 0.35) this.fading = null;
  }

  fadeAlpha() {
    const f = this.fading;
    if (!f) return 0;
    if (f.phase === 'out') return Math.min(1, f.t / 0.28);
    if (f.phase === 'hold') return 1;
    return Math.max(0, 1 - f.t / 0.35);
  }

  frame(t) {
    const dt = Math.min(0.05, (t - this.last) / 1000);
    this.last = t;
    try {
      this.input.poll?.(); // gamepads (input.js)
      if (this.input.pressed('mute')) this.toast = { text: audio.toggleMute() ? 'SOUND OFF' : 'SOUND ON', t: 1.2 };
      if (this.state && this.scenes.length) {
        this.state.playTime = (this.state.playTime || 0) + dt; // time played, for Darwin's visits
        this.sessionPlay = (this.sessionPlay || 0) + dt; // this sitting only (breaks.js)
      }
      if (this.fading) this.updateFade(dt);
      else this.top?.update(dt);
      this.input.endFrame();
      // each scene may ask for a song; the top-most one that does wins
      for (let i = this.scenes.length - 1; i >= 0; i--) {
        const m = this.scenes[i].music;
        if (m) { audio.play(typeof m === 'function' ? m.call(this.scenes[i]) : m); break; }
      }
      if (this.toast && (this.toast.t -= dt) <= 0) this.toast = null;
      this.render();
    } catch (e) {
      console.error(e);
      this.input.endFrame();
    }
    requestAnimationFrame((t2) => this.frame(t2));
  }

  render() {
    let start = 0;
    for (let i = this.scenes.length - 1; i >= 0; i--) if (this.scenes[i].opaque) { start = i; break; }
    const visible = this.scenes.slice(start);
    const g = this.lctx;
    g.imageSmoothingEnabled = false;
    g.fillStyle = '#000';
    g.fillRect(0, 0, SCREEN_W, SCREEN_H);
    for (const s of visible) s.draw?.(g);
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.drawImage(this.low, 0, 0, this.canvas.width, this.canvas.height);
    for (const s of visible) s.drawUI?.(this.ui);
    const a = this.fadeAlpha();
    if (a > 0) {
      // stepped fade, like old handhelds
      this.ctx.fillStyle = `rgba(0,0,0,${Math.round(a * 4) / 4})`;
      this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    if (this.toast) { this.ui.box(118, 0, 58, 14); this.ui.text(this.toast.text, 147, 4, { size: 6, align: 'center' }); }
  }
}

window.game = new Game();
