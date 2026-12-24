// The stage: a stack of scenes and the frame loop.
//
// A scene is { update(dt), draw(brush), opaque }. Only the top one is updated;
// drawing starts at the topmost opaque one. `play(scene)` returns a promise
// that settles when the scene calls `this.leave(result)`, so everything people
// say and do in the game reads as a plain story:
//
//     await say(msg('hotel.offer', { price }));
//     if (await ask(...) === 'yes') ...
export class Stage {
  constructor(brush, input) {
    this.brush = brush;
    this.input = input;
    this.scenes = [];
    this.last = 0;
    this.fault = null;
  }
  get top() { return this.scenes[this.scenes.length - 1]; }

  play(scene) {
    return new Promise((resolve) => {
      scene.stage = this;
      scene.leave = (result) => {
        const i = this.scenes.indexOf(scene);
        if (i >= 0) { this.scenes.splice(i, 1); resolve(result); }
      };
      this.scenes.push(scene);
      scene.enter?.();
    });
  }
  clear() { this.scenes.length = 0; }

  frame(now) {
    const dt = Math.max(0, Math.min(0.05, (now - this.last) / 1000));
    this.last = now;
    this.input.beginFrame();
    this.top?.update?.(dt, this.input);
    const from = Math.max(0, this.scenes.findLastIndex((s) => s.opaque));
    this.brush.begin();
    for (const scene of this.scenes.slice(from)) scene.draw(this.brush);
    this.brush.end?.(dt);
    this.afterFrame?.();
  }
  run() {
    const loop = (t) => {
      try { this.frame(t); } catch (e) { this.fault = e; console.error(e); }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }
}
