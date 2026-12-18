// Character creation: your name, pronouns and appearance.
import { characterSprite } from '../sprites.js';
import { audio } from '../audio.js';
import {
  PRONOUNS, SKINS, HAIR_COLORS, HAIR_STYLES, OUTFITS, OUTFIT_COLORS, defaultProfile, profilePal,
} from '../avatar.js';
import { INK, MUTED } from '../ui.js';
import { speak } from '../prefs.js';

const ROWS = [
  { key: 'pronoun', label: 'PRONOUNS', n: PRONOUNS.length, show: (p) => PRONOUNS[p.pronoun] },
  { key: 'skin', label: 'SKIN TONE', n: SKINS.length, show: (p) => `${p.skin + 1} / ${SKINS.length}`, swatch: (p) => SKINS[p.skin] },
  { key: 'hairStyle', label: 'HAIR', n: HAIR_STYLES.length, show: (p) => HAIR_STYLES[p.hairStyle].name },
  { key: 'hairColor', label: 'HAIR COLOUR', n: HAIR_COLORS.length, show: (p) => `${p.hairColor + 1} / ${HAIR_COLORS.length}`, swatch: (p) => HAIR_COLORS[p.hairColor] },
  { key: 'outfit', label: 'OUTFIT', n: OUTFITS.length, show: (p) => OUTFITS[p.outfit].name },
  { key: 'colors', label: 'COLOURS', n: OUTFIT_COLORS.length, show: (p) => `${p.colors + 1} / ${OUTFIT_COLORS.length}`, swatch: (p) => OUTFIT_COLORS[p.colors][0] },
  { key: 'random', label: 'SURPRISE ME' },
  { key: 'done', label: 'START!' },
];

export class CreateScene {
  constructor(game, onDone) {
    this.game = game;
    this.onDone = onDone;
    this.opaque = true;
    this.music = 'title';
    this.p = defaultProfile();
    this.p.name = '';
    this.cursor = 0;
    this.t = 0;
    this.step = 'name';
    const inp = document.createElement('input');
    inp.maxLength = 14;
    inp.placeholder = 'Your name';
    Object.assign(inp.style, { position: 'fixed', background: '#fffdf4', color: INK, outline: 'none', zIndex: 10, boxSizing: 'border-box', textAlign: 'center' });
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Enter') { e.preventDefault(); this.nameDone(); }
    });
    document.body.appendChild(inp);
    this.inp = inp;
    this.place();
    setTimeout(() => inp.focus(), 30);
  }

  place() {
    if (!this.inp) return;
    const r = this.game.canvas.getBoundingClientRect();
    const s = r.width / 176;
    Object.assign(this.inp.style, {
      left: `${r.left + 38 * s}px`, top: `${r.top + 64 * s}px`, width: `${100 * s}px`, height: `${16 * s}px`,
      font: `bold ${Math.round(8 * s)}px Consolas, "Courier New", monospace`,
      border: `${Math.max(2, Math.round(s))}px solid ${INK}`,
    });
  }

  nameDone() {
    const name = this.inp.value.trim().replace(/\s+/g, ' ');
    if (!name) { audio.sfx('no'); this.nameHint = true; return; } // never sound alone (cycle 76): the hint shows too
    this.p.name = name;
    this.inp.remove();
    this.inp = null;
    this.step = 'look';
    audio.sfx('confirm');
  }

  update(dt) {
    this.t += dt;
    if (this.step === 'name') {
      this.place();
      if (document.activeElement !== this.inp) this.inp.focus();
      return;
    }
    const inp = this.game.input, row = ROWS[this.cursor];
    // READ ALOUD (cycle 103): the row and its value (the name box is a real
    // text field, which screen readers already announce)
    const said = `${row.label}${row.show ? `: ${row.show(this.p)}` : ''}`;
    if (this.said !== said) { speak(said); this.said = said; }
    if (inp.pressed('up')) { this.cursor = (this.cursor + ROWS.length - 1) % ROWS.length; audio.sfx('blip'); }
    if (inp.pressed('down')) { this.cursor = (this.cursor + 1) % ROWS.length; audio.sfx('blip'); }
    const d = inp.pressed('left') ? -1 : inp.pressed('right') ? 1 : 0;
    if (d && row.n) { this.p[row.key] = (this.p[row.key] + d + row.n) % row.n; audio.sfx('blip'); }
    if (inp.pressed('a')) {
      if (row.key === 'random') {
        for (const r of ROWS) if (r.n) this.p[r.key] = Math.floor(Math.random() * r.n);
        audio.sfx('item');
      } else if (row.key === 'done') {
        this.game.pop();
        this.onDone(this.p);
      } else if (row.n) { this.p[row.key] = (this.p[row.key] + 1) % row.n; audio.sfx('blip'); }
    }
  }

  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    if (this.step === 'name') {
      ui.text('WELCOME, NEW RESEARCHER', 88, 30, { size: 8, align: 'center' });
      ui.text('What is your name?', 88, 48, { size: 7, align: 'center', color: MUTED });
      ui.text('Type it and press Enter', 88, 90, { size: 6, align: 'center', color: MUTED });
      // a nickname is enough: no real name needed (cycle 74, data minimisation)
      ui.text('A nickname is fine!', 88, 99, { size: 5, align: 'center', color: MUTED });
      if (this.nameHint) ui.text('Type at least one letter first.', 88, 110, { size: 5.5, align: 'center', color: '#bb4900' });
      return;
    }
    ui.text(this.p.name.toUpperCase(), 6, 5, { size: 8 });
    // preview: the character turning around
    const dirs = ['down', 'left', 'up', 'right'];
    const dir = dirs[Math.floor(this.t * 0.8) % 4];
    const pal = profilePal(this.p);
    ui.box(118, 16, 54, 66);
    ui.sprite(characterSprite(pal, dir, Math.floor(this.t * 3) % 3), 145, 76, 48);
    const o = OUTFITS[this.p.outfit];
    ui.wrap(`Style from: ${o.from}`, 54, 5).slice(0, 2).forEach((l, k) => ui.text(l, 118, 86 + k * 7, { size: 5, color: MUTED }));
    ROWS.forEach((r, i) => {
      const y = 18 + i * 14;
      if (i === this.cursor) ui.cursor(4, y + 1);
      ui.text(r.label, 12, y, { size: 6, color: r.n ? MUTED : INK });
      if (r.n) {
        if (r.swatch) ui.rect(12, y + 7, 6, 5, r.swatch(this.p));
        ui.text(`< ${r.show(this.p)} >`.slice(0, 26), r.swatch ? 21 : 12, y + 7, { size: 5 });
      }
    });
    ui.text('up/down choose   left/right change   A: ok', 6, 136, { size: 5, color: MUTED });
  }
}
