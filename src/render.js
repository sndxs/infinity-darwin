import { TILE, VIEW_W, VIEW_H } from './config.js';
import { T } from './tiles.js';
import { coastDistance } from './gen/geo.js';

export function drawTiles(g, world, tileset, camX, camY, frame) {
  const tx0 = Math.floor(camX / TILE), ty0 = Math.floor(camY / TILE);
  for (let ty = ty0; ty <= ty0 + VIEW_H; ty++) {
    for (let tx = tx0; tx <= tx0 + VIEW_W; tx++) {
      const t = world.tile(tx, ty);
      // signs and notice boards stand on whatever ground the town has (snow,
      // sand, ash...): draw that ground first, from a neighbouring tile
      if (ON_GROUND.has(t)) {
        const under = [[0, 1], [-1, 0], [1, 0], [0, -1]].map(([dx, dy]) => world.tile(tx + dx, ty + dy)).find((n) => GROUND.has(n)) ?? T.GRASS;
        g.drawImage(tileset, under * TILE, 0, TILE, TILE, tx * TILE - camX, ty * TILE - camY, TILE, TILE);
      }
      g.drawImage(tileset, t * TILE, frame * TILE, TILE, TILE, tx * TILE - camX, ty * TILE - camY, TILE, TILE);
      if (TRACK.has(t)) drawRail(g, world, tx, ty, tx * TILE - camX, ty * TILE - camY);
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

const ON_GROUND = new Set([T.SIGN, T.BOARD_Q]);
const GROUND = new Set([T.GRASS, T.SAND, T.SNOW, T.DIRT, T.ASH, T.MUD, T.PATH, T.FLOWER]);

// RAILS: the railway's own lines (gen/rails.js). Each rail tile lays the
// sleepers and rails toward the neighbouring rail tiles, so straights,
// corners and junctions join up; a spur ends at its station's side wall.
const TRACK = new Set([T.RAIL, T.RAILBRIDGE, T.CROSSING]);
const STATION_WALL = new Set([T.WALL, T.WINDOW]);
function drawRail(g, world, tx, ty, sx, sy) {
  const at = (x, y) => world.tile(x, y);
  const L = TRACK.has(at(tx - 1, ty)) || STATION_WALL.has(at(tx - 1, ty)), R = TRACK.has(at(tx + 1, ty)) || STATION_WALL.has(at(tx + 1, ty));
  const U = TRACK.has(at(tx, ty - 1)), D = TRACK.has(at(tx, ty + 1));
  if (!(L || R || U || D)) return;
  const tie = '#5a3a22', rail = '#c8ced6', railD = '#6a7078';
  for (const [on, x0, x1] of [[L, 0, 8], [R, 8, 16]]) {
    if (!on) continue;
    g.fillStyle = tie;
    for (let x = x0 + 1; x < x1; x += 4) g.fillRect(sx + x, sy + 3, 2, 10);
    g.fillStyle = rail; g.fillRect(sx + x0, sy + 5, x1 - x0, 1); g.fillRect(sx + x0, sy + 10, x1 - x0, 1);
    g.fillStyle = railD; g.fillRect(sx + x0, sy + 6, x1 - x0, 1); g.fillRect(sx + x0, sy + 11, x1 - x0, 1);
  }
  for (const [on, y0, y1] of [[U, 0, 8], [D, 8, 16]]) {
    if (!on) continue;
    g.fillStyle = tie;
    for (let y = y0 + 1; y < y1; y += 4) g.fillRect(sx + 3, sy + y, 10, 2);
    g.fillStyle = rail; g.fillRect(sx + 5, sy + y0, 1, y1 - y0); g.fillRect(sx + 10, sy + y0, 1, y1 - y0);
    g.fillStyle = railD; g.fillRect(sx + 6, sy + y0, 1, y1 - y0); g.fillRect(sx + 11, sy + y0, 1, y1 - y0);
  }
}
