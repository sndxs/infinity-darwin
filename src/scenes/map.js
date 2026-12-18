// World map around the player. One pixel per tile (zoom 1), or 2/4 px per tile.
import { REGION } from '../config.js';
import { MAP_COLORS } from '../tiles.js';
import { MUTED } from '../ui.js';
import { getPrefs, speak } from '../prefs.js';
import { ChoiceScene } from './dialog.js';

// PINS (cycle 72): your own marks on the map. In large virtual worlds,
// maps plus landmarks and the user's own markers are what keep people from
// getting lost (Darken & Sibert 1996, CHI; Chen & Stanney 1999), and field
// scientists mark their sites. START on the map: pin this spot, or remove the
// nearest pin. A pin out of view shows as an arrow at the edge.
const PIN_KINDS = [['NEST', '#bb4900'], ['CAMP', '#2a6dc6'], ['RARE ONE', '#7a48b8'], ['COME BACK', '#00805a']];
const MAX_PINS = 12;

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
        if (t) this.towns.push({ name: t.name, x: t.x, y: t.y, sx: (t.x - this.ox) * z, sy: (t.y - this.oy) * z });
      }
    }
  }
  // READ ALOUD (cycle 102): the map in words: zoom, and the nearest town
  // with its distance and direction from you
  voice() {
    if (this.said === this.zoom) return;
    this.said = this.zoom;
    const p = this.game.state.player || { x: 0, y: 0 };
    const near = this.towns.map((t) => ({ t, d: Math.abs(t.x - p.x) + Math.abs(t.y - p.y) })).sort((a, b) => a.d - b.d)[0];
    let where = 'No town in view.';
    if (near) {
      const dx = near.t.x - p.x, dy = near.t.y - p.y;
      const dir = [dy < -2 ? 'north' : dy > 2 ? 'south' : '', dx > 2 ? 'east' : dx < -2 ? 'west' : ''].filter(Boolean).join('-');
      where = near.d <= 3 ? `You are in ${near.t.name}.` : `Nearest town: ${near.t.name}, about ${near.d} steps ${dir}.`;
    }
    speak(`Map, zoom ${this.zoom}. ${where}`);
  }
  update(dt) {
    this.t += dt;
    const inp = this.game.input;
    this.voice();
    if (inp.pressed('a')) { this.zoom = this.zoom === 1 ? 2 : this.zoom === 2 ? 4 : 1; this.build(); }
    else if (inp.pressed('start')) this.pinMenu();
    else if (inp.pressed('b') || inp.pressed('map')) this.game.pop();
  }
  pinMenu() {
    const st = this.game.state, p = st.player, pins = (st.pins ||= []);
    const near = pins.map((q, i) => ({ i, d: Math.abs(q.x - p.x) + Math.abs(q.y - p.y) })).sort((a, b) => a.d - b.d)[0];
    const opts = [...PIN_KINDS.map(([k]) => `PIN: ${k}`), ...(near ? [`REMOVE ${pins[near.i].label} (${near.d} away)`] : []), 'BACK'];
    this.game.push(new ChoiceScene(this.game, {
      x: 60, y: 30, w: 112, size: 6, lineH: 11, options: opts,
      onSelect: (i) => {
        if (i < PIN_KINDS.length) {
          if (pins.length >= MAX_PINS) pins.shift(); // the oldest goes
          pins.push({ x: p.x, y: p.y, label: PIN_KINDS[i][0] });
        } else if (near && i === PIN_KINDS.length) pins.splice(near.i, 1);
      },
    }));
  }
  draw(g) {
    g.drawImage(this.img, 0, 0);
    for (const t of this.towns) { g.fillStyle = '#1d2b26'; g.fillRect(t.sx - 2, t.sy - 2, 5, 5); g.fillStyle = '#e04838'; g.fillRect(t.sx - 1, t.sy - 1, 3, 3); }
    if (getPrefs().calm || Math.floor(this.t * 4) % 2 === 0) { // steady with calm visuals
      const p = this.game.state.player, z = this.zoom;
      g.fillStyle = '#ffffff';
      g.fillRect((p.x - this.ox) * z - 2, (p.y - this.oy) * z - 2, 4 + z - 1, 4 + z - 1);
      g.fillStyle = '#1d2b26';
      g.fillRect((p.x - this.ox) * z - 1, (p.y - this.oy) * z - 1, 2 + z - 1, 2 + z - 1);
    }
  }
  drawUI(ui) {
    for (const t of this.towns) {
      if (t.sx < 0 || t.sx > 176 || t.sy < 0 || t.sy > 144) continue; // outside the view
      const w = ui.measure(t.name, 5) + 4;
      // near the right edge the label goes on the left of the town
      const lx = t.sx + 4 + w > 176 ? Math.max(0, t.sx - 4 - w) : t.sx + 4;
      ui.rect(lx, t.sy - 9, w, 8, 'rgba(248,244,232,0.85)');
      ui.text(t.name, lx + 2, t.sy - 8, { size: 5 });
    }
    const st = this.game.state, z = this.zoom;
    for (const q of st.pins || []) {
      const col = (PIN_KINDS.find(([k]) => k === q.label) || PIN_KINDS[0])[1];
      let sx = (q.x - this.ox) * z, sy = (q.y - this.oy) * z;
      const out = sx < 3 || sx > 173 || sy < 3 || sy > 131;
      if (out) {
        // an arrow at the edge, pointing the way
        const cx = 88, cy = 67, dx = sx - cx, dy = sy - cy, k = Math.min(83 / Math.abs(dx || 1e-9), 62 / Math.abs(dy || 1e-9));
        sx = cx + dx * k; sy = cy + dy * k;
        const a = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '\u25b6' : '\u25c0') : (dy > 0 ? '\u25bc' : '\u25b2');
        ui.text(a, sx, sy - 3, { size: 6, align: 'center', color: col });
        continue;
      }
      ui.rect(sx - 1, sy - 7, 1, 7, '#1d2b26');
      ui.rect(sx, sy - 7, 5, 4, col);
      const lw = ui.measure(q.label, 4.5) + 4;
      ui.rect(sx + 5, sy - 9, lw, 7, 'rgba(248,244,232,0.9)');
      ui.text(q.label, sx + 7, sy - 8, { size: 4.5, color: col });
    }
    { const s = `WORLD ${st.seed}`, w = ui.measure(s, 4.5) + 6; ui.rect(0, 0, w, 8, 'rgba(29,43,38,0.8)'); ui.text(s, 3, 1.5, { size: 4.5, color: '#f8f4e8' }); }
    ui.rect(0, 134, 176, 10, 'rgba(29,43,38,0.8)');
    ui.text(`POS ${st.player.x},${st.player.y}  A:zoom  START:pins  B:close`, 88, 136, { size: 5, align: 'center', color: '#f8f4e8' });
  }
}
