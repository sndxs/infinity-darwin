// THE HANDHELD: how fingers play. It adds nothing to the game itself.
//
//   lying down   the same screen, with the controls at its sides; lists and
//                dialogue can also be tapped
//   standing     the screen on top; below it, either the controls or a PANEL
//                with large text, whenever there is something to read or choose
//
// A scene can offer a `sheet()` to be read in the panel:
//   { title, knobs: [{ label, value, turn }], body: [], actions: [{ label, press }] }
import { WIDTH, HEIGHT, KEYWORD } from '../view/brush.js';
import { Say, Choose } from './talk.js';
import { msg, name } from '../text/message.js';

export const SCREENS = ['auto', 'phone', 'laptop'];
const WAYS = ['up', 'down', 'left', 'right'], ARROWS = ['▲', '▼', '◀', '▶'];
const make = (tag, props = {}, ...children) => { const e = Object.assign(document.createElement(tag), props); e.append(...children); return e; };
const byId = (id) => document.getElementById(id);

export class Handheld {
  constructor(game, input) {
    Object.assign(this, { game, input, shown: null, since: 0, panel: byId('panel'), cross: byId('cross'), buttons: byId('buttons'), goal: byId('goal') });
    this.coarse = matchMedia('(pointer: coarse)');
    this.#cross(); this.#buttons(); this.#screen();
    this.coarse.addEventListener('change', () => this.fit());
    addEventListener('resize', () => this.fit());
    this.fit();
  }
  // Decide the shape, and give the screen all the room that is left.
  fit() {
    const { game: { brush, settings } } = this, mode = settings.screen ?? 'auto';
    const touch = mode === 'phone' || (mode === 'auto' && this.coarse.matches), standing = innerHeight > innerWidth;
    brush.touch = touch; brush.panel = touch && standing;
    document.body.classList.toggle('touch', touch);
    // Room for the controls, and for the notch and the home bar.
    const edge = getComputedStyle(byId('console')), sum = (a, b) => (parseFloat(edge[a]) || 0) + (parseFloat(edge[b]) || 0);
    const width = innerWidth - sum('paddingLeft', 'paddingRight'), height = innerHeight - sum('paddingTop', 'paddingBottom');
    brush.room = !touch ? null : standing ? { width, height: height * 0.45 } : { width: width - 280, height };
    brush.resize();
    this.shown = null;
  }

  // Called once per frame.
  update() {
    const { game } = this, { brush, stage } = game, top = stage.top;
    if (!top) return;
    const sheet = brush.panel ? this.#sheetOf(top) : null, text = sheet && this.#key(sheet), goal = brush.panel && !sheet ? top.goalLine?.() : null;
    this.goal.hidden = !goal;
    if (goal) { const words = brush.words(goal); if (this.goal.textContent !== words) this.goal.textContent = words; }
    if (this.shown?.top === top && this.shown.text === text && this.shown.language === brush.language) return;
    if (this.shown?.top !== top) { this.since = performance.now(); this.panel.scrollTop = 0; }
    this.shown = { top, text, language: brush.language };
    this.panel.hidden = !sheet; this.cross.hidden = this.buttons.hidden = !brush.touch || !!sheet;
    for (const b of this.buttons.children) if (b.words) b.textContent = brush.words(b.words);
    if (sheet) this.#write(sheet); else this.panel.replaceChildren();
  }
  #sheetOf(top) {
    if (top instanceof Say) return { speaker: top.speaker, text: top.message, actions: [{ label: msg('ui.next'), act: () => top.leave(), main: true }] };
    if (top instanceof Choose) return { title: top.title, body: [...top.body, ...top.aside], choices: top.options.map((o) => ({ label: o.label, act: () => top.leave(o.value) })), actions: top.cancel && !top.options.some((o) => o.value === null) ? [{ label: msg('ui.back'), act: () => top.leave(null) }] : [] };
    return top.sheet?.() ?? null;
  }
  #key(sheet) { const { brush } = this.game, w = (m) => (m ? brush.words(m) : ''); return [w(sheet.title), w(sheet.text), ...(sheet.body ?? []).map(w), ...(sheet.choices ?? sheet.grid ?? []).map((c) => w(c.label)), ...(sheet.knobs ?? []).map((k) => w(k.value))].join('\n'); }

  #words(message) { return this.game.brush.words(message).split(KEYWORD).map((part, i) => (i % 2 ? make('b', { textContent: part }) : part)); }
  #button({ label, act, press, main }, kind = '') {
    const b = make('button', { type: 'button', className: main ? 'main' : kind }, ...this.#words(label));
    // A finger still tapping the last page must not answer the next one.
    b.addEventListener('click', () => { if (performance.now() - this.since > 250) act ? act() : this.input.press(press); });
    return b;
  }
  #write({ title, speaker, text, body = [], knobs = [], choices = [], grid = [], actions = [] }) {
    const end = make('div', { className: 'end' });
    end.style.cssText = 'display:grid;gap:10px';
    end.append(...actions.map((a) => this.#button(a, 'quiet')));
    this.panel.replaceChildren(
      ...(title ?? speaker ? [make('h2', {}, ...this.#words(title ?? speaker))] : []),
      ...(text ? [make('p', {}, ...this.#words(text))] : []),
      ...knobs.map((k) => make('div', { className: 'knob' }, make('p', {}, ...this.#words(k.label)), this.#button({ label: name('◀'), act: () => k.turn(-1) }), make('span', {}, ...this.#words(k.value)), this.#button({ label: name('▶'), act: () => k.turn(1) }))),
      ...(grid.length ? [make('div', { className: 'grid' }, ...grid.map((c) => this.#button(c, c.faded ? 'faded' : '')))] : []),
      ...body.map((m) => make('p', { className: 'quiet' }, ...this.#words(m))),
      ...choices.map((c) => this.#button(c)), end,
    );
  }

  // The cross follows the finger, so you can turn without lifting it.
  #cross() {
    const arms = [...this.cross.children], stop = () => { this.input.release('cross'); this.way = null; arms.forEach((a) => a.classList.remove('on')); };
    arms.forEach((a, i) => { a.textContent = ARROWS[i]; });
    const point = (e) => {
      const r = this.cross.getBoundingClientRect(), x = e.clientX - r.left - r.width / 2, y = e.clientY - r.top - r.height / 2;
      if (Math.hypot(x, y) < 12) return;
      const way = Math.abs(x) > Math.abs(y) ? (x < 0 ? 'left' : 'right') : (y < 0 ? 'up' : 'down');
      if (way === this.way) return;
      this.way = way; this.input.hold('cross', way);
      arms.forEach((a, i) => a.classList.toggle('on', WAYS[i] === way));
    };
    this.cross.addEventListener('pointerdown', (e) => { e.preventDefault(); this.cross.setPointerCapture(e.pointerId); point(e); });
    this.cross.addEventListener('pointermove', (e) => { if (e.buttons) point(e); });
    for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) this.cross.addEventListener(end, stop);
  }
  #buttons() {
    for (const [button, words] of [['start', msg('pad.menu')], ['map', msg('menu.map')], ['b', name('B')], ['a', name('A')]]) {
      const b = make('button', { type: 'button', words }), up = () => { this.input.release(button); b.classList.remove('on'); };
      b.dataset.button = button;
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); b.classList.add('on'); this.input.hold(button, button); });
      for (const end of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(end, up);
      this.buttons.append(b);
    }
  }
  // Tap or drag on the screen itself; a mouse can do it too.
  #screen() {
    const { canvas } = this.game.brush;
    let last = null, moved = 0;
    const at = (e) => { const r = canvas.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * WIDTH, y: ((e.clientY - r.top) / r.height) * HEIGHT }; };
    canvas.addEventListener('pointerdown', (e) => { last = at(e); moved = 0; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => { if (!last) return; const p = at(e); moved += Math.hypot(p.x - last.x, p.y - last.y); if (moved > 4) this.game.stage.top?.drag?.(p.x - last.x, p.y - last.y); last = p; });
    canvas.addEventListener('pointerup', (e) => { if (last && moved <= 4) { const p = at(e); this.game.stage.top?.tap?.(p.x, p.y); } last = null; });
    canvas.addEventListener('pointercancel', () => { last = null; });
  }
}
