// The Species Atlas: every family of a world, drawn with the game's own code.
import { T, lang } from './i18n.js';
import { DISCIPLINES, FAMILIES_PER_DISC, PLANT_BASE, PLANT_FAMILIES_PER_DISC, DISC_INFO, HABITATS, TIER_DISTANCE, getSpecies } from './species.js';
import { behaviourFor, speciesBehaviours, ruleOf } from './behaviours.js';
import { geneticsOf, chromosomeCount, ploidyName } from './genetics.js';
import { lineOf, RECIPE, fxText } from './gen/gadgets.js';
import { specimenSprite } from './sprites.js';
import { farmability, kindName } from './gen/farming.js';
import { loadGame } from './save.js';
import { bindFlow, unbindFlow } from './ecd/flow.js';

const $ = (id) => document.getElementById(id);
const save = loadGame();
$('seed').value = save?.seed ?? 4242;
if (!save) { $('mine').disabled = true; $('mine').parentElement.title = 'No saved game in this browser'; }

const PUZZLE = {
  feed: 'Which offerings does it accept? Find the rule that separates yes from no.',
  court: 'Which suitor does it accept? Traits of the individual decide.',
  hunt: 'A numeric response: find the function from input to output.',
  habitat: 'A range: find the band of conditions where it says yes.',
  chance: 'Shell dice: in how many ways can a total come up?',
  cell: '(guild) Which rule draws the next row of cells?', milk: '(guild) Which people digest milk as adults?', grow: '(guild) What limits how tall the plant grows?', chirp: '(guild) How does chirping depend on temperature?', strata: '(guild) How old is the layer at each depth?',
  glow: '(guild) When does a deep creature glow?', dose: '(guild) Which dose cures a host of each size?',
  outbreak: '(guild) Who falls ill, and why?', growth: '(guild) How does a colony grow?',
  shift: 'A pond in balance: which way does the reaction shift?',
  cross: 'Breeding: what do the chicks of two lines look like?',
  circuit: 'Living circuits: how bright does one bulb glow?',
  repeat: 'A mystery REPEAT key: what does it repeat, and how often?',
  balance: 'Two sides: what does it compare? Conflict cases tell the rules apart.',
  factors: 'Several causes at once: which factors matter, and how do their effects add up?',
};
const PLANT_PUZZLE = {
  feed: 'Which nutrients make it thrive?',
  hunt: 'How many new leaves for each hour of light?',
  habitat: 'At which temperatures does it bloom?',
};

// data text goes through the dictionary too (cycle 118): the page in the player's language
const esc = (s) => String(T(s)).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function families() {
  const out = [];
  for (let k = 0; k < FAMILIES_PER_DISC; k++) for (let d = 0; d < DISCIPLINES.length; d++) out.push(d + DISCIPLINES.length * k);
  for (let k = 0; k < PLANT_FAMILIES_PER_DISC; k++) for (let d = 0; d < DISCIPLINES.length; d++) out.push(PLANT_BASE + d + DISCIPLINES.length * k);
  return out;
}

function card(sp, st) {
  const e = st?.journal?.[sp.id];
  const info = DISC_INFO[sp.disc];
  const plant = sp.kind === 'plant';
  const behs = speciesBehaviours(sp).map((key) => {
    const B = behaviourFor(sp, key), rec = e?.beh?.[key];
    const solved = rec?.status === 'done';
    return `<div class="beh"><b>${esc(B.label(sp))}</b> <span class="small">${esc((plant ? PLANT_PUZZLE : PUZZLE)[key] || '')}</span>
      <span class="answer${solved ? ' done' : ''}">${solved ? '✓ ' : ''}${esc(B.ruleText(sp, ruleOf(sp, key)))}</span></div>`;
  }).join('');
  const g = geneticsOf(sp);
  const line = lineOf(sp.seed, sp.family);
  const lv = st?.techs?.[sp.family] || 0;
  const where = plant ? 'rare plant patches (FLORA) in any biome' : HABITATS[sp.habitat].where;
  const anc = sp.tier > 0 ? getSpecies(sp.seed, sp.family, sp.tier - 1).name : 'ancestral root';
  const levels = line.items.map((it, i) => {
    const n = RECIPE[i + 1];
    // in another language a part keeps its translated singular name ("4 × escama")
    const parts = lang() === 'en' ? `${n.parts} ${line.part}s` : `${n.parts} × ${T(line.part)}`;
    const req = [parts, n.gens > 1 ? T(`from ${n.gens} relatives`) : '', T(`${n.rules} rule${n.rules > 1 ? 's' : ''}`), n.dna ? T('DNA') : '', `${n.cost} cr`].filter(Boolean).join(', ');
    return `<tr><th>${i + 1}${lv > i ? ' ✓' : ''}</th><td><b>${esc(it.name)}</b>: ${esc(fxText(it.fx))}<br><span class="small">${T('needs')} ${req.replace(/[&<>]/g, '')}</span></td></tr>`;
  }).join('');
  return `<article class="card${e ? ' mine' : ''}" style="--disc:${info.color}">
    <div class="top"><canvas data-id="${sp.id}" width="72" height="72"></canvas><div>
      <div class="name">${esc(sp.name)}</div><div class="sci">${esc(sp.sci)}</div>
      <div class="tags"><span class="tag disc">${esc(sp.disc)}</span><span class="tag">${esc(`gen ${sp.tier}`)}</span>
        <span class="tag">${esc(plant ? 'plant' : HABITATS[sp.habitat].name)}</span>${e ? `<span class="tag you">${esc(`seen ${e.seen}x`)}</span>` : ''}</div>
    </div></div>
    <h3>${esc('WHERE')}</h3><div>${esc(where)}<br><span class="small">${esc(`gen ${sp.tier} appears ${sp.tier * TIER_DISTANCE}+ tiles from the first town · descends from ${anc}`)}</span></div>
    <h3>${esc('BEHAVIOUR PUZZLES')}</h3>${behs}
    <h3>${esc('REMNANTS · DNA')}</h3><div>${esc('part:')} ${esc(line.part)} · ${esc('essence:')} ${esc(line.essence.name)} <span class="answer">(${line.essence.tags.map(esc).join(' + ')})</span><br>
      <span class="small">${esc(`${chromosomeCount(g)} chromosomes`)} · ${esc(ploidyName(g))}${line.venomous ? ` · ${esc('venomous')}` : ''}${line.toxic ? ` · ${esc('stinging')}` : ''}</span></div>
    <h3>${esc('KEEPING')} · ${esc(farmability(sp).never ? 'NEVER' : farmability(sp).farm ? kindName(sp, 'farm') : 'RESERVE only')}</h3><div class="small">${esc(farmability(sp).reason)} ${esc(farmability(sp).farm ? 'Needs every behaviour published and its DNA sequenced.' : 'Needs every behaviour published.')}</div>
    <h3>${esc('TECH LINE')} · ${esc(line.name)}</h3><div class="small">${esc(`Machine product: ${line.product}.`)} <a href="techs.html#${line.id}">${esc('In the catalogue')}</a></div>
    <table>${levels}</table>
  </article>`;
}

function render() {
  const seed = Number($('seed').value) >>> 0;
  // the rules of YOUR world follow the difficulty each species got in your
  // save (ecd/flow.js); for another seed, the plain generation is shown.
  // A copy is bound, so the atlas never assigns difficulties in your save.
  if (save && seed === (save.seed >>> 0)) bindFlow(JSON.parse(JSON.stringify(save))); else unbindFlow();
  const st = save && save.seed === seed ? save : null;
  const gens = Number($('gens').value), disc = $('disc').value, hab = $('hab').value;
  const q = $('q').value.trim().toLowerCase(), mine = $('mine').checked;
  document.body.classList.toggle('hide', $('hideAns').checked);
  let html = '', shown = 0, puzzles = 0, families_ = 0;
  const count = { animals: 0, plants: 0 };
  for (const fam of families()) {
    const base = getSpecies(seed, fam, 0);
    if (disc && base.disc !== disc) continue;
    if (hab === 'plant' ? base.kind !== 'plant' : hab && base.habitat !== hab) continue;
    const list = [];
    for (let t = 0; t < gens; t++) {
      const sp = getSpecies(seed, fam, t);
      if (q && !sp.name.toLowerCase().includes(q)) continue;
      if (mine && !st?.journal?.[sp.id]) continue;
      list.push(sp);
    }
    if (!list.length) continue;
    families_++;
    shown += list.length;
    list.forEach((sp) => { puzzles += speciesBehaviours(sp).length; count[sp.kind === 'plant' ? 'plants' : 'animals']++; });
    const plant = base.kind === 'plant';
    html += `<section class="family"><h2>${esc(`${plant ? 'Plant' : 'Animal'} family ${fam % PLANT_BASE}`)} <small>${esc(base.disc)} · ${esc(plant ? 'plant patches' : HABITATS[base.habitat].name)} · ${esc(`${list.length} generation${list.length > 1 ? 's' : ''} shown`)}</small></h2>
      <div class="lineage">${list.map((sp) => card(sp, st)).join('')}</div></section>`;
  }
  const seen = st ? Object.keys(st.journal || {}).length : 0;
  $('stats').innerHTML = [
    [families_, 'families'], [count.animals, 'animal species'], [count.plants, 'plant species'], [puzzles, 'behaviour puzzles'],
    ['24 + 16', 'families per world'], ['∞', 'splits (one per 140 tiles)'], ...(st ? [[seen, 'in your journal']] : []),
  ].map(([b, s]) => `<div class="stat"><b>${b}</b><span>${esc(s)}</span></div>`).join('');
  $('out').innerHTML = html || `<p class="empty">${esc('No species match these filters.')}</p>`;
  for (const c of document.querySelectorAll('canvas[data-id]')) {
    const [f, t] = c.dataset.id.split('.').map(Number);
    const img = specimenSprite(getSpecies(seed, f, t));
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    const k = Math.max(1, Math.floor(64 / Math.max(img.width, img.height)));
    g.drawImage(img, (72 - img.width * k) / 2, (72 - img.height * k) / 2, img.width * k, img.height * k);
  }
}

for (const id of ['seed', 'gens', 'disc', 'hab', 'q', 'mine', 'hideAns']) $(id).addEventListener('input', render);
render();
