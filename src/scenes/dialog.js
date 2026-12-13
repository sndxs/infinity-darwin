// Text box and generic choice list. Both are overlay scenes (drawn over the scene below).

export class DialogScene {
  constructor(game, pages, onDone) {
    this.game = game;
    this.opaque = false;
    this.onDone = onDone;
    this.pages = [];
    for (const p of [].concat(pages)) {
      const lines = game.ui.wrap(p, 158);
      for (let i = 0; i < lines.length; i += 3) this.pages.push(lines.slice(i, i + 3));
    }
    this.i = 0;
    this.chars = 0;
    this.t = 0;
  }
  update(dt) {
    this.t += dt;
    const inp = this.game.input;
    const total = this.pages[this.i].join('').length;
    if (this.chars < total) {
      this.chars += dt * 60;
      if (inp.pressed('a') || inp.pressed('b')) this.chars = total;
    } else if (inp.pressed('a') || inp.pressed('b')) {
      this.i++;
      this.chars = 0;
      if (this.i >= this.pages.length) { this.game.pop(); this.onDone?.(); }
    }
  }
  drawUI(ui) {
    const page = this.pages[Math.min(this.i, this.pages.length - 1)];
    ui.box(0, 96, 176, 48);
    let rem = Math.floor(this.chars);
    page.forEach((line, k) => {
      ui.text(line.slice(0, Math.max(0, rem)), 8, 101 + k * 12);
      rem -= line.length;
    });
    if (this.chars >= page.join('').length && Math.floor(this.t * 3) % 2 === 0) {
      ui.rect(162, 134, 5, 1, '#1d2b26'); ui.rect(163, 135, 3, 1, '#1d2b26'); ui.rect(164, 136, 1, 1, '#1d2b26');
    }
  }
}

export class ChoiceScene {
  constructor(game, opts) {
    this.game = game;
    this.opaque = false;
    Object.assign(this, { x: 0, y: 0, w: 80, lineH: 14, size: 8, cancelable: true, cursor: 0 }, opts);
    this.h = this.options.length * this.lineH + 10;
  }
  update() {
    const inp = this.game.input, n = this.options.length;
    if (inp.pressed('up')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.pressed('a')) { this.game.pop(); this.onSelect?.(this.cursor); }
    else if (inp.pressed('b') && this.cancelable) { this.game.pop(); this.onCancel?.(); }
  }
  drawUI(ui) {
    ui.box(this.x, this.y, this.w, this.h);
    this.options.forEach((o, i) => ui.text(o, this.x + 12, this.y + 6 + i * this.lineH, { size: this.size }));
    ui.cursor(this.x + 5, this.y + 7 + this.cursor * this.lineH);
    this.drawExtra?.(ui, this.cursor);
  }
}
