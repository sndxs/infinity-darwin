import { personName } from '../gen/people.js';
import { hash32 } from '../rng.js';
import { openBiotech } from './biotech.js';
// Inside a building: walk around a small room, talk to people, read books,
// and (in a Field Station) hand your work to the station scientist.
import { TILE, STEP_TIME, RUN_TIME } from '../config.js';
import { T, isSolid } from '../tiles.js';
import { Mover, DIRS, OPPOSITE } from '../entities.js';
import { characterSprite } from '../sprites.js';
import { buildInterior } from '../gen/interiors.js';
import { npcLines } from '../gen/dialogue.js';
import { openStartMenu, publishNotes, askConfidence, askReporting } from './menu.js';
import { TreeScene } from './tree.js';
import { audio } from '../audio.js';
import { openAssessment, ProfileScene } from './assessment.js';
import { ChoiceScene } from './dialog.js';
import { openMarket, openHospital, openShelter } from './market.js';
import { openFunding } from './grants.js';
import { fundNameAt } from '../gen/fund.js';
import { openTrain, openFerry } from './train.js';
import { openCreator } from './creator.js';
import { openMicroscope } from './microscope.js';
import { talkGuild, examineClue, storyTalk } from './guild.js';
import { PROFS } from '../gen/professions.js';
import { timeOf, ticks, advance, DAY, weatherOf, localSeason } from '../clock.js';

// What you see from a window (cycle 46): the land around this town, at this
// time of day, in this weather and season.
const VIEWS = { meadow: 'meadows rolling away', forest: 'the tall trees around town', shore: 'the sea beyond the roofs', jungle: 'the jungle pressing up to the houses',
  swamp: 'reeds and still water', highland: 'hills under a wide sky', tundra: 'snowfields to the horizon', desert: 'dunes shimmering in the heat', savanna: 'golden plains', volcanic: 'black lava fields, smoking a little' };
export function windowView(st, town) {
  const { phase } = timeOf(st), w = weatherOf(st), L = localSeason(st);
  if (phase === 'NIGHT') return w === 'rain' ? 'Rain taps on the dark glass. Lamps glow in the windows across the street.' : 'It is dark outside. Lamps glow in the windows across the street, and the stars are out.';
  const view = VIEWS[town?.biome] || 'the road going on and on';
  const when = phase === 'DAWN' ? 'In the dawn light you can see' : phase === 'DUSK' ? 'In the evening light you can see' : 'Outside you can see';
  const wx = w === 'rain' ? ' Rain streams down the glass.' : w === 'snow' ? ' Snow is falling.' : w === 'mist' ? ' Mist hangs over everything.' : '';
  const season = L.name === 'AUTUMN' && ['meadow', 'forest'].includes(town?.biome) ? ' The leaves have turned gold.' : L.name === 'WINTER' && town?.biome !== 'desert' ? ' Frost whitens the ground.' : '';
  return `${when} ${view}.${wx}${season}`;
}
import { openShelf, openTeacher, restInArmchair, readChalkboard, openLibrarian } from './library.js';

const ITEM_NAMES = { bait: 'BAIT', lens: 'LENS', swab: 'DNA SWAB' };

export class InteriorScene {
  constructor(game, outside, town, building, playerPal, opts = {}) {
    this.game = game;
    this.opaque = true;
    this.outside = outside;
    this.town = town;
    this.building = building;
    this.pal = playerPal;
    this.room = buildInterior(game.world.seed, town, building);
    this.music = `${building.lab ? 'lab' : 'home'}|${town.name}`;
    this.player = new Mover(this.room.mat.x, this.room.mat.y - 1, 'up');
    if (opts.arriving && this.room.platform) this.arriveByTrain(opts.arriving);
    // at night (or dusk) you may rest indoors until it gets light
    this.offerRest = !opts.arriving && ['NIGHT', 'DUSK'].includes(timeOf(game.state).phase);
    this.npcs = this.room.npcs.map((d) => Object.assign(new Mover(d.x, d.y, d.dir || 'down'), d, { homeX: d.x, homeY: d.y, wait: 1 + Math.random() * 2 }));
    this.time = 0;
    this.turnHold = 0;
    this.justMoved = false;
    this.banner = { text: building.tower ? `${town.name}: DARWIN TOWER PENTHOUSE` : building.shop ? `${town.name} MARKET` : building.train ? `${town.name} RAILWAY STATION` : building.bio ? `${town.name} BIOTECH LAB` : building.lab ? `${town.name} FIELD STATION` : building.test ? `${town.name} LIBRARY` : building.hospital ? `${town.name} HOSPITAL` : building.shelter ? `${town.name} ANIMAL SHELTER` : building.museum ? `${town.name} MUSEUM` : building.fund ? fundNameAt(game.world.seed, town.x, town.y) : building.boat ? (building.prof ? 'THE BOATHOUSE' : `${town.name} HARBOUR`) : building.prof ? `${town.name} ${PROFS[building.prof].front}` : `A house in ${town.name}`, t: 2 };
  }

  blocked(x, y, self) {
    if (isSolid(this.room.tile(x, y))) return true;
    if (self !== this.player && this.player.x === x && this.player.y === y) return true;
    if (self !== this.player && this.room.tile(x, y) === T.MAT) return true;
    for (const n of this.npcs) if (n !== self && n.x === x && n.y === y) return true;
    return false;
  }

  update(dt) {
    this.time += dt;
    if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;
    for (const n of this.npcs) this.updateNPC(n, dt);
    if (this.script) { this.runScript(dt); return; }
    if (this.offerRest) {
      this.offerRest = false;
      const st = this.game.state;
      this.game.push(new ChoiceScene(this.game, {
        x: 76, y: 4, w: 96, size: 7, lineH: 13, options: ['REST TILL DAWN', 'NOT NOW'],
        drawExtra: (ui) => { ui.box(4, 100, 168, 40); ui.wrap(`It is ${timeOf(st).phase === 'NIGHT' ? 'night' : 'getting dark'}. The people of ${this.town.name} offer you a corner to sleep in.`, 154, 6).forEach((l, k) => ui.text(l, 12, 107 + k * 9, { size: 6 })); },
        onSelect: (i) => {
          if (i !== 0) return;
          const t = ticks(st), next = (Math.floor(t / DAY) + 1) * DAY + 1; // just after dawn begins
          advance(st, next - t);
          audio.sfx('item');
          this.game.say(['You sleep well. When you wake up, the sun is rising.', `${localSeason(st).name} ${timeOf(st).dayOfSeason}: a new day of fieldwork.`]);
        },
      }));
    }
    const p = this.player, inp = this.game.input;
    if (p.moving) {
      if (!p.advance(dt)) return;
      if (this.room.tile(p.x, p.y) === T.MAT) { this.exit(); return; }
    }
    if (inp.pressed('start')) { openStartMenu(this.game); return; }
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
      p.start(dx, dy, inp.down('run') ? RUN_TIME : STEP_TIME);
      this.justMoved = true;
    } else {
      this.justMoved = false;
      // walking into someone: after a moment they make way
      const who = this.npcs.find((n) => n.x === p.x + dx && n.y === p.y + dy && !n.moving && !n.fixed);
      if (who) { this.pushT = (this.pushT || 0) + dt; if (this.pushT > 0.35) { this.pushT = 0; this.stepAside(who); } } else this.pushT = 0;
    }
  }

  // The doorway inside (the mat and the tiles around it) stays clear.
  entryway(x, y) {
    const m = this.room.mat;
    return Math.abs(x - m.x) + Math.abs(y - m.y) <= 1;
  }

  // nobody loiters in front of a counter: that is where you talk to the clerk
  counterFront(x, y) {
    return (this.room.tile(x, y - 1) === T.COUNTER || this.room.tile(x, y - 1) === T.DESK) && this.room.npcs.some((m) => m.fixed && m.x === x && m.y === y - 2);
  }

  stepAside(n) {
    const opts = Object.entries(DIRS).map(([d, [dx, dy]]) => ({ d, dx, dy, x: n.x + dx, y: n.y + dy }))
      .filter((o) => !this.blocked(o.x, o.y, n) && !this.entryway(o.x, o.y) && !this.counterFront(o.x, o.y));
    if (!opts.length) return false;
    const o = opts[Math.floor(Math.random() * opts.length)];
    n.dir = o.d; n.start(o.dx, o.dy, STEP_TIME * 1.2);
    n.wait = 2 + Math.random() * 2;
    return true;
  }

  updateNPC(n, dt) {
    if (n.moving) { n.advance(dt); return; }
    if (n.fixed) return;
    if ((this.entryway(n.x, n.y) || this.counterFront(n.x, n.y)) && this.stepAside(n)) return;
    n.wait -= dt;
    if (n.wait > 0) return;
    n.wait = 1.5 + Math.random() * 2.5;
    const dirs = Object.keys(DIRS);
    n.dir = dirs[Math.floor(Math.random() * 4)];
    if (Math.random() < 0.4) return;
    const [dx, dy] = DIRS[n.dir];
    const tx = n.x + dx, ty = n.y + dy;
    if (Math.abs(tx - n.homeX) > 2 || Math.abs(ty - n.homeY) > 2) return;
    if (this.counterFront(tx, ty) || this.entryway(tx, ty)) return;
    if (Math.abs(tx - this.player.x) + Math.abs(ty - this.player.y) <= 1) return; // not right next to you
    if (!this.blocked(tx, ty, n)) n.start(dx, dy, STEP_TIME * 1.5);
  }

  // ---------------------------------------------------------- the platform
  // A short scripted scene: a list of steps, each a function of dt that
  // returns true when it is done. No input while it runs.
  runScript(dt) {
    const p = this.player;
    if (p.moving) p.advance(dt);
    while (this.script.length && this.script[0](dt)) { this.script.shift(); dt = 0; }
    if (!this.script.length) this.script = null;
  }
  trainTo(target, secs, easeIn) {
    let t = 0, from = null;
    return (dt) => {
      from ??= this.train.x;
      t = Math.min(1, t + dt / secs);
      const e = easeIn ? t * t : 1 - (1 - t) * (1 - t);
      this.train.x = from + (target - from) * e;
      return t >= 1;
    };
  }
  waitFor(secs) { let t = 0; return (dt) => (t += dt) >= secs; }
  walkTo(tx, ty) {
    let path = null;
    return () => {
      const p = this.player;
      if (p.moving) return false;
      if (!path) {
        // breadth-first over the room, around the furniture and the people
        const key = (x, y) => y * 64 + x, prev = new Map([[key(p.x, p.y), null]]), q = [[p.x, p.y]];
        while (q.length) {
          const [x, y] = q.shift();
          if (x === tx && y === ty) break;
          for (const [dx, dy] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) {
            const nx = x + dx, ny = y + dy;
            if (prev.has(key(nx, ny)) || (this.blocked(nx, ny, p) && !(nx === tx && ny === ty)) || this.room.tile(nx, ny) === T.MAT) continue;
            prev.set(key(nx, ny), [x, y]); q.push([nx, ny]);
          }
        }
        path = [];
        for (let k = [tx, ty]; k && prev.has(key(k[0], k[1])); k = prev.get(key(k[0], k[1]))) path.unshift(k);
        path.shift();
        if (!prev.has(key(tx, ty))) { p.place(tx, ty); path = []; }
      }
      const next = path.shift();
      if (!next) return true;
      const dx = next[0] - p.x, dy = next[1] - p.y;
      p.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
      p.start(dx, dy, STEP_TIME);
      return false;
    };
  }
  // after you buy a ticket: the train pulls in, you board, it pulls out
  boardTrain(then) {
    const pf = this.room.platform;
    this.train = { x: -this.room.W * TILE - 40 };
    audio.sfx('item');
    this.script = [
      this.trainTo(0, 1.6, false),
      this.walkTo(pf.x, pf.y),
      (() => { let t = 0; return (dt) => { this.player.dir = 'up'; return (t += dt) >= 0.3; }; })(),
      () => { this.hidePlayer = true; audio.sfx('confirm'); return true; },
      this.waitFor(0.5),
      this.trainTo(this.room.W * TILE + 40, 1.4, true),
      () => { this.script = []; then(); return true; },
    ];
  }
  // off the train at the other end
  arriveByTrain(then) {
    const pf = this.room.platform;
    this.train = { x: 0 };
    this.player.place(pf.x, pf.y);
    this.player.dir = 'down';
    this.hidePlayer = true;
    this.script = [
      this.waitFor(0.6),
      () => { this.hidePlayer = false; return true; },
      this.walkTo(pf.x, pf.y + 1),
      this.waitFor(0.2),
      this.trainTo(this.room.W * TILE + 40, 1.4, true),
      () => { this.train = null; then?.(); return true; },
    ];
  }
  // the train along the track: an engine and two carriages, seen from the side
  drawTrain(g, ox, oy) {
    const tx = ox + Math.round(this.train.x), y = oy + TILE - 6;
    g.save();
    g.beginPath(); g.rect(ox, 0, this.room.W * TILE, 144); g.clip();
    const car = (x, w, engine) => {
      g.fillStyle = '#1d1d22'; g.fillRect(x + 2, y + 18, w - 4, 3); // the wheels
      g.fillStyle = engine ? '#3a3a48' : '#2f7a5e'; g.fillRect(x, y + 3, w, 15);
      g.fillStyle = engine ? '#24242e' : '#245e48'; g.fillRect(x, y + 1, w, 3); // the roof
      if (engine) {
        g.fillStyle = '#c83a2a'; g.fillRect(x + w - 5, y + 5, 5, 13);
        g.fillStyle = '#20202a'; g.fillRect(x + 8, y - 4, 5, 6); // the chimney
        g.fillStyle = '#f0e6b0'; g.fillRect(x + w - 4, y + 7, 3, 3); // the lamp
      } else {
        g.fillStyle = '#f0e6b0';
        for (let i = 4; i < w - 6; i += 8) g.fillRect(x + i, y + 6, 5, 5);
        g.fillStyle = '#1d4a3a'; g.fillRect(x + Math.floor(w / 2) - 3, y + 5, 6, 13); // the door
      }
    };
    // carriage doors line up with the boarding spot on the platform
    const pf = this.room.platform.x * TILE;
    car(tx + pf - 52, 40, false); car(tx + pf - 6, 28, false); car(tx + pf + 26, 30, true);
    g.restore();
  }

  exit() {
    audio.sfx('blip');
    this.game.fade(() => {
      this.game.pop();
      this.outside.player.dir = 'down';
    });
  }

  npcAt(x, y) { return this.npcs.find((n) => n.x === x && n.y === y); }

  interact() {
    const p = this.player, st = this.game.state;
    const [dx, dy] = DIRS[p.dir];
    let fx = p.x + dx, fy = p.y + dy;
    // talk across a counter, like at a reception desk
    if (this.room.tile(fx, fy) === T.COUNTER || this.room.tile(fx, fy) === T.DESK) { fx += dx; fy += dy; }
    const npc = this.npcAt(fx, fy);
    if (npc) {
      npc.dir = OPPOSITE[p.dir];
      npc.wait = 2.5;
      if (npc.role === 'scientist') {
        const g = this.game;
        const menu = () => g.push(new ChoiceScene(g, {
          x: 60, y: 4, w: 112, size: 7, lineH: 13,
          options: ['PUBLISH', 'TREE OF LIFE', 'FUNDING?', 'BYE'],
          onSelect: (i) => {
            if (i === 0) g.say(['Let me run your DNA samples and send your hypotheses to peer review.'], () => askConfidence(g, () => askReporting(g, () => publishNotes(g, this.town))));
            if (i === 1) g.push(new TreeScene(g));
            if (i === 2) g.say(['Grant applications are online now. Use the GRANTS computer by the door of any town LIBRARY (purple roof).'], menu);
          },
        }));
        g.say(['Hello, researcher! How can the station help you today?'], menu);
        return;
      }
      if (npc.role === 'guildmaster') { talkGuild(this.game, this.town, this.building); return; }
      if (npc.role === 'assessor') { openAssessment(this.game); return; }
      if (npc.role === 'librarian') { openLibrarian(this.game, this.town); return; }
      if (npc.role === 'teacher') { openTeacher(this.game, this.town); return; }
      if (npc.role === 'creator') { openCreator(this.game); return; }
      if (npc.role === 'clerk') { openMarket(this.game, this.town); return; }
      if (npc.role === 'nurse') { openHospital(this.game, this.town); return; }
      if (npc.role === 'vetnurse') { openShelter(this.game, this.town); return; }
      if (npc.role === 'engineer') { openBiotech(this.game); return; }
      if (npc.role === 'ticket') { openTrain(this.game, this); return; }
      if (npc.role === 'ferry') { openFerry(this.game, this); return; }
      if (npc.role === 'fund') {
        const name = fundNameAt(this.game.world.seed, this.town.x, this.town.y).replace(/\b\w+/g, (w) => w[0] + w.slice(1).toLowerCase());
        this.game.say([`Welcome to the ${name}. We are the public agency that pays for research on this continent.`,
          'The prizes for your published papers and lineage links come from us, paid by the people of every town here.',
          'You can apply for a grant right here, or at any LIBRARY computer.'], () => openFunding(this.game));
        return;
      }
      if (npc.role === 'resident') {
        const giftKey = `gift:${this.room.key}`;
        st.gifts = st.gifts || {};
        if (this.room.gift && !st.gifts[giftKey]) {
          st.gifts[giftKey] = true;
          st.bag[this.room.gift] = (st.bag[this.room.gift] || 0) + 1;
          audio.sfx('item');
          this.game.say([...npc.lines, `"Here, take this for your research." You received 1 ${ITEM_NAMES[this.room.gift]}!`]);
          return;
        }
        if (storyTalk(this.game, { ...npc, lineSeed: `${this.room.key}@${npc.x},${npc.y}` }, this.town)) return;
        const lines = Math.random() < 0.5 ? npc.lines : npcLines(this.game.world, { ...npc, town: this.town }, this.game.state, ticks(this.game.state));
        this.game.say(lines, undefined, personName(hash32(npc.x, npc.y, this.room.key.length, (this.town?.x || 0) & 0xffff)));
        return;
      }
      this.game.say(npc.lines);
      return;
    }
    if (this.room.clue && [[p.x + dx, p.y + dy], [fx, fy]].some(([x, y]) => x === this.room.clue.x && y === this.room.clue.y)) { examineClue(this.game, this.building.prof); return; }
    if (this.room.tile(p.x + dx, p.y + dy) === T.MICROSCOPE || this.room.tile(fx, fy) === T.MICROSCOPE) { openMicroscope(this.game); return; }
    const win = [this.room.tile(p.x + dx, p.y + dy), this.room.tile(fx, fy)].includes(T.IWINDOW);
    const text = win ? windowView(this.game.state, this.town) : this.room.thing(p.x + dx, p.y + dy) || this.room.thing(fx, fy);
    if (text === 'TERMINAL') {
      const kind = this.room.terminalKind?.(p.x + dx, p.y + dy) || this.room.terminalKind?.(fx, fy);
      audio.sfx('blip');
      if (kind === 'skills') { openAssessment(this.game); return; }
      if (kind === 'grants') { this.game.say(['GRANTS COMPUTER. Choose a funder, then video-call their program officer about your research plan.'], () => openFunding(this.game)); return; }
      this.game.push(new ProfileScene(this.game));
      return;
    }
    if (this.room.library) {
      const sx = this.room.shelfTopic(p.x + dx, p.y + dy) ? p.x + dx : fx, sy = this.room.shelfTopic(p.x + dx, p.y + dy) ? p.y + dy : fy;
      if (text === 'SHELF') { const top = this.room.shelfTopic(sx, sy); if (top) { audio.sfx('blip'); openShelf(this.game, top); } return; }
      if (text === 'ARMCHAIR') { restInArmchair(this.game); return; }
      if (text === 'CHALK') { readChalkboard(this.game); return; }
    }
    if (text) this.game.say(text);
  }

  // ---------------------------------------------------------- drawing
  // Small rooms are centred; big ones (the library) scroll with the player.
  camera() {
    const room = this.room, W = room.W * TILE, H = room.H * TILE;
    const fit = (size, view, centre) => (size <= view ? Math.floor((view - size) / 2) : -Math.round(Math.max(0, Math.min(size - view, centre - view / 2))));
    return { ox: fit(W, 176, this.player.px() + TILE / 2), oy: fit(H, 144, this.player.py() + TILE / 2) };
  }

  draw(g) {
    const room = this.room, ts = this.game.tileset;
    const { ox, oy } = this.camera();
    const frame = Math.floor(this.time * 1.5) % 2;
    g.fillStyle = '#000';
    g.fillRect(0, 0, 176, 144);
    const floorT = room.floorT ?? (room.lab ? T.FLOOR_LAB : T.FLOOR), wallT = room.wallT ?? (room.lab ? T.IWALL_LAB : T.IWALL);
    const put = (t, x, y) => g.drawImage(ts, t * TILE, frame * TILE, TILE, TILE, ox + x * TILE, oy + y * TILE, TILE, TILE);
    for (let y = 0; y < room.H; y++) for (let x = 0; x < room.W; x++) {
      const t = room.tile(x, y);
      if (t !== floorT && t !== wallT) put(y === 0 ? wallT : floorT, x, y);
      put(t, x, y);
    }
    const ents = this.npcs.map((n) => ({ m: n, pal: n.pal }));
    if (!this.hidePlayer) ents.push({ m: this.player, pal: this.pal });
    ents.sort((a, b) => a.m.py() - b.m.py());
    if (this.train) this.drawTrain(g, ox, oy);
    for (const e of ents) g.drawImage(characterSprite(e.pal, e.m.dir, e.m.frame()), Math.round(ox + e.m.px()), Math.round(oy + e.m.py()) - 2);
  }

  drawUI(ui) {
    if (this.banner) {
      const w = ui.measure(this.banner.text, 7) + 14;
      ui.box(4, 4, w, 18);
      ui.text(this.banner.text, 11, 9, { size: 7 });
    }
  }
}
