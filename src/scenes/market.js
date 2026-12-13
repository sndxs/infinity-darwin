// Money, the market (buy supplies, sell spare remnants) and honoraria.
import { ChoiceScene } from './dialog.js';
import { audio } from '../audio.js';
import { evidence } from '../ecd/model.js';
import { speciesById, regionSpecies, dominantIndex, HABITATS, HAB_LIST } from '../species.js';
import { newIssue, getIssue } from '../gen/literature.js';

export const CURRENCY = 'cr';
export const START_MONEY = 60;
export const PRICES = { bait: 10, swab: 15, lens: 40, journal: 25, guide: 30 };
const NAMES = { bait: 'BAIT', swab: 'DNA SWAB', lens: 'LENS', journal: 'JOURNAL', guide: 'FIELD GUIDE' };
export const REMNANT_PRICE = 12;

export const money = (st) => (st.money ?? (st.money = START_MONEY));
export function addMoney(st, n) { st.money = money(st) + n; }

// A little box showing your balance, drawn on top of menus.
export function moneyBox(ui, st, x = 4, y = 4) {
  const t = `${money(st)} ${CURRENCY}`;
  const w = ui.measure(t, 7) + 14;
  ui.box(x, y, w, 18);
  ui.text(t, x + 7, y + 5, { size: 7, color: '#a06a10' });
}

// Remnants you hold more than once can be sold to collectors.
function spareRemnants(st) {
  const out = [];
  for (const [id, list] of Object.entries(st.remnants || {})) {
    const seen = new Set();
    list.forEach((k, i) => { if (seen.has(k)) out.push({ id, i, kind: k }); else seen.add(k); });
  }
  return out;
}

export function openMarket(game, town) {
  const st = game.state;
  const menu = () => game.push(new ChoiceScene(game, {
    x: 84, y: 4, w: 88, size: 7, lineH: 13,
    options: ['BUY', 'SELL SPARES', 'SELL SUPPLIES', 'BYE'],
    drawExtra: (ui) => moneyBox(ui, st),
    onSelect: (i) => {
      if (i === 0) buy();
      else if (i === 1) sell();
      else if (i === 2) sellSupplies();
    },
  }));
  const buy = (cursor = 0) => {
    const keys = Object.keys(PRICES);
    game.push(new ChoiceScene(game, {
      x: 52, y: 4, w: 120, size: 7, lineH: 13, cursor,
      options: [...keys.map((k) => `${NAMES[k].padEnd(9)}${String(PRICES[k]).padStart(3)} ${CURRENCY}`), 'BACK'],
      drawExtra: (ui, cur) => {
        moneyBox(ui, st, 4, 4);
        ui.box(4, 96, 168, 44);
        const k = keys[cur];
        const desc = { bait: 'Gives a specimen +3 patience.', swab: 'Collect a DNA sample in an encounter.', lens: 'Rules out one wrong hypothesis.', journal: 'A new journal issue with 3 papers.', guide: 'Which species live around this town, and in which habitat.' }[k];
        ui.text(desc || '', 12, 104, { size: 6 });
        if (k !== 'journal' && k !== 'guide') ui.text(`You have: ${st.bag[k] || 0}`, 12, 118, { size: 6, color: '#9a9488' });
      },
      onCancel: menu,
      onSelect: (j) => {
        if (j >= keys.length) return menu();
        const k = keys[j];
        if (money(st) < PRICES[k]) { game.say("You can't afford that. Publish papers or apply for a grant!", () => buy(j)); return; }
        addMoney(st, -PRICES[k]);
        audio.sfx('item');
        if (k === 'guide') {
          const pages = fieldGuide(st, town, game.world.origin);
          st.guides ||= [];
          if (town && !st.guides.includes(town.name)) st.guides.push(town.name);
          game.say(pages, () => buy(j));
          return;
        }
        if (k === 'journal') {
          const vol = newIssue(st);
          game.say(`You bought ${getIssue(st.seed, vol).journal}, vol ${vol}. Read it in your LIBRARY.`, () => buy(j));
          return;
        }
        st.bag[k] = (st.bag[k] || 0) + 1;
        buy(j);
      },
    }));
  };
  const sellSupplies = (cursor = 0) => {
    const keys = ['bait', 'swab', 'lens'];
    game.push(new ChoiceScene(game, {
      x: 52, y: 4, w: 120, size: 7, lineH: 13, cursor,
      options: [...keys.map((k) => `${NAMES[k].padEnd(9)}${String(PRICES[k] >> 1).padStart(3)} ${CURRENCY}`), 'BACK'],
      drawExtra: (ui, cur) => { moneyBox(ui, st, 4, 4); ui.box(4, 96, 168, 30); if (keys[cur]) ui.text(`The market pays half price. You have: ${st.bag[keys[cur]] || 0}`, 12, 106, { size: 6 }); },
      onCancel: menu,
      onSelect: (j) => {
        const k = keys[j];
        if (!k) return menu();
        if ((st.bag[k] || 0) <= 0) return game.say('You have none to sell.', () => sellSupplies(j));
        st.bag[k]--;
        addMoney(st, PRICES[k] >> 1);
        audio.sfx('item');
        sellSupplies(j);
      },
    }));
  };
  const sell = () => {
    const spare = spareRemnants(st);
    if (!spare.length) { game.say('The collector only buys duplicates: remnants you already have from that species.', menu); return; }
    const total = spare.length * REMNANT_PRICE;
    game.say([`A collector offers ${REMNANT_PRICE} ${CURRENCY} each for your ${spare.length} spare remnant${spare.length > 1 ? 's' : ''}.`, `Sold! +${total} ${CURRENCY}. (You keep one of each for your collection.)`], () => {
      for (const s of spare.sort((a, b) => b.i - a.i)) st.remnants[s.id].splice(s.i, 1);
      addMoney(st, total);
      audio.sfx('item');
      menu();
    });
  };
  game.say(['Welcome to the market! Field supplies for every researcher.'], menu);
}

export function remnantNames(st, id) { return [...new Set((st.remnants || {})[id] || [])]; }
export { speciesById, evidence };

// A FIELD GUIDE for the area around a town: per habitat, which species live
// there and which one is the most common. Knowing where to look is half the work.
export function fieldGuide(st, town, origin) {
  if (!town) return ['The guide covers this whole area... but which area? Ask again in a town.'];
  const pages = [`FIELD GUIDE to the ${town.name} area.`];
  const seen = (sp) => (st.journal?.[sp.id] ? '' : ' (new!)');
  for (const h of HAB_LIST) {
    const list = regionSpecies(st.seed, town.x, town.y, h, origin);
    const dom = dominantIndex(st.seed, town.x, town.y, h);
    pages.push(`${HABITATS[h].name.toUpperCase()}: mostly ${list[dom].name}${seen(list[dom])}; also ${list.filter((_, i) => i !== dom).map((s) => s.name + seen(s)).join(', ')}.`);
  }
  pages.push('Species stay in their habitat: the same kind of ground elsewhere may hold different species, but each habitat always has all four sciences.');
  return pages;
}
