// The Tech Catalogue page, built from the game's data.
import { T } from './i18n.js';
import { ANIMAL_LINES, PLANT_LINES, RECIPES, STATUSES, STATUS_STEPS, DISEASES, MED_RANKS, TAGS, fxText } from './gen/techdata.js';
import { DISCIPLINES, DISC_INFO, HABITATS, FAMILIES_PER_DISC, PLANT_BASE, PLANT_FAMILIES_PER_DISC, getSpecies } from './species.js';
import { lineOf, RECIPE } from './gen/gadgets.js';
import { loadGame } from './save.js';
import { MATS, REACTIONS } from './gen/materials.js';

const $ = (id) => document.getElementById(id);
// data text goes through the dictionary too (cycle 118): the page in the player's language
const esc = (s) => String(T(s)).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const save = loadGame();
if (save) $('seed').value = save.seed;

// Which family uses each line in a given world.
function worldMap(seed) {
  const m = {};
  if (!Number.isFinite(seed)) return m;
  const fams = [];
  for (let k = 0; k < FAMILIES_PER_DISC * 4; k++) fams.push(k);
  for (let k = 0; k < PLANT_FAMILIES_PER_DISC * 4; k++) fams.push(PLANT_BASE + k);
  for (const f of fams) m[lineOf(seed, f).id] = getSpecies(seed, f, 0).name;
  return m;
}

function lineCard(line, disc, where, world) {
  const fam = world[line.id];
  const items = line.items.map((it) => `<li><b>${esc(it.name)}</b><span class="desc">${esc(it.desc)}</span><br><span class="fx">${esc(fxText(it.fx))}</span></li>`).join('');
  return `<article class="card${fam ? ' here' : ''}" id="${line.id}" style="--disc:${DISC_INFO[disc].color}">
    <h4>${esc(line.name)}</h4>
    <div class="meta">${esc(disc)} · ${esc(where)}</div>
    <div>${fam ? `<span class="tag world">${esc(`your world: ${fam} family`)}</span>` : ''}${line.venomous ? '<span class="tag warn">venomous: sampling can poison you</span>' : ''}${line.toxic ? '<span class="tag warn">stinging: sampling can give you a rash</span>' : ''}</div>
    <div class="meta">${esc('part:')} <b>${esc(line.part)}</b> · ${esc('essence:')} <b>${esc(line.essence.name)}</b> (${line.essence.tags.map(esc).join(' + ')}) · ${esc('machine makes')} <b>${esc(line.product)}</b></div>
    <ol>${items}</ol>
  </article>`;
}

function render() {
  const seed = $('seed').value === '' ? NaN : Number($('seed').value) >>> 0;
  const world = worldMap(seed);
  let h = '';
  h += '<h2 id="lines">Animal tech lines</h2><p class="lead">Two lines for every science and habitat. In each world, a family uses the line of its science and habitat; when two families share both, the second gets the second line. Lines marked green appear in the world you entered above.</p>';
  for (const disc of DISCIPLINES) {
    h += `<h3 style="color:${DISC_INFO[disc].color}">${disc}</h3><div class="grid">`;
    for (const hab of Object.keys(ANIMAL_LINES[disc])) for (const line of ANIMAL_LINES[disc][hab]) h += lineCard(line, disc, HABITATS[hab].name, world);
    h += '</div>';
  }
  h += '<h2 id="plants">Plant tech lines</h2><p class="lead">Rare plants (FLORA) of every biome. Four lines per science.</p>';
  for (const disc of DISCIPLINES) {
    h += `<h3 style="color:${DISC_INFO[disc].color}">${disc}</h3><div class="grid">`;
    for (const line of PLANT_LINES[disc]) h += lineCard(line, disc, 'rare plants', world);
    h += '</div>';
  }
  h += `<h2 id="build">Building a line</h2><p class="lead">Items are built in order. Everything comes from the same family: parts of any relative, rules established about any of its species, its DNA.
    Once the first item is built, the line also works as a <b>machine</b>: one part in, one product out, worth 10 + 8 per level + 5 per split of the species (plus bonuses). Each market pays 1.5x for one family's products.</p>
    <table><tr><th>Item</th><th>Parts</th><th>Generations</th><th>Established rules</th><th>DNA sequenced</th><th>Credits</th></tr>
    ${[1, 2, 3].map((i) => { const R = RECIPE[i]; return `<tr><td>${i}</td><td>${R.parts}</td><td>${R.gens}</td><td>${R.rules}</td><td>${R.dna ? 'yes' : '-'}</td><td>${R.cost}</td></tr>`; }).join('')}</table>`;
  h += `<h2 id="mix">Mixtures</h2><p class="lead">Mix 2 or 3 essences from different families. A recipe forms when all its properties are in the flask; up to two recipes form per mix (the biggest first). Nothing that fits? Grey sludge.
    You learn an essence's properties by establishing a rule about its family, or by mixing it once.</p>
    <table><tr><th>Item</th><th>Properties</th><th>Kind</th><th>Effect</th></tr>
    ${RECIPES.filter((r) => r.tags).map((r) => `<tr><td><b>${esc(r.name)}</b></td><td>${r.tags.map(esc).join(' + ')}</td><td>${esc(r.kind === 'next' ? 'next encounter / sale' : r.kind)}</td><td>${esc(r.desc)}</td></tr>`).join('')}</table>
    <h3>Which essences carry each property</h3><table><tr><th>Property</th><th>Essences</th></tr>
    ${TAGS.map((t) => `<tr><td>${esc(t)}</td><td>${allLines().filter((l) => l.essence.tags.includes(t)).map((l) => esc(l.essence.name)).join(', ')}</td></tr>`).join('')}</table>`;
  const io = (o) => Object.entries(o).map(([id, n]) => `${n > 1 ? `${n} ` : ''}${MATS[id].f && MATS[id].kind === 'element' ? MATS[id].f : MATS[id].name}`).join(' + ');
  h += `<h2 id="bench">Materials and the lab bench</h2><p class="lead">Farms, gardens and reserves also give the real materials of their field: <b>elements</b> from chemistry species, <b>components</b> from physics, <b>patterns</b> from math, <b>biological materials</b> from biology, and from the hidden guilds honey and silk, minerals, luciferin, weakened germs and microbes. Combine them at the BENCH of a BIOTECH LAB. The first time you make a chemistry compound you must balance it: atoms are never created or destroyed.</p>
    <table><tr><th>Material</th><th>Field</th><th>Properties</th><th>What it is</th></tr>
    ${Object.values(MATS).map((m) => `<tr><td><b>${m.name}</b>${m.f ? ` (${m.f})` : ''}</td><td>${esc(m.field)}</td><td>${m.props.map(esc).join(', ')}</td><td>${esc(m.desc)}</td></tr>`).join('')}</table>
    <h3>Reactions and assemblies</h3><table><tr><th>Field</th><th>In</th><th>Out</th><th>Equation</th><th>Why</th></tr>
    ${REACTIONS.map((r) => `<tr><td>${r.field}</td><td>${io(r.in)}</td><td>${r.item ? `<b>${RECIPES.find((x) => x.id === r.item)?.name}</b>` : io(r.out)}${r.item && Object.keys(r.out).length ? ` + ${io(r.out)}` : ''}</td><td>${esc(r.eq)}</td><td>${esc(r.text)}</td></tr>`).join('')}</table>`;
  const SYM = [...new Set(Object.values(DISEASES).flatMap((d) => d.symptoms))];
  h += `<h2 id="medicine">Medicine</h2><p class="lead">Some wild individuals are sick (many more during an <b>outbreak</b>). In an encounter, use BAG &gt; EXAMINE to see symptoms and BAG &gt; TREAT to give a medicine. Diseases share symptoms: examine until only one fits.
    A cured animal calms down, can be sampled again, and leaves you an essence. Cures raise your medical rank.</p>
    <h3>Diagnosis table</h3><table><tr><th>Symptom</th>${Object.values(DISEASES).map((d) => `<th>${d.name}</th>`).join('')}</tr>
    ${SYM.map((s) => `<tr><td>${s}</td>${Object.values(DISEASES).map((d) => `<td class="c">${d.symptoms.includes(s) ? '<span class="yes">●</span>' : ''}</td>`).join('')}</tr>`).join('')}
    <tr><th>cause</th>${Object.values(DISEASES).map((d) => `<td class="c">${esc(d.cause + (d.contagious ? ' (contagious)' : ''))}</td>`).join('')}</tr>
    <tr><th>medicine</th>${Object.keys(DISEASES).map((k) => `<td class="c">${RECIPES.filter((r) => r.heals === k).map((r) => r.name).join(', ')}</td>`).join('')}</tr></table>
    <h3>Your own illnesses <small>they wear off after ${STATUS_STEPS} steps, or take the medicine</small></h3>
    <table><tr><th>Illness</th><th>Caught from</th><th>Effect</th><th>Medicine</th><th>Protection</th></tr>
    ${Object.entries(STATUSES).map(([k, s]) => `<tr><td><b>${s.name}</b></td><td>${s.from}</td><td>${s.effect}</td><td>${RECIPES.filter((r) => r.cures === k).map((r) => r.name).join(', ')}, PANACEA</td><td>${allLines().flatMap((l) => l.items).filter((it) => it.fx.immune === k).map((it) => esc(it.name)).join(', ')}</td></tr>`).join('')}</table>
    <h3>Medical career</h3><table><tr><th>Rank</th><th>Animals cured</th><th>Perk</th></tr>
    ${MED_RANKS.slice(1).map((r) => `<tr><td>${r.name}</td><td>${r.at}</td><td>${r.perk}</td></tr>`).join('')}</table>`;
  $('out').innerHTML = h;
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
}

function allLines() {
  const out = [];
  for (const d of DISCIPLINES) { for (const h of Object.keys(ANIMAL_LINES[d])) out.push(...ANIMAL_LINES[d][h]); out.push(...PLANT_LINES[d]); }
  return out;
}

$('seed').addEventListener('input', render);
render();
