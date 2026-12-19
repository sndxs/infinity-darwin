// Stories played out ON THE MAP: the people of the story walk up to you, the
// species peeks out beside you, whoever speaks bobs with an emotion bubble
// over their head, you turn to face them, and the weather joins in (fog, a
// storm, nightfall). The overworld stays visible underneath.
//
// new StageScene(game, { ow, title, chapter, mood, cast, script, onDone })
//   ow:     the OverworldScene (for the camera and the player)
//   cast:   [{ id, kind: 'person'|'species'|'crowd', pal, spId, name }]
//   script: steps { who, text, emote?, act?: 'enter'|'storm'|'fog'|'night'|'exit', effect?() }
//           or { choice: { q, options: [{ text, good?, obs?, then: steps, reward?(st) }] } }
import { getPrefs, speak, hush } from '../prefs.js';
import { characterSprite, specimenSprite } from '../sprites.js';
import { speciesById } from '../species.js';
import { randomPal } from '../gen/towns.js';
import { evidence } from '../ecd/model.js';
import { RNG } from '../rng.js';
import { audio } from '../audio.js';
import { INK, MUTED } from '../ui.js';
import { T } from '../i18n.js';

// where each actor stands, in pixels from the player's sprite (16x16)
const SPOT = { mentor: [28, -4], rival: [-22, -20], lost: [28, 14], mayor: [30, 12], messenger: [28, -4], npc: [28, -4], species: [-26, 12], crowd: [0, -26] };
const SHADE = { light: null, warm: 'rgba(255,170,80,0.10)', tense: 'rgba(30,50,100,0.16)', dark: 'rgba(15,5,35,0.32)', bright: 'rgba(255,230,120,0.10)' };

export class StageScene {
  constructor(game, o) {
    this.game = game;
    this.opaque = false; // the map stays on screen
    Object.assign(this, { ow: null, title: '', chapter: '', mood: 'light', cast: [], script: [], onDone: null }, o);
    this.t = 0;
    this.i = -1;
    this.chars = 0;
    this.on = new Set();
    this.enter = {};
    this.leaving = 0;
    this.emote = null;
    this.flash = 0;
    this.weather = null; // 'storm' | 'fog' | 'night'
    const r = new RNG(this.title.length * 97 + this.chapter.length);
    this.crowdPals = [0, 1, 2].map(() => randomPal(r));
    this.drops = Array.from({ length: 40 }, () => ({ x: r.int(0, 176), y: r.int(0, 144) }));
    this.sprites = {};
    for (const c of this.cast) {
      if (c.kind === 'species') { const sp = speciesById(game.state.seed, c.spId); this.sprites[c.id] = () => specimenSprite(sp); }
      else if (c.kind === 'person' && c.id !== 'player') this.sprites[c.id] = (step, dir) => characterSprite(c.pal, dir, step);
    }
    this.next();
  }
  get step() { return this.script[this.i]; }
  nameOf(id) { return this.cast.find((c) => c.id === id)?.name || ''; }

  next() {
    this.i++;
    this.chars = 0;
    const s = this.step;
    if (!s) { this.leaving = this.t; return; }
    if (s.choice) {
      const opts = s.choice.options.slice();
      for (let k = opts.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [opts[k], opts[j]] = [opts[j], opts[k]]; }
      this.choice = { ...s.choice, options: opts, cursor: 0 };
      this.emote = { who: 'player', e: '?' };
      return;
    }
    this.choice = null;
    if (s.who && s.who !== 'narrator' && s.who !== 'player' && !this.on.has(s.who)) { this.on.add(s.who); this.enter[s.who] = this.t; }
    this.emote = s.emote ? { who: s.who === 'narrator' ? 'player' : s.who, e: s.emote } : null;
    if (s.act === 'storm' || s.act === 'fog' || s.act === 'night') this.weather = s.act;
    if (s.act === 'storm') this.flash = 1;
    // you turn to face whoever talks
    const p = this.ow?.player, spot = SPOT[s.who];
    if (p && spot) p.dir = Math.abs(spot[0]) >= Math.abs(spot[1]) ? (spot[0] > 0 ? 'right' : 'left') : (spot[1] > 0 ? 'down' : 'up');
    if (s.emote === '!') audio.sfx('item');
    s.effect?.();
  }

  update(dt) {
    this.t += dt;
    const inp = this.game.input;
    if (this.flash > 0) this.flash = Math.max(0, this.flash - dt * 1.5);
    if (this.weather === 'storm' && Math.random() < dt * 0.25) this.flash = 1;
    for (const d of this.drops) { d.y += dt * 160; d.x -= dt * 40; if (d.y > 144) { d.y -= 150; d.x = Math.random() * 196; } }
    if (this.leaving) {
      if (this.t - this.leaving > 0.7) { hush(); this.game.pop(); this.onDone?.(); }
      return;
    }
    // READ ALOUD (cycle 100): each line with who says it, choices option by option
    if (this.choice) {
      const c = this.choice;
      if (this.saidC !== c || this.saidK !== c.cursor) { speak(`${this.saidC !== c ? `${c.q} ` : ''}${c.options[c.cursor].text}`); this.saidC = c; this.saidK = c.cursor; }
    } else if (this.step?.text && this.saidI !== this.i) {
      this.saidI = this.i;
      const w = this.step.who, name = w && w !== 'narrator' ? (w === 'player' ? 'You' : this.nameOf(w) || w) : '';
      speak(`${name ? `${name}: ` : ''}${T(this.step.text)}`);
    }
    if (this.choice) {
      const n = this.choice.options.length;
      if (inp.pressed('up')) this.choice.cursor = (this.choice.cursor + n - 1) % n;
      if (inp.pressed('down')) this.choice.cursor = (this.choice.cursor + 1) % n;
      if (inp.pressed('a')) {
        const o = this.choice.options[this.choice.cursor], st = this.game.state;
        if (o.obs) evidence(st, o.obs, !!o.good, this.choice.q);
        o.reward?.(st);
        audio.sfx(o.good ? 'item' : 'no');
        this.script.splice(this.i + 1, 0, ...(o.then || []));
        this.choice = null;
        this.next();
      }
      return;
    }
    const len = this.step?.text ? T(this.step.text).length : 0;
    this.chars += dt * 55;
    if (inp.pressed('a')) { if (this.chars < len) this.chars = len; else this.next(); }
  }

  // screen position (bottom-centre) of an actor, walking in from the side and out at the end
  playerPos() {
    const cam = this.ow?.cam, p = this.ow?.player;
    return p && cam ? [p.px() - cam.x + 8, p.py() - cam.y + 14] : [88, 76];
  }
  posOf(id) {
    const [px, py] = this.playerPos();
    const [dx, dy] = SPOT[id] || [28, 0];
    let x = px + dx, y = py + dy;
    const off = dx >= 0 ? 200 : -24;
    const t0 = this.enter[id];
    if (t0 != null) { const k = Math.min(1, (this.t - t0) / 0.7); x = off + (x - off) * (1 - (1 - k) * (1 - k)); }
    if (this.leaving) { const k = Math.min(1, (this.t - this.leaving) / 0.7); x = x + (off - x) * k * k; }
    return [x, y];
  }
  walking(id) { const t0 = this.enter[id]; return (t0 != null && this.t - t0 < 0.7) || !!this.leaving; }

  drawUI(ui) {
    const c = ui.ctx, s = ui.scale;
    // mood and weather over the map
    if (SHADE[this.mood]) ui.rect(0, 0, 176, 144, SHADE[this.mood]);
    if (this.weather === 'night') ui.rect(0, 0, 176, 144, 'rgba(10,20,60,0.35)');
    if (this.weather === 'fog') for (let k = 0; k < 5; k++) { c.fillStyle = 'rgba(235,240,240,0.22)'; c.beginPath(); c.ellipse(((k * 47 + this.t * 8) % 230 - 30) * s, (30 + k * 22) * s, 60 * s, 14 * s, 0, 0, Math.PI * 2); c.fill(); }
    if (this.weather === 'storm') { ui.rect(0, 0, 176, 144, 'rgba(20,30,50,0.25)'); c.fillStyle = 'rgba(200,220,255,0.6)'; for (const d of this.drops) c.fillRect(d.x * s, d.y * s, 1 * s, 4 * s); }
    // calm visuals: the lightning only darkens the sky a little, no white flash
    if (this.flash > 0) ui.rect(0, 0, 176, 144, getPrefs().calm ? `rgba(20,30,50,${this.flash * 0.15})` : `rgba(255,255,255,${this.flash * 0.6})`);
    // actors
    const speaker = this.step?.who;
    const talking = (id) => speaker === id && !this.choice && this.chars < (this.step?.text?.length || 0);
    for (const a of this.cast) {
      if (!this.on.has(a.id)) continue;
      const [x, y] = this.posOf(a.id);
      const bob = talking(a.id) ? Math.round(Math.abs(Math.sin(this.t * 10))) : 0;
      const step = this.walking(a.id) ? Math.floor(this.t * 8) % 2 : 0;
      const face = (SPOT[a.id]?.[0] ?? 1) >= 0 ? 'left' : 'right';
      if (a.kind === 'crowd') {
        this.crowdPals.forEach((pal, k) => ui.sprite(characterSprite(pal, 'down', step || (Math.floor(this.t * 3 + k) % 2)), x - 16 + k * 16, y - (talking(a.id) ? bob : 0), 16));
        continue;
      }
      if (a.kind === 'species') {
        // it peeks out of the cover beside you
        const k = Math.min(1, (this.t - (this.enter[a.id] ?? 0)) / 0.5);
        ui.sprite(this.sprites[a.id](), x, y - bob, 18 + 6 * k, true);
        continue;
      }
      ui.sprite(this.sprites[a.id](step, this.leaving ? (face === 'left' ? 'right' : 'left') : face), x, y - bob, 16);
    }
    // emotion bubble over the speaker
    if (this.emote && !this.leaving) {
      const [px, py] = this.emote.who === 'player' ? this.playerPos() : this.posOf(this.emote.who);
      const top = py - (this.emote.who === 'species' ? 26 : 22) - Math.round(Math.abs(Math.sin(this.t * 4)));
      ui.rect(px - 5, top, 11, 10, '#fffdf4'); ui.rect(px - 1, top + 10, 3, 2, '#fffdf4');
      ui.rect(px - 5, top, 11, 1, INK); ui.rect(px - 5, top + 9, 11, 1, INK); ui.rect(px - 5, top, 1, 10, INK); ui.rect(px + 5, top, 1, 10, INK);
      ui.text(this.emote.e, px, top + 1, { size: 6, align: 'center', color: this.emote.e === '♥' ? '#c03848' : INK });
    }
    // the story's name, small, for a moment
    if (this.t < 3 && this.i <= 1) {
      const label = `${this.title} · ${this.chapter}`;
      const w = Math.min(170, ui.measure(label, 5) + 10);
      ui.rect(174 - w, 85, w, 10, 'rgba(29,43,38,0.85)');
      ui.text(label, 174 - w / 2, 87, { size: 5, align: 'center', color: '#f8f4e8' });
    }
    // dialogue or choice
    if (this.leaving) return;
    ui.box(0, 96, 176, 48);
    if (this.choice) {
      ui.text(this.choice.q, 8, 100, { size: 6 });
      this.choice.options.forEach((o, k) => {
        const y = 110 + k * 11;
        if (k === this.choice.cursor) ui.rect(12, y - 1, 158, 10, '#f3e3a8');
        const size = Math.max(4, Math.min(5.5, (5.5 * 150) / Math.max(1, ui.measure(o.text, 5.5))));
        ui.text(o.text, 16, y + (5.5 - size) / 2, { size });
      });
      ui.cursor(6, 111 + this.choice.cursor * 11);
      return;
    }
    const st = this.step;
    if (!st) return;
    if (st.who && st.who !== 'narrator') {
      const name = st.who === 'player' ? (this.cast.find((x) => x.id === 'player')?.name || 'You') : this.nameOf(st.who);
      const w = ui.measure(name, 5) + 8;
      ui.rect(4, 89, w, 9, '#fffdf4'); ui.rect(4, 89, w, 1, INK); ui.rect(4, 89, 1, 9, INK); ui.rect(4 + w - 1, 89, 1, 9, INK);
      ui.text(name, 8, 90, { size: 5, color: INK });
    }
    // translated BEFORE it types out: a half-typed English sentence has no
    // dictionary entry, so it used to type in English and flip at the end
    // (player report, cycle 118). The whole text is wrapped once, so words
    // do not jump from line to line while they appear.
    const full = T(st.text);
    let rem = Math.floor(this.chars);
    ui.wrap(full, 160, 6).slice(0, 4).forEach((l, k) => { const vis = l.slice(0, Math.max(0, rem)); rem -= l.length; if (vis) ui.text(vis, 8, 102 + k * 9, { size: 6, color: st.who === 'narrator' ? MUTED : INK, raw: true }); });
    if (this.chars >= full.length && Math.floor(this.t * 2) % 2) ui.text('▼', 166, 134, { size: 5 });
  }
}
