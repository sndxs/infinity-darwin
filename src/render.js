import { TILE, VIEW_W, VIEW_H } from './config.js';

export function drawTiles(g, world, tileset, camX, camY, frame) {
  const tx0 = Math.floor(camX / TILE), ty0 = Math.floor(camY / TILE);
  for (let ty = ty0; ty <= ty0 + VIEW_H; ty++) {
    for (let tx = tx0; tx <= tx0 + VIEW_W; tx++) {
      const t = world.tile(tx, ty);
      g.drawImage(tileset, t * TILE, frame * TILE, TILE, TILE, tx * TILE - camX, ty * TILE - camY, TILE, TILE);
    }
  }
}
