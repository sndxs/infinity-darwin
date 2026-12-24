// THE FIELD: walking the world.
import { WIDTH, HEIGHT, PAPER, GOLD, INK } from '../view/brush.js';
import { groundPiece, glint, PIECE } from '../view/terrain.js';
import { buildingImage, litWindows, sizeOf } from '../view/buildings.js';
import { prop, brushy, fence, lamp, crate, shadow, hides, STANDS, BRUSHY } from '../view/props.js';
import { lightOf, isDim, shine, weatherOf, drawWeather, drawCloudShadows, drawButterflies } from '../view/air.js';
import { person } from '../view/people.js';
import { creatureTiny } from '../view/creature.js';
import { DIRECTIONS } from '../kernel/input.js';
import { unit } from '../kernel/random.js';
import { meetWild } from '../life/species.js';
import { growFarms, tenant } from '../life/farming.js';
import { species } from '../life/species.js';
import { clock, minutes, hourOf } from '../life/game-state.js';
import { gain } from '../life/bag.js';
import { CHUNK } from '../world/world.js';
import { msg, name } from '../text/message.js';
import { encounter } from './encounter.js';
import { enter } from './room.js';
import { menu } from './menu.js';
import { mapScreen } from './atlas.js';
import { speakTo, readSign } from '../services/people.js';
import { goalLine } from '../services/story.js';
import { friendOf, FINDS_EVERY } from '../life/friend.js';
import { owns } from '../life/workshop.js';
import { tuneOf } from '../life/culture.js';
import { greet } from '../services/friend.js';
import { wagon } from '../view/vehicles.js';
import { dive } from './dive.js';
import { hasChapter, fireflies, isOver, goalPlace } from '../life/story.js';

const T = 16, WALK = 0.2, RUN = 0.11, SWIM = 0.32, FINS = 0.18, MEET = 0.09;
const SUN = ['...y...', '.y.y.y.', '..yyy..', 'yyYYYyy', '..yyy..', '.y.y.y.', '...y...'], MOON = ['..www..', '.ww....', 'ww.....', 'ww.....', 'ww.....', '.ww..w.', '..www..'], HEART = ['.r.r.', 'rRrrr', 'rrrrr', '.rrr.', '..r..'];
const TINTS = { y: '#ffc040', Y: '#fff0a0', w: '#e0e8ff', r: '#f05a64', R: '#ffc0c4' };

export class Field {
  constructor(game) { Object.assign(this, { game, opaque: true, t: 0, moving: null, busy: false, sinceMeeting: 0, stride: 0 }); }
  goalLine() { return this.busy ? null : goalLine(this.game); }
  get state() { return this.game.state; }

  update(dt, input) {
    this.t += dt; this.music();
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
  // Where the companion waits, unless you have been carried far away.
  get behind() { const { state: s, trail: t } = this; return t && Math.abs(t.x - s.x) + Math.abs(t.y - s.y) < 2 ? t : null; }
  // Each town hums the tune its people teach their children.
  music() {
    if (this.busy) return;
    const { state: s, game } = this, site = game.world.siteAt(s.x, s.y), { night } = clock(s);
    game.sound.music(night ? 'night' : 'field', site?.kind === 'town' ? tuneOf(s.seed, site).map((n) => n + 4) : null);
  }
  // Everything that opens over the map: nothing moves until it is over.
  async during(act) { this.busy = true; try { await act(); } finally { this.busy = false; } }

  personAt(x, y) { return this.game.world.siteAt(x, y)?.people.find((p) => p.x === x && p.y === y); }
  step(way, running) {
    const s = this.state, [dx, dy] = DIRECTIONS[way], x = s.x + dx, y = s.y + dy, tile = this.game.world.tile(x, y);
    s.facing = way;
    if (tile.solid || this.personAt(x, y)) return;
    const last = this.behind ?? s; // a companion steps where you have just been
    this.trail = { fromX: last.x, fromY: last.y, x: s.x, y: s.y };
    this.moving = { fromX: s.x, fromY: s.y, t: 0, time: tile.wet ? (owns(s, 'fins') ? FINS : SWIM) : running ? RUN : WALK };
    s.x = x; s.y = y; this.stride++;
  }

  arrive() {
    const { game, state: s } = this, { world } = game;
    s.steps++;
    if (s.steps % 6 === 0) s.rest = Math.max(0, s.rest - 1);
    if (s.steps % 40 === 0) game.save();
    this.farmNews(growFarms(s));
    const friend = friendOf(s);
    if (friend && s.steps % FINDS_EVERY === 0) { const item = game.dice.chance(0.6) ? 'bait' : 'swab'; gain(s, item); game.sound.play('found'); game.announce(msg('friend.found', { sp: name(friend.name), item: msg(`item.${item}`) })); }
    const site = world.siteAt(s.x, s.y);
    if (site?.key !== this.where) { this.where = site?.key; if (site && site.kind !== 'crossroads') game.announce(siteName(site)); }
    const tile = world.tile(s.x, s.y), box = world.crateAt(s.x, s.y);
    if (box && !s.found.includes(box.key)) {
      const item = box.roll < 0.5 ? 'swab' : box.roll < 0.88 ? 'bait' : 'lens';
      s.found.push(box.key); gain(s, item); game.sound.play('found'); game.announce(msg('bag.found', { item: msg(`item.${item}`) }));
    }
    if (tile.id === 'door') {
      const house = site.buildings.find((h) => h.door?.x === s.x && h.door?.y === s.y);
      return this.during(async () => { this.trail = null; game.sound.play('open'); await enter(game, site, house); s.y++; s.facing = 'down'; game.save(); });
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
    if (friendOf(s) && this.behind?.x === x && this.behind.y === y) return this.during(() => greet(game, friendOf(s)));
    if (game.world.tile(s.x, s.y).wet && owns(s, 'suit')) return this.during(async () => {
      if (game.world.geography.locate(s.x, s.y).shore >= 0) return game.say(msg('dive.lake'));
      return (await game.agree(msg('dive.ask'))) ? dive(game) : undefined;
    });
    return undefined;
  }

  draw(brush) {
    const { state: s, game } = this, { world } = game, m = this.moving, k = m ? Math.min(1, m.t) : 1, t = brush.calm ? 0 : this.t;
    const px = (m ? m.fromX + (s.x - m.fromX) * k : s.x) * T, py = (m ? m.fromY + (s.y - m.fromY) * k : s.y) * T;
    const left = Math.round(px - WIDTH / 2 + T / 2), top = Math.round(py - HEIGHT / 2 + T / 2), light = lightOf(hourOf(s)), dim = isDim(light);
    const view = { left, top, t, x0: Math.floor(left / T) - 1, x1: Math.floor((left + WIDTH) / T) + 1, y0: Math.floor(top / T) - 1, y1: Math.floor((top + HEIGHT) / T) + 3 };
    brush.picture((g) => {
      this.#ground(g, view);
      const near = new Set();
      for (let y = view.y0 - 4; y <= view.y1; y += 2) for (let x = view.x0 - 2; x <= view.x1 + 2; x += 2) { const site = world.siteAt(x, y); if (site) near.add(site); }
      const cast = this.#cast(near, view, { px, py, step: m ? [0, 1, 0, 3][Math.floor(k * 1.99) + (this.stride % 2) * 2] : 0 });
      this.#standing(g, view, cast, { px, py });
      const sky = this.#sky();
      if (!dim && sky !== 'rain' && !brush.calm) drawCloudShadows(g, t, left, top);
      if (!dim && !brush.calm) drawButterflies(g, t, left, top, (x, y) => ['grass', 'flower', 'tall'].includes(world.tile(x, y).id));
      shine(g, light, this.#lamps(near, view));
      if (dim) for (const site of near) this.#night(g, site, view);
      if (!brush.calm && !(dim && sky === 'pollen')) drawWeather(g, sky, t, left, top);
      for (const site of near) for (const p of site.people) if (hasChapter(s, site, p)) this.#callout(g, p.x * T - left + 5, p.y * T - top - 23 - (Math.floor(this.t * 2.5) % 2));
    });
    this.#drawStatus(brush);
  }
  #ground(g, { left, top, x0, x1, y0, y1, t }) {
    const { world } = this.game, a0 = Math.floor(left / PIECE), a1 = Math.floor((left + WIDTH) / PIECE), b0 = Math.floor(top / PIECE), b1 = Math.floor((top + HEIGHT) / PIECE);
    for (let b = b0; b <= b1; b++) for (let a = a0; a <= a1; a++) g.drawImage(groundPiece(world, a, b), a * PIECE - left, b * PIECE - top);
    const ahead = { left: 1 }; // one more piece each frame, so walking never waits
    for (let b = b0 - 1; b <= b1 + 1; b++) for (let a = a0 - 1; a <= a1 + 1; a++) if (ahead.left > 0) groundPiece(world, a, b, ahead);
    for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) if (world.tile(x, y).wet) glint(g, x * T - left, y * T - top, x, y, t);
  }
  // Everyone and everything that is not a tile, with the row where it stands.
  #cast(near, { left, top, t }, me) {
    const { state: s, game } = this, out = [], stand = (row, draw) => out.push({ row, draw });
    const figure = (look, facing, step, x, y) => (g) => { shadow(g, Math.round(x) - left + 8, Math.round(y) - top + 14, 6, 2.4); g.drawImage(person(look, facing, step), Math.round(x) - left, Math.round(y) - top - 9); };
    for (const site of near) {
      for (const h of site.buildings) stand(h.y + h.h - 1, (g) => {
        const x = h.x * T - left, y = h.y * T - top, W = h.w * T, { left: out, up } = sizeOf(h.w);
        g.fillStyle = 'rgba(20,26,58,0.24)'; g.beginPath(); g.moveTo(x + W, y + 14); g.lineTo(x + W + 10, y + 26); g.lineTo(x + W + 10, y + 50); g.lineTo(x + 4, y + 50); g.lineTo(x + 4, y + 44); g.lineTo(x + W, y + 44); g.fill();
        g.drawImage(buildingImage(h.kind, h.tone, h.w), x - out, y - up);
        if (['house', 'hotel', 'farmhouse', 'cabin'].includes(h.kind)) for (let i = 0; i < 4; i++) { const f = (t * 0.35 + i / 4) % 1, r = 1 + f * 3; g.fillStyle = `rgba(244,240,248,${0.55 * (1 - f)})`; g.beginPath(); g.arc(Math.round(x + 52 + Math.sin(f * 5 + i) * 2 + f * 6), Math.round(y - 18 - f * 20), r, 0, 7); g.fill(); }
      });
      if (site.stop) stand(site.stop.y, (g) => { const x = site.stop.x * T - left - 2, y = site.stop.y * T - top - 18; g.fillStyle = '#5a4a54'; g.fillRect(x - 6, y + 34, 80, 2); for (let i = 0; i < 9; i++) g.fillRect(x - 4 + i * 9, y + 36, 5, 2); g.drawImage(wagon(true), x, y); });
      for (const l of site.lamps) stand(l.y, (g) => { shadow(g, l.x * T - left + 8, l.y * T - top + 14, 5, 2); g.drawImage(lamp(this.#shaded(site)), l.x * T - left + 1, l.y * T - top - 14); });
      for (const p of site.people) stand(p.y, figure(p.look, p.facing ?? 'down', 0, p.x * T, p.y * T));
      for (const plot of site.plots) {
        const home = tenant(s, game.world, site, plot);
        home?.all.forEach((sp, n) => {
          for (let i = 0; i < (sp.plant ? 6 : 3); i++) {
            const roam = sp.plant ? 0 : Math.sin(t * 0.5 + i * 2.1 + n) * 9, y = plot.y + 1 + (sp.plant ? Math.floor(i / 3) * 1.4 : (i + n) % 2), hop = sp.plant ? 0 : Math.abs(Math.round(Math.sin(t * 5 + i) * 1.4));
            const x = (plot.x + 1.1 + (sp.plant ? (i % 3) * 1.8 : i * 1.6 + n * 0.5)) * T + roam;
            stand(Math.floor(y), (g) => { shadow(g, Math.round(x) - left + 12, Math.round(y * T) - top + 14, 8, 2.4); g.drawImage(creatureTiny(sp), Math.round(x) - left, Math.round(y * T) - top - 8 - hop); });
          }
        });
      }
    }
    for (let b = Math.floor((top - 32) / T / CHUNK); b <= Math.floor((top + HEIGHT + 32) / T / CHUNK); b++) for (let a = Math.floor(left / T / CHUNK); a <= Math.floor((left + WIDTH) / T / CHUNK); a++) {
      const c = game.world.crateIn(a, b);
      if (c && !s.found.includes(c.key)) stand(c.y, (g) => { shadow(g, c.x * T - left + 8, c.y * T - top + 14, 7, 2.2); g.drawImage(crate(), c.x * T - left + 1, c.y * T - top + 1); });
    }
    const friend = friendOf(s), tr = this.behind;
    if (friend && tr) {
      const k = this.moving ? Math.min(1, this.moving.t) : 1, x = (tr.fromX + (tr.x - tr.fromX) * k) * T, y = (tr.fromY + (tr.y - tr.fromY) * k) * T, hop = this.moving ? Math.abs(Math.round(Math.sin(k * Math.PI) * 3)) : 0;
      if (!game.world.tile(tr.x, tr.y).wet) stand(Math.round(y / T), (g) => { const img = creatureTiny(friend); shadow(g, Math.round(x) - left + 8, Math.round(y) - top + 14, 7, 2.2); g.drawImage(img, Math.round(x) - left + 8 - (img.width >> 1), Math.round(y) - top + 15 - img.height - hop); });
    }
    const wet = game.world.tile(s.x, s.y).wet, look = { ...s.look, wears: 'bag' };
    stand(Math.round(me.py / T), !wet ? figure(look, s.facing, me.step, me.px, me.py) : (g) => {
      const x = Math.round(me.px) - left, y = Math.round(me.py) - top;
      g.drawImage(person(look, s.facing, 0), 0, 0, 16, 15, x, y - 2 + (Math.sin(t * 3) > 0 ? 1 : 0), 16, 15);
      g.fillStyle = 'rgba(240,252,255,0.85)'; const w = 9 + (Math.floor(t * 3) % 3); g.fillRect(x + 8 - (w >> 1), y + 12, w, 1); g.fillRect(x + 4, y + 14, 8, 1);
    });
    return out;
  }
  // Row by row, from the back: what is nearer covers what is behind.
  #standing(g, { left, top, x0, x1, y0, y1, t }, cast, me) {
    const { world } = this.game, mx = me.px / T, my = me.py / T, wind = (x, y) => Math.round(Math.sin(t * 1.3 - x * 0.45 - y * 0.2) * 1.2);
    for (let y = y0; y <= y1; y++) {
      const front = [];
      for (let x = x0; x <= x1; x++) {
        const { id } = world.tile(x, y), sx = x * T - left, sy = y * T - top;
        if (BRUSHY.has(id)) {
          const close = Math.abs(x - mx) < 0.9 && Math.abs(y - my) < 0.9, image = brushy(id, x, y, close && this.moving ? Math.round(Math.sin(t * 22)) : wind(x, y));
          g.drawImage(image, sx - 1, sy - 6 - ((x * 7 + y * 3) & 3));
          if (close) front.push([image, sx - 1, sy - 6]);
        } else if (STANDS.has(id)) {
          const image = prop(id, x, y, wind(x, y)), over = hides(id) && Math.abs(x - mx) < 1.3 && y - my > 0.4 && y - my < 2.2;
          if (id !== 'flower') shadow(g, sx + 9, sy + 13, id === 'sign' ? 6 : 10, 3.4);
          if (over) g.globalAlpha = 0.5; // never lose sight of who you are
          g.drawImage(image, sx + 8 - (image.width >> 1), sy + 16 - image.height);
          g.globalAlpha = 1;
        } else if (id === 'fence') { const post = (a, b) => world.tile(a, b).id === 'fence'; g.drawImage(fence(post(x - 1, y), post(x + 1, y), post(x, y - 1), post(x, y + 1)), sx, sy - 4); }
      }
      for (const c of cast) if (c.row === y) c.draw(g);
      for (const [image, x, h] of front) g.drawImage(image, 0, 13, 18, 9, x, h + 13, 18, 9);
    }
  }
  #sky() {
    const { state: s, game } = this, key = `${s.x >> 3},${s.y >> 3},${clock(s).day}`;
    if (this.skyKey !== key) { this.skyKey = key; this.sky = weatherOf(game.world.geography.biome(s.x, s.y), clock(s).day, s.x >> 7, s.y >> 7); }
    return this.sky;
  }
  // After the story ends, the first town's lamps have shades.
  #shaded(site) { return site.key === '0,0' && isOver(this.state); }
  #lamps(near, { left, top }) {
    const out = [];
    for (const site of near) {
      const shaded = this.#shaded(site);
      for (const l of site.lamps) out.push(shaded ? { x: l.x * T - left + 8, y: l.y * T - top + 12, r: 18, flat: 0.5 } : { x: l.x * T - left + 8, y: l.y * T - top + 2, r: 58 });
      for (const h of site.buildings) for (const at of h.w > 4 ? [24, 88] : [32]) out.push({ x: h.x * T - left + at, y: h.y * T - top + 40, r: 26, flat: 0.55, colour: [190, 130, 70] });
    }
    return out;
  }
  // What shines by itself: windows, and the fireflies that stay away from lamps.
  #night(g, site, { left, top }) {
    for (const h of site.buildings) { const { left: out, up } = sizeOf(h.w); g.drawImage(litWindows(h.kind, h.w), h.x * T - left - out, h.y * T - top - up); }
    if (!this.#shaded(site)) for (const l of site.lamps) { g.fillStyle = '#fff4c0'; g.fillRect(l.x * T - left + 6, l.y * T - top - 10, 5, 4); }
    if (!site.bounds || !clock(this.state).night) return;
    const { x0, y0, x1, y1 } = site.bounds, dots = fireflies(this.state, site);
    for (let i = 0; i < dots; i++) {
      if (Math.sin(this.t * (0.9 + (i % 5) * 0.12) + i * 2.4) < 0.1) continue; // each has its own rhythm
      const x = (x0 + unit(i, 1) * (x1 - x0)) * T + Math.sin(this.t * 0.4 + i) * 10, y = (y0 + unit(i, 2) * (y1 - y0)) * T + Math.cos(this.t * 0.3 + i * 1.7) * 8;
      g.fillStyle = 'rgba(200,255,110,0.22)'; g.fillRect(Math.round(x) - left - 2, Math.round(y) - top - 2, 6, 6); g.fillStyle = 'rgba(214,255,120,0.4)'; g.fillRect(Math.round(x) - left - 1, Math.round(y) - top - 1, 4, 4);
      g.fillStyle = '#f8ffc0'; g.fillRect(Math.round(x) - left, Math.round(y) - top, 2, 2);
    }
  }
  #callout(g, x, y) { const r = (a, b, w, h, c) => { g.fillStyle = c; g.fillRect(x + a, y + b, w, h); }; r(-1, 0, 8, 10, INK); r(0, -1, 6, 12, INK); r(2, 11, 2, 2, INK); r(0, 0, 6, 10, '#ffe04c'); r(0, 0, 6, 1, '#fff8c0'); r(2, 2, 2, 4, '#c03c34'); r(2, 7, 2, 2, '#c03c34'); }
  #drawStatus(brush) {
    const { state: s, game } = this, c = clock(s), b = game.banner;
    const time = msg('hud.time', { day: c.day, clock: name(`${String(c.hour).padStart(2, '0')}:${String(minutes(s)).padStart(2, '0')}`), money: s.money });
    const w = brush.width(time, 6.5) + 19, x = WIDTH - w - 2;
    brush.plate(x, 2, w, 18); brush.icon(c.night ? MOON : SUN, x + 3, 4, TINTS); brush.text(time, x + 14, 4, { size: 6.5, colour: PAPER });
    brush.icon(HEART, x + 5, 13, TINTS); brush.bar(x + 14, 14, w - 18, s.rest / 100, s.rest > 25 ? '#6cc864' : '#e85a50');
    const goal = brush.panel || b ? null : this.goalLine();
    if (goal) {
      const place = goalPlace(s, game.world);
      brush.plate(0, HEIGHT - 13, WIDTH, 13); brush.text(goal, place ? 15 : 5, HEIGHT - 10, { size: 7, colour: GOLD, fit: 220 });
      if (place) brush.arrow(8, HEIGHT - 6.5, Math.abs(place.x - s.x) + Math.abs(place.y - s.y) < 2 ? Math.PI / 2 : Math.atan2(place.y - s.y, place.x - s.x), '#ff9a4c');
    }
    if (!b) return;
    const size = b.items.length > 5 ? 6 : 7, lines = [b.title, ...b.items].flatMap((x) => brush.lines(x, 150, size));
    brush.box(0, 0, 164, lines.length * (size + 3) + 9);
    lines.forEach((l, i) => brush.line(l, 7, 6 + i * (size + 3), { mark: false }));
  }
}
export const siteName = (site) => (site.kind === 'town' ? name(site.name) : msg(`site.${site.kind}`, { who: name(site.name) }));
