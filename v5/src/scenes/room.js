// INSIDE a building: its furniture, and whoever works there.
import { WIDTH, HEIGHT, MUTED } from '../view/brush.js';
import { furniture, shell, SHELL } from '../view/rooms.js';
import { shadow } from '../view/props.js';
import { person } from '../view/people.js';
import { DIRECTIONS } from '../kernel/input.js';
import { Dice } from '../kernel/random.js';
import { msg, name } from '../text/message.js';
import { station } from '../services/station.js';
import { librarian, shelf, mapComputer, testComputer } from '../services/library.js';
import { market } from '../services/market.js';
import { hotel } from '../services/hotel.js';
import { clinic } from '../services/clinic.js';
import { guildHall } from '../services/guild.js';
import { sequencer } from '../services/genetics.js';
import { workshop } from '../services/workshop.js';
import { curator, look, collection } from '../services/museum.js';
import { creatureTiny } from '../view/creature.js';
import { treeMenu } from './tree.js';
import { profile } from './profile.js';
import { PLANS, KIND } from './plans.js';
import { neighbour } from '../services/people.js';

const T = 16;
const STAFF = { station, library: librarian, market, hotel, clinic, guild: guildHall, museum: curator, house: neighbour };
const THINGS = { shelf, mapComputer, testComputer, skillComputer: profile, treeWall: treeMenu, sequencer, workshop };
const someone = (dice) => ({ hair: dice.pick(['#3a2a1a', '#d0d0d0', '#b04030', '#d8b048']), skin: dice.pick(['#f8d0a8', '#a86a48', '#7a4a30']), shirt: dice.pick(['#2a4a8a', '#8a5cc8', '#2fa08a', '#d08030']) });

class Room {
  constructor(game, site, house) {
    Object.assign(this, { game, site, house, opaque: true, plan: PLANS[house.kind], moving: null, busy: false, facing: 'up', stride: 0 });
    this.w = this.plan[0].length; this.h = this.plan.length;
    this.x = this.plan[this.h - 1].indexOf('^'); this.y = this.h - 1;
    const dice = new Dice(game.state.seed, house.x, house.y), find = (ch) => { const y = this.plan.findIndex((r) => r.includes(ch)); return y < 0 ? null : { x: this.plan[y].indexOf(ch), y, facing: 'down', look: someone(dice) }; };
    this.host = find('@'); this.guest = find('r'); this.people = [this.host, this.guest].filter(Boolean);
  }
  at(x, y) { return this.plan[y]?.[x] ?? 'W'; }
  update(dt, input) {
    if (this.busy) return;
    if (this.moving) { if ((this.moving.t += dt / 0.17) >= 1) { this.moving = null; if (this.at(this.x, this.y) === '^' && this.facing === 'down') this.leave(); } return; }
    if (input.pressed('b')) { this.leave(); return; }
    const [dx, dy] = DIRECTIONS[this.facing];
    if (input.pressed('a')) { this.use(this.x + dx, this.y + dy, dx, dy); return; }
    const way = input.heading();
    if (!way) return;
    this.facing = way;
    const x = this.x + DIRECTIONS[way][0], y = this.y + DIRECTIONS[way][1];
    if (y >= this.h && this.at(this.x, this.y) === '^') { this.leave(); return; }
    if (!'.^'.includes(this.at(x, y))) return;
    this.stride++; this.moving = { fromX: this.x, fromY: this.y, t: 0 }; this.x = x; this.y = y;
  }
  async use(x, y, dx, dy) {
    // a counter or a table is no obstacle to a conversation
    const near = [[x, y], '=T'.includes(this.at(x, y)) ? [x + dx, y + dy] : null].filter(Boolean);
    const host = near.some(([a, b]) => a === this.host.x && b === this.host.y), act = host ? STAFF[this.house.kind] : THINGS[KIND[this.at(x, y)]];
    this.busy = true;
    try {
      if (this.at(x, y) === 'r') { this.guest.facing = { up: 'down', down: 'up', left: 'right', right: 'left' }[this.facing]; await this.game.say(msg(`guest.${this.house.kind}.${this.game.dice.int(0, 1)}`)); return; }
      if (this.at(x, y) === 'E') { await look(this.game, this.shown(x, y)); return; }
      if (act) await act(this.game, this.site, this.house);
      else if (KIND[this.at(x, y)] === 'bed') await this.game.say(msg(this.house.kind === 'hotel' ? 'room.hotelBed' : 'room.bed'));
      else if (!'.^W'.includes(this.at(x, y))) await this.game.say(msg(`room.${KIND[this.at(x, y)]}`));
    } finally { this.busy = false; }
  }
  // What hangs in a frame: the newest species first.
  shown(x, y) { const frames = this.plan.flatMap((row, b) => [...row].flatMap((ch, a) => (ch === 'E' ? [`${a},${b}`] : []))); return collection(this.game.state).reverse()[frames.indexOf(`${x},${y}`)] ?? null; }
  draw(brush) {
    const m = this.moving, k = m ? m.t : 1;
    const px = m ? m.fromX + (this.x - m.fromX) * k : this.x, py = m ? m.fromY + (this.y - m.fromY) * k : this.y, same = (x, y, ch) => this.at(x, y) === ch;
    // a large room follows you; a small one stands still
    const along = (size, view, at, from, to) => (size <= to - from ? Math.round(from + (to - from - size) / 2) : Math.round(Math.max(to - size, Math.min(from, view / 2 - at * T - T / 2))));
    const left = along(this.w * T, WIDTH, px, 6, WIDTH - 6), top = along(this.h * T, HEIGHT + 26, py, 44, HEIGHT - 4);
    brush.picture((g) => {
      g.drawImage(shell(this.house.kind, this.w, this.h), left - SHELL.left, top - SHELL.top);
      const walk = (look, facing, step, x, y) => { shadow(g, left + x * T + 8, top + y * T + 14, 6, 2.5); g.drawImage(person(look, facing, step), Math.round(left + x * T), Math.round(top + y * T) - 9); };
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          const ch = this.at(x, y), id = KIND[ch];
          if (id && id !== 'wall') g.drawImage(furniture(id, x + y, (same(x - 1, y, ch) ? 'l' : '') + (same(x + 1, y, ch) ? 'r' : '')), left + x * T, top + y * T - 16);
          const sp = ch === 'E' ? this.shown(x, y) : null;
          if (sp) { const img = creatureTiny(sp); g.drawImage(img, 0, 0, img.width, img.height, left + x * T + 2, top + y * T - 12, 12, Math.round((12 * img.height) / img.width)); }
        }
        for (const p of this.people) if (p.y === y) walk(p.look, p.facing, 0, p.x, y);
        if (Math.round(py) === y) walk({ ...this.game.state.look, wears: 'bag' }, this.facing, m ? [0, 1, 0, 3][Math.floor(k * 2) + (this.stride % 2) * 2] : 0, px, py);
      }
    });
    const title = this.house.kind === 'guild' ? msg(`guild.${this.site.guild}`) : msg(`place.${this.house.kind}`), w = Math.min(WIDTH - 8, brush.width(title, 9) + 16);
    brush.box((WIDTH - w) / 2, 1, w, 22); brush.text(title, WIDTH / 2, 4, { size: 9, align: 'center', fit: w - 8 });
    brush.text(name(this.site.name), WIDTH / 2, 14, { size: 6, align: 'center', colour: MUTED });
  }
}
export async function enter(game, site, house) { game.brush.veil = 1; await game.play(new Room(game, site, house)); game.brush.veil = 0.8; }
