// The BIOTECH LAB: an engineer turns what you know about a species (rules,
// DNA) and what it left behind (remnants) into that species' own instrument.
// Instruments double as machines that turn remnants into products to sell.
import { ChoiceScene } from './dialog.js';
import { audio } from '../audio.js';
import { evidence, logEvent, once } from '../ecd/model.js';
import { moneyBox, money } from './market.js';
import { GADGETS, keyOfDisc, techLevel, techName, recipe, speciesKnowledge, missing, build, MAX_LEVEL,
  workableSpecies, runMachine, productName, productValue, lureCandidates, makeLure, LURE_COST } from '../gen/gadgets.js';
import { HABITATS, DISC_INFO } from '../species.js';
import { specimenSprite } from '../sprites.js';
import { saveGame } from '../save.js';

const MUTED = '#9a9488', GOOD = '#3a8a3a', BAD = '#b04030', BLUE = '#2a6e9a';
const ROWS = 7;

// A scrolling list of species with a detail panel.
class SpeciesList {
  constructor(game, { title, items, detail, onSelect, onBack, cursor = 0 }) {
    Object.assign(this, { game, title, items, detail, onSelect, onBack, cursor });
    this.opaque = false;
  }
  update() {
    const inp = this.game.input, n = this.items.length;
    if (inp.pressed('up')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.pressed('a')) { this.game.pop(); this.onSelect(this.items[this.cursor], this.cursor); }
    else if (inp.pressed('b')) { this.game.pop(); this.onBack?.(); }
  }
  drawUI(ui) {
    const st = this.game.state;
    ui.box(4, 4, 92, 136);
    ui.text(this.title, 10, 9, { size: 5, color: MUTED });
    const start = Math.max(0, Math.min(this.cursor - 3, this.items.length - ROWS));
    this.items.slice(start, start + ROWS).forEach((sp, k) => {
      const y = 20 + k * 16, lv = techLevel(st, sp.id);
      ui.sprite(specimenSprite(sp), 16, y + 11, 13);
      ui.text(sp.name, 26, y, { size: 6 });
      ui.text(lv ? `Lv${lv}` : sp.disc.slice(0, 4), 26, y + 7, { size: 4.5, color: lv ? GOOD : DISC_INFO[sp.disc].color });
      if (start + k === this.cursor) ui.cursor(5, y + 2);
    });
    if (this.items.length > ROWS) ui.text(`${this.cursor + 1}/${this.items.length}`, 90, 131, { size: 4.5, align: 'right', color: MUTED });
    ui.box(98, 4, 74, 136);
    this.detail(ui, this.items[this.cursor]);
    moneyBox(ui, st, 100, 120);
  }
}

export function openBiotech(game) {
  const st = game.state;
  const HOW = [
    'Nature has already solved most engineering problems. We copy the solutions, one species at a time.',
    'Every species can inspire its own instrument. Bring me its REMNANTS and the SCIENCE: established rules first, then its sequenced DNA.',
    'Level 3 also needs a remnant from a RELATIVE: the same family in another generation, farther away or closer to home.',
    'Each instrument is also a MACHINE: feed it more remnants of its species and it makes products the markets buy.',
    'If you know what a species eats, I can mix a scent LURE for it.',
  ];
  const menu = (cursor = 0) => game.push(new ChoiceScene(game, {
    x: 84, y: 4, w: 88, size: 7, lineH: 13, cursor,
    options: ['BUILD', 'MACHINES', 'MIX A LURE', 'HOW?', 'BYE'],
    drawExtra: (ui) => moneyBox(ui, st),
    onSelect: (i) => {
      if (i === 0) instruments();
      else if (i === 1) machines();
      else if (i === 2) lures();
      else if (i === 3) game.say(HOW, () => menu(3));
    },
  }));

  const wrapTo = (ui, text, y, size = 4.5, color) => {
    for (const l of ui.wrap(text, 64, size)) { ui.text(l, 102, y, { size, color }); y += 6; }
    return y;
  };

  const instruments = (cursor = 0) => {
    const items = workableSpecies(st);
    if (!items.length) { game.say(['You have nothing to work with yet.', 'Remnants turn up after encounters. Establish rules about a species and bring me its remnants.'], () => menu(0)); return; }
    game.push(new SpeciesList(game, {
      title: 'INSTRUMENTS', items, cursor,
      detail: (ui, sp) => {
        const lv = techLevel(st, sp.id), G = GADGETS[keyOfDisc(sp.disc)];
        let y = wrapTo(ui, techName(sp), 9, 5);
        y = wrapTo(ui, lv ? `Level ${lv}/${MAX_LEVEL}` : 'Not built yet', y + 1, 4.5, lv ? GOOD : MUTED);
        if (lv >= MAX_LEVEL) { wrapTo(ui, 'Fully upgraded!', y + 2, 4.5, GOOD); return; }
        y = wrapTo(ui, `Lv${lv + 1}: ${G.levels[lv]}; +${lv + 1} patience with ${sp.name}.`, y + 2, 4.5, BLUE);
        const R = recipe(sp, lv + 1), k = speciesKnowledge(st, sp);
        const row = (label, have, need) => { if (need) y = wrapTo(ui, `${label} ${Math.min(have, need)}/${need}`, y, 4.5, have >= need ? GOOD : BAD); };
        y += 2;
        row('remnants', k.parts, R.parts);
        row('rules', k.rules, R.rules);
        row('DNA', k.dna, R.dna);
        row('relative', k.kin, R.kin);
        row('cr', money(st), R.cost);
      },
      onBack: () => menu(0),
      onSelect: (sp, j) => {
        const miss = missing(st, sp);
        if (miss[0] === 'fully upgraded') return game.say(`${techName(sp)} is already at its best.`, () => instruments(j));
        if (miss.length) {
          evidence(st, 'tech_build', false, `${sp.name}: ${miss[0]}`);
          game.say([`Not yet. For the ${techName(sp)} you still need: ${miss.join(', ')}.`, hint(miss, sp)], () => instruments(j));
          return;
        }
        const used = build(st, sp);
        const lv = techLevel(st, sp.id);
        audio.sfx('fanfare');
        evidence(st, 'tech_build', true, `${techName(sp)} L${lv}`);
        logEvent(st, `Built ${techName(sp)} level ${lv}`);
        saveGame(st);
        game.say([
          `The engineer works the ${used.join(', ')} of the ${sp.name} into ${GADGETS[keyOfDisc(sp.disc)].idea}.`,
          `${techName(sp)} level ${lv}! ${GADGETS[keyOfDisc(sp.disc)].levels[lv - 1]}, and +${lv} patience with ${sp.name}.`,
          lv === 1 ? 'It also works as a MACHINE now: bring more of its remnants to make products.' : 'Its machine now makes more valuable products.',
        ], () => instruments(j));
      },
    }));
  };

  const hint = (miss, sp) => {
    const m = miss.join(' ');
    if (m.includes('relative')) return 'Relatives are the same family in another generation: look nearer to or farther from the first town.';
    if (m.includes('remnant')) return `Remnants turn up after encounters. ${sp.name} lives in ${HABITATS[sp.habitat]?.where || 'its plant patches'}.`;
    if (m.includes('rule')) return 'Establish its behaviours in encounters and publish them at a FIELD STATION.';
    if (m.includes('DNA')) return 'Take a DNA sample and have it sequenced at a FIELD STATION.';
    return 'Grants, papers and selling products bring credits.';
  };

  const machines = (cursor = 0) => {
    const items = workableSpecies(st).filter((sp) => techLevel(st, sp.id) > 0);
    if (!items.length) { game.say('Build an instrument first: every instrument doubles as a machine for its species.', () => menu(1)); return; }
    game.push(new SpeciesList(game, {
      title: 'MACHINES', items, cursor,
      detail: (ui, sp) => {
        const lv = techLevel(st, sp.id), have = st.remnants?.[sp.id] || [];
        let y = wrapTo(ui, `${techName(sp)} Lv${lv}`, 9, 5);
        y = wrapTo(ui, `1 remnant in, 1 product out, worth ${productValue(sp, lv)} cr.`, y + 2, 4.5, BLUE);
        y = wrapTo(ui, `Remnants here: ${have.length}`, y + 2, 4.5, have.length ? GOOD : BAD);
        if (have.length) wrapTo(ui, `Next: ${productName(sp, mostCommon(have))}`, y + 2, 4.5);
        wrapTo(ui, `Products held: ${(st.products || []).length}`, 108, 4.5, MUTED);
      },
      onBack: () => menu(1),
      onSelect: (sp, j) => {
        const item = runMachine(st, sp);
        if (!item) return game.say(`No ${sp.name} remnants left to process.`, () => machines(j));
        audio.sfx('item');
        logEvent(st, `Made ${productName(sp, item.kind)}`);
        saveGame(st);
        game.say(`The machine whirs... ${productName(sp, item.kind)} (${item.value} cr)! Sell it at any MARKET.`, () => machines(j));
      },
    }));
  };
  const mostCommon = (list) => {
    const c = {};
    list.forEach((k) => { c[k] = (c[k] || 0) + 1; });
    return Object.keys(c).sort((a, b) => c[b] - c[a])[0];
  };

  const lures = () => {
    const list = lureCandidates(st);
    if (!list.length) { game.say(['A lure needs the science first: establish what a species EATS (its feeding rule).', 'Then come back with 1 BAIT.'], () => menu(2)); return; }
    game.push(new SpeciesList(game, {
      title: 'LURES', items: list,
      detail: (ui, sp) => {
        let y = wrapTo(ui, `Lure for ${sp.name}`, 9, 5);
        y = wrapTo(ui, `Works in ${HABITATS[sp.habitat].where}.`, y + 2, 4.5, BLUE);
        y = wrapTo(ui, `Costs 1 BAIT (you have ${st.bag.bait || 0}) + ${LURE_COST} cr.`, y + 2, 4.5);
        if (st.lure) wrapTo(ui, '(replaces your current lure)', y + 2, 4.5, MUTED);
      },
      onBack: () => menu(2),
      onSelect: (sp) => {
        if ((st.bag.bait || 0) < 1) return game.say('You need 1 BAIT. The market sells it.', lures);
        if (money(st) < LURE_COST) return game.say(`You need ${LURE_COST} cr.`, lures);
        audio.sfx('item');
        const msg = makeLure(st, sp);
        logEvent(st, `Mixed a lure for ${sp.name}`);
        saveGame(st);
        game.say(msg, () => menu(2));
      },
    }));
  };

  if (once(st, 'biotech:hello2')) game.say(['Welcome to the BIOTECH LAB!', ...HOW], () => menu());
  else menu();
}
