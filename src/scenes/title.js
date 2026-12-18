import { GAME_TITLE, GAME_VERSION } from '../config.js';
import { World } from '../world.js';
import { drawTiles } from '../render.js';
import { hasSave } from '../save.js';
import { hashStr } from '../rng.js';
import { ChoiceScene } from './dialog.js';
import { newGame, continueGame } from './flow.js';
import { CreateScene } from './create.js';
import { MUTED, INK } from '../ui.js';
import { FeedbackScene } from './feedback.js';
import { notifyNewPlayer } from '../research.js';
import { langInfo, nextLang } from '../i18n.js';
import { getPrefs, setPref, speak, canSpeak } from '../prefs.js';

function seedFromUrl() {
  const s = new URLSearchParams(location.search).get('seed');
  if (!s) return null;
  return /^\d+$/.test(s) ? Number(s) >>> 0 : hashStr(s);
}

export class TitleScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    this.music = 'title';
    this.demo = new World((Math.random() * 4294967296) >>> 0);
    const t = this.demo.node(0, 0).town;
    this.start = { x: t.x * 16 - 80, y: t.y * 16 - 72 };
    this.t = 0;
    // READ ALOUD from the very first screen (cycle 104), so it helps with
    // character creation too, not only after it
    this.options = [...(hasSave() ? ['CONTINUE'] : []), 'NEW WORLD', 'CLASSROOM', 'FEEDBACK', 'LANGUAGE', ...(canSpeak() ? ['READ ALOUD'] : [])];
    this.cursor = 0;
  }
  update(dt) {
    this.t += dt;
    const inp = this.game.input, n = this.options.length;
    if (inp.pressed('up')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % n;
    if (this.said !== this.cursor) { speak(this.label(this.options[this.cursor])); this.said = this.cursor; }
    if (inp.pressed('a') || inp.pressed('start')) this.choose(this.options[this.cursor]);
  }
  label(o) { return o === 'READ ALOUD' ? `READ ALOUD: ${getPrefs().speak ? 'ON' : 'OFF'}` : o === 'LANGUAGE' ? `LANGUAGE: ${langInfo().name}` : o; }
  choose(opt) {
    const g = this.game;
    const seed = opt === 'NEW WORLD!' ? this.classSeed : null;
    const begin = () => g.push(new CreateScene(g, (profile) => { newGame(g, seed ?? seedFromUrl() ?? ((Math.random() * 4294967296) >>> 0), profile, seed != null ? this.classCode : null); notifyNewPlayer(g.state); }));
    if (opt === 'CONTINUE') { if (!continueGame(g)) begin(); return; }
    if (opt === 'FEEDBACK') { g.push(new FeedbackScene(g, { where: 'Title screen' })); return; }
    if (opt === 'LANGUAGE') { nextLang(); this.said = null; return; }
    if (opt === 'READ ALOUD') { setPref('speak', !getPrefs().speak); this.said = null; speak(getPrefs().speak ? 'Read aloud is on.' : ''); return; }
    if (opt === 'CLASSROOM') {
      g.push(new CodeScene(g, (code) => { this.classCode = code; this.classSeed = hashStr(`class:${code}`); this.choose('NEW WORLD!'); }));
      return;
    }
    if (hasSave()) {
      g.push(new ChoiceScene(g, {
        x: 40, y: 92, w: 96, size: 7, lineH: 12,
        options: ['KEEP MY SAVE', 'ERASE & START'],
        drawExtra: (ui) => { ui.box(8, 64, 160, 26); ui.text('Start a new world? Your saved', 16, 70, { size: 6 }); ui.text('journey will be overwritten.', 16, 79, { size: 6 }); },
        onSelect: (i) => { if (i === 1) begin(); },
      }));
    } else begin();
  }
  draw(g) {
    const camX = Math.round(this.start.x + this.t * 22), camY = Math.round(this.start.y);
    drawTiles(g, this.demo, this.game.tileset, camX, camY, Math.floor(this.t * 1.5) % 2);
  }
  drawUI(ui) {
    ui.box(12, 14, 152, 46);
    ui.text(GAME_TITLE, 88, 22, { size: 13, align: 'center' });
    ui.text('a field guide to an endless world', 88, 42, { size: 6, align: 'center', color: MUTED });
    ui.text(GAME_VERSION, 88, 50, { size: 5, align: 'center', color: '#2a6e9a' });
    const h = this.options.length * 11 + 8;
    // as wide as the longest option (translations differ in length), centred
    const bw = Math.min(172, Math.max(80, 22 + Math.max(...this.options.map((o) => ui.measure(this.label(o), 7)))));
    const bx = Math.round(88 - bw / 2);
    ui.box(bx, 140 - h - 2, bw, h);
    this.options.forEach((o, i) => ui.text(this.label(o), bx + 14, 140 - h + 4 + i * 11, { size: 7 }));
    ui.cursor(bx + 5, 140 - h + 5 + this.cursor * 11);
  }
}

// CLASSROOM: everyone who types the same class code gets the same world, so a
// class can compare notes about the same species.
class CodeScene {
  constructor(game, onDone) {
    this.game = game; this.onDone = onDone; this.opaque = true;
    const el = document.createElement('input');
    el.maxLength = 24;
    el.placeholder = 'e.g. 7B-BIOLOGY';
    Object.assign(el.style, { position: 'fixed', background: '#fffdf4', color: INK, outline: 'none', zIndex: 10, boxSizing: 'border-box', textTransform: 'uppercase' });
    el.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); this.close(); }
      else if (e.key === 'Enter') {
        e.preventDefault();
        const code = el.value.trim().toUpperCase();
        if (code.length >= 2) { this.close(); this.onDone(code); }
      }
    });
    document.body.appendChild(el);
    this.el = el;
    this.update();
    setTimeout(() => el.focus(), 30);
  }
  close() { if (this.el) { this.el.remove(); this.el = null; this.game.pop(); } }
  update() {
    if (!this.el) return;
    const r = this.game.canvas.getBoundingClientRect(), s = r.width / 176;
    Object.assign(this.el.style, { left: `${r.left + 28 * s}px`, top: `${r.top + 66 * s}px`, width: `${120 * s}px`, height: `${14 * s}px`,
      font: `bold ${Math.round(7 * s)}px Consolas, monospace`, border: `${Math.max(2, Math.round(s))}px solid ${INK}`, padding: `0 ${Math.round(3 * s)}px` });
  }
  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    ui.text('CLASSROOM', 88, 10, { size: 10, align: 'center' });
    ['Type the class code your teacher gave you.', 'Everyone with the same code explores', 'the SAME world and the same species.'].forEach((l, i) => ui.text(l, 88, 28 + i * 9, { size: 5.5, align: 'center', color: MUTED }));
    ui.text('Enter: start   Esc: back', 88, 96, { size: 5.5, align: 'center', color: MUTED });
    ['Teachers: pick any code (e.g. your class name).', 'Students can EXPORT MY DATA at any town Library.'].forEach((l, i) => ui.text(l, 88, 116 + i * 8, { size: 4.6, align: 'center', color: MUTED }));
  }
}
