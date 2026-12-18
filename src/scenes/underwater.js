// SNORKELING: under the open sea lies its own world. The sea floor has sand,
// kelp forests (where reef species live), coral, rocks and old shipwrecks with
// salvage. You can stay down while your breath lasts; then you surface where
// you are. The underwater map shares the surface coordinates, so the coastline
// above is the wall of rock below.
import { timeOf, darkness, advance, timeWeight } from '../clock.js';
import { flowWeight } from '../ecd/flow.js';
import { TILE, STEP_TIME } from '../config.js';
import { T, isSolid } from '../tiles.js';
import { Mover, DIRS } from '../entities.js';
import { characterSprite } from '../sprites.js';
import { drawTiles } from '../render.js';
import { RNG, fbm, hash32, rand01 } from '../rng.js';
import { coastDistance, continentAt } from '../gen/geo.js';
import { wildSpecies, focusedSpecies } from '../species.js';
import { EncounterScene } from './encounter.js';
import { playerPal } from '../avatar.js';
import { fx as techFx } from '../gen/gadgets.js';
import { audio } from '../audio.js';
import { saveGame } from '../save.js';
import { evidence, once, logEvent } from '../ecd/model.js';
import { addMoney } from './market.js';
import { deepSea } from './guild.js';
import { branchSpecies } from '../species.js';

const WRECK = 24; // one possible wreck per 24x24 block of sea floor

export function seaTile(seed, x, y) {
  const cd = coastDistance(seed, x, y);
  if (cd >= -1) return T.REEFROCK; // under the shore: a wall of rock
  const bx = Math.floor(x / WRECK), by = Math.floor(y / WRECK);
  if (rand01(seed, bx, by, 7301) < 0.3) {
    const wx = bx * WRECK + 4 + (hash32(seed, bx, by, 7302) % 16), wy = by * WRECK + 4 + (hash32(seed, bx, by, 7303) % 16);
    if (x === wx && y === wy) return T.DOCK; // a shipwreck's deck
  }
  const n = fbm(seed + 1201, x / 9, y / 9, 3), k = fbm(seed + 1301, x / 5, y / 5, 2);
  const shallow = cd > -10; // near the coast: more coral and kelp
  if (n > 0.68) return T.REEFROCK;
  if (n > (shallow ? 0.58 : 0.63)) return T.CORAL;
  if (k > (shallow ? 0.56 : 0.6)) return T.KELP;
  return T.SEAFLOOR;
}

export class UnderwaterScene {
  constructor(game, surface) {
    this.game = game;
    this.surface = surface;
    this.opaque = true;
    this.music = 'deep|underwater';
    const p = surface.player, st = game.state;
    this.player = new Mover(p.x, p.y, p.dir);
    this.seed = surface.world.seed;
    this.cache = new Map();
    this.world = { tile: (x, y) => this.tile(x, y) };
    const F = techFx(st);
    this.maxAir = 70 + 35 * (F.swim || 0);
    this.air = this.maxAir;
    this.time = 0;
    this.fish = Array.from({ length: 6 }, (_, i) => ({ x: Math.random() * 176, y: 10 + Math.random() * 120, v: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 14), c: ['#f0a040', '#e8708a', '#f8e058', '#70c0e0'][i % 4] }));
    this.cont = continentAt(this.seed, p.x, p.y);
    // land on the nearest open patch of sea floor
    if (this.blocked(p.x, p.y)) {
      let best = null;
      for (let r = 1; r < 12 && !best; r++) for (let dy = -r; dy <= r && !best; dy++) for (let dx = -r; dx <= r; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) === r && !this.blocked(p.x + dx, p.y + dy)) { best = [p.x + dx, p.y + dy]; break; }
      }
      if (best) this.player.place(best[0], best[1]);
    }
    (st.flags ||= {}).snorkeled = true;
    if (once(st, 'snorkel:first')) {
      logEvent(st, 'First snorkel dive');
      this.tutorial = () => game.say(['You take a deep breath and dive...', 'Under the sea there is a whole new world: kelp forests, coral and old shipwrecks.',
        'Species of the REEFS live in the kelp. Watch your AIR: when it runs out, you surface.']);
    }
  }

  tile(x, y) {
    const k = `${x},${y}`;
    let t = this.cache.get(k);
    if (t === undefined) {
      t = seaTile(this.seed, x, y);
      if (t === T.DOCK && this.game.state.wrecks?.[k]) t = T.SEAFLOOR; // already salvaged
      if (this.cache.size > 20000) this.cache.clear();
      this.cache.set(k, t);
    }
    return t;
  }

  blocked(x, y) { const t = this.tile(x, y); return isSolid(t) || t === T.DOCK; }

  surfaceUp(msg) {
    const g = this.game, s = this.surface, p = this.player;
    s.player.place(p.x, p.y);
    s.player.swimming = true;
    g.state.player = { x: p.x, y: p.y, dir: p.dir, swim: true };
    g.pop();
    audio.sfx('blip');
    if (msg) g.say(msg);
    saveGame(g.state);
  }

  update(dt) {
    this.time += dt;
    // the first-dive tips, once this scene is on top (not from the constructor,
    // which runs before the scene is pushed and would bury the dialog under it)
    if (this.tutorial) { const t = this.tutorial; this.tutorial = null; t(); return; }
    for (const f of this.fish) { f.x += f.v * dt; if (f.x < -10) f.x = 186; if (f.x > 186) f.x = -10; }
    const p = this.player, inp = this.game.input;
    if (p.moving) { if (!p.advance(dt)) return; this.onStep(); if (this.game.top !== this) return; }
    if (inp.pressed('b') || inp.pressed('start')) { this.surfaceUp(); return; }
    if (inp.pressed('a')) { this.interact(); return; }
    const d = inp.dirHeld();
    if (!d) return;
    p.dir = d;
    const [dx, dy] = DIRS[d];
    if (!this.blocked(p.x + dx, p.y + dy)) p.start(dx, dy, STEP_TIME * 1.35);
  }

  onStep() {
    const p = this.player, st = this.game.state;
    this.air--;
    advance(st, 1); // time passes under water too
    if (this.air === 15) audio.sfx('blip');
    if (this.air <= 0) { this.surfaceUp('Out of breath! You kick back up to the surface.'); return; }
    // the deep: far from every shore (only the marine guild knows to look)
    const deep = deepSea(this, coastDistance(this.seed, p.x, p.y));
    if (Array.isArray(deep)) { this.game.say(deep); saveGame(st); return; }
    if (deep === 'deep' && this.tile(p.x, p.y) === T.SEAFLOOR && Math.random() < 0.1) {
      const sp = branchSpecies(this.seed, 'abyss', p.x, p.y, this.surface.world.origin, new RNG((Math.random() * 4294967296) >>> 0));
      this.game.say('Far below, a light blinks on in the dark...', () => this.game.push(new EncounterScene(this.game, sp, { x: p.x, y: p.y }, () => saveGame(st), { habitat: 'abyss' })));
      return;
    }
    if (this.tile(p.x, p.y) === T.KELP && Math.random() < 0.12) {
      const r = new RNG((Math.random() * 4294967296) >>> 0), focus = st.focus || [];
      const sp = focus.length ? focusedSpecies(this.seed, p.x, p.y, 'reef', this.surface.world.origin, r, focus) : wildSpecies(this.seed, p.x, p.y, 'reef', this.surface.world.origin, r, 0, (s) => flowWeight(st, s) * timeWeight(st, s));
      if (sp) this.game.push(new EncounterScene(this.game, sp, { x: p.x, y: p.y }, () => saveGame(st), { habitat: 'reef' }));
    }
  }

  interact() {
    const p = this.player, st = this.game.state;
    const [dx, dy] = DIRS[p.dir];
    const fx = p.x + dx, fy = p.y + dy;
    if (this.tile(fx, fy) !== T.DOCK) return;
    const k = `${fx},${fy}`;
    st.wrecks ||= {};
    st.wrecks[k] = 1;
    this.cache.delete(k);
    const r = new RNG(hash32(this.seed, fx, fy, 7304));
    const cash = 20 + r.int(0, 40);
    addMoney(st, cash);
    const item = r.pick(['swab', 'lens', 'bait']);
    st.bag[item] = (st.bag[item] || 0) + 2;
    audio.sfx('item');
    evidence(st, 'forage', true, 'shipwreck');
    logEvent(st, 'Found and reported a shipwreck');
    // cycle 47: an old wreck is heritage, like the old coins: you leave it as
    // it is and report it. What you bring up is the lost cargo of a supply
    // boat (sealed crates), and the harbour pays a finder's fee for the report.
    const tales = ['You note its position and leave the old hull as it is: the harbour museum will want to know.',
      'A brass compass lies in the sand. You sketch it and leave it there: a wreck is a site, not a shop.',
      'Its bell is green with age. You leave it for the fish and the archaeologists.'];
    this.game.say([`A SHIPWRECK! Beside it, sealed crates from a lost supply boat: 2 ${item === 'swab' ? 'DNA SWABS' : item.toUpperCase() + 'S'}. The harbour pays you ${cash} cr for reporting the wreck.`, r.pick(tales)]);
  }

  draw(g) {
    const p = this.player;
    const camX = Math.round(p.px() - 80), camY = Math.round(p.py() - 64);
    const frame = Math.floor(this.time * 1.5) % 2;
    drawTiles(g, this.world, this.game.tileset, camX, camY, frame);
    // light from above and a blue haze
    g.fillStyle = 'rgba(40, 110, 170, 0.28)';
    g.fillRect(0, 0, 176, 144);
    const dk = darkness(timeOf(this.game.state).f); // cycle 46: the sea gets dark at night too
    if (dk > 0) { g.fillStyle = `rgba(4,10,40,${(0.5 * dk).toFixed(3)})`; g.fillRect(0, 0, 176, 144); }
    for (let i = 0; i < (dk > 0.5 ? 0 : 5); i++) {
      const x = ((i * 47 + this.time * 6) % 200) - 12;
      g.fillStyle = 'rgba(220, 240, 255, 0.07)';
      g.fillRect(x, 0, 8, 144);
    }
    for (const f of this.fish) {
      g.fillStyle = f.c;
      const fx = Math.round(f.x), fy = Math.round(f.y + Math.sin(this.time * 2 + f.y) * 2);
      g.fillRect(fx, fy, 4, 2);
      g.fillRect(f.v > 0 ? fx - 2 : fx + 4, fy - 1, 2, 4);
    }
    const sx = Math.round(p.px() - camX), sy = Math.round(p.py() - camY) - 2;
    g.drawImage(characterSprite(playerPal(this.game.state), p.dir, p.frame()), sx, sy);
    // snorkel mask and bubbles
    g.fillStyle = '#f0d040';
    g.fillRect(sx + 4, sy + 3, 8, 2);
    const b = Math.floor(this.time * 3) % 6;
    g.fillStyle = '#e0f4ff';
    g.fillRect(sx + 10, sy - b * 2, 2, 2);
    g.fillRect(sx + 7, sy - 4 - ((b + 3) % 6) * 2, 1, 1);
  }

  drawUI(ui) {
    ui.box(4, 4, 70, 18);
    ui.text('AIR', 10, 9, { size: 6 });
    ui.bar(28, 10, 40, this.air / this.maxAir, this.air < 15 ? '#d04040' : '#3d9ad0');
    ui.text(`under the ${this.cont.home ? 'home sea' : `sea of ${this.cont.name}`}`, 172, 6, { size: 4.5, align: 'right', color: '#ffffff' });
    ui.text('A: look closer  B: surface', 172, 134, { size: 4.5, align: 'right', color: '#ffffff' });
  }
}
