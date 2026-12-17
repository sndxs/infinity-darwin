// Railway stations: travel quickly to other towns with a station, near and far.
// Farther stations mean more evolved generations of species (and pricier tickets).
import { REGION } from '../config.js';
import { TIER_DISTANCE } from '../species.js';
import { ChoiceScene } from './dialog.js';
import { audio } from '../audio.js';
import { money, addMoney, moneyBox, CURRENCY } from './market.js';
import { evidence, once, logEvent } from '../ecd/model.js';
import { saveGame } from '../save.js';

const COMPASS = (dx, dy) => {
  const a = Math.atan2(dy, dx) * 180 / Math.PI;
  return ['E', 'SE', 'S', 'SW', 'W', 'NW', 'N', 'NE'][Math.round(((a + 360) % 360) / 45) % 8];
};

// Stations reachable from `town`: the 4 nearest lines plus one EXPRESS far away.
export function destinations(world, town) {
  const rx0 = Math.floor(town.x / REGION), ry0 = Math.floor(town.y / REGION);
  const found = [];
  const R = 12;
  for (let ry = ry0 - R; ry <= ry0 + R; ry++) {
    for (let rx = rx0 - R; rx <= rx0 + R; rx++) {
      if (rx === rx0 && ry === ry0) continue;
      const t = world.node(rx, ry).town;
      if (!t || !t.train) continue;
      if (t === town) continue;
      if (world.node(rx, ry).continent !== world.node(rx0, ry0).continent) continue; // no railway across the sea
      const d = Math.hypot(rx - rx0, ry - ry0);
      found.push({ town: t, d, dir: COMPASS(rx - rx0, ry - ry0) });
    }
  }
  found.sort((a, b) => a.d - b.d);
  const near = found.slice(0, 4);
  const far = found.filter((f) => f.d >= 7);
  if (far.length) near.push({ ...far[Math.floor(far.length / 2)], express: true });
  // every station has a line to the capital
  const cap = found.find((f) => f.town.capital);
  if (cap && !near.some((f) => f.town === cap.town)) near.unshift(cap);
  return near.map((f) => ({ ...f, fare: Math.round(8 + f.d * (f.express ? 5 : 6)) }));
}

export function openTrain(game, interior) {
  const st = game.state;
  const here = interior.town;
  const list = destinations(game.world, here);
  if (!list.length) { game.say('The tracks are being repaired. No trains today.'); return; }
  const o = game.world.origin;
  const genOf = (t) => Math.floor(Math.hypot(t.x - o.x, t.y - o.y) / TIER_DISTANCE);
  // the end of the line: beyond it, only the sea (and older lineages on other continents)
  const far = (t) => Math.hypot(t.x - o.x, t.y - o.y);
  const edge = list.every((f) => far(f.town) <= far(here) + 20);
  const hello = edge
    ? ['Welcome aboard! This is as far out as the railway goes.', 'Beyond the coast lie other continents, with more evolved species. The rails do not cross the sea: you will have to SWIM (press A facing the water).', 'Where would you like to go?']
    : ['Welcome aboard! Where would you like to go?'];
  game.say(hello, () => game.push(new ChoiceScene(game, {
    x: 4, y: 26, w: 168, size: 6, lineH: 11,
    options: [...list.map((f) => `${f.express ? 'EXPRESS ' : ''}${f.town.name} ${f.dir}`.slice(0, 24)), 'CANCEL'],
    drawExtra: (ui, cur) => {
      moneyBox(ui, st);
      ui.text(`PASSES: ${st.bag.pass || 0}`, 110, 9, { size: 6 });
      list.forEach((f, i) => ui.text(`${f.fare}`, 150, 32 + i * 11, { size: 6, color: '#a06a10' }));
      const f = list[cur];
      ui.box(0, 104, 176, 40);
      if (f) {
        ui.text(`${Math.round(f.d * REGION)} tiles ${f.dir} - ${f.express ? 'express line' : 'local line'}`, 8, 110, { size: 6 });
        ui.text(`Fare ${f.fare} ${CURRENCY} or 1 PASS. Species there: GEN ${genOf(f.town)}`, 8, 121, { size: 6, color: '#9a9488' });
      }
    },
    onSelect: (i) => {
      const f = list[i];
      if (!f) return;
      const pay = () => {
        if ((st.bag.pass || 0) > 0) { st.bag.pass--; return 'You show your TRAIN PASS.'; }
        if (money(st) >= f.fare) { addMoney(st, -f.fare); return `You pay ${f.fare} ${CURRENCY}.`; }
        return null;
      };
      const how = pay();
      if (!how) { game.say(`The ticket costs ${f.fare} ${CURRENCY}. Publish papers or apply for funding at a LIBRARY computer.`); return; }
      game.say([how, `All aboard for ${f.town.name}!`], () => travel(game, interior, f.town));
    },
  })));
}

function travel(game, interior, town) {
  const st = game.state;
  const station = town.buildings.find((b) => b.train);
  const dest = { x: station.door.x, y: station.door.y + 1 };
  audio.sfx('confirm');
  game.fade(() => {
    // leave the station interior and arrive outside the destination station
    game.pop();
    interior.outside.teleport(dest.x, dest.y);
    interior.outside.player.dir = 'down';
    st.trips = (st.trips || 0) + 1;
    if (once(st, `town:${town.rx},${town.ry}`)) evidence(st, 'explore', true, `${town.name} (train)`);
    logEvent(st, `Took the train to ${town.name}`);
    saveGame(st);
    game.say([`Choo choo! After a long ride you arrive in ${town.name}.`]);
  }, 0.9);
}
