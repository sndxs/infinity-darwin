// ON THE WAY: the land, or the sea, goes by.
import { drawBackdrop } from '../view/backdrop.js';
import { wagon, boat } from '../view/vehicles.js';
import { clock } from '../life/game-state.js';

export class Journey {
  constructor(game, kind) { Object.assign(this, { game, kind, opaque: true, t: 0 }); }
  update() {}
  draw(brush) {
    this.t += 0.016;
    const { t, kind } = this, shift = brush.calm ? 0 : Math.floor(t * (kind === 'train' ? 46 : 16)) % 240;
    brush.picture((g) => {
      drawBackdrop(g, kind === 'train' ? 'grass' : 'water', clock(this.game.state).night, t, shift);
      if (kind === 'train') { g.fillStyle = '#5a4a54'; g.fillRect(0, 100, 240, 2); for (let x = -(shift % 12); x < 240; x += 12) g.fillRect(x, 102, 7, 3); for (let i = 0; i < 3; i++) g.drawImage(wagon(i === 2), 18 + i * 66, 67 + (Math.floor(t * 9 + i) % 2)); } else g.drawImage(boat(), 74, 46 + Math.round(Math.sin(t * 1.6) * 2));
    });
  }
}
