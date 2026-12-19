// Walking around the infinite world.
import { flowWeight } from '../ecd/flow.js';
import { ticks, timeOf, skyTint, darkness, seasonTileset, timeWeight, advance, localSeason, weatherOf } from '../clock.js';
import { TILE, VIEW_W, VIEW_H, CHUNK, REGION, STEP_TIME, RUN_TIME, ENCOUNTER_RATE } from '../config.js';
import { T, isSolid } from '../tiles.js';
import { Mover, DIRS, OPPOSITE } from '../entities.js';
import { characterSprite, supplySprite, specimenSprite } from '../sprites.js';
import { petSpecies, openPetMenu, drawSpirit, spiritHue, petHealth } from '../pet.js';
import { drawTiles } from '../render.js';
import { drawArchitecture } from '../architecture.js';
import { keepClear } from '../clearway.js';
import { getPrefs, speak } from '../prefs.js';
import { countEncounter, startDay, fieldDebrief, planOptions, setPlan, planReminder, planMet } from '../debrief.js';
import { cultureOfContinent } from '../gen/culture.js';
import { RNG, hash32 } from '../rng.js';
import { wildSpecies, focusedSpecies, plantAt, speciesById, HABITATS, DISCIPLINES } from '../species.js';
import { ChoiceScene } from './dialog.js';
import { fx as techFx, stepTech } from '../gen/gadgets.js';
import { stepFarms } from '../gen/farming.js';
import { hasStatus, activeStatuses, catchStatus, STATUSES } from '../gen/medicine.js';
import { makeIndividual } from '../behaviours.js';
import { npcLines } from '../gen/dialogue.js';
import { wanderersOf, wandererTalk } from '../gen/wanderers.js';
import { darwinTick, idleDarwin, talkToDarwin } from '../darwin.js';
import { InteriorScene } from './interior.js';
import { saveGame, savedAt, SAVE_FAILED, sittingStart } from '../save.js';
import { breakDue } from '../breaks.js';
import { personName } from '../gen/people.js';
import { EncounterScene } from './encounter.js';
import { audio } from '../audio.js';
import { T as tr, CJK } from '../i18n.js'; // T here is the tile table
import { evidence, once, logEvent, progressNews } from '../ecd/model.js';
import { openStartMenu, toolUsed } from './menu.js';
import { MapScene } from './map.js';
import { UnderwaterScene } from './underwater.js';
import { isOcean, continentAt } from '../gen/geo.js';
import { stepCommunities } from '../gen/community.js';
import { guildInteract, canopyStep, canClimb, TREE_TILES, storyTalk, glitchStep, codeLifeStep, findHidden } from './guild.js';
import { hiddenAt } from '../gen/secrets.js';
import { drawCodeVision, readTile } from './code.js';
import { isMember, PROFS } from '../gen/professions.js';
import { surpriseTick, surpriseMod } from '../gen/surprises.js';

import { playerPal } from '../avatar.js';
import { openBoard } from './quests.js';
import { questEvent, questState } from '../gen/quests.js';
const ITEM_NAMES = { bait: 'BAIT', lens: 'LENS', swab: 'DNA SWAB' };
// Encounter tiles: each habitat has its own.
export const HAB_TILE = { [T.TALL]: 'grass', [T.FERN]: 'forest', [T.SCRUB]: 'desert', [T.WATER]: 'water',
  [T.SNOWBUSH]: 'snow', [T.REEDS]: 'swamp', [T.JUNGLE]: 'jungle', [T.DRYGRASS]: 'grass', [T.KELP]: 'reef' };
const COVER = new Set([T.TALL, T.FERN, T.SCRUB]);
// a guild hides behind an ordinary shop: its sign shows only the shop (the town's sign says the same)
const LABELS = (b) => (b.lab ? 'FIELD STATION' : b.test ? 'LIBRARY' : b.shop ? 'MARKET' : b.train ? 'RAILWAY' : b.tower ? 'DARWIN TOWER' : b.bio ? 'BIOTECH LAB' : b.hospital ? 'HOSPITAL' : b.shelter ? 'ANIMAL SHELTER' : b.museum ? 'MUSEUM' : b.fund ? 'SCIENCE FUND' : b.prof ? PROFS[b.prof].front : b.boat ? 'HARBOUR' : '');

// An active scent lure for this habitat, if any.
export function activeLure(st, habitat) {
  if (!st.lure || st.lure.until <= ticks(st)) return null;
  const sp = speciesById(st.seed, st.lure.sp);
  return sp.habitat === habitat ? sp : null;
}

export class OverworldScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    sittingStart(game); // for the THIS SITTING summary on SAVE (cycle 88)
    // music changes with the place: each town and each continent has its own
    // songs; cold and rainy continents play in minor, the open sea is ambient
    this.music = () => {
      const p = this.player;
      if (this.currentTown) return `town|${this.currentTown.name}`;
      const at = `${p.x},${p.y},${p.swimming}`;
      if (this._musAt !== at) {
        this._musAt = at;
        if (p.swimming && isOcean(this.world.seed, p.x, p.y)) this._mus = 'sea|surface';
        else {
          const c = continentAt(this.world.seed, p.x, p.y);
          this._mus = `field|${c.i},${c.j}|${['cold', 'frozen', 'rainy'].includes(c.climate) ? 'minor' : 'major'}`;
        }
      }
      return this._mus;
    };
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

  // a banner lasts 2.5 s: READ ALOUD says it too, so nobody misses it (cycle 96)
  // A banner that names several things ("Farms: ...") gets them as a list:
  // one line if it fits the screen, else one item per line (player report,
  // cycle 118: farm news ran off the right edge). Longer lists stay longer.
  showBanner(text, items = null) {
    const head = tr(text), list = (items || []).map((x) => tr(x));
    const one = list.length ? `${head}${CJK.test(head) ? "" : " "}${list.join(CJK.test(head) ? '，' : ', ')}` : head;
    const ui = this.game.ui;
    const lay = (size) => (ui.rawMeasure(one, size) <= 156 ? [one] : list.length ? [head, ...list.flatMap((x) => ui.wrap(`· ${x}`, 152, size))] : ui.wrap(one, 156, size));
    let size = 8, lines = lay(8);
    if (lines.length > 5) { size = 6; lines = lay(6); } // a long list: smaller letters, so all of it fits
    lines = lines.slice(0, 11);
    this.banner = { lines, size, t: 2.5 + 0.6 * (lines.length - 1) };
    speak(one);
  }
  say(pages, cb, speaker) { this.game.say(pages, cb, speaker); }

  // after the dusk debrief: pick tomorrow's research target (debrief.js)
  askPlan(st) {
    const opts = planOptions(st, 3);
    if (!opts.length) return;
    this.game.push(new ChoiceScene(this.game, {
      x: 8, y: 30, w: 160, size: 6, lineH: 11,
      options: [...opts.map((o) => `${o.name}: ${o.what}`.toUpperCase()), 'NO PLAN'],
      drawExtra: (ui) => { ui.box(8, 4, 160, 24); ui.text('A PLAN FOR TOMORROW?', 88, 9, { size: 6, align: 'center' }); ui.text('Choose what to study next, or no plan.', 88, 18, { size: 4.8, align: 'center', color: '#637268' }); },
      onSelect: (i) => {
        const o = opts[i];
        setPlan(st, o || null);
        if (o) this.say([`Plan made: WHEN you meet a ${o.name}, THEN ${o.then}.`, 'You will be reminded at dawn.']);
      },
    }));
  }

  npcsNear() {
    const rx = Math.floor(this.player.x / REGION), ry = Math.floor(this.player.y / REGION);
    const list = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
      const n = this.world.node(rx + i, ry + j);
      if (n.town) list.push(...this.world.townNPCs(n.town));
      list.push(...wanderersOf(this.world, n));
    }
    if (this.darwin) list.push(this.darwin);
    return list;
  }

  blocked(x, y, self) {
    const t = this.world.tile(x, y);
    if (t === T.WATER) { if (self !== this.player || !this.player.swimming) return true; }
    else if (self === this.player && TREE_TILES.has(t) && canClimb(this.game.state) && !this.world.townAtTile(x, y)) { /* the entomologist climbs */ }
    else if (isSolid(t)) return true;
    if (this.world.itemAt(x, y)) return true;
    if (self !== this.player && this.player.x === x && this.player.y === y) return true;
    for (const n of this.npcs) if (n !== self && n.x === x && n.y === y) return true;
    return false;
  }

  update(dt) {
    this.time += dt;
    if (this.ride) { this.stepRide(dt); return; }
    this.npcs = this.npcsNear();
    darwinTick(this);
    surpriseTick(this);
    if (this.game.top !== this) return;
    for (const n of this.npcs) n.darwin ? idleDarwin(n, dt) : this.updateNPC(n, dt);
    if (this.banner && (this.banner.t -= dt) <= 0) this.banner = null;

    const p = this.player, inp = this.game.input;
    this.petFollow(dt);
    if (p.moving) {
      if (!p.advance(dt)) return;
      this.onStep();
      if (this.game.top !== this) return;
    }
    // finished adventures announce themselves once you are back in control
    const Q = this.game.state.quests;
    if (Q?.msgs?.length) { const m = Q.msgs.splice(0); audio.sfx('fanfare'); this.game.say(m); saveGame(this.game.state); return; }
    // meaningful changes in the ECD assessment: XP gained, new levels, new titles
    if ((this.newsAt = (this.newsAt || 0) - dt) <= 0) {
      this.newsAt = 0.5;
      const news = progressNews(this.game.state, DISCIPLINES);
      if (news.length) { audio.sfx(news.some((l) => l.startsWith('NEW TITLE')) ? 'fanfare' : 'confirm'); this.game.say(news); saveGame(this.game.state); return; }
    }
    if (inp.pressed('debug')) this.game.debug = !this.game.debug;
    if (inp.pressed('start')) { openStartMenu(this.game, this); return; }
    if (inp.pressed('code') && isMember(this.game.state, 'cs')) {
      const st = this.game.state;
      st.codeVision = !st.codeVision;
      if (st.codeVision) { logEvent(st, 'Code vision on'); audio.sfx('item'); }
      return;
    }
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
      const st = this.game.state, F = techFx(st);
      const fever = hasStatus(st, 'fever'), chill = hasStatus(st, 'chill');
      const next = this.world.tile(p.x + dx, p.y + dy);
      const cover = HAB_TILE[next] || (next === T.SAND ? 'desert' : null);
      let run = inp.down('run') && (!p.swimming || F.swim >= 3);
      if (!p.swimming && cover && F.stride.has(cover)) run = true; // technology that lets you glide through cover
      if (fever) run = false;
      let k = 1;
      if (p.swimming) k = (F.swim >= 1 ? 1 : 1.6) * (chill ? 1.4 : 1);
      if (fever) k *= 1.4;
      p.start(dx, dy, (run ? RUN_TIME : STEP_TIME) * k);
      this.running = run && inp.down('run'); // hurrying through cover startles fewer creatures
      this.justMoved = true;
    } else {
      this.justMoved = false;
      // walking into someone: after a moment they make way
      const who = this.npcs.find((n) => n.x === p.x + dx && n.y === p.y + dy && !n.moving && !n.darwin);
      if (who) { this.pushT = (this.pushT || 0) + dt; if (this.pushT > 0.35) { this.pushT = 0; this.stepAside(who); } } else this.pushT = 0;
      if (d === 'up' && this.world.tile(p.x, p.y - 1) === T.DOOR) this.enter(p.x, p.y - 1);
    }
  }

  // Walk through a door into the building's interior.
  enter(dx, dy) {
    const at = this.world.buildingAt(dx, dy);
    if (!at) return;
    const { town, b } = at;
    this.player.dir = 'up';
    audio.sfx('blip');
    this.game.fade(() => this.game.push(new InteriorScene(this.game, this, town, b, playerPal(this.game.state))));
  }

  // your friend follows one tile behind you
  petFollow(dt) {
    const st = this.game.state, p = this.player;
    if (!st.pet) { this.petM = null; return; }
    const m = (this.petM ||= new Mover(p.fromX, p.fromY, p.dir));
    m.advance(dt);
    if (m.moving) return;
    const dx = p.fromX - m.x, dy = p.fromY - m.y;
    if (!dx && !dy) return;
    if (Math.abs(dx) + Math.abs(dy) === 1) {
      m.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
      m.start(dx, dy, p.moving ? p.dur : STEP_TIME);
    } else m.place(p.fromX, p.fromY);
  }

  onStep() {
    const p = this.player, st = this.game.state;
    const here = this.world.tile(p.x, p.y);
    if (p.swimming && here !== T.WATER) { p.swimming = false; if (here !== T.BRIDGE) this.showBanner('Back on land'); }
    st.player = { x: p.x, y: p.y, dir: p.dir, swim: p.swimming };
    st.steps++;
    ticks(st); st.clock++;
    this.clockNews(st);
    { const b = breakDue(this.game); if (b) { saveGame(st); this.say(b); } }
    // technology that works while you walk, and illnesses that wear off
    const gains = stepTech(st);
    if (gains.length) this.showBanner('Your tech:', gains);
    const petIll = petHealth(st);
    if (petIll) this.say(petIll);
    const crops = stepFarms(st);
    if (crops.length) this.showBanner('Farms:', crops);
    const kin = stepCommunities(st, this.world);
    if (kin.length) this.showBanner('Community:', kin);
    for (const k of Object.keys(st.status || {})) if (!hasStatus(st, k)) { delete st.status[k]; this.showBanner(`${STATUSES[k].name} wore off`); }
    this.swimSteps = p.swimming ? (this.swimSteps || 0) + 1 : 0;
    if (this.swimSteps === (localSeason(st).cold ? 20 : 45)) { const ill = catchStatus(st, 'chill', localSeason(st).cold ? 0.95 : 0.7); if (ill) this.say(['The water is cold...', ill]); }
    // crossing into another continent, or out onto the open sea
    const cont = continentAt(this.world.seed, p.x, p.y);
    if (cont !== this.continent) {
      const first = this.continent !== undefined;
      this.continent = cont;
      if (first) {
        this.showBanner(cont.home ? `${cont.name} (home)` : `${cont.name} (${cont.climate})`);
        if (!cont.home && once(st, `continent:${cont.i},${cont.j}`)) {
          logEvent(st, `Reached the continent of ${cont.name}`);
          evidence(st, 'explore', true, cont.name);
          this.say([`LAND HO! You reach ${cont.name}, a ${cont.climate} continent.`, 'Its plants and animals are not the ones from home: a whole new tree of life for science to map.', cultureOfContinent(this.world.seed, cont).describe,
            ...(once(st, 'continent:people') ? [`People have lived on ${cont.name} for thousands of years. Among themselves they speak their own language and call the creatures by their own names; with travellers they use the trade tongue of the harbours, as you do.`] : [])]);
        }
      }
    }
    const sea = p.swimming && isOcean(this.world.seed, p.x, p.y);
    if (sea && !this.atSea) { this.showBanner('Open sea - A: snorkel'); if (once(st, 'sea:first')) this.say(['The open sea! The water is deep and clear.', 'Press A while swimming to SNORKEL: there is a whole world down there.']); }
    this.atSea = sea;
    const town = this.world.townAtTile(p.x, p.y);
    if (town !== this.currentTown) {
      this.currentTown = town;
      if (town) {
        this.showBanner(town.name);
        if (once(st, `town:${town.rx},${town.ry}`)) { evidence(st, 'explore', true, town.name); logEvent(st, `Arrived in ${town.name}`); }
        questEvent(st, 'town', { town });
      }
    }
    // a silent autosave failure would make the SAVED mark a lie: say it once (cycle 80)
    if (++this.stepsSinceSave >= 40) { this.stepsSinceSave = 0; if (!saveGame(st) && !this.game.saveWarned) { this.game.saveWarned = true; this.say(SAVE_FAILED); } }
    if (canopyStep(this, here)) return;
    if (glitchStep(this) || codeLifeStep(this)) return;
    const hab = HAB_TILE[here];
    if (hab && (hab !== 'water' || p.swimming)) {
      const lure = activeLure(st, hab);
      const F = techFx(st);
      let rate = hab === 'water' ? ENCOUNTER_RATE * (F.swim >= 2 ? 1.2 : 0.8) : ENCOUNTER_RATE;
      rate *= F.attract[hab] || 1;
      if (this.running) rate *= 0.4; // travelling in a hurry: SHIFT through cover meets fewer creatures
      const M = surpriseMod(st);
      if (M?.rate) rate *= M.rate;
      if (lure) rate = 0.3;
      if (weatherOf(st) === 'rain' || weatherOf(st) === 'snow') rate *= 0.6; // most creatures shelter from the rain
      if ((st.buffs?.smoke || 0) > ticks(st)) rate = 0; // SMOKE CLOUD: nothing comes near, lure or not
      if (Math.random() < rate) this.startEncounter(hab, lure, Math.min(0.9, (F.rare || 0) + (M?.rare || 0)));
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
    this.game.push(new EncounterScene(this.game, sp, { x, y }, () => saveGame(st), { group: [ind], revisit, habitat: 'plant', sickOk: !revisit }));
  }

  startEncounter(habitat = 'grass', lure = null, rare = 0) {
    const p = this.player, focus = this.game.state.focus || [];
    // FOCUS (set in the journal): only focus species show up; none here = no encounter
    if (!lure && focus.length) {
      const f = focusedSpecies(this.world.seed, p.x, p.y, habitat, this.world.origin, new RNG((Math.random() * 4294967296) >>> 0), focus);
      if (!f) {
        const key = `${Math.floor(p.x / REGION)},${Math.floor(p.y / REGION)},${habitat}`;
        if (this.focusTold !== key) { this.focusTold = key; this.showBanner('No FOCUS species here'); }
        return;
      }
      this.justMoved = false;
      this.game.push(new EncounterScene(this.game, f, { x: p.x, y: p.y }, () => saveGame(this.game.state), { habitat }));
      return;
    }
    // INTERLEAVING (cycle 53): a discipline you just met twice steps back, so
    // kinds of puzzle alternate instead of coming in blocks (Kornell & Bjork
    // 2008; Brunmair & Richter 2019; Firth et al. 2021)
    const lastDisc = this.game.state.recentDisc || [];
    const mix = (s) => [1, 0.7, 0.4][lastDisc.filter((d) => d === s.disc).length] ?? 0.4;
    const fit = (s) => flowWeight(this.game.state, s) * timeWeight(this.game.state, s) * mix(s);
    let sp = lure || wildSpecies(this.world.seed, p.x, p.y, habitat, this.world.origin, new RNG((Math.random() * 4294967296) >>> 0), rare, fit);
    // variety: the same species at most twice in a row (a lure still brings its species)
    const recent = (this.recentSp ||= []);
    for (let k = 0; !lure && k < 4 && recent.length >= 2 && recent.every((id) => id === sp.id); k++)
      sp = wildSpecies(this.world.seed, p.x, p.y, habitat, this.world.origin, new RNG((Math.random() * 4294967296) >>> 0), rare, fit);
    recent.push(sp.id);
    if (recent.length > 2) recent.shift();
    if (lure) { this.game.state.lure = null; evidence(this.game.state, 'lure_use', true, lure.name); } // used up when it works
    const rd = (this.game.state.recentDisc ||= []);
    rd.push(sp.disc);
    if (rd.length > 2) rd.shift();
    countEncounter(this.game.state, sp);
    if (planMet(this.game.state, sp)) this.showBanner('Your plan: a ' + sp.name + '!');
    this.justMoved = false;
    this.game.push(new EncounterScene(this.game, sp, { x: p.x, y: p.y }, () => saveGame(this.game.state), { habitat, lured: !!lure }));
  }

  // Nearest supply crate or rare plant within ~30 tiles (cached a few frames).
  nearest(_, kind) {
    const p = this.player, key = `${kind}:${p.x},${p.y}`;
    this.radarCache ||= {};
    if (this.radarCache[kind]?.key === key) return this.radarCache[kind].v;
    let best = null;
    const R = 30;
    if (kind === 'crate') {
      for (let cy = Math.floor((p.y - R) / CHUNK); cy <= Math.floor((p.y + R) / CHUNK); cy++)
        for (let cx = Math.floor((p.x - R) / CHUNK); cx <= Math.floor((p.x + R) / CHUNK); cx++)
          for (const it of this.world.getChunk(cx, cy).items) {
            if (this.world.picked[`${it.x},${it.y}`]) continue;
            const d = Math.abs(it.x - p.x) + Math.abs(it.y - p.y);
            if (!best || d < best.d) best = { x: it.x, y: it.y, d };
          }
    } else {
      for (let y = p.y - R; y <= p.y + R; y++) for (let x = p.x - R; x <= p.x + R; x++) {
        if (this.world.tile(x, y) !== T.FLORA) continue;
        const d = Math.abs(x - p.x) + Math.abs(y - p.y);
        if (!best || d < best.d) best = { x, y, d };
      }
    }
    let v = null;
    if (best) {
      const dx = best.x - p.x, dy = best.y - p.y;
      const arrow = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? '>' : '<') : (dy > 0 ? 'v' : '^');
      v = { arrow, dist: best.d };
    }
    this.radarCache[kind] = { key, v };
    return v;
  }

  snorkel() {
    this.game.push(new ChoiceScene(this.game, {
      x: 100, y: 60, w: 72, size: 7, lineH: 13, options: ['SNORKEL', 'STAY'],
      drawExtra: (ui) => { ui.box(4, 100, 168, 40); ui.wrap('The sea floor glints far below. Take a breath and dive?', 154, 6).forEach((l, k) => ui.text(l, 12, 107 + k * 9, { size: 6 })); },
      onSelect: (i) => { if (i === 0) { audio.sfx('blip'); this.game.fade(() => this.game.push(new UnderwaterScene(this.game, this))); } },
    }));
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

  // Roads, bridges, rails and the fronts of doors, signs and boards are
  // never where people stand (clearway.js).
  clearWay(x, y) { return keepClear((a, b) => this.world.tile(a, b), x, y); }

  // A tile an NPC may step onto. Wandering on its own it also keeps within
  // reach of home and never steps right next to you (so you can always walk
  // past); making way for you (roam false) it only needs a free, clear tile.
  npcCanStep(n, tx, ty, roam = true) {
    if (n.town) {
      const b = n.town.bounds;
      if (tx <= b.x0 || tx >= b.x1 || ty <= b.y0 || ty >= b.y1) return false;
    } else if (this.world.townAtTile(tx, ty)) return false; // wanderers stay out in the wild
    if (this.clearWay(tx, ty) || this.blocked(tx, ty, n)) return false;
    if (!roam) return true;
    const R = n.wanderer ? 4 : 3;
    if (Math.abs(tx - n.homeX) > R || Math.abs(ty - n.homeY) > R) return false;
    return Math.abs(tx - this.player.x) + Math.abs(ty - this.player.y) > 1;
  }

  // Step off the way: to the free tile nearest home (false if there is none).
  stepAside(n) {
    if (n.moving || n.darwin) return false;
    const opts = Object.entries(DIRS).map(([d, [dx, dy]]) => ({ d, dx, dy, x: n.x + dx, y: n.y + dy }))
      .filter((o) => this.npcCanStep(n, o.x, o.y, false))
      .sort((a, b) => (Math.abs(a.x - n.homeX) + Math.abs(a.y - n.homeY)) - (Math.abs(b.x - n.homeX) + Math.abs(b.y - n.homeY)));
    if (!opts.length) return false;
    const o = opts[0];
    n.dir = o.d; n.start(o.dx, o.dy, STEP_TIME * 1.2);
    n.wait = 2 + Math.random() * 2;
    return true;
  }

  // The first step of the shortest walk back into an NPC's home range (a
  // breadth-first search; roads may be walked along, never stood on).
  homeStep(n) {
    const R = n.wanderer ? 4 : 3, LIM = 24;
    const goal = (x, y) => Math.abs(x - n.homeX) <= R && Math.abs(y - n.homeY) <= R && !this.clearWay(x, y);
    const key = (x, y) => `${x},${y}`;
    const seen = new Map([[key(n.x, n.y), null]]);
    const q = [[n.x, n.y]];
    for (let qi = 0; qi < q.length && qi < 1500; qi++) {
      const [x, y] = q[qi];
      if (goal(x, y) && (x !== n.x || y !== n.y)) {
        let k = key(x, y), prev = seen.get(k);
        while (prev && prev.from !== key(n.x, n.y)) { k = prev.from; prev = seen.get(k); }
        return prev ? prev.d : null;
      }
      for (const [d, [dx, dy]] of Object.entries(DIRS)) {
        const nx = x + dx, ny = y + dy, k = key(nx, ny);
        if (seen.has(k) || Math.abs(nx - n.homeX) > LIM || Math.abs(ny - n.homeY) > LIM) continue;
        if (n.town) { const bb = n.town.bounds; if (nx <= bb.x0 || nx >= bb.x1 || ny <= bb.y0 || ny >= bb.y1) continue; }
        if (this.blocked(nx, ny, n)) continue;
        seen.set(k, { from: key(x, y), d });
        q.push([nx, ny]);
      }
    }
    return null;
  }

  updateNPC(n, dt) {
    if (n.moving) { n.advance(dt); return; }
    const R = n.wanderer ? 4 : 3;
    const away = Math.abs(n.x - n.homeX) > R || Math.abs(n.y - n.homeY) > R;
    const onWay = this.clearWay(n.x, n.y);
    // on a road or in a doorway: off it at once (to the side, or on toward
    // home); made way far from home: walk back
    if (onWay || away) {
      if (onWay && !away && this.stepAside(n)) return;
      if (n.wait > 0 && !onWay) { n.wait -= dt; return; }
      const d = this.homeStep(n);
      if (d) { const [dx, dy] = DIRS[d]; n.dir = d; n.start(dx, dy, STEP_TIME * 1.3); n.wait = 0.4; return; }
      if (onWay && this.stepAside(n)) return;
    }
    n.wait -= dt;
    if (n.wait > 0) return;
    n.wait = 1 + Math.random() * 2.5;
    const dirs = Object.keys(DIRS);
    const d = dirs[Math.floor(Math.random() * 4)];
    n.dir = d;
    if (Math.random() < 0.35) return; // just look around
    const [dx, dy] = DIRS[d];
    const tx = n.x + dx, ty = n.y + dy;
    if (this.npcCanStep(n, tx, ty)) n.start(dx, dy, STEP_TIME * 1.4);
  }

  interact() {
    const p = this.player, st = this.game.state;
    const [dx, dy] = DIRS[p.dir];
    const fx = p.x + dx, fy = p.y + dy;
    if (st.codeVision && isMember(st, 'cs')) { this.say(readTile(this, fx, fy)); return; }
    const npc = this.npcs.find((n) => n.x === fx && n.y === fy);
    if (npc?.darwin) { talkToDarwin(this); return; }
    const pm = this.petM;
    if (pm && st.pet && pm.x === fx && pm.y === fy && !pm.moving) { pm.dir = OPPOSITE[p.dir]; openPetMenu(this, ChoiceScene); return; }
    if (npc) {
      npc.dir = OPPOSITE[p.dir];
      npc.wait = 2;
      if (npc.wanderer) {
        const { pages, gift } = wandererTalk(this.world, st, npc);
        if (gift) audio.sfx('item');
        this.say(pages, undefined, `${npc.name || personName(npc.lineSeed)} \u00b7 ${npc.role || 'traveller'}`);
        return;
      }
      if (storyTalk(this, npc, npc.town)) return;
      this.say(npcLines(this.world, npc, this.game.state, ticks(this.game.state)), undefined, `${personName(npc.lineSeed)} \u00b7 ${npc.town?.name || 'local'}`);
      return;
    }
    const item = this.world.itemAt(fx, fy);
    if (item) {
      this.world.pickItem(item);
      const extra = Math.random() < techFx(st).forage;
      st.bag[item.kind] = (st.bag[item.kind] || 0) + (extra ? 2 : 1);
      audio.sfx('item');
      evidence(st, 'forage', true, ITEM_NAMES[item.kind]);
      this.say(`You found a supply crate. Inside: ${extra ? 2 : 1} ${ITEM_NAMES[item.kind]}!${extra ? ' (Your tech opened it carefully.)' : ''}`);
      return;
    }
    const hid = hiddenAt(this.world, fx, fy);
    if (hid && !p.swimming) { findHidden(this, hid); return; }
    const t = this.world.tile(fx, fy);
    if (t === T.FLORA) { this.studyPlant(fx, fy); return; }
    if (guildInteract(this, fx, fy, t)) return;
    if (t === T.BOARD_Q) { const town = this.world.townAtTile(fx, fy); if (town) { openBoard(this.game, town); return; } }
    if (t === T.SIGN) {
      const town = this.world.townAtTile(fx, fy);
      if (town) this.say(`${town.name.toUpperCase()}\n${town.tagline}`);
      return;
    }
    if (t === T.DOOR) { this.enter(fx, fy); return; }
    if (t === T.WATER && !p.swimming) this.swim(fx, fy);
    else if (p.swimming && isOcean(this.world.seed, p.x, p.y)) this.snorkel();
  }

  // ---------------------------------------------------------- drawing
  // dawn, dusk and a new season get a banner; the very first night and the
  // first change of season are explained once
  clockNews(st) {
    const now = { ...timeOf(st), local: localSeason(st) }, was = this.lastTime;
    this.lastTime = now;
    if (!was || now.day !== was.day) startDay(st); // the field day starts counting (debrief.js)
    if (!was) return;
    if (now.phase === 'DUSK' && was.phase !== 'DUSK') { const d = fieldDebrief(st); if (d) this.say(d, () => this.askPlan(st)); }
    if (now.phase === 'DAWN' && was.phase !== 'DAWN') { const r = planReminder(st); if (r) this.say(r); }
    const cont = now.local.cont, wasCont = was.local.cont;
    if (cont.i !== wasCont.i || cont.j !== wasCont.j) {
      if (now.local.name !== was.local.name) {
        this.showBanner(`Here it is ${now.local.name}`);
        if (once(st, 'clock:hemisphere')) this.say([`On ${cont.name} it is ${now.local.name.toLowerCase()}, not ${was.local.name.toLowerCase()}.`,
          now.local.south !== was.local.south ? 'This land lies on the other side of the world: when it is summer at home, it is winter here.'
            : 'Warm lands have no winter: their year is a WET season and a DRY season.']);
      }
    } else if (now.local.name !== was.local.name) {
      this.showBanner(`${now.local.name} begins`);
      if (once(st, 'clock:season')) this.say([`The season turns: ${now.local.name.toLowerCase()} has come.`, 'The leaves and grass change colour, and some creatures leave or come back: MIGRANTS leave in the lean season (winter, or the dry season in warm lands). Farms and gardens rest then too.', 'A good naturalist notes the date and the season with every observation.']);
    } else if (now.phase !== was.phase) {
      const msg = { DAWN: 'Dawn', DAY: 'Morning', DUSK: 'Dusk', NIGHT: 'Night falls' }[now.phase];
      this.showBanner(msg);
      if (now.phase === 'NIGHT' && once(st, 'clock:night')) this.say(['Night falls. Different creatures come out in the dark: some species are only active at NIGHT, others at dawn and dusk.', 'Town windows glow. Markets, stations and hospitals keep a NIGHT SHIFT, and you can rest in any building until it gets light.']);
    }
    const w = weatherOf(st);
    if (w !== this.lastWeather) {
      if (this.lastWeather && w !== 'clear') this.showBanner({ rain: 'Rain', snow: 'Snow', mist: 'Mist' }[w]);
      if ((w === 'rain' || w === 'snow') && once(st, 'clock:rain')) this.say(['It starts to rain. Most creatures take shelter: you will meet fewer of them until it clears.']);
      this.lastWeather = w;
    }
  }

  draw(g) {
    this.drawScene(g);
    // the sky over the land: warm at dawn and dusk, deep blue at night; town
    // windows light up in the dark
    const f = timeOf(this.game.state).f, tint = skyTint(f);
    this.drawWeather(g);
    if (!tint) return;
    g.fillStyle = tint;
    g.fillRect(0, 0, 176, 144);
    const dk = darkness(f), cam = this.cam;
    if (dk > 0.3 && cam) {
      const tx0 = Math.floor(cam.x / TILE), ty0 = Math.floor(cam.y / TILE);
      g.fillStyle = `rgba(255,214,120,${(0.75 * dk).toFixed(2)})`;
      for (let ty = ty0; ty <= ty0 + VIEW_H; ty++) for (let tx = tx0; tx <= tx0 + VIEW_W; tx++)
        if (this.world.tile(tx, ty) === T.WINDOW) g.fillRect(tx * TILE - cam.x + 3, ty * TILE - cam.y + 3, 10, 9);
    }
  }

  // rain, snow and dawn mist over the map (cycle 46)
  drawWeather(g) {
    if (!getPrefs().weather) return; // weather effects off (OPTIONS)
    const w = weatherOf(this.game.state);
    if (w === 'clear') return;
    if (w === 'mist') { g.fillStyle = 'rgba(235,240,245,0.32)'; g.fillRect(0, 0, 176, 144); return; }
    g.fillStyle = w === 'rain' ? 'rgba(40,60,90,0.18)' : 'rgba(220,230,240,0.12)';
    g.fillRect(0, 0, 176, 144);
    g.fillStyle = w === 'rain' ? 'rgba(200,220,255,0.7)' : 'rgba(255,255,255,0.9)';
    const t = this.time || 0;
    for (let k = 0; k < 60; k++) {
      const sx = (k * 53 + Math.floor(t * (w === 'rain' ? 40 : 8))) % 176, sy = (k * 97 + Math.floor(t * (w === 'rain' ? 160 : 24))) % 144;
      if (w === 'rain') g.fillRect(sx, sy, 1, 4); else g.fillRect(sx, sy, 2, 2);
    }
  }

  drawScene(g) {
    const p = this.player;
    const camX = Math.round(p.px() - 80), camY = Math.round(p.py() - 64);
    const frame = Math.floor(this.time * 1.5) % 2;
    const ts = seasonTileset(this.game.tileset, localSeason(this.game.state).si);
    drawTiles(g, this.world, ts, camX, camY, frame);
    drawArchitecture(g, this.world, ts, camX, camY, localSeason(this.game.state).si); // each continent builds its own way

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
    this.drawMooredBoats(g, camX, camY);
    if (this.ride && this.ride.kind !== 'walk') { for (const e of ents) g.drawImage(characterSprite(e.pal, e.m.dir, 0), Math.round(e.m.px() - camX), Math.round(e.m.py() - camY) - 2); this.drawRide(g, camX, camY); return; }
    ents.push({ m: p, pal: playerPal(this.game.state) });
    const fr = this.game.state.pet;
    // a town spirit floats, over water too; a creature friend waits on land
    if (this.petM && fr?.spirit) ents.push({ m: this.petM, spirit: fr });
    const petSp = this.petM && !fr?.spirit && !p.swimming && this.world.tile(this.petM.x, this.petM.y) !== T.WATER && petSpecies(this.game.state);
    if (petSp) ents.push({ m: this.petM, pet: petSp });
    ents.sort((a, b) => a.m.py() - b.m.py());
    for (const e of ents) {
      const sx = Math.round(e.m.px() - camX), sy = Math.round(e.m.py() - camY) - 2;
      if (sx < -16 || sy < -16 || sx > 176 || sy > 144) continue;
      if (e.spirit) {
        // on your own tile it floats by your shoulder, not over your face
        const near = e.m.x === p.x && e.m.y === p.y && !e.m.moving;
        drawSpirit(g, sx + (near ? 10 : 2), sy - (near ? 6 : 2), spiritHue(e.spirit), this.time, 1);
        continue;
      }
      if (e.pet) {
        // small and bouncy; it hops while it walks
        const joy = this.petJoy != null && this.time - this.petJoy < 1.6;
        const hop = e.m.moving ? Math.round(Math.sin(e.m.t * Math.PI) * 2) : joy ? Math.round(Math.abs(Math.sin(this.time * 9)) * 4) : (Math.floor(this.time * 2) % 2);
        if (joy) { g.fillStyle = '#d04050'; const hx = sx + 6, hy = sy - 4 - hop; g.fillRect(hx, hy, 2, 2); g.fillRect(hx + 3, hy, 2, 2); g.fillRect(hx, hy + 1, 5, 2); g.fillRect(hx + 1, hy + 3, 3, 1); g.fillRect(hx + 2, hy + 4, 1, 1); }
        const img = specimenSprite(e.pet);
        g.save();
        if (e.m.dir === 'left') { g.translate(sx + 16, 0); g.scale(-1, 1); g.drawImage(img, 2, sy + 4 - hop, 12, 12); }
        else g.drawImage(img, sx + 2, sy + 4 - hop, 12, 12);
        g.restore();
        continue;
      }
      if (e.m === p && p.swimming) {
        // only head and shoulders above the water, with a ripple
        g.drawImage(characterSprite(e.pal, e.m.dir, 0), 0, 0, 16, 10, sx, sy + 4, 16, 10);
        g.fillStyle = '#d8f0ff';
        g.fillRect(sx + 1 + (frame ? 1 : 0), sy + 14, 13, 1);
        continue;
      }
      g.drawImage(characterSprite(e.pal, e.m.dir, e.m.frame()), sx, sy);
      if (e.m.darwin && e.m.dir !== 'up') {
        // his famous white beard
        g.fillStyle = '#f4f2ea';
        const bx = e.m.dir === 'left' ? sx + 4 : e.m.dir === 'right' ? sx + 7 : sx + 5;
        g.fillRect(bx, sy + 6, 6, 3);
        g.fillRect(bx + 1, sy + 9, 4, 1);
      }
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
      for (const b of [...town.buildings, ...(town.boathouse ? [town.boathouse] : [])]) {
        const label = LABELS(b);
        if (!label) continue;
        const x = b.x * TILE - cam.x + (b.w || 4) * 8, y = (b.y + (b.h || 3) - 1) * TILE - cam.y - 5;
        if (x < -40 || x > 216 || y < -8 || y > 150) continue;
        const w = ui.measure(label, 4.5) + 6, tall = CJK.test(tr(label)); // CJK glyphs need a taller sign
        ui.rect(x - w / 2, y - (tall ? 2 : 1), w, tall ? 9 : 7, '#1d2b26');
        ui.text(label, x, y, { size: 4.5, align: 'center', color: '#f8f4e8' });
      }
    }
    if (this.ride && this.ride.kind !== 'walk') {
      const t = this.ride.kind === 'train' ? 'ON THE TRAIN - hold B: faster' : 'ON THE FERRY - hold B: faster', w = ui.measure(t, 5) + 6;
      ui.rect(4, 132, w, 9, '#1d2b26');
      ui.text(t, 7, 133, { size: 5, color: '#f8f4e8' });
      return;
    }
    // illnesses and radars
    const st = this.game.state;
    if (st.codeVision && isMember(st, 'cs')) { drawCodeVision(ui, this); return; }
    activeStatuses(st).forEach((k, i) => {
      const t = STATUSES[k].name, w = ui.measure(t, 5) + 6;
      ui.rect(172 - w, 4 + i * 9, w, 8, '#b04030');
      ui.text(t, 169, 5 + i * 9, { size: 5, align: 'right', color: '#ffffff' });
    });
    const F = techFx(st);
    const radar = [];
    if (F.crateRadar) radar.push(['CRATE', this.nearest((it) => it, 'crate')]);
    if (F.floraRadar) radar.push(['PLANT', this.nearest(null, 'flora')]);
    radar.filter(([, d]) => d).forEach(([label, d], i) => {
      const t = `${label} ${d.arrow} ${d.dist}`, w = ui.measure(t, 5) + 6;
      ui.rect(4, 130 - i * 9, w, 8, '#1d2b26');
      ui.text(t, 7, 131 - i * 9, { size: 5, color: '#f8f4e8' });
    });
    if (this.banner) {
      const L = this.banner.lines, size = this.banner.size || 8, lh = size + 3;
      const w = Math.min(168, Math.max(...L.map((l) => ui.rawMeasure(l, size))) + 16);
      ui.box(4, 4, w, 12 + size + (L.length - 1) * lh);
      L.forEach((l, k) => ui.text(l, 12, 10 + k * lh, { raw: true, size }));
    }
    // the date and the time of day, small, bottom right
    {
      const tm = timeOf(st), t = `${localSeason(st).short} ${tm.dayOfSeason} · ${tm.phase}`, w = ui.measure(t, 4.5) + 6;
      ui.rect(172 - w, 134, w, 7, '#1d2b26');
      ui.text(t, 169, 135, { size: 4.5, align: 'right', color: tm.phase === 'NIGHT' ? '#b8c8ff' : '#f8f4e8' });
      // SAVED, left of the date (cycle 63): visibility of system status
      // (Nielsen 1994; Shneiderman's "informative feedback"), so a child
      // knows it is safe to stop. At most once a minute, for 2 seconds.
      const now = performance.now(), at = savedAt();
      if (at && at !== this.saveSeen && now - (this.saveShown || -1e9) > 60000) { this.saveSeen = at; this.saveShown = now; }
      if (now - (this.saveShown || -1e9) < 2000) {
        const s = 'SAVED \u2713', sw = ui.measure(s, 4.5) + 6;
        ui.rect(170 - w - sw, 134, sw, 7, '#00805a');
        ui.text(s, 167 - w, 135, { size: 4.5, align: 'right', color: '#f8f4e8' });
      }
    }
    if (this.game.debug) {
      const p = this.player;
      ui.text(`${p.x},${p.y} ${this.world.biome(p.x, p.y)}`, 172, 134, { size: 6, align: 'right', color: '#ffffff' });
    }
  }

  // ---------------------------------------------------------- rides
  // A train or ferry trip, seen on the map: the vehicle runs along `path`
  // (tile points) and the camera follows it. Hold B to go faster.
  startRide(kind, path, done, opts = {}) {
    const cum = [0];
    for (let i = 1; i < path.length; i++) cum.push(cum[i - 1] + Math.hypot(path[i].x - path[i - 1].x, path[i].y - path[i - 1].y));
    const total = cum[cum.length - 1];
    const top = kind === 'train' ? Math.min(70, Math.max(18, total / 11)) : Math.min(45, Math.max(10, total / 13));
    this.ride = { kind, path, cum, total, top, s: 0, i: 0, done, smoke: [], face: 1, ...opts };
    if (kind !== 'walk') advance(this.game.state, total * 0.6); // the trip takes time
    this.banner = null;
    this.player.swimming = false;
    if (kind === 'walk') return; // you walk it, one tile at a time
    audio.sfx(kind === 'train' ? 'confirm' : 'item');
    this.placeRide();
  }
  rideAt(s) {
    const R = this.ride, P = R.path;
    s = Math.max(0, Math.min(R.total, s));
    let i = 1;
    while (i < P.length - 1 && R.cum[i] < s) i++;
    const a = P[i - 1], b = P[i], L = R.cum[i] - R.cum[i - 1] || 1, f = (s - R.cum[i - 1]) / L;
    const dx = b.x - a.x, dy = b.y - a.y;
    return { x: a.x + dx * f, y: a.y + dy * f, dir: Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 'right' : 'left') : (dy >= 0 ? 'down' : 'up'), dx, dy };
  }
  placeRide() {
    const q = this.rideAt(this.ride.s), p = this.player;
    p.x = p.fromX = q.x; p.y = p.fromY = q.y; p.t = 1; p.moving = false; p.dir = q.dir;
  }
  stepRide(dt) {
    const R = this.ride;
    if (R.kind === 'walk') {
      const p = this.player;
      if (p.moving) { p.advance(dt); return; }
      const next = R.path[++R.i];
      if (!next) { this.ride = null; R.done?.(); return; }
      const dx = next.x - p.x, dy = next.y - p.y;
      p.dir = dx > 0 ? 'right' : dx < 0 ? 'left' : dy > 0 ? 'down' : 'up';
      p.start(dx, dy, STEP_TIME);
      return;
    }
    // speed up out of the station, slow down into the next one
    const edge = Math.min(R.s, R.total - R.s);
    const v = Math.max(3, Math.min(R.top, 3 + edge * 2.2)) * (this.game.input.down('b') ? 3 : 1);
    R.s = Math.min(R.total, R.s + v * dt);
    if (R.kind === 'train' && (R.puff = (R.puff || 0) - dt) <= 0) { R.puff = 0.12; const q = this.rideAt(R.s); R.smoke.push({ x: q.x, y: q.y, t: 0 }); }
    for (const m of R.smoke) m.t += dt;
    R.smoke = R.smoke.filter((m) => m.t < 1.2);
    this.placeRide();
    if (R.s >= R.total) { const done = R.done; this.ride = null; this.player.place(Math.round(this.player.x), Math.round(this.player.y)); done?.(); }
  }
  drawRide(g, camX, camY) {
    const R = this.ride, TL = TILE;
    const at = (s) => { const q = this.rideAt(s); return { ...q, sx: Math.round(q.x * TL - camX), sy: Math.round(q.y * TL - camY) }; };
    if (R.kind === 'train') {
      // two carriages behind the engine, then the engine, and its smoke
      for (const k of [2, 1, 0]) {
        const q = at(R.s - k * 1.05);
        const hor = q.dir === 'left' || q.dir === 'right';
        const w = hor ? 15 : 11, h = hor ? 11 : 15, x = q.sx + (16 - w) / 2, y = q.sy + (16 - h) / 2 + 1;
        g.fillStyle = '#1d1d22'; g.fillRect(x, y + h - 2, w, 2); // wheels and shadow
        g.fillStyle = k === 0 ? '#3a3a48' : '#2f7a5e'; g.fillRect(x, y, w, h - 2);
        if (k === 0) {
          g.fillStyle = '#c83a2a'; // the red front of the engine
          if (q.dir === 'right') g.fillRect(x + w - 3, y, 3, h - 2); else if (q.dir === 'left') g.fillRect(x, y, 3, h - 2);
          else if (q.dir === 'down') g.fillRect(x, y + h - 5, w, 3); else g.fillRect(x, y, w, 3);
          g.fillStyle = '#20202a'; g.fillRect(x + w / 2 - 2, y + 2, 4, 4); // the chimney
        } else {
          g.fillStyle = '#f0e6b0'; // lit windows
          if (hor) for (let i = 2; i < w - 2; i += 4) g.fillRect(x + i, y + 2, 2, 3);
          else for (let i = 2; i < h - 4; i += 4) g.fillRect(x + 2, y + i, 3, 2);
        }
      }
      for (const m of R.smoke) {
        const sx = m.x * TL - camX + 8, sy = m.y * TL - camY + 2 - m.t * 10, r = 1.5 + m.t * 3;
        g.fillStyle = `rgba(240,240,236,${(0.8 * (1 - m.t / 1.2)).toFixed(2)})`;
        g.beginPath(); g.arc(sx, sy, r, 0, Math.PI * 2); g.fill();
      }
    } else {
      const q = at(R.s);
      if (Math.abs(q.dx) > 0.3 * Math.abs(q.dy)) R.face = q.dx >= 0 ? 1 : -1; // it keeps facing the way it last went sideways
      // the wake: foam trailing behind
      g.fillStyle = 'rgba(236,248,255,0.85)';
      for (let k = 1; k <= 5; k++) { const w2 = at(R.s - 0.7 - k * 0.45); g.fillRect(w2.sx + 8 - k - R.face * 6, w2.sy + 12 + (k % 2), 2 + k, 1); }
      this.drawBoat(g, q.sx, q.sy, R.face, true);
    }
  }
  // the ferry, seen from the side (like everything on the map): a wooden hull
  // with a red stripe, a white cabin at the stern, a flag, and you at the bow
  drawBoat(g, sx, sy, f, withPlayer) {
    const c = sx + 8, y = sy + Math.round(Math.sin(this.time * 4 + sx * 0.1));
    const r = (dx, yy, w, h, col) => { g.fillStyle = col; g.fillRect(f > 0 ? c + dx : c - dx - w, yy, w, h); };
    r(-11, y - 4, 1, 11, '#4a3020'); r(-14, y - 4, 3, 2, '#e04030'); // flagpole and flag
    r(-9, y + 2, 9, 6, '#f4f0e4'); r(-9, y + 1, 9, 1, '#3a3a48'); // the cabin
    r(-7, y + 3, 2, 2, '#2a4a8a'); r(-4, y + 3, 2, 2, '#2a4a8a');
    if (withPlayer) {
      const spr = characterSprite(playerPal(this.game.state), f > 0 ? 'right' : 'left', 0);
      g.drawImage(spr, 0, 0, 16, 11, Math.round(c - 8 + 5 * f), y - 3, 16, 11);
    }
    // the hull: the bow rakes forward, the stern is square
    r(-12, y + 8, 25, 1, '#b07a44');
    r(-12, y + 9, 24, 1, '#7a4422'); r(-12, y + 10, 23, 1, '#c83a2a');
    r(-11, y + 11, 21, 1, '#6a3a1e'); r(-10, y + 12, 18, 1, '#5a2e16');
    g.fillStyle = 'rgba(236,248,255,0.9)'; // foam at the waterline
    r(-12, y + 13, 3, 1, 'rgba(236,248,255,0.9)'); r(8, y + 13, 4, 1, 'rgba(236,248,255,0.9)');
  }
  // every harbour in view has its ferry moored at the end of the pier
  // (not the one you are sailing: that one is out at sea with you)
  drawMooredBoats(g, camX, camY) {
    const rx = Math.floor((camX / TILE + 5) / REGION), ry = Math.floor((camY / TILE + 4) / REGION);
    const R = this.ride?.kind === 'boat' ? this.ride : null;
    for (let i = rx - 1; i <= rx + 1; i++) for (let j = ry - 1; j <= ry + 1; j++) {
      const b = this.world.node(i, j).town?.boathouse, e = b?.berth;
      if (!e || (R && (R.from === e || R.to === e))) continue;
      const sx = e.x * TILE - camX, sy = e.y * TILE - camY;
      if (sx < -32 || sy < -32 || sx > 200 || sy > 160) continue;
      this.drawBoat(g, sx, sy, 1, false);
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
