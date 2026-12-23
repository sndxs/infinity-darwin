// INSIDE a building: a small room, its furniture, and whoever works there.
import { WIDTH, HEIGHT, GOLD } from '../view/brush.js';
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
import { neighbour } from '../services/people.js';

const T = 16;
// W wall, . floor, = counter, S shelf, M map computer, Q practice computer,
// B bed, P plant, T table, G goods, L bench, @ staff, ^ the way out
const PLANS = {
  station: ['WWWWWWWWW', 'LL..@..LL', '===.=.===', 'P.......P', '.........', '....^....'],
  library: ['WWWWWWWWWWW', 'SSS.MM.QSSS', '...........', 'SS..TT...SS', '......@....', 'P....^....P'],
  market: ['WWWWWWWWW', 'GGG.@.GGG', '====.====', '.........', 'G.......G', '....^....'],
  hotel: ['WWWWWWWWWWW', 'B.B..@..B.B', '....===....', 'P.........P', '...TT......', '.....^.....'],
  clinic: ['WWWWWWWWW', 'LL..@..SS', '====.====', 'P.......P', '.........', '....^....'],
  guild: ['WWWWWWWWW', 'SS..@..LL', '...TTT...', 'P.......P', '.........', '....^....'],
  house: ['WWWWWWWWW', 'B..TT...S', '.....@...', 'P.......P', '.........', '....^....'],
};
const KIND = { W: 'wall', '=': 'counter', S: 'shelf', M: 'mapComputer', Q: 'testComputer', B: 'bed', P: 'plant', T: 'table', G: 'goods', L: 'bench', '^': 'mat' };
const STAFF = { station, library: librarian, market, hotel, clinic, guild: guildHall, house: neighbour };
const THINGS = { shelf, mapComputer, testComputer };

class Room {
  constructor(game, site, house) {
    Object.assign(this, { game, site, house, opaque: true, plan: PLANS[house.kind], moving: null, busy: false, facing: 'up', stride: 0 });
    this.w = this.plan[0].length; this.h = this.plan.length;
    this.x = this.plan[this.h - 1].indexOf('^'); this.y = this.h - 1;
    const row = this.plan.findIndex((r) => r.includes('@')), dice = new Dice(game.state.seed, house.x, house.y);
    this.host = { x: this.plan[row].indexOf('@'), y: row, facing: 'down', look: { hair: dice.pick(['#3a2a1a', '#d0d0d0', '#b04030']), skin: dice.pick(['#f8d0a8', '#a86a48', '#7a4a30']), shirt: dice.pick(['#2a4a8a', '#8a5cc8', '#2fa08a']) } };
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
    // a counter is no obstacle to a conversation
    const near = [[x, y], this.at(x, y) === '=' ? [x + dx, y + dy] : null].filter(Boolean);
    const host = near.some(([a, b]) => a === this.host.x && b === this.host.y), act = host ? STAFF[this.house.kind] : THINGS[KIND[this.at(x, y)]];
    this.busy = true;
    try {
      if (act) await act(this.game, this.site, this.house);
      else if (KIND[this.at(x, y)] === 'bed') await this.game.say(msg(this.house.kind === 'hotel' ? 'room.hotelBed' : 'room.bed'));
      else if (!'.^W'.includes(this.at(x, y))) await this.game.say(msg(`room.${KIND[this.at(x, y)]}`));
    } finally { this.busy = false; }
  }
  draw(brush) {
    const left = Math.round((WIDTH - this.w * T) / 2), top = Math.round((HEIGHT - this.h * T) / 2) + 10, m = this.moving, k = m ? m.t : 1;
    const px = m ? m.fromX + (this.x - m.fromX) * k : this.x, py = m ? m.fromY + (this.y - m.fromY) * k : this.y, same = (x, y, ch) => this.at(x, y) === ch;
    brush.picture((g) => {
      g.drawImage(shell(this.house.kind, this.w, this.h), left - SHELL.left, top - SHELL.top);
      const walk = (look, facing, step, x, y) => { shadow(g, left + x * T + 8, top + y * T + 14, 6, 2.5); g.drawImage(person(look, facing, step), Math.round(left + x * T), Math.round(top + y * T) - 9); };
      for (let y = 0; y < this.h; y++) {
        for (let x = 0; x < this.w; x++) {
          const ch = this.at(x, y), id = KIND[ch];
          if (id && id !== 'wall') g.drawImage(furniture(id, x + y, (same(x - 1, y, ch) ? 'l' : '') + (same(x + 1, y, ch) ? 'r' : '')), left + x * T, top + y * T - 16);
        }
        if (this.host.y === y) walk(this.host.look, this.host.facing, 0, this.host.x, y);
        if (Math.round(py) === y) walk({ ...this.game.state.look, wears: 'bag' }, this.facing, m ? [0, 1, 0, 3][Math.floor(k * 2) + (this.stride % 2) * 2] : 0, px, py);
      }
    });
    const title = this.house.kind === 'guild' ? msg(`guild.${this.site.guild}`) : msg(`place.${this.house.kind}`), w = Math.min(WIDTH - 8, brush.width(title, 9) + 16);
    brush.box((WIDTH - w) / 2, 1, w, 15); brush.text(title, WIDTH / 2, 4, { size: 9, align: 'center', fit: w - 8 });
    brush.text(name(this.site.name), WIDTH / 2, 18, { size: 6, align: 'center', colour: GOLD });
  }
}
export async function enter(game, site, house) { game.brush.veil = 1; await game.play(new Room(game, site, house)); game.brush.veil = 0.8; }
