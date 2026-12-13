// World map around the player. One pixel per tile (zoom 1), or 2/4 px per tile.
import { REGION } from '../config.js';
import { MAP_COLORS } from '../tiles.js';
import { MUTED } from '../ui.js';

const RGB = {};
for (const [k, hex] of Object.entries(MAP_COLORS)) {
  RGB[k] = [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

export class MapScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    this.zoom = 2;
    this.t = 0;
    this.build();
  }
  build() {
    const world = this.game.world, p = this.game.state.player, z = this.zoom;
    const tw = Math.ceil(176 / z), th = Math.ceil(144 / z);
    this.ox = p.x - Math.floor(tw / 2);
    this.oy = p.y - Math.floor(th / 2);
    const c = document.createElement('canvas');
    c.width = 176; c.height = 144;
    const g = c.getContext('2d');
    const img = g.createImageData(176, 144);
    for (let ty = 0; ty < th; ty++) for (let tx = 0; tx < tw; tx++) {
      const col = RGB[world.tile(this.ox + tx, this.oy + ty)];
      for (let yy = 0; yy < z; yy++) for (let xx = 0; xx < z; xx++) {
        const px = tx * z + xx, py = ty * z + yy;
        if (px >= 176 || py >= 144) continue;
        const i = (py * 176 + px) * 4;
        img.data[i] = col[0]; img.data[i + 1] = col[1]; img.data[i + 2] = col[2]; img.data[i + 3] = 255;
      }
    }
    g.putImageData(img, 0, 0);
    this.img = c;
    this.towns = [];
    for (let rx = Math.floor(this.ox / REGION); rx <= Math.floor((this.ox + tw) / REGION); rx++) {
      for (let ry = Math.floor(this.oy / REGION); ry <= Math.floor((this.oy + th) / REGION); ry++) {
        const t = world.node(rx, ry).town;
        if (t) this.towns.push({ name: t.name, sx: (t.x - this.ox) * z, sy: (t.y - this.oy) * z });
      }
    }
  }
  update(dt) {
    this.t += dt;
    const inp = this.game.input;
    if (inp.pressed('a')) { this.zoom = this.zoom === 1 ? 2 : this.zoom === 2 ? 4 : 1; this.build(); }
    else if (inp.pressed('b') || inp.pressed('map') || inp.pressed('start')) this.game.pop();
  }
  draw(g) {
    g.drawImage(this.img, 0, 0);
    for (const t of this.towns) { g.fillStyle = '#1d2b26'; g.fillRect(t.sx - 2, t.sy - 2, 5, 5); g.fillStyle = '#e04838'; g.fillRect(t.sx - 1, t.sy - 1, 3, 3); }
    if (Math.floor(this.t * 4) % 2 === 0) {
      const p = this.game.state.player, z = this.zoom;
      g.fillStyle = '#ffffff';
      g.fillRect((p.x - this.ox) * z - 2, (p.y - this.oy) * z - 2, 4 + z - 1, 4 + z - 1);
      g.fillStyle = '#1d2b26';
      g.fillRect((p.x - this.ox) * z - 1, (p.y - this.oy) * z - 1, 2 + z - 1, 2 + z - 1);
    }
  }
  drawUI(ui) {
    for (const t of this.towns) {
      const w = ui.measure(t.name, 5) + 4;
      ui.rect(t.sx + 4, t.sy - 9, w, 8, 'rgba(248,244,232,0.85)');
      ui.text(t.name, t.sx + 6, t.sy - 8, { size: 5 });
    }
    const st = this.game.state;
    ui.rect(0, 134, 176, 10, 'rgba(29,43,38,0.8)');
    ui.text(`SEED ${st.seed}  POS ${st.player.x},${st.player.y}  A:zoom B:close`, 88, 136, { size: 5, align: 'center', color: '#f8f4e8' });
  }
}
