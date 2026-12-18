import { TILE, VIEW_W, VIEW_H } from './config.js';
import { T } from './tiles.js';
import { coastDistance } from './gen/geo.js';

export function drawTiles(g, world, tileset, camX, camY, frame) {
  const tx0 = Math.floor(camX / TILE), ty0 = Math.floor(camY / TILE);
  for (let ty = ty0; ty <= ty0 + VIEW_H; ty++) {
    for (let tx = tx0; tx <= tx0 + VIEW_W; tx++) {
      const t = world.tile(tx, ty);
      g.drawImage(tileset, t * TILE, frame * TILE, TILE, TILE, tx * TILE - camX, ty * TILE - camY, TILE, TILE);
      if ((t === T.PATH || t === T.BRIDGE) && !world.townAtTile(tx, ty)) drawRail(g, world, tx, ty, tx * TILE - camX, ty * TILE - camY);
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

// RAILS: every road outside a town carries a railway line (the trains of
// scenes/train.js run on it). Each tile draws the half-tracks toward the
// neighbours it connects to, so straights, corners and junctions all join up.
const TRACK = new Set([T.PATH, T.BRIDGE]);
function drawRail(g, world, tx, ty, sx, sy) {
  const L = TRACK.has(world.tile(tx - 1, ty)), R = TRACK.has(world.tile(tx + 1, ty));
  const U = TRACK.has(world.tile(tx, ty - 1)), D = TRACK.has(world.tile(tx, ty + 1));
  if (!(L || R || U || D)) return;
  const tie = '#6a4a2a', rail = '#a8aeb6';
  // horizontal half-tracks
  for (const [on, x0, x1] of [[L, 0, 8], [R, 8, 16]]) {
    if (!on) continue;
    g.fillStyle = tie;
    for (let x = x0 + 1; x < x1; x += 4) g.fillRect(sx + x, sy + 4, 2, 8);
    g.fillStyle = rail; g.fillRect(sx + x0, sy + 5, x1 - x0, 1); g.fillRect(sx + x0, sy + 10, x1 - x0, 1);
  }
  for (const [on, y0, y1] of [[U, 0, 8], [D, 8, 16]]) {
    if (!on) continue;
    g.fillStyle = tie;
    for (let y = y0 + 1; y < y1; y += 4) g.fillRect(sx + 4, sy + y, 8, 2);
    g.fillStyle = rail; g.fillRect(sx + 5, sy + y0, 1, y1 - y0); g.fillRect(sx + 10, sy + y0, 1, y1 - y0);
  }
}
