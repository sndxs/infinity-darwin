// The BIOTECH LAB. Every family inspires one tech line with three items; the
// lab builds them from the family's PARTS plus what you know about it. Built
// lines double as machines (parts in, products out). ESSENCES from different
// species are mixed here into medicines and special items.
import { ChoiceScene } from './dialog.js';
import { audio } from '../audio.js';
import { evidence, logEvent, once } from '../ecd/model.js';
import { moneyBox, money } from './market.js';
import { lineOf, techLevel, familyName, RECIPE, familyKnowledge, missing, build, MAX_LEVEL, workableFamilies,
  runMachine, productValue, fx as techFx, fxText, essencePiles, essenceOf, essenceKnown, mix, mixResult, recipeById,
  lureCandidates, makeLure, LURE_COST } from '../gen/gadgets.js';
import { RECIPES } from '../gen/techdata.js';
import { HABITATS, DISC_INFO, getSpecies, speciesById } from '../species.js';
import { specimenSprite } from '../sprites.js';
import { saveGame } from '../save.js';
import { T as tr } from '../i18n.js';
import { MATS, knownReactions, has, react, matLabel } from '../gen/materials.js';

const MUTED = '#736e62', GOOD = '#357d35', BAD = '#b04030', BLUE = '#2a6e9a', INK = '#1d2b26';
const ROWS = 7;

// The species you know best in a family (for its picture and name).
function familyFace(st, family) {
  for (let t = 0; t < 8; t++) { const sp = getSpecies(st.seed, family, t); if (st.journal?.[sp.id]) return sp; }
  return getSpecies(st.seed, family, 0);
}

// A scrolling list with a detail panel on the right.
export class ListScene {
  constructor(game, o) {
    Object.assign(this, { cursor: 0, selected: new Set(), multi: false }, o, { game });
    this.opaque = false;
  }
  update() {
    const inp = this.game.input, n = this.items.length;
    if (inp.pressed('up')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % n;
    if (this.multi) {
      if (inp.pressed('a')) this.onToggle(this.cursor);
      else if (inp.pressed('start')) { this.game.pop(); this.onDone(); }
      else if (inp.pressed('b')) { this.game.pop(); this.onBack?.(); }
      return;
    }
    if (inp.pressed('a')) { this.game.pop(); this.onSelect(this.items[this.cursor], this.cursor); }
    else if (inp.pressed('b')) { this.game.pop(); this.onBack?.(); }
  }
  drawUI(ui) {
    ui.box(4, 4, 92, 136);
    ui.text(this.title, 10, 9, { size: 5, color: MUTED });
    const start = Math.max(0, Math.min(this.cursor - 3, this.items.length - ROWS));
    this.items.slice(start, start + ROWS).forEach((it, k) => {
      const y = 20 + k * 16, row = this.row(it);
      if (row.sp) ui.sprite(specimenSprite(row.sp), 16, y + 11, 13);
      ui.text(row.name, 26, y, { size: 6, color: this.selected.has(start + k) ? BLUE : INK });
      ui.text(row.sub, 26, y + 7, { size: 4.5, color: row.subColor || MUTED });
      if (start + k === this.cursor) ui.cursor(5, y + 2);
    });
    if (this.items.length > ROWS) ui.text(`${this.cursor + 1}/${this.items.length}`, 90, 131, { size: 4.5, align: 'right', color: MUTED });
    ui.box(98, 4, 74, 136);
    this.detail(ui, this.items[this.cursor]);
    moneyBox(ui, this.game.state, 100, 120);
  }
}

// Wraps text in the detail panel; returns the next y.
export const wrapTo = (ui, text, y, size = 4.5, color) => {
  for (const l of ui.wrap(text, 64, size)) { if (y > 114) return y; ui.text(l, 102, y, { size, color }); y += 6; }
  return y;
};

export function openBiotech(game) {
  const st = game.state;
  const HOW = [
    'Nature has solved most engineering problems already. We copy its solutions, one family of species at a time.',
    'Every family inspires its own line of technology: three different items, built one after another. Each item stays with you once built.',
    'An item needs the family\'s PARTS and its SCIENCE: established rules, then sequenced DNA, and for the third item parts from two relatives in the family (different splits).',
    'A built line is also a MACHINE: feed it more PARTS and it makes products the markets buy.',
    'ESSENCES are different: each has two chemical properties. Mix essences from different species and see what forms: medicines, special items...',
    'MATERIALS are real: farms give the materials of their field (elements, components, patterns, biological materials). Combine them at the BENCH.',
    'The whole list of technologies is in the TECH CATALOGUE on the game\'s website.',
  ];
  const menu = (cursor = 0) => game.push(new ChoiceScene(game, {
    x: 84, y: 4, w: 88, size: 7, lineH: 12, cursor,
    options: ['BUILD', 'MACHINES', 'MIX', 'LURE', 'MY TECH', 'BENCH', 'HOW?', 'BYE'],
    drawExtra: (ui) => moneyBox(ui, st),
    onSelect: (i) => [build_, machines, mixer, lures, catalogue, bench, () => game.say(HOW, () => menu(6))][i]?.(),
  }));

  // ---------------------------------------------------------- build
  const build_ = (cursor = 0) => {
    const items = workableFamilies(st);
    if (!items.length) { game.say(['You have nothing to work with yet.', 'Bring me PARTS of a species and establish a rule about it.'], () => menu(0)); return; }
    game.push(new ListScene(game, {
      title: 'TECH LINES', items, cursor,
      row: (fam) => {
        const lv = techLevel(st, fam), line = lineOf(st.seed, fam);
        return { sp: familyFace(st, fam), name: line.name, sub: lv ? `Lv${lv} · ${familyFace(st, fam).name}` : familyFace(st, fam).name, subColor: lv ? GOOD : DISC_INFO[familyFace(st, fam).disc].color };
      },
      detail: (ui, fam) => {
        const lv = techLevel(st, fam), line = lineOf(st.seed, fam);
        let y = wrapTo(ui, `${tr(line.name).toUpperCase()} ${'*'.repeat(lv)}`, 9, 5);
        if (lv >= MAX_LEVEL) { y = wrapTo(ui, 'All three items built!', y + 2, 4.5, GOOD); line.items.forEach((it) => { y = wrapTo(ui, `- ${it.name}`, y, 4.5); }); return; }
        const it = line.items[lv];
        y = wrapTo(ui, `NEXT: ${it.name}`, y + 2, 5, BLUE);
        y = wrapTo(ui, it.desc, y, 4.5);
        y = wrapTo(ui, `(${fxText(it.fx)})`, y, 4.5, MUTED);
        const R = RECIPE[lv + 1], k = familyKnowledge(st, fam);
        const row = (label, have, need) => { if (need) y = wrapTo(ui, `${label} ${Math.min(have, need)}/${need}`, y, 4.5, have >= need ? GOOD : BAD); };
        y += 2;
        row(tr(line.part) === line.part ? `${line.part}s` : tr(line.part), k.parts, R.parts); // translated: the singular (no plural keys)
        if (R.gens > 1) row('relatives', k.gens, R.gens);
        row('rules', k.rules, R.rules);
        row('DNA', k.dna, R.dna);
        row('cr', money(st), R.cost);
      },
      onBack: () => menu(0),
      onSelect: (fam, j) => {
        const miss = missing(st, fam), line = lineOf(st.seed, fam);
        if (miss[0] === 'fully built') return game.say(`You already built all of ${line.name}.`, () => build_(j));
        if (miss.length) {
          evidence(st, 'tech_build', false, `${line.name}: ${miss[0]}`);
          game.say([`Not yet. For the ${line.items[techLevel(st, fam)].name} you still need: ${miss.join(', ')}.`, hint(miss, fam)], () => build_(j));
          return;
        }
        const it = build(st, fam);
        const lv = techLevel(st, fam);
        audio.sfx('fanfare');
        evidence(st, 'tech_build', true, `${it.name}`);
        logEvent(st, `Built the ${it.name} (${line.name} ${lv})`);
        saveGame(st);
        game.say([
          `The engineer studies your notes on the ${familyFace(st, fam).name} family and gets to work...`,
          `You built the ${it.name}! ${it.desc}`,
          `(${fxText(it.fx)})`,
          lv === 1 ? 'The line is also a MACHINE now: bring more PARTS of the family to make products.' : lv < 3 ? `Next in this line: the ${line.items[lv].name}.` : 'The line is complete!',
        ], () => build_(j));
      },
    }));
  };

  const hint = (miss, fam) => {
    const m = miss.join(' '), sp = familyFace(st, fam);
    if (m.includes('relatives')) return 'Relatives are the same family at another split: look nearer to or farther from the first town.';
    if (m.includes('more ')) return `Parts turn up after encounters. ${sp.name} lives in ${HABITATS[sp.habitat]?.where || 'rare plant patches'}.`;
    if (m.includes('rule')) return 'Establish behaviours of the family in encounters and publish them at a FIELD STATION.';
    if (m.includes('DNA')) return 'Take a DNA sample and have it sequenced at a FIELD STATION.';
    return 'Grants, papers and selling products bring credits.';
  };

  // ---------------------------------------------------------- machines
  const machines = (cursor = 0) => {
    const items = workableFamilies(st).filter((f) => techLevel(st, f) > 0);
    if (!items.length) { game.say('Build the first item of a tech line: the line then works as a machine.', () => menu(1)); return; }
    const F = techFx(st);
    game.push(new ListScene(game, {
      title: 'MACHINES', items, cursor,
      row: (fam) => ({ sp: familyFace(st, fam), name: lineOf(st.seed, fam).name, sub: `${familyKnowledge(st, fam).parts} parts`, subColor: familyKnowledge(st, fam).parts ? GOOD : BAD }),
      detail: (ui, fam) => {
        const line = lineOf(st.seed, fam), lv = techLevel(st, fam);
        let y = wrapTo(ui, `${line.name} machine`, 9, 5);
        y = wrapTo(ui, `1 ${line.part} in, 1 ${line.product} out.`, y + 2, 4.5, BLUE);
        y = wrapTo(ui, `Worth about ${productValue(familyFace(st, fam), lv, F)} cr (more for evolved species).`, y + 2, 4.5);
        wrapTo(ui, `Products held: ${(st.products || []).length}`, y + 4, 4.5, MUTED);
      },
      onBack: () => menu(1),
      onSelect: (fam, j) => {
        const item = runMachine(st, fam);
        const line = lineOf(st.seed, fam);
        if (!item) return game.say(`No ${line.part}s left to process.`, () => machines(j));
        audio.sfx('item');
        saveGame(st);
        game.say(`The machine whirs... ${speciesById(st.seed, item.sp).name} ${line.product} (${item.value} cr)! Sell it at any MARKET.`, () => machines(j));
      },
    }));
  };

  // ---------------------------------------------------------- mixing
  const mixer = () => {
    const piles = essencePiles(st);
    if (piles.length < 2) { game.say(['You need ESSENCES from at least two different species.', 'Essences turn up after encounters, and every animal you cure leaves you one.'], () => menu(2)); return; }
    const scene = new ListScene(game, {
      title: 'ESSENCES (A: pick, START: mix)', items: piles, multi: true,
      row: (p) => ({ sp: p.sp, name: `${essenceOf(p.sp).name}`, sub: `${p.sp.name} x${p.n}`, subColor: MUTED }),
      detail: (ui, p) => {
        let y = wrapTo(ui, tr(essenceOf(p.sp).name).toUpperCase(), 9, 5);
        y = wrapTo(ui, essenceKnown(st, p.sp.family) ? `Properties: ${essenceOf(p.sp).tags.join(', ')}` : 'Properties: ?? (establish a rule about its family, or mix it once)', y + 1, 4.5, BLUE);
        const chosen = [...scene.selected].map((i) => piles[i].sp);
        y = wrapTo(ui, `IN THE FLASK (${chosen.length}/3):`, y + 4, 4.5, MUTED);
        chosen.forEach((sp) => { y = wrapTo(ui, `- ${essenceOf(sp).name}`, y, 4.5); });
        if (chosen.length >= 2) {
          const allKnown = chosen.every((sp) => essenceKnown(st, sp.family));
          const known = mixResult(chosen).filter((r) => st.recipes?.[r.id]);
          y = wrapTo(ui, allKnown ? (mixResult(chosen).length ? `Should form: ${mixResult(chosen).map((r) => (st.recipes?.[r.id] ? r.name : 'something new!')).join(', ')}` : 'Nothing should react...') : known.length ? `Could form: ${known.map((r) => r.name).join(', ')}...` : 'Unknown: try it!', y + 2, 4.5, GOOD);
        }
      },
      onToggle: (i) => {
        if (scene.selected.has(i)) { scene.selected.delete(i); return; }
        const fam = piles[i].sp.family;
        if ([...scene.selected].some((k) => piles[k].sp.family === fam)) { audio.sfx('blip'); return; } // one essence per family
        if (scene.selected.size < 3) { scene.selected.add(i); audio.sfx('blip'); }
      },
      onBack: () => menu(2),
      onDone: () => {
        const chosen = [...scene.selected].map((i) => piles[i]);
        if (chosen.length < 2) { game.say('Pick at least two essences from different families (A), then press START to mix.', () => menu(2)); return; }
        const allKnown = chosen.every((p) => essenceKnown(st, p.sp.family));
        const made = mix(st, chosen.map((p) => p.id));
        if (allKnown) evidence(st, 'mix_plan', made.length > 0, chosen.map((p) => essenceOf(p.sp).name).join('+'));
        saveGame(st);
        if (!made.length) { audio.sfx('blip'); game.say(['The flask fizzes... and leaves a grey sludge.', `Nothing formed from ${chosen.map((p) => essenceOf(p.sp).name).join(' + ')}. Now you know their properties: check them before mixing next time.`], () => menu(2)); return; }
        audio.sfx('fanfare');
        logEvent(st, `Mixed ${made.map((r) => r.name).join(' and ')}`);
        game.say([`The essences react: ${chosen.map((p) => essenceOf(p.sp).tags.join('+')).join(' with ')}...`,
          ...made.map((r) => `You made ${r.name}! ${r.desc}`), 'Find it in BAG > ITEMS.'], () => menu(2));
      },
    });
    game.push(scene);
  };

  // ---------------------------------------------------------- lures
  const lures = () => {
    const list = lureCandidates(st);
    if (!list.length) { game.say(['A lure needs the science first: establish what a species EATS (its feeding rule).', 'Then come back with 1 BAIT.'], () => menu(3)); return; }
    game.push(new ListScene(game, {
      title: 'LURES', items: list,
      row: (sp) => ({ sp, name: sp.name, sub: HABITATS[sp.habitat].name }),
      detail: (ui, sp) => {
        let y = wrapTo(ui, `Lure for ${sp.name}`, 9, 5);
        y = wrapTo(ui, `Works in ${HABITATS[sp.habitat].where}.`, y + 2, 4.5, BLUE);
        y = wrapTo(ui, `Costs 1 BAIT (you have ${st.bag.bait || 0}) + ${LURE_COST} cr.`, y + 2, 4.5);
        if (st.lure) wrapTo(ui, '(replaces your current lure)', y + 2, 4.5, MUTED);
      },
      onBack: () => menu(3),
      onSelect: (sp) => {
        if ((st.bag.bait || 0) < 1) return game.say('You need 1 BAIT. The market sells it.', lures);
        if (money(st) < LURE_COST) return game.say(`You need ${LURE_COST} cr.`, lures);
        audio.sfx('item');
        const msg = makeLure(st, sp);
        saveGame(st);
        game.say(msg, () => menu(3));
      },
    }));
  };

  // ---------------------------------------------------------- the bench
  // Real materials, real reactions. Chemistry reactions must be balanced the
  // first time (atoms are never created or destroyed): logged, never scored.
  const bench = (cursor = 0) => {
    const list = knownReactions(st);
    if (!list.length) { game.say(['The LAB BENCH combines real MATERIALS.', 'Farms, gardens and reserves give them: elements from chemistry species, components from physics, patterns from math, biological materials... Come back when you have some.'], () => menu(5)); return; }
    const io = (o) => Object.entries(o).map(([id, n]) => matLabel(id, n)).join(' + ') || '-';
    game.push(new ListScene(game, {
      title: 'BENCH (A: combine)', items: list, cursor,
      row: (r) => {
        const first = Object.keys(r.out)[0];
        const name = r.item ? RECIPES.find((x) => x.id === r.item)?.name || r.id : Object.keys(r.out).map((id) => MATS[id].f || MATS[id].name).join('+');
        const sub = r.item ? r.field : MATS[first].name.toLowerCase();
        return { name: tr(name).slice(0, 14), sub: `${tr(sub)}${st.reacted?.[r.id] ? ` · ${tr('made')}` : ''}`.slice(0, 26), subColor: has(st, r.in) ? GOOD : MUTED };
      },
      detail: (ui, r) => {
        let y = wrapTo(ui, st.reacted?.[r.id] || !r.ask ? r.eq : `${io(r.out) === '-' ? '?' : io(r.out)}: balance it!`, 9, 4.5, BLUE);
        y = wrapTo(ui, 'NEEDS:', y + 3, 4.5, MUTED);
        for (const [id, n] of Object.entries(r.in)) y = wrapTo(ui, `${matLabel(id, n)} (have ${st.mats?.[id] || 0})`, y, 4.5, (st.mats?.[id] || 0) >= n ? GOOD : BAD);
        if (r.item) { const it = RECIPES.find((x) => x.id === r.item); y = wrapTo(ui, it.desc, y + 3, 4.5); }
        else y = wrapTo(ui, Object.keys(r.out).map((id) => `${MATS[id].name}: ${MATS[id].props.join(', ')}`).join('. '), y + 3, 4.5);
      },
      onBack: () => menu(5),
      onSelect: (r, i) => {
        if (!has(st, r.in)) { game.say(`Not enough materials: ${io(r.in)}.`, () => bench(i)); return; }
        const done = () => {
          react(st, r);
          logEvent(st, `Lab bench: ${r.eq}`);
          saveGame(st);
          audio.sfx('fanfare');
          const it = r.item && RECIPES.find((x) => x.id === r.item);
          game.say([r.eq, r.text, ...(it ? [`You made ${it.name}! ${it.desc}`, 'Find it in BAG > ITEMS.'] : [`You made ${io(r.out)}.`])], () => bench(i));
        };
        if (r.ask && !st.reacted?.[r.id]) {
          const prod = Object.keys(r.out).map((id) => MATS[id].f).join(' + ');
          game.push(new ChoiceScene(game, {
            x: 60, y: 54, w: 112, size: 6, lineH: 12, options: r.ask,
            drawExtra: (ui) => { ui.box(4, 4, 168, 46); ui.text('BALANCE THE REACTION', 10, 8, { size: 5, color: BLUE }); ui.wrap(`To make ONE ${prod}, which atoms go in? Count the atoms in the formula: none can appear from nowhere or vanish.`, 156, 5).forEach((l, n) => ui.text(l, 10, 17 + n * 6.5, { size: 5 })); },
            onSelect: (k) => {
              const ok = k === r.right;
              logEvent(st, `Balanced ${prod}: ${ok ? 'right' : `tried ${r.ask[k]}`}`);
              if (ok) done();
              else game.say([`${r.ask[k]} -> ${prod}? Count again: the formula ${prod} has exactly the atoms you put in, no more, no less.`, 'Atoms are never created or destroyed in a reaction (Lavoisier, 1789).'], () => bench(i));
            },
          }));
          return;
        }
        done();
      },
    }));
  };

  // ---------------------------------------------------------- my tech
  const catalogue = () => {
    const pages = [];
    for (const [fam, lv] of Object.entries(st.techs || {})) {
      const line = lineOf(st.seed, Number(fam));
      pages.push(`${line.name} (${familyFace(st, Number(fam)).name} family): ${line.items.slice(0, lv).map((it) => `${it.name} - ${fxText(it.fx)}`).join('; ')}.`);
    }
    const found = RECIPES.filter((r) => st.recipes?.[r.id]);
    if (found.length) pages.push(`Recipes found: ${found.map((r) => `${r.name} (${r.tags ? r.tags.join('+') : 'bench'})`).join(', ')}.`);
    if (!pages.length) pages.push('You have not built anything yet.');
    pages.push('Every technology and recipe is listed in the TECH CATALOGUE on the game\'s website (techs.html).');
    game.say(pages, () => menu(4));
  };

  if (once(st, 'biotech:hello3')) game.say(['Welcome to the BIOTECH LAB!', ...HOW], () => menu());
  else menu();
}
