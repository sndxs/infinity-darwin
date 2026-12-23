// INSIDE a building: a small room, its furniture, and whoever works there.
import { WIDTH, HEIGHT } from '../view/brush.js';
import { furniture } from '../view/rooms.js';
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
    Object.assign(this, { game, site, house, opaque: true, plan: PLANS[house.kind], moving: null, busy: false, facing: 'up' });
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
    this.moving = { fromX: this.x, fromY: this.y, t: 0 }; this.x = x; this.y = y;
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
    const left = Math.round((WIDTH - this.w * T) / 2), top = Math.round((HEIGHT - this.h * T) / 2), m = this.moving, k = m ? m.t : 1;
    brush.picture((g) => {
      for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
        const id = KIND[this.at(x, y)] ?? 'floor';
        g.drawImage(furniture('floor'), left + x * T, top + y * T);
        if (id !== 'floor') g.drawImage(furniture(id), left + x * T, top + y * T);
      }
      g.drawImage(person(this.host.look, this.host.facing), left + this.host.x * T, top + this.host.y * T - 3);
      const px = m ? m.fromX + (this.x - m.fromX) * k : this.x, py = m ? m.fromY + (this.y - m.fromY) * k : this.y;
      g.drawImage(person(this.game.state.look, this.facing, m ? Math.floor(k * 2) % 2 : 0), Math.round(left + px * T), Math.round(top + py * T) - 3);
    });
    brush.text(this.house.kind === 'guild' ? msg(`guild.${this.site.guild}`) : msg(`place.${this.house.kind}`), WIDTH / 2, 8, { size: 9, align: 'center', colour: '#f8f4e8' });
    brush.text(name(this.site.name), WIDTH / 2, 20, { size: 6, align: 'center', colour: '#c8c0a8' });
  }
}
export const enter = (game, site, house) => game.play(new Room(game, site, house));
