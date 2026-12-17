import { TILE, VIEW_W, VIEW_H } from './config.js';
import { T } from './tiles.js';
import { coastDistance } from './gen/geo.js';

export function drawTiles(g, world, tileset, camX, camY, frame) {
  const tx0 = Math.floor(camX / TILE), ty0 = Math.floor(camY / TILE);
  for (let ty = ty0; ty <= ty0 + VIEW_H; ty++) {
    for (let tx = tx0; tx <= tx0 + VIEW_W; tx++) {
      const t = world.tile(tx, ty);
      g.drawImage(tileset, t * TILE, frame * TILE, TILE, TILE, tx * TILE - camX, ty * TILE - camY, TILE, TILE);
      // the open sea darkens with depth; past 25 tiles from any shore (the deep
      // the marine biologists look for) it is clearly darker
      if (t === T.WATER) {
        const cd = coastDistance(world.seed, tx, ty);
        if (cd < -6) {
          g.fillStyle = cd < -25 ? 'rgba(4,14,70,0.5)' : `rgba(4,20,80,${(Math.min(19, -cd - 6) / 19 * 0.25).toFixed(3)})`;
          g.fillRect(tx * TILE - camX, ty * TILE - camY, TILE, TILE);
        }
      }
    }
  }
}
