// items.html: everything you can carry in Infinity Darwin, from the game's own
// data: the field kit and shop prices, every mixture (medicines, teas,
// field items...), remnants, and the materials of the lab bench.
import { T } from './i18n.js';
import { RECIPES, TAGS } from './gen/techdata.js';
import { MATS, REACTIONS } from './gen/materials.js';
import { PRICES, MED_PRICES, REMNANT_PRICE, CURRENCY } from './scenes/market.js';

// data text goes through the dictionary too (cycle 118): the page in the player's language
const esc = (s) => String(T(s ?? '')).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const out = document.getElementById('out');
const cur = CURRENCY || 'cr';

const KIT = [
  ['BAIT', PRICES.bait, 'Toss it during an encounter: the specimen gets +3 patience, so you can run more tests.'],
  ['LENS', PRICES.lens, 'Look closely during an encounter. It finds a detail, a real observation, that breaks one wrong idea.'],
  ['DNA SWAB', PRICES.swab, 'Choose SAMPLE in an encounter to collect DNA. Field stations sequence it; DNA papers and family trees need it. With a microbiology licence, also swabs mud, reeds and sea water for microbes.'],
  ['JOURNAL', PRICES.journal, 'A new issue of a science journal: papers by other researchers to read and check.'],
  ['FIELD GUIDE', PRICES.guide, 'Points you to species you have not met yet.'],
  ['TRAIN PASS', null, 'One free trip at any railway station. Earned, not bought.'],
];
const KIND = {
  medicine: ['Medicines', 'For you (cures) or for sick animals and plants (heals). Mixed at a BIOTECH LAB, or bought at a pharmacy.'],
  tea: ['Teas', 'Brewed by a BOTANIST from the leaves of plants they grow, one per science.'],
  encounter: ['For encounters', 'Used in the middle of an encounter.'],
  field: ['Field items', 'Used from the BAG while exploring.'],
  goods: ['Trade goods', 'Made to sell, or to keep your farms going.'],
  next: ['Boosts', 'Ready now, they work in your next encounter.'],
};

let html = `<h2 id="kit">Field kit</h2>
<p class="lead">You start with 3 BAIT, 1 LENS and 5 DNA SWABS. Every town MARKET sells more (prices in ${esc(cur)}), and buys any of them back at half price.</p>
<table><tr><th>Item</th><th>Price</th><th>What it does</th></tr>
${KIT.map(([n, p, d]) => `<tr><td><b>${esc(n)}</b></td><td>${p == null ? '—' : `${p} ${esc(cur)}`}</td><td>${esc(d)}</td></tr>`).join('')}</table>
<p class="lead">REMNANTS (a creature's part or essence, sometimes left after an encounter) sell for ${REMNANT_PRICE} ${esc(cur)} each, or go into tech and mixtures.</p>`;

html += `<h2 id="mixtures">Mixtures and special items</h2>
<p class="lead">Each species leaves an <b>essence</b> with two of these properties: ${TAGS.map((t) => `<span class="tag">${t}</span>`).join(' ')}.
At a BIOTECH LAB, essences whose properties cover a recipe make the item. Which species carry which property: see the <a href="techs.html#mix">Tech Catalogue</a>.</p>`;
for (const [kind, [title, lead]] of Object.entries(KIND)) {
  const list = RECIPES.filter((r) => r.kind === kind);
  if (!list.length) continue;
  html += `<h3>${esc(title)} <small>${list.length}</small></h3><p class="lead">${esc(lead)}</p><div class="grid">${list.map((r) => `<article class="card">
    <h4>${esc(r.name)}</h4>
    <div class="meta">${r.tags ? `${esc('recipe:')} ${r.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join(' ')}` : r.disc ? `from a ${esc(r.disc)} plant` : ''}${MED_PRICES[r.id] ? ` · ${esc('pharmacy')} ${MED_PRICES[r.id]} ${esc(cur)}` : ''}</div>
    <p>${esc(r.desc)}</p></article>`).join('')}</div>`;
}

const groups = {};
for (const [id, m] of Object.entries(MATS)) (groups[m.kind] ||= []).push([id, m]);
const GROUP = { element: 'Elements', compound: 'Compounds', component: 'Physics components', pattern: 'Math patterns', bio: 'Living materials', mineral: 'Minerals' };
html += `<h2 id="materials">Materials</h2>
<p class="lead">Farms, gardens and reserves yield the materials of their science: elements from chemistry species, components from physics,
patterns from maths, minerals from rocks. At the lab bench they combine (${REACTIONS.length} reactions and assemblies, listed in the
<a href="techs.html#bench">Tech Catalogue</a>).</p>`;
for (const [kind, list] of Object.entries(groups)) {
  html += `<h3>${esc(GROUP[kind] || kind)} <small>${list.length}</small></h3><table><tr><th>Material</th><th>Properties</th><th>About it</th></tr>
  ${list.map(([, m]) => `<tr><td><b>${esc(m.name)}</b>${m.f ? ` <small>${esc(m.f)}</small>` : ''}</td><td>${(m.props || []).map((p) => `<span class="tag">${esc(p)}</span>`).join(' ')}</td><td>${esc(m.desc)}</td></tr>`).join('')}</table>`;
}
out.innerHTML = html;
