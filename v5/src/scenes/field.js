// THE FIELD: walking the world.
import { WIDTH, HEIGHT, PAPER } from '../view/brush.js';
import { tileImage, buildingImage } from '../view/ground.js';
import { person } from '../view/people.js';
import { creature } from '../view/creature.js';
import { DIRECTIONS } from '../kernel/input.js';
import { unit } from '../kernel/random.js';
import { meetWild } from '../life/species.js';
import { growFarms, tenant } from '../life/farming.js';
import { species } from '../life/species.js';
import { clock, minutes } from '../life/game-state.js';
import { msg, name } from '../text/message.js';
import { encounter } from './encounter.js';
import { enter } from './room.js';
import { menu } from './menu.js';
import { mapScreen } from './atlas.js';
import { speakTo, readSign } from '../services/people.js';
import { goalLine } from '../services/story.js';
import { hasChapter, fireflies, isOver } from '../life/story.js';

const T = 16, WALK = 0.2, RUN = 0.11, SWIM = 0.32, MEET = 0.09;
const COLS = WIDTH / T, ROWS = HEIGHT / T;

export class Field {
  constructor(game) { Object.assign(this, { game, opaque: true, t: 0, moving: null, busy: false, sinceMeeting: 0 }); }
  goalLine() { return this.busy ? null : goalLine(this.game); }
  get state() { return this.game.state; }

  update(dt, input) {
    this.t += dt;
    const { game } = this, b = game.banner;
    if (b && (b.left -= dt) <= 0) game.banner = null;
    if (this.busy) return;
    if (this.moving) {
      if ((this.moving.t += dt / this.moving.time) >= 1) { this.moving = null; this.arrive(); }
      return;
    }
    if (input.pressed('start')) return this.during(() => menu(game));
    if (input.pressed('map')) return this.during(() => mapScreen(game));
    if (input.pressed('a')) return this.interact();
    const way = input.heading();
    if (way) this.step(way, input.down('run') || input.down('b'));
  }
  // Everything that opens over the map: nothing moves until it is over.
  async during(act) { this.busy = true; try { await act(); } finally { this.busy = false; } }

  personAt(x, y) { return this.game.world.siteAt(x, y)?.people.find((p) => p.x === x && p.y === y); }
  step(way, running) {
    const s = this.state, [dx, dy] = DIRECTIONS[way], x = s.x + dx, y = s.y + dy, tile = this.game.world.tile(x, y);
    s.facing = way;
    if (tile.solid || this.personAt(x, y)) return;
    this.moving = { fromX: s.x, fromY: s.y, t: 0, time: tile.wet ? SWIM : running ? RUN : WALK };
    s.x = x; s.y = y;
  }

  arrive() {
    const { game, state: s } = this, { world } = game;
    s.steps++;
    if (s.steps % 6 === 0) s.rest = Math.max(0, s.rest - 1);
    if (s.steps % 40 === 0) game.save();
    this.farmNews(growFarms(s));
    const site = world.siteAt(s.x, s.y);
    if (site?.key !== this.where) { this.where = site?.key; if (site && site.kind !== 'crossroads') game.announce(siteName(site)); }
    const tile = world.tile(s.x, s.y);
    if (tile.id === 'door') {
      const house = site.buildings.find((h) => h.door?.x === s.x && h.door?.y === s.y);
      return this.during(async () => { await enter(game, site, house); s.y++; s.facing = 'down'; game.save(); });
    }
    this.sinceMeeting++;
    if (tile.habitat && this.sinceMeeting > 5 && game.dice.chance(MEET)) {
      this.sinceMeeting = 0;
      const sp = meetWild(s.seed, world.geography, s.x, s.y, tile.habitat, game.dice);
      this.during(() => encounter(game, sp));
    }
  }
  farmNews(news) {
    if (!news.length) return;
    this.game.announce(msg('farm.news'), news.map(({ farm, event }) => msg(`farm.${event}`, { sp: name(species(this.state.seed, farm.species).name) })));
  }
  interact() {
    const { game, state: s } = this, [dx, dy] = DIRECTIONS[s.facing], x = s.x + dx, y = s.y + dy, site = game.world.siteAt(x, y);
    const who = this.personAt(x, y);
    if (who) { who.facing = { up: 'down', down: 'up', left: 'right', right: 'left' }[s.facing]; return this.during(() => speakTo(game, site, who)); }
    if (game.world.tile(x, y).id === 'sign') return this.during(() => readSign(game, site, x, y));
    if (site && ['pasture', 'soil', 'fence'].includes(game.world.tile(x, y).id)) return this.during(() => readSign(game, site, x, y));
    return undefined;
  }

  draw(brush) {
    const { state: s, game } = this, m = this.moving, k = m ? Math.min(1, m.t) : 1;
    const px = (m ? m.fromX + (s.x - m.fromX) * k : s.x) * T, py = (m ? m.fromY + (s.y - m.fromY) * k : s.y) * T;
    const left = Math.round(px - WIDTH / 2 + T / 2), top = Math.round(py - HEIGHT / 2 + T / 2);
    const tx0 = Math.floor(left / T), ty0 = Math.floor(top / T), wave = Math.floor(this.t * 1.5) % 4;
    brush.picture((g) => {
      const near = new Set();
      for (let y = ty0; y <= ty0 + ROWS; y++) for (let x = tx0; x <= tx0 + COLS; x++) {
        g.drawImage(tileImage(game.world.tile(x, y), x, y, wave), x * T - left, y * T - top);
        const site = game.world.siteAt(x, y);
        if (site) near.add(site);
      }
      for (const site of near) this.#drawSite(g, site, left, top);
      const swimming = game.world.tile(s.x, s.y).wet, step = m ? Math.floor(k * 2) % 2 : 0;
      g.drawImage(person(s.look, s.facing, step), 0, 0, 16, swimming ? 9 : 16, Math.round(px) - left, Math.round(py) - top - (swimming ? -3 : 3), 16, swimming ? 9 : 16);
      if (clock(s).night) { g.fillStyle = 'rgba(16,24,72,0.42)'; g.fillRect(0, 0, WIDTH, HEIGHT); for (const site of near) this.#drawNight(g, site, left, top); }
    });
    this.#drawStatus(brush);
  }
  #drawSite(g, site, left, top) {
    for (const h of site.buildings) g.drawImage(buildingImage(h.kind, h.tone), h.x * T - left, h.y * T - top);
    for (const plot of site.plots) {
      const home = tenant(this.state, this.game.world, site, plot);
      if (!home) continue;
      home.all.forEach((sp, n) => {
        const count = sp.plant ? 6 : 3;
        for (let i = 0; i < count; i++) {
          const roam = sp.plant ? 0 : Math.sin(this.t * 0.5 + i * 2.1 + n) * 9;
          const x = (plot.x + 1.1 + (sp.plant ? (i % 3) * 1.8 : i * 1.6 + n * 0.5)) * T + roam, y = (plot.y + 1 + (sp.plant ? Math.floor(i / 3) * 1.4 : (i + n) % 2)) * T;
          g.drawImage(creature(sp), Math.round(x) - left, Math.round(y) - top - 4, 22, 22);
        }
      });
    }
    for (const l of site.lamps) { g.fillStyle = '#1d2b26'; g.fillRect(l.x * T - left + 7, l.y * T - top + 2, 2, 13); g.fillRect(l.x * T - left + 4, l.y * T - top, 8, 2); g.fillStyle = '#ffe9a0'; g.fillRect(l.x * T - left + 5, l.y * T - top + 2, 6, 3); }
    for (const p of site.people) if (hasChapter(this.state, site, p)) { const up = Math.floor(this.t * 2) % 2; g.fillStyle = '#1d2b26'; g.fillRect(p.x * T - left + 5, p.y * T - top - 14 - up, 6, 10); g.fillStyle = '#ffe040'; g.fillRect(p.x * T - left + 7, p.y * T - top - 13 - up, 2, 5); g.fillRect(p.x * T - left + 7, p.y * T - top - 7 - up, 2, 2); }
    for (const p of site.people) g.drawImage(person(p.look, p.facing ?? 'down'), p.x * T - left, p.y * T - top - 3);
  }
  // Lamps, and the fireflies that stay away from them.
  #drawNight(g, site, left, top) {
    const shaded = site.key === '0,0' && isOver(this.state);
    for (const l of site.lamps) {
      const x = l.x * T - left + 8, y = l.y * T - top + (shaded ? 12 : 5), r = shaded ? 14 : 52, light = g.createRadialGradient(x, y, 2, x, y, r);
      light.addColorStop(0, 'rgba(255,232,150,0.6)'); light.addColorStop(1, 'rgba(255,232,150,0)');
      g.fillStyle = light; g.beginPath(); g.ellipse(x, y, r, shaded ? 7 : r, 0, 0, 7); g.fill();
    }
    if (!site.bounds) return;
    const { x0, y0, x1, y1 } = site.bounds, dots = fireflies(this.state, site);
    for (let i = 0; i < dots; i++) {
      if (Math.sin(this.t * (0.9 + (i % 5) * 0.12) + i * 2.4) < 0.1) continue; // each has its own rhythm
      const x = (x0 + unit(i, 1) * (x1 - x0)) * T + Math.sin(this.t * 0.4 + i) * 10, y = (y0 + unit(i, 2) * (y1 - y0)) * T + Math.cos(this.t * 0.3 + i * 1.7) * 8;
      g.fillStyle = 'rgba(214,255,120,0.35)'; g.fillRect(Math.round(x) - left - 1, Math.round(y) - top - 1, 4, 4);
      g.fillStyle = '#f4ffb0'; g.fillRect(Math.round(x) - left, Math.round(y) - top, 2, 2);
    }
  }
  #drawStatus(brush) {
    const { state: s, game } = this, c = clock(s), b = game.banner;
    const time = msg('hud.time', { day: c.day, clock: name(`${String(c.hour).padStart(2, '0')}:${String(minutes(s)).padStart(2, '0')}`), money: s.money });
    const w = brush.width(time, 6) + 8;
    brush.rect(WIDTH - w, 0, w, 10, 'rgba(29,43,38,0.8)'); brush.text(time, WIDTH - w + 4, 2, { size: 6, colour: PAPER });
    brush.bar(WIDTH - 30, 12, 28, s.rest / 100, s.rest > 25 ? '#5ab05a' : '#d05050');
    const goal = brush.panel || b ? null : this.goalLine();
    if (goal) { brush.rect(0, HEIGHT - 12, WIDTH, 12, 'rgba(29,43,38,0.85)'); brush.text(goal, 5, HEIGHT - 10, { size: 7, colour: '#e8d080', fit: 230 }); }
    if (!b) return;
    const size = b.items.length > 5 ? 6 : 7, lines = [b.title, ...b.items].flatMap((x) => brush.lines(x, 150, size));
    brush.box(0, 0, 164, lines.length * (size + 3) + 9);
    lines.forEach((l, i) => brush.line(l, 7, 6 + i * (size + 3), { mark: false }));
  }
}
export const siteName = (site) => (site.kind === 'town' ? name(site.name) : msg(`site.${site.kind}`, { who: name(site.name) }));
