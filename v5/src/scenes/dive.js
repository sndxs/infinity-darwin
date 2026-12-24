// UNDER THE SEA: go down through three zones, each darker than the last.
import { WIDTH, HEIGHT, PAPER, GOLD } from '../view/brush.js';
import { creature } from '../view/creature.js';
import { diver, seaWater } from '../view/sea.js';
import { meetGuild } from '../life/species.js';
import { encounter } from './encounter.js';
import { msg } from '../text/message.js';

const DEEP = 640, WIDE = 420, AIR = 75, PER_PIXEL = 5; // metres for each pixel down
const ZONES = [0, 200, 1000];
class Dive {
  constructor(game) {
    const { state, dice } = game;
    Object.assign(this, { game, opaque: true, t: 0, x: WIDE / 2, y: 10, way: 1, air: AIR, busy: false, zone: -1 });
    this.life = Array.from({ length: 9 }, (_, i) => ({ sp: meetGuild(state.seed, 'divers', state.x, state.y, dice), x: dice.int(30, WIDE - 30), y: 90 + i * 60, pace: dice.int(6, 16) * (i % 2 ? 1 : -1) }));
  }
  get depth() { return Math.round(this.y * PER_PIXEL); }
  update(dt, input) {
    if (this.busy) return;
    this.t += dt; this.air -= dt;
    if (input.pressed('b')) { this.leave('up'); return; }
    if (this.air <= 0) { this.leave('air'); return; }
    const go = 62 * dt, on = (b) => input.down(b) || input.pressed(b);
    if (on('left')) { this.x -= go; this.way = -1; } if (on('right')) { this.x += go; this.way = 1; }
    if (on('up')) this.y -= go; if (on('down')) this.y += go;
    this.x = Math.max(8, Math.min(WIDE - 8, this.x)); this.y = Math.max(6, Math.min(DEEP - 20, this.y));
    for (const l of this.life) { l.x += l.pace * dt; if (l.x < 14 || l.x > WIDE - 14) l.pace *= -1; }
    const zone = ZONES.findLastIndex((z) => this.depth >= z);
    if (zone > this.zone) { this.zone = zone; this.during(() => this.game.say(msg(`dive.zone.${zone}`))); return; }
    const near = this.life.find((l) => Math.hypot(l.x - this.x, l.y - this.y) < 17);
    if (near) { this.life.splice(this.life.indexOf(near), 1); this.during(async () => { await encounter(this.game, near.sp); this.game.sound.music('sea'); }); }
  }
  async during(act) { this.busy = true; try { await act(); } finally { this.busy = false; } }
  draw(brush) {
    const left = Math.round(Math.max(0, Math.min(WIDE - WIDTH, this.x - WIDTH / 2))), top = Math.round(Math.max(-30, Math.min(DEEP - HEIGHT, this.y - HEIGHT / 2)));
    brush.picture((g) => {
      seaWater(g, left, top, DEEP, this.t);
      for (const l of this.life) { const img = creature(l.sp), x = Math.round(l.x) - left, y = Math.round(l.y + Math.sin(this.t * 1.5 + l.pace) * 3) - top; g.save(); g.translate(x, y); if (l.pace > 0) g.scale(-1, 1); g.drawImage(img, -(img.width >> 1), -(img.height >> 1)); g.restore(); }
      diver(g, Math.round(this.x) - left, Math.round(this.y) - top, this.way, this.t);
      // darkness closes in; your lamp keeps a circle open
      const dark = Math.min(0.94, Math.max(0, (this.depth - 80) / 1300));
      if (dark > 0) { const x = this.x - left, y = this.y - top, shade = g.createRadialGradient(x, y, 18, x, y, 78); shade.addColorStop(0, 'rgba(4,8,28,0)'); shade.addColorStop(1, `rgba(4,8,28,${dark})`); g.fillStyle = shade; g.fillRect(0, 0, WIDTH, HEIGHT); }
      // and living things make light of their own
      if (this.depth > 700) for (const l of this.life) { const x = Math.round(l.x) - left, y = Math.round(l.y) - top; if (Math.sin(this.t * 2 + l.x * 0.1) > -0.3) { g.fillStyle = 'rgba(120,255,230,0.3)'; g.fillRect(x - 2, y - 14, 5, 5); g.fillStyle = '#d8fff4'; g.fillRect(x - 1, y - 13, 3, 3); } }
    });
    brush.plate(3, 3, 92, 13); brush.text(msg('dive.air'), 7, 6, { size: 7, colour: PAPER, fit: 24 }); brush.bar(33, 7, 57, this.air / AIR, this.air > 15 ? '#8cdcf4' : '#e85a50');
    brush.plate(WIDTH - 55, 3, 52, 13); brush.text(msg('dive.depth', { n: this.depth }), WIDTH - 8, 6, { size: 7, colour: GOLD, align: 'right' });
    brush.plate(0, HEIGHT - 11, WIDTH, 11); brush.text(this.game.hint('dive.keys'), 5, HEIGHT - 9, { size: 6, colour: PAPER, fit: 230 });
  }
}
export async function dive(game) {
  game.sound.music('sea'); game.brush.veil = 1;
  const why = await game.play(new Dive(game));
  game.brush.veil = 1;
  if (why === 'air') await game.say(msg('dive.up'));
  game.save();
}
