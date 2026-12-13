// The BIOTECH LAB: an engineer turns remnants + established science into
// instruments, and mixes scent lures from bait and known diets.
import { ChoiceScene } from './dialog.js';
import { audio } from '../audio.js';
import { evidence, logEvent, once } from '../ecd/model.js';
import { moneyBox, money } from './market.js';
import { GADGETS, GADGET_KEYS, RECIPE, gadgetLevel, missing, build, discKnowledge, lureCandidates, makeLure, LURE_COST } from '../gen/gadgets.js';
import { HABITATS } from '../species.js';
import { saveGame } from '../save.js';

const MUTED = '#9a9488';

export function openBiotech(game) {
  const st = game.state;
  const first = once(st, 'biotech:hello');
  const menu = (cursor = 0) => game.push(new ChoiceScene(game, {
    x: 84, y: 4, w: 88, size: 7, lineH: 13, cursor,
    options: ['BUILD', 'MIX A LURE', 'HOW?', 'BYE'],
    drawExtra: (ui) => moneyBox(ui, st),
    onSelect: (i) => {
      if (i === 0) gadgets();
      else if (i === 1) lures();
      else if (i === 2) game.say(HOW, () => menu(2));
    },
  }));
  const HOW = [
    'Nature has already solved most engineering problems. We copy the solutions.',
    'Bring me REMNANTS (feathers, scales, crystal shards...) and the SCIENCE behind them.',
    'Each discipline inspires one instrument. Better versions need more parts, rarer parts from evolved lineages, more established rules and sequenced DNA.',
    'If you know what a species eats (an established FEEDING rule), I can mix a scent LURE. It only works where that species lives.',
  ];

  const gadgets = (cursor = 0) => game.push(new ChoiceScene(game, {
    x: 4, y: 4, w: 120, size: 6, lineH: 11, cursor,
    options: [...GADGET_KEYS.map((k) => GADGETS[k].name), 'BACK'],
    drawExtra: (ui, cur) => {
      moneyBox(ui, st, 128, 4);
      GADGET_KEYS.forEach((k, i) => ui.text(`Lv${gadgetLevel(st, k)}`, 118, 10 + i * 11, { size: 5, align: 'right', color: gadgetLevel(st, k) ? '#3a8a3a' : MUTED }));
      ui.box(4, 66, 168, 74);
      const key = GADGET_KEYS[cur];
      if (!key) return;
      const G = GADGETS[key], lv = gadgetLevel(st, key);
      const k = discKnowledge(st, G.disc);
      let y = 71;
      for (const l of ui.wrap(G.idea, 156, 5)) { ui.text(l, 10, y, { size: 5 }); y += 7; }
      if (lv < RECIPE.length) {
        const R = RECIPE[lv];
        ui.text(`LEVEL ${lv + 1}: ${G.levels[lv]}`, 10, y + 1, { size: 5, color: '#2a6e9a' }); y += 9;
        const row = (label, have, need) => { ui.text(`${label} ${have}/${need}`, 10, y, { size: 5, color: have >= need ? '#3a8a3a' : '#b04030' }); y += 7; };
        row(`${G.disc} remnants`, k.parts.length, R.parts);
        row('established rules', k.rules, R.rules);
        if (R.dna) row('sequenced species', k.dna, R.dna);
        if (R.rare) row('rare remnant (gen 1+)', k.parts.some((p) => p.tier >= 1) ? 1 : 0, 1);
        row('credits', money(st), R.cost);
      } else ui.text('Fully upgraded!', 10, y + 1, { size: 5, color: '#3a8a3a' });
    },
    onCancel: () => menu(0),
    onSelect: (j) => {
      const key = GADGET_KEYS[j];
      if (!key) return menu(0);
      const miss = missing(st, key);
      if (miss.length) {
        evidence(st, 'tech_build', false, `${key}: ${miss[0]}`);
        game.say([`Not yet. You still need: ${miss.join(', ')}.`, missHint(miss)], () => gadgets(j));
        return;
      }
      const used = build(st, key);
      const G = GADGETS[key], lv = gadgetLevel(st, key);
      audio.sfx('fanfare');
      evidence(st, 'tech_build', true, `${G.name} L${lv}`);
      logEvent(st, `Built ${G.name} level ${lv}`);
      saveGame(st);
      game.say([
        `The engineer works with the ${used.map((u) => u.kind).slice(0, 3).join(', ')}${used.length > 3 ? '...' : ''} and your notes.`,
        `${G.name} level ${lv}: ${G.levels[lv - 1]}!`,
      ], () => gadgets(j));
    },
  }));

  const missHint = (miss) => {
    const m = miss.join(' ');
    if (m.includes('remnant')) return 'Remnants turn up after encounters. Species of this discipline live in every habitat: grass, ferns, scrub and water.';
    if (m.includes('rule')) return 'Establish rules in encounters and publish them at a FIELD STATION.';
    if (m.includes('sequenced')) return 'Take DNA samples and have them sequenced at a FIELD STATION.';
    return 'Grants and papers bring credits. The market buys your spare things.';
  };

  const lures = () => {
    const list = lureCandidates(st);
    if (!list.length) { game.say(['A lure needs the science first: establish what a species EATS (its feeding rule).', 'Then come back with 1 BAIT.'], () => menu(1)); return; }
    game.push(new ChoiceScene(game, {
      x: 4, y: 4, w: 120, size: 6, lineH: 11,
      options: [...list.slice(0, 8).map((sp) => sp.name), 'BACK'],
      drawExtra: (ui, cur) => {
        moneyBox(ui, st, 128, 4);
        const sp = list[cur];
        ui.box(4, 104, 168, 36);
        if (!sp) return;
        ui.text(`Lives in: ${HABITATS[sp.habitat].where}`, 10, 110, { size: 5 });
        ui.text(`Costs 1 BAIT (you have ${st.bag.bait || 0}) + ${LURE_COST} cr`, 10, 119, { size: 5, color: MUTED });
        if (st.lure) ui.text('(replaces your current lure)', 10, 128, { size: 5, color: MUTED });
      },
      onCancel: () => menu(1),
      onSelect: (j) => {
        const sp = list[j];
        if (!sp) return menu(1);
        if ((st.bag.bait || 0) < 1) return game.say('You need 1 BAIT. The market sells it.', lures);
        if (money(st) < LURE_COST) return game.say(`You need ${LURE_COST} cr.`, lures);
        audio.sfx('item');
        const msg = makeLure(st, sp);
        logEvent(st, `Mixed a lure for ${sp.name}`);
        saveGame(st);
        game.say(msg, () => menu(1));
      },
    }));
  };

  if (first) game.say(['Welcome to the BIOTECH LAB!', ...HOW], () => menu());
  else menu();
}
