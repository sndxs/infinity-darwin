// Walking around the infinite world.
import { TILE, VIEW_W, VIEW_H, CHUNK, REGION, STEP_TIME, RUN_TIME, ENCOUNTER_RATE } from '../config.js';
import { T, isSolid } from '../tiles.js';
import { Mover, DIRS, OPPOSITE } from '../entities.js';
import { characterSprite, supplySprite } from '../sprites.js';
import { drawTiles } from '../render.js';
import { RNG, hash32 } from '../rng.js';
import { wildSpecies, plantAt, speciesById, HABITATS } from '../species.js';
import { ChoiceScene } from './dialog.js';
import { gadgetLevel } from '../gen/gadgets.js';
import { makeIndividual } from '../behaviours.js';
import { npcLines } from '../gen/dialogue.js';
import { InteriorScene } from './interior.js';
import { saveGame } from '../save.js';
import { EncounterScene } from './encounter.js';
import { audio } from '../audio.js';
import { evidence, once, logEvent } from '../ecd/model.js';
import { openStartMenu, toolUsed } from './menu.js';
import { MapScene } from './map.js';

import { playerPal } from '../avatar.js';
import { openBoard } from './quests.js';
import { questEvent, questState } from '../gen/quests.js';
const ITEM_NAMES = { bait: 'BAIT', lens: 'LENS', swab: 'DNA SWAB' };
// Encounter tiles: each habitat has its own.
export const HAB_TILE = { [T.TALL]: 'grass', [T.FERN]: 'forest', [T.SCRUB]: 'desert', [T.WATER]: 'water' };
const COVER = new Set([T.TALL, T.FERN, T.SCRUB]);
const LABELS = (b) => (b.lab ? 'FIELD STATION' : b.test ? 'TESTING' : b.shop ? 'MARKET' : b.train ? 'RAILWAY' : b.tower ? 'DARWIN TOWER' : b.bio ? 'BIOTECH LAB' : '');

// An active scent lure for this habitat, if any.
export function activeLure(st, habitat) {
  if (!st.lure || st.lure.until <= (st.steps || 0)) return null;
  const sp = speciesById(st.seed, st.lure.sp);
  return sp.habitat === habitat ? sp : null;
}

export class OverworldScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    this.music = () => (this.currentTown ? 'town' : 'field');
    this.world = game.world;
    const p = game.state.player;
    this.player = new Mover(p.x, p.y, p.dir || 'down');
    this.player.swimming = !!p.swim && this.world.tile(p.x, p.y) === T.WATER;
    this.time = 0;
    this.banner = null;
    this.turnHold = 0;
    this.justMoved = false;
    this.stepsSinceSave = 0;
    this.npcs = this.npcsNear();
    this.currentTown = this.world.townAtTile(p.x, p.y);
    if (this.currentTown) this.showBanner(this.currentTown.name);
  }

  showBanner(text) { this.banner = { text, t: 2.5 }; }
  say(pages, cb) { this.game.say(pages, cb); }

  npcsNear() {
    const rx = Math.floor(this.player.x / REGION), ry = Math.floor(this.player.y / REGION);
    const list = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const n = this.world.node(rx + i, ry + j);
      if (n.town) list.push(...this.world.townNPCs(n.town));
    }
    return list;
  }

  blocked(x, y, self) {
    const t = this.world.tile(x, y);
    if (t === T.WATER) { if (self !== this.player || !this.player.swimming) return true; }
    else if (isSolid(t)) return true;
    if (this.world.itemAt(x, y)) return true;
    if (self !== this.player && this.player.x === x && this.player.y === y) return true;
    for (const n of this.npcs) if (n !== self && n.x === x && n.y === y) return true;
    return false;
  }

  update(dt) {
    this.time += dt;
    this.npcs = this.npcsNear();
    for (const n of this.npcs) this.updateNPC(n, dt);
    if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;

    const p = this.player, inp = this.game.input;
    if (p.moving) {
      if (!p.advance(dt)) return;
      this.onStep();
      if (this.game.top !== this) return;
    }
    // finished adventures announce themselves once you are back in control
    const Q = this.game.state.quests;
    if (Q?.msgs?.length) { const m = Q.msgs.splice(0); audio.sfx('fanfare'); this.game.say(m); saveGame(this.game.state); return; }
    if (inp.pressed('debug')) this.game.debug = !this.game.debug;
    if (inp.pressed('start')) { openStartMenu(this.game, this); return; }
    if (inp.pressed('map')) { toolUsed(this.game.state, 'map'); this.game.push(new MapScene(this.game)); return; }
    if (inp.pressed('a')) { this.interact(); return; }

    const d = inp.dirHeld();
    if (!d) { this.justMoved = false; this.turnHold = 0; return; }
    if (d !== p.dir) {
      p.dir = d;
      if (!this.justMoved) { this.turnHold = 0.09; return; }
    }
    if (this.turnHold > 0) { this.turnHold -= dt; return; }
    const [dx, dy] = DIRS[d];
    if (!this.blocked(p.x + dx, p.y + dy, p)) {
      const swimSlow = p.swimming && gadgetLevel(this.game.state, 'fins') < 1 ? 1.6 : 1;
      p.start(dx, dy, (inp.down('run') && (!p.swimming || gadgetLevel(this.game.state, 'fins') >= 3) ? RUN_TIME : STEP_TIME) * swimSlow);
      this.justMoved = true;
    } else {
      this.justMoved = false;
      if (d === 'up' && this.world.tile(p.x, p.y - 1) === T.DOOR) this.enter(p.x, p.y - 1);
    }
  }

  // Walk through a door into the building's interior.
  enter(dx, dy) {
    const town = this.world.townAtTile(dx, dy);
    const b = town && town.buildings.find((bd) => bd.door.x === dx && bd.door.y === dy);
    if (!b) return;
    this.player.dir = 'up';
    audio.sfx('blip');
    this.game.fade(() => this.game.push(new InteriorScene(this.game, this, town, b, playerPal(this.game.state))));
  }

  onStep() {
    const p = this.player, st = this.game.state;
    const here = this.world.tile(p.x, p.y);
    if (p.swimming && here !== T.WATER) { p.swimming = false; if (here !== T.BRIDGE) this.showBanner('Back on land'); }
    st.player = { x: p.x, y: p.y, dir: p.dir, swim: p.swimming };
    st.steps++;
    const town = this.world.townAtTile(p.x, p.y);
    if (town !== this.currentTown) {
      this.currentTown = town;
      if (town) {
        this.showBanner(town.name);
        if (once(st, `town:${town.rx},${town.ry}`)) { evidence(st, 'explore', true, town.name); logEvent(st, `Arrived in ${town.name}`); }
        questEvent(st, 'town', { town });
      }
    }
    if (++this.stepsSinceSave >= 40) { this.stepsSinceSave = 0; saveGame(st); }
    const hab = HAB_TILE[here];
    if (hab && (hab !== 'water' || p.swimming)) {
      const lure = activeLure(st, hab);
      const rate = lure ? 0.3 : hab === 'water' ? ENCOUNTER_RATE * (gadgetLevel(st, 'fins') >= 2 ? 1.2 : 0.8) : ENCOUNTER_RATE;
      if (Math.random() < rate) this.startEncounter(hab, lure);
    }
  }

  // A rare plant: always the same individual at this spot.
  studyPlant(x, y) {
    const st = this.game.state;
    const sp = plantAt(this.world.seed, x, y, this.world.biome(x, y), this.world.origin);
    const r = new RNG(hash32(this.world.seed, x, y, 4040));
    const ind = makeIndividual(r);
    ind.id = hash32(this.world.seed, x, y, 4041) & 0x7fffffff;
    // each plant is one fixed individual: coming back finds the very same plant
    st.plantsTagged ||= {};
    const key = `${x},${y}`;
    const revisit = !!st.plantsTagged[key];
    st.plantsTagged[key] = ind.id;
    audio.sfx('blip');
    this.game.push(new EncounterScene(this.game, sp, { x, y }, () => saveGame(st), { group: [ind], revisit, habitat: 'plant' }));
  }

  startEncounter(habitat = 'grass', lure = null) {
    const p = this.player;
    const sp = lure || wildSpecies(this.world.seed, p.x, p.y, habitat, this.world.origin, new RNG((Math.random() * 4294967296) >>> 0));
    if (lure) { this.game.state.lure = null; evidence(this.game.state, 'lure_use', true, lure.name); } // used up when it works
    this.justMoved = false;
    this.game.push(new EncounterScene(this.game, sp, { x: p.x, y: p.y }, () => saveGame(this.game.state), { habitat, lured: !!lure }));
  }

  swim(fx, fy) {
    this.game.push(new ChoiceScene(this.game, {
      x: 100, y: 60, w: 72, size: 7, lineH: 13, options: ['SWIM', 'STAY'],
      drawExtra: (ui) => { ui.box(4, 100, 168, 40); ui.wrap('The water is clear and calm. Something swims just out of sight... Swim out?', 154, 6).forEach((l, k) => ui.text(l, 12, 107 + k * 9, { size: 6 })); },
      onSelect: (i) => {
        if (i !== 0) return;
        const p = this.player;
        p.swimming = true;
        p.start(fx - p.x, fy - p.y, STEP_TIME * 1.6);
        audio.sfx('blip');
        once(this.game.state, 'swim:first') && this.showBanner('Swimming! Water species live here');
      },
    }));
  }

  updateNPC(n, dt) {
    if (n.moving) { n.advance(dt); return; }
    n.wait -= dt;
    if (n.wait > 0) return;
    n.wait = 1 + Math.random() * 2.5;
    const dirs = Object.keys(DIRS);
    const d = dirs[Math.floor(Math.random() * 4)];
    n.dir = d;
    if (Math.random() < 0.35) return; // just look around
    const [dx, dy] = DIRS[d];
    const tx = n.x + dx, ty = n.y + dy, b = n.town.bounds;
    if (tx <= b.x0 || tx >= b.x1 || ty <= b.y0 || ty >= b.y1) return;
    if (Math.abs(tx - n.homeX) > 3 || Math.abs(ty - n.homeY) > 3) return;
    if (!this.blocked(tx, ty, n)) n.start(dx, dy, STEP_TIME * 1.4);
  }

  interact() {
    const p = this.player, st = this.game.state;
    const [dx, dy] = DIRS[p.dir];
    const fx = p.x + dx, fy = p.y + dy;
    const npc = this.npcs.find((n) => n.x === fx && n.y === fy);
    if (npc) {
      npc.dir = OPPOSITE[p.dir];
      npc.wait = 2;
      this.say(npcLines(this.world, npc));
      return;
    }
    const item = this.world.itemAt(fx, fy);
    if (item) {
      this.world.pickItem(item);
      st.bag[item.kind] = (st.bag[item.kind] || 0) + 1;
      audio.sfx('item');
      evidence(st, 'forage', true, ITEM_NAMES[item.kind]);
      this.say(`You found a supply crate. Inside: 1 ${ITEM_NAMES[item.kind]}!`);
      return;
    }
    const t = this.world.tile(fx, fy);
    if (t === T.FLORA) { this.studyPlant(fx, fy); return; }
    if (t === T.BOARD_Q) { const town = this.world.townAtTile(fx, fy); if (town) { openBoard(this.game, town); return; } }
    if (t === T.SIGN) {
      const town = this.world.townAtTile(fx, fy);
      if (town) this.say(`${town.name.toUpperCase()}\n${town.tagline}`);
      return;
    }
    if (t === T.DOOR) { this.enter(fx, fy); return; }
    if (t === T.WATER && !p.swimming) this.swim(fx, fy);
  }

  // ---------------------------------------------------------- drawing
  draw(g) {
    const p = this.player;
    const camX = Math.round(p.px() - 80), camY = Math.round(p.py() - 64);
    const frame = Math.floor(this.time * 1.5) % 2;
    const ts = this.game.tileset;
    drawTiles(g, this.world, ts, camX, camY, frame);

    const tx0 = Math.floor(camX / TILE), ty0 = Math.floor(camY / TILE);
    for (let cy = Math.floor(ty0 / CHUNK); cy <= Math.floor((ty0 + VIEW_H) / CHUNK); cy++) {
      for (let cx = Math.floor(tx0 / CHUNK); cx <= Math.floor((tx0 + VIEW_W) / CHUNK); cx++) {
        for (const it of this.world.getChunk(cx, cy).items) {
          if (this.world.picked[`${it.x},${it.y}`]) continue;
          g.drawImage(supplySprite(), it.x * TILE - camX, it.y * TILE - camY);
        }
      }
    }

    this.cam = { x: camX, y: camY };
    const ents = this.npcs.map((n) => ({ m: n, pal: n.pal }));
    ents.push({ m: p, pal: playerPal(this.game.state) });
    ents.sort((a, b) => a.m.py() - b.m.py());
    for (const e of ents) {
      const sx = Math.round(e.m.px() - camX), sy = Math.round(e.m.py() - camY) - 2;
      if (sx < -16 || sy < -16 || sx > 176 || sy > 144) continue;
      if (e.m === p && p.swimming) {
        // only head and shoulders above the water, with a ripple
        g.drawImage(characterSprite(e.pal, e.m.dir, 0), 0, 0, 16, 10, sx, sy + 4, 16, 10);
        g.fillStyle = '#d8f0ff';
        g.fillRect(sx + 1 + (frame ? 1 : 0), sy + 14, 13, 1);
        continue;
      }
      g.drawImage(characterSprite(e.pal, e.m.dir, e.m.frame()), sx, sy);
      const under = this.world.tile(e.m.x, e.m.y);
      if (!e.m.moving && COVER.has(under)) {
        g.drawImage(ts, under * TILE, frame * TILE + 10, TILE, 6, sx, sy + 12, TILE, 6);
      }
    }
  }

  drawUI(ui) {
    // name signs over the special buildings of the town in view
    const p = this.player, cam = this.cam;
    const town = cam && this.world.node(Math.floor(p.x / REGION), Math.floor(p.y / REGION)).town;
    if (town) {
      for (const b of town.buildings) {
        const label = LABELS(b);
        if (!label) continue;
        const x = b.x * TILE - cam.x + 32, y = (b.y + 2) * TILE - cam.y - 5;
        if (x < -40 || x > 216 || y < -8 || y > 150) continue;
        const w = ui.measure(label, 4.5) + 6;
        ui.rect(x - w / 2, y - 1, w, 7, '#1d2b26');
        ui.text(label, x, y, { size: 4.5, align: 'center', color: '#f8f4e8' });
      }
    }
    if (this.banner) {
      const w = ui.measure(this.banner.text) + 16;
      ui.box(4, 4, w, 20);
      ui.text(this.banner.text, 12, 10);
    }
    if (this.game.debug) {
      const p = this.player;
      ui.text(`${p.x},${p.y} ${this.world.biome(p.x, p.y)}`, 172, 134, { size: 6, align: 'right', color: '#ffffff' });
    }
  }

  teleport(x, y) {
    this.player.place(x, y);
    this.player.swimming = false;
    this.game.state.player = { x, y, dir: this.player.dir };
    const town = this.world.townAtTile(x, y);
    this.currentTown = town;
    if (town) { this.showBanner(town.name); questEvent(this.game.state, 'town', { town }); }
  }
}
