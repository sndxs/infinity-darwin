// MAPS. The one you carry shows the land around you. The library's computer
// shows the world from above: fly over it with the arrows, far enough to see
// which continents lie around, though not forever.
import { WIDTH, HEIGHT, PAPER, INK } from '../view/brush.js';
import { TILES } from '../world/tiles.js';
import { bearing, SPAN } from '../world/geography.js';
import { goalPlace } from '../life/story.js';
import { REGION } from '../world/sites.js';
import { msg, name } from '../text/message.js';

const BLOCK = 16; // screen pixels per painted square
const LAND = {
  ocean: '#2f6fb4', shallows: '#5a9edc', lake: '#5a9edc', frozenLake: '#cfe6f2', beach: '#ecd9a0', taiga: '#7fa898', tundra: '#eef4f6', volcano: '#6a6068', highland: '#a09488',
  swamp: '#7f8f4c', jungle: '#2f8a4a', desert: '#dcc488', forest: '#4c8c4a', meadow: '#9ccf74',
};
const ICONS = { town: '#e04838', farm: '#e0a030', park: '#1f7a3a' };

class Atlas {
  constructor(game, { centre, reach, zooms, zoom, title }) {
    Object.assign(this, { game, centre, reach, zooms, zoom, title, opaque: true, x: centre.x, y: centre.y, t: 0, blocks: new Map() });
  }
  get step() { return this.zooms[this.zoom]; } // tiles per pixel
  update(dt, input) {
    this.t += dt;
    if (input.pressed('b') || input.pressed('map')) { this.leave(); return; }
    if (input.pressed('a')) { this.zoom = (this.zoom + 1) % this.zooms.length; this.blocks.clear(); }
    if (input.pressed('start')) { this.x = this.centre.x; this.y = this.centre.y; }
    const speed = 90 * this.step * dt, { x, y } = this;
    for (const [b, dx, dy] of [['up', 0, -1], ['down', 0, 1], ['left', -1, 0], ['right', 1, 0]]) if (input.down(b) || input.pressed(b)) { this.x += dx * speed; this.y += dy * speed; }
    const clamp = (v, c) => Math.max(c - this.reach, Math.min(c + this.reach, v));
    this.x = clamp(this.x, this.centre.x); this.y = clamp(this.y, this.centre.y);
    this.atEdge = (this.x === x && this.y === y) ? false : Math.abs(this.x - this.centre.x) >= this.reach || Math.abs(this.y - this.centre.y) >= this.reach;
  }
  drag(dx, dy) { this.x -= dx * this.step; this.y -= dy * this.step; }
  colour(x, y) {
    if (this.step >= 2) return LAND[this.game.world.geography.biome(x, y)];
    return this.game.world.tile(x, y).colour ?? TILES[0].colour;
  }
  block(bx, by) {
    const key = `${bx},${by}`;
    if (this.blocks.has(key)) return this.blocks.get(key);
    if (this.budget-- <= 0) return null; // paint a few each frame, so moving stays smooth
    const canvas = Object.assign(document.createElement('canvas'), { width: BLOCK, height: BLOCK }), c = canvas.getContext('2d');
    const grain = this.step >= 2 ? 2 : 1;
    for (let y = 0; y < BLOCK; y += grain) for (let x = 0; x < BLOCK; x += grain) { c.fillStyle = this.colour(Math.round((bx * BLOCK + x) * this.step), Math.round((by * BLOCK + y) * this.step)); c.fillRect(x, y, grain, grain); }
    this.blocks.set(key, canvas);
    if (this.blocks.size > 900) this.blocks.delete(this.blocks.keys().next().value);
    return canvas;
  }
  draw(brush) {
    const { game, step } = this, { world, state } = game, left = Math.round(this.x / step - WIDTH / 2), top = Math.round(this.y / step - HEIGHT / 2);
    const at = (p) => ({ x: Math.round(p.x / step) - left, y: Math.round(p.y / step) - top }), inside = (p) => p.x > 2 && p.x < WIDTH - 2 && p.y > 12 && p.y < HEIGHT - 20;
    this.budget = 14;
    brush.picture((g) => {
      g.fillStyle = '#244a70'; g.fillRect(0, 0, WIDTH, HEIGHT);
      const bx0 = Math.floor(left / BLOCK), by0 = Math.floor(top / BLOCK);
      for (let by = by0; by * BLOCK < top + HEIGHT; by++) for (let bx = bx0; bx * BLOCK < left + WIDTH; bx++) { const b = this.block(bx, by); if (b) g.drawImage(b, bx * BLOCK - left, by * BLOCK - top); }
    });
    if (step <= 4) this.#sites(brush, at, inside);
    if (step >= 4) this.#continents(brush, at, inside);
    for (const f of state.farms) { const p = at(world.siteByKey(f.site)); if (inside(p)) { brush.rect(p.x - 3, p.y - 3, 7, 7, PAPER); brush.rect(p.x - 2, p.y - 2, 5, 5, '#c8408a'); } }
    const goal = goalPlace(state, world), there = goal && at(goal);
    if (goal && inside(there)) { const big = 3 + (Math.floor(this.t * 2) % 2); brush.rect(there.x - big, there.y - big, 2 * big + 1, 2 * big + 1, INK); brush.rect(there.x - big + 1, there.y - big + 1, 2 * big - 1, 2 * big - 1, '#ffe040'); }
    const me = at(state);
    if (inside(me) && Math.floor(this.t * 3) % 2 === 0) { brush.rect(me.x - 3, me.y - 3, 7, 7, INK); brush.rect(me.x - 2, me.y - 2, 5, 5, '#ffffff'); }
    this.#frame(brush);
  }
  #label(brush, message, x, y, size) { const w = brush.width(message, size) + 4; brush.rect(x - w / 2, y, w, size + 2, 'rgba(248,244,232,0.88)'); brush.text(message, x, y + 1, { size, align: 'center' }); }
  #sites(brush, at, inside) {
    const { world } = this.game, wide = (WIDTH / 2) * this.step, high = (HEIGHT / 2) * this.step, region = (v) => Math.floor(v / REGION);
    for (let j = region(this.y - high); j <= region(this.y + high); j++) for (let i = region(this.x - wide); i <= region(this.x + wide); i++) {
      const site = world.site(i, j), p = at(site);
      if (!ICONS[site.kind] || !inside(p)) continue;
      brush.rect(p.x - 2, p.y - 2, 5, 5, INK); brush.rect(p.x - 1, p.y - 1, 3, 3, ICONS[site.kind]);
      if (site.kind === 'town' && this.step <= 2) this.#label(brush, name(site.name), p.x, p.y + 4, 5.5);
    }
  }
  #continents(brush, at, inside) {
    const near = (v) => Math.round(v / SPAN), geo = this.game.world.geography;
    for (let j = near(this.y) - 3; j <= near(this.y) + 3; j++) for (let i = near(this.x) - 4; i <= near(this.x) + 4; i++) {
      const c = geo.continent(i, j), p = at(c);
      if (!inside(p)) continue;
      this.#label(brush, name(c.name), p.x, p.y - 4, 7);
      this.#label(brush, msg(c.home ? 'atlas.home' : `climate.${c.climate.id}`), p.x, p.y + 5, 5);
    }
  }
  #frame(brush) {
    const geo = this.game.world.geography, { continent, shore } = geo.locate(this.x, this.y), way = bearing(this.game.state, { x: Math.round(this.x), y: Math.round(this.y) });
    brush.rect(0, 0, WIDTH, 11, 'rgba(29,43,38,0.88)'); brush.text(this.title, 4, 2, { size: 7, colour: PAPER });
    brush.text(shore < 0 ? msg('atlas.sea') : name(continent.name), WIDTH - 4, 2, { size: 7, colour: '#e8d080', align: 'right' });
    brush.rect(WIDTH / 2 - 4, HEIGHT / 2, 9, 1, '#ffffff'); brush.rect(WIDTH / 2, HEIGHT / 2 - 4, 1, 9, '#ffffff');
    brush.rect(0, HEIGHT - 19, WIDTH, 19, 'rgba(29,43,38,0.88)');
    brush.text(this.atEdge ? msg('atlas.edge') : way.steps < 4 ? msg('atlas.here') : msg('atlas.way', { steps: way.steps, way: msg(`way.${way.way}`) }), 4, HEIGHT - 17, { size: 6.5, colour: '#e8d080', fit: 232 });
    brush.text(this.game.hint('atlas.keys'), 4, HEIGHT - 8, { size: 6, colour: PAPER, fit: 232 });
  }
}
export const LIBRARY_REACH = 1600; // about two continents in every direction
export const libraryAtlas = (game) => game.play(new Atlas(game, { centre: { x: game.state.x, y: game.state.y }, reach: LIBRARY_REACH, zooms: [8, 4, 2, 14], zoom: 0, title: msg('atlas.library') }));
export const mapScreen = (game) => game.play(new Atlas(game, { centre: { x: game.state.x, y: game.state.y }, reach: 160, zooms: [1, 2, 0.5], zoom: 0, title: msg('atlas.pocket') }));
