// Money, the market (buy supplies, sell spare remnants) and honoraria.
import { seasonCount } from '../clock.js';
import { ChoiceScene } from './dialog.js';
import { T as tr, lang } from '../i18n.js';
import { audio } from '../audio.js';
import { evidence } from '../ecd/model.js';
import { speciesById, regionSpecies, dominantIndex, HABITATS, HAB_LIST } from '../species.js';
import { newIssue, getIssue } from '../gen/literature.js';
import { marketDemand, salePrice, productName, lineOf, familyName, techLevel, MAX_LEVEL } from '../gen/gadgets.js';
import { RECIPES } from '../gen/techdata.js';
import { activeStatuses, cureStatus, STATUSES, DISEASES } from '../gen/medicine.js';
import { ListScene, wrapTo } from './biotech.js';

export const CURRENCY = 'cr';
export const START_MONEY = 60;
export const PRICES = { bait: 10, swab: 15, lens: 40, journal: 25, guide: 30 };
const NAMES = { bait: 'BAIT', swab: 'DNA SWAB', lens: 'LENS', journal: 'JOURNAL', guide: 'FIELD GUIDE' };
// in another language: the journal sold here is a science journal, not your own
const nameOf = (k) => (lang() === 'en' ? NAMES[k] : tr(k === 'journal' ? 'SCIENCE JOURNAL' : NAMES[k]));
const padTo = (keys) => Math.max(9, ...keys.map((k) => nameOf(k).length + 1));
export const REMNANT_PRICE = 12;

export const money = (st) => (st.money ?? (st.money = START_MONEY));
export function addMoney(st, n) { st.money = money(st) + n; }

// A little box showing your balance, drawn on top of menus.
export function moneyBox(ui, st, x = 4, y = 4) {
  const t = `${money(st)} ${CURRENCY}`;
  const w = ui.measure(t, 7) + 14;
  ui.box(x, y, w, 18);
  ui.text(t, x + 7, y + 5, { size: 7, color: '#97640f' });
}

// Remnants you hold more than once can be sold to collectors. PARTS of a
// family whose tech line is not finished stay: the BIOTECH LAB needs them.
function spareRemnants(st) {
  const out = [];
  for (const [id, list] of Object.entries(st.remnants || {})) {
    const fam = speciesById(st.seed, id).family, keepParts = techLevel(st, fam) < MAX_LEVEL;
    const seen = new Set();
    list.forEach((k, i) => { if (seen.has(k) && !(k === 'part' && keepParts)) out.push({ id, i, kind: k }); else seen.add(k); });
  }
  return out;
}

export function openMarket(game, town) {
  const st = game.state;
  const menu = () => game.push(new ChoiceScene(game, {
    x: 84, y: 4, w: 88, size: 7, lineH: 13,
    options: ['BUY', 'SELL PRODUCTS', 'SELL SPARES', 'SELL SUPPLIES', 'BYE'],
    drawExtra: (ui) => moneyBox(ui, st),
    onSelect: (i) => {
      if (i === 0) buy();
      else if (i === 1) sellProducts();
      else if (i === 2) sell();
      else if (i === 3) sellSupplies();
    },
  }));
  const buy = (cursor = 0) => {
    const keys = Object.keys(PRICES);
    game.push(new ChoiceScene(game, {
      x: 52, y: 4, w: 120, size: 7, lineH: 13, cursor,
      // the name is translated before it is padded: a padded line has no entry (player report, cycle 118)
      options: [...keys.map((k) => `${nameOf(k).padEnd(padTo(keys))}${String(PRICES[k]).padStart(3)} ${CURRENCY}`), 'BACK'],
      drawExtra: (ui, cur) => {
        moneyBox(ui, st, 4, 4);
        ui.box(4, 96, 168, 44);
        const k = keys[cur];
        const desc = { bait: 'Gives a specimen +3 patience.', swab: 'Collect a DNA sample in an encounter.', lens: 'Rules out one wrong hypothesis.', journal: 'A new journal issue with 3 papers.', guide: 'Which species live around this town, and in which habitat.' }[k];
        ui.wrap(desc || '', 152, 6).slice(0, 3).forEach((l, n) => ui.text(l, 12, 102 + n * 8, { size: 6 }));
        if (k !== 'journal' && k !== 'guide') ui.text(`You have: ${st.bag[k] || 0}`, 12, 128, { size: 6, color: '#736e62' });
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
  const sellProducts = () => {
    const items = st.products || [];
    const want = marketDemand(st, town);
    const wantText = want == null ? 'anything made with technology' : `${familyName(st.seed, want)}-family ${lineOf(st.seed, want).product}`;
    if (!items.length) { game.say([`This season the ${town?.name || 'local'} market pays extra for ${wantText}.`, 'You have no products. Machines at a BIOTECH LAB turn PARTS into products.'], menu); return; }
    const pres = st.preserve ? 1.5 : 1;
    let total = 0, bonus = 0;
    for (const it of items) { const p = Math.round(salePrice(st, it, want) * pres); total += p; if (speciesById(st.seed, it.sp).family === want) bonus++; }
    game.push(new ChoiceScene(game, {
      x: 100, y: 4, w: 72, size: 7, lineH: 13, options: ['SELL ALL', 'KEEP'],
      drawExtra: (ui) => {
        moneyBox(ui, st);
        ui.box(4, 40, 168, 100);
        ui.text(`Wanted here (x1.5): ${wantText}`, 10, 46, { size: 5, color: '#97640f' });
        if (pres > 1) ui.text('PRESERVATIVE: +50% on this sale', 10, 53, { size: 5, color: '#357d35' });
        items.slice(-8).forEach((it, k) => {
          const sp = speciesById(st.seed, it.sp);
          ui.text(productName(sp), 10, 60 + k * 9, { size: 5, color: sp.family === want ? '#97640f' : '#1d2b26' });
          ui.text(`${Math.round(salePrice(st, it, want) * pres)} ${CURRENCY}`, 166, 60 + k * 9, { size: 5, align: 'right' });
        });
        if (items.length > 8) ui.text(`...and ${items.length - 8} more`, 10, 132, { size: 5, color: '#736e62' });
      },
      onCancel: menu,
      onSelect: (i) => {
        if (i !== 0) return menu();
        st.products = [];
        st.preserve = 0;
        addMoney(st, total);
        audio.sfx('fanfare');
        game.say([`Sold ${items.length} product${items.length > 1 ? 's' : ''} for ${total} ${CURRENCY}!`, bonus ? `${bonus} of them were in demand here and fetched a better price.` : 'Tip: each market pays more for one family\'s products. Shop around!'], menu);
      },
    }));
  };
  const sellSupplies = (cursor = 0) => {
    const keys = ['bait', 'swab', 'lens'];
    game.push(new ChoiceScene(game, {
      x: 52, y: 4, w: 120, size: 7, lineH: 13, cursor,
      options: [...keys.map((k) => `${nameOf(k).padEnd(padTo(keys))}${String(PRICES[k] >> 1).padStart(3)} ${CURRENCY}`), 'BACK'],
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
    if (!spare.length) { game.say(['The collector only buys duplicates: remnants you already have from that species.', 'PARTS stay with you until that family\'s tech line is complete: the BIOTECH LAB needs them.'], menu); return; }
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

// ---------------------------------------------------------------- pharmacy
// Ready-made medicines, so you don't have to mix every one yourself. Medicines
// for PEOPLE are sold at the HOSPITAL, medicines for ANIMALS at the ANIMAL
// SHELTER. Each pharmacy has one medicine on offer this season.
export const MED_PRICES = { antidote: 18, feverTea: 18, balm: 15, broth: 12, fungicide: 22, dewormer: 22, splint: 20, fluTonic: 25, panacea: 90 };
export const CONSULT_PRICE = 10;
const forPeople = (r) => !r.heals || r.heals === '*';
const forAnimals = (r) => !!r.heals;
const MEDS = RECIPES.filter((r) => MED_PRICES[r.id]);

export function pharmacyOffer(st, town) {
  let h = seasonCount(st) * 17 + 5;
  for (const ch of town?.name || '') h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return MEDS[h % (MEDS.length - 1)].id; // never the panacea
}
export const medPrice = (st, town, id) => (id === pharmacyOffer(st, town) ? Math.round(MED_PRICES[id] * 0.6) : MED_PRICES[id]);

export function openPharmacy(game, town, back, who = 'people') {
  const st = game.state, people = who === 'people';
  const items = [...MEDS.filter(people ? forPeople : forAnimals), 'sell', 'back']; // TREATMENT is at the hospital desk
  const GOOD = '#357d35', BLUE = '#2a6e9a', MUTED = '#736e62';
  const forWho = (r) => (r.heals === '*' ? 'FOR YOU AND ANIMALS' : r.heals ? 'FOR SICK ANIMALS' : 'FOR YOU');
  const open = (cursor = 0) => game.push(new ListScene(game, {
    title: people ? 'PHARMACY' : 'ANIMAL PHARMACY', items, cursor,
    row: (it) => {
      if (it === 'consult') return { name: 'TREATMENT', sub: `${CONSULT_PRICE} cr per illness` };
      if (it === 'sell') { const n = heldMeds().reduce((a, r) => a + st.items[r.id], 0); return { name: 'SELL MEDICINES', sub: `half price · you have ${n}`, subColor: n ? GOOD : MUTED }; }
      if (it === 'back') return { name: 'BACK', sub: '' };
      const off = it.id === pharmacyOffer(st, town);
      return { name: it.name, sub: `${medPrice(st, town, it.id)} cr${off ? ' OFFER' : ''} · have ${st.items?.[it.id] || 0}`, subColor: off ? GOOD : MUTED };
    },
    detail: (ui, it) => {
      if (it === 'back') { wrapTo(ui, 'Back.', 9, 4.5); return; }
      if (it === 'sell') {
        let y = wrapTo(ui, 'SELL MEDICINES', 9, 5, BLUE);
        y = wrapTo(ui, `The pharmacist buys the medicines ${people ? 'for people' : 'for animals'} you MIXED at a BIOTECH LAB, at half the shop price.`, y + 2, 4.5);
        wrapTo(ui, 'Keep some: curing a sick animal (BAG > TREAT) leaves you an essence and makes you a better vet.', y + 2, 4.5, MUTED);
        return;
      }
      if (it === 'consult') {
        let y = wrapTo(ui, 'TREATMENT', 9, 5, BLUE);
        y = wrapTo(ui, 'The nurse examines you and treats every illness you have, on the spot.', y + 2, 4.5);
        const ill = activeStatuses(st);
        wrapTo(ui, ill.length ? `You have: ${ill.map((k) => STATUSES[k].name).join(', ')}.` : 'You look healthy.', y + 2, 4.5, ill.length ? '#b04030' : GOOD);
        return;
      }
      let y = wrapTo(ui, it.name, 9, 5);
      y = wrapTo(ui, forWho(it), y + 1, 4.5, BLUE);
      y = wrapTo(ui, it.desc, y + 2, 4.5);
      if (it.heals && it.heals !== '*') y = wrapTo(ui, `${DISEASES[it.heals].name} shows: ${DISEASES[it.heals].symptoms.join(', ')}.`, y + 2, 4.5, MUTED);
      if (it.heals) y = wrapTo(ui, 'Use it in an encounter: BAG > TREAT.', y + 2, 4.5, MUTED);
      else y = wrapTo(ui, 'Take it from BAG > ITEMS.', y + 2, 4.5, MUTED);
      if (it.id === pharmacyOffer(st, town)) wrapTo(ui, 'On offer this season: 40% off!', y + 2, 4.5, GOOD);
    },
    onBack: back,
    onSelect: (it, j) => {
      if (it === 'back') return back();
      if (it === 'sell') return sellMeds(0, () => open(j));
      if (it === 'consult') {
        const ill = activeStatuses(st);
        if (!ill.length) return game.say('The nurse checks you over. "You are perfectly healthy! Come back if you feel unwell."', () => open(j));
        const cost = CONSULT_PRICE * ill.length;
        if (money(st) < cost) return game.say(`Treating ${ill.length > 1 ? 'all that' : 'that'} costs ${cost} ${CURRENCY}. You can't afford it.`, () => open(j));
        addMoney(st, -cost);
        for (const k of ill) cureStatus(st, k);
        audio.sfx('item');
        return game.say([`The nurse treats your ${ill.map((k) => STATUSES[k].name.toLowerCase()).join(' and ')}. -${cost} ${CURRENCY}.`, 'You feel much better!'], () => open(j));
      }
      const p = medPrice(st, town, it.id);
      if (money(st) < p) return game.say("You can't afford that. Tip: medicines can also be MIXED from essences at a BIOTECH LAB.", () => open(j));
      addMoney(st, -p);
      st.items ||= {};
      st.items[it.id] = (st.items[it.id] || 0) + 1;
      audio.sfx('item');
      open(j);
    },
  }));
  // the medicines you hold, one row each, sold one at a time
  const heldMeds = () => MEDS.filter((r) => (people ? forPeople(r) : forAnimals(r)) && (st.items?.[r.id] || 0) > 0);
  const sellMeds = (cursor, done) => {
    const held = heldMeds();
    if (!held.length) return game.say('You have no medicines to sell. MIX essences at a BIOTECH LAB to make some.', done);
    game.push(new ChoiceScene(game, {
      x: 40, y: 4, w: 132, size: 7, lineH: 13, cursor: Math.min(cursor, held.length),
      options: [...held.map((r) => `${tr(r.name).slice(0, 13).padEnd(13)} x${st.items[r.id]} ${String(MED_PRICES[r.id] >> 1).padStart(3)}`), 'BACK'],
      drawExtra: (ui) => moneyBox(ui, st),
      onCancel: done,
      onSelect: (k) => {
        const r = held[k];
        if (!r) return done();
        st.items[r.id]--;
        if (!st.items[r.id]) delete st.items[r.id];
        addMoney(st, MED_PRICES[r.id] >> 1);
        audio.sfx('item');
        sellMeds(k, done);
      },
    }));
  };
  game.say([people ? 'The pharmacist smiles. "Medicines for people. Read the label, take the right dose."' : 'The vet nurse opens the cabinet. "Medicines for animals only. Never give these to people, and never the other way round."'], () => open(0));
}

// ---------------------------------------------------------------- hospital
export function openHospital(game, town) {
  const st = game.state;
  const opts = ['TREATMENT', 'PHARMACY', 'BYE'];
  const menu = () => game.push(new ChoiceScene(game, {
    x: 84, y: 4, w: 88, size: 7, lineH: 13, options: opts,
    drawExtra: (ui) => moneyBox(ui, st),
    onSelect: (i) => {
      if (i === 0) treat();
      else if (i === 1) openPharmacy(game, town, menu, 'people');
    },
  }));
  const treat = () => {
    const ill = activeStatuses(st);
    if (!ill.length) return game.say('The nurse checks your pulse and looks in your eyes. "You are perfectly healthy! Come back if you feel unwell."', menu);
    const cost = CONSULT_PRICE * ill.length;
    if (money(st) < cost) return game.say([`Treating ${ill.length > 1 ? 'all that' : 'that'} costs ${cost} ${CURRENCY}.`, '"We will not send you away ill," says the nurse. "Pay when you can." She treats you anyway.'], () => { for (const k of ill) cureStatus(st, k); audio.sfx('item'); menu(); });
    addMoney(st, -cost);
    for (const k of ill) cureStatus(st, k);
    audio.sfx('item');
    return game.say([`The nurse treats your ${ill.map((k) => STATUSES[k].name.toLowerCase()).join(' and ')}. -${cost} ${CURRENCY}.`, 'You feel much better!'], menu);
  };
  game.say(['"Welcome to the hospital. Are you feeling unwell, or do you need the pharmacy?"'], menu);
}

// ---------------------------------------------------------------- animal shelter
// The vet nurse sells medicines for animals, heals your FRIEND and visits your
// FARMS. Healing starts with a DIAGNOSIS: which illness fits ALL the signs?
export const VET_PRICE = 12;
const DIS_KEYS = Object.keys(DISEASES);
function diagnose(game, who, disease, onRight, onWrong) {
  const D = DISEASES[disease];
  const others = DIS_KEYS.filter((k) => k !== disease);
  const opts = [disease, ...others.sort(() => Math.random() - 0.5).slice(0, 2)].sort(() => Math.random() - 0.5);
  game.say([`${who}: ${D.symptoms.join(', ')}.`, '"What do you think it has?" asks the vet nurse.'], () => game.push(new ChoiceScene(game, {
    x: 84, y: 4, w: 88, size: 7, lineH: 13, cancelable: false, options: opts.map((k) => DISEASES[k].name),
    drawExtra: (ui) => { ui.box(4, 100, 168, 40); ui.wrap(`Signs: ${D.symptoms.join(', ')}. Which illness explains ALL of them?`, 154, 6).forEach((l, k) => ui.text(l, 12, 107 + k * 9, { size: 6 })); },
    onSelect: (k) => {
      const right = opts[k] === disease;
      evidence(game.state, 'diagnose', right, `shelter: ${who}`);
      if (right) { onRight(); return; }
      const P = DISEASES[opts[k]], miss = D.symptoms.filter((x) => !P.symptoms.includes(x)), extra = P.symptoms.filter((x) => !D.symptoms.includes(x));
      game.say([`"${P.name} would not explain the ${miss.join(' or the ')}${extra.length ? `, and it would also cause ${extra.join(' and ')}, which we do not see` : ''}."`, `"It is ${D.name}: ${D.cause}. It explains every sign. Ask me again and we treat it."`], onWrong);
    },
  })));
}
function treatCost(st, disease) {
  const med = RECIPES.find((r) => r.heals === disease);
  if (med && (st.items?.[med.id] || 0) > 0) return { med, own: true, cost: VET_PRICE };
  return { med, own: false, cost: VET_PRICE + (MED_PRICES[med?.id] || 20) };
}
function payTreatment(game, disease, then, fail) {
  const st = game.state, c = treatCost(st, disease);
  if (money(st) < c.cost) return game.say(`The treatment costs ${c.cost} ${CURRENCY}${c.own ? '' : ` (the visit and the ${c.med.name})`}. You can't afford it yet. (If you bring the medicine yourself, only the visit is paid.)`, fail);
  addMoney(st, -c.cost);
  if (c.own) st.items[c.med.id]--;
  audio.sfx('item');
  then(c);
}
export function openShelter(game, town) {
  const st = game.state;
  const opts = ['ANIMAL PHARMACY', 'HEAL MY FRIEND', 'FARM VISIT', 'BYE'];
  const menu = () => game.push(new ChoiceScene(game, {
    x: 76, y: 4, w: 96, size: 7, lineH: 13, options: opts,
    drawExtra: (ui) => moneyBox(ui, st),
    onSelect: (i) => {
      if (i === 0) openPharmacy(game, town, menu, 'animals');
      else if (i === 1) friend();
      else if (i === 2) farms();
    },
  }));
  const friend = () => {
    const pet = st.pet;
    if (!pet) return game.say('"Bring your friend along next time. We check them over for free."', menu);
    if (pet.spirit || pet.automaton || speciesById(st.seed, pet.spId)?.automaton) return game.say(`"${pet.name}? That is... not an animal. It looks perfectly fine to me, whatever it is."`, menu);
    if (!pet.sick) { pet.checked = st.steps || 0; return game.say(`The vet nurse checks ${pet.name} from nose to tail. "Healthy and happy. You look after it well."`, menu); }
    diagnose(game, `${pet.name} shows`, pet.sick, () => payTreatment(game, pet.sick, (c) => {
      const d = DISEASES[pet.sick];
      pet.sick = null;
      pet.bond = (pet.bond || 0) + 1;
      game.say([`Right: ${d.name}. ${c.own ? `You hand over your ${c.med.name}` : `The nurse uses a ${c.med.name}`} and shows you how to give it.`, `${pet.name} perks up already. Bond +1. -${c.cost} ${CURRENCY}.`], menu);
    }, menu), menu);
  };
  const farms = () => {
    const sick = (st.farms || []).filter((f) => f.sick);
    if (!(st.farms || []).length) return game.say('"When you keep a farm or a garden, I can visit it. Animals and plants get sick too."', menu);
    if (!sick.length) return game.say('"I visited your farms on my rounds. All healthy! Keep them clean and not too crowded."', menu);
    const f = sick[0], sp = speciesById(st.seed, f.sp);
    diagnose(game, `Your ${sp.name} ${sp.kind === 'plant' ? 'garden' : 'farm'} shows`, f.sick, () => payTreatment(game, f.sick, (c) => {
      const d = DISEASES[f.sick];
      f.sick = null;
      game.say([`Right: ${d.name}. The nurse treats the whole ${sp.kind === 'plant' ? 'garden' : 'herd'} with ${c.med.name}${d.contagious ? ' and separates the sick ones, so it does not spread' : ''}.`, `Your ${sp.name} ${sp.kind === 'plant' ? 'garden' : 'farm'} will give again. -${c.cost} ${CURRENCY}.`], menu);
    }, menu), menu);
  };
  game.say(['"Welcome to the animal shelter! How can we help?"'], menu);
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
