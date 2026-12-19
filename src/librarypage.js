// library.html: every book on every shelf, the science journals, Darwin's
// challenges and the TRY IT AT HOME experiments, built from the game's own
// data so it always matches the game.
import { T } from './i18n.js';
import { SHELVES } from './gen/knowledge.js';
import { JOURNALS } from './gen/literature.js';
import { CHALLENGES } from './gen/challenges.js';
import { AT_HOME } from './gen/athome.js';

// data text goes through the dictionary too (cycle 118): the page in the player's language
const esc = (s) => String(T(s)).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SHELF = { method: 'Scientific method', history: 'History of science', biology: 'Biology', chemistry: 'Chemistry', physics: 'Physics', math: 'Mathematics' };
const PUZZLE = {
  balance: 'Balance puzzles', factors: 'Which factor matters', chance: 'Chance', circuit: 'Circuits', cross: 'Crosses (inheritance)',
  feed: 'Feeding', habitat: 'Habitat', repeat: 'Repeating patterns', shift: 'Shifts',
};
const out = document.getElementById('out');
const total = Object.values(SHELVES).flat().length;

// a line of a book: "# heading", "+ key point", plain text
const line = (l) => (l.startsWith('# ') ? `<h5>${esc(l.slice(2))}</h5>` : l.startsWith('+ ') ? `<p class="key">${esc(l.slice(2))}</p>` : `<p>${esc(l)}</p>`);

let html = `<p class="lead">${total} books on ${Object.keys(SHELVES).length} shelves. Every town LIBRARY has them all; a reading card tracks the ones you have read.
  Open a book below to read it here, exactly as it appears in the game.</p>`;
html += '<h2 id="books">Books</h2>';
for (const [id, books] of Object.entries(SHELVES)) {
  html += `<h3>${esc(SHELF[id] || id)} <small>${esc(`${books.length} books`)}</small></h3><div class="grid">`;
  for (const b of books) {
    html += `<article class="card"><h4>${esc(b.title)}</h4><div class="meta">${esc(b.by)}</div>
      <div class="secs">${b.sections.map((s) => `<span class="tag">${esc(s.name)}</span>`).join(' ')}</div>
      <details><summary>Read it</summary>${b.sections.map((s) => `<h5 class="sec">${esc(s.name)}</h5>${(s.lines || []).map(line).join('')}`).join('')}</details></article>`;
  }
  html += '</div>';
}

html += `<h2 id="journals">Science journals</h2>
  <p class="lead">Once you publish your first paper, new issues arrive by subscription. Each paper is written by another (fictional) researcher
  about a species of YOUR world, with real data. Some conclusions hold; some do not. Read them under JOURNALS in the menu and judge for yourself.</p>
  <ul>${JOURNALS.map((j) => `<li><i>${esc(j)}</i></li>`).join('')}</ul>`;

html += `<h2 id="challenges">Darwin's challenges</h2>
  <p class="lead">After you meet Charles Darwin, he returns every half hour or so of play with a short challenge based on a real study.
  Each one has three levels, and he never asks the same thing twice in a row. You can always say LATER.</p>
  <table><tr><th>Skill</th><th>Challenge</th></tr>${Object.values(CHALLENGES).map((c) => `<tr><td>${esc(c.c)}</td><td>${esc(c.name)}</td></tr>`).join('')}</table>`;

const byKind = {};
for (const [k, v] of Object.entries(AT_HOME)) { const [kind, disc] = k.split(':'); (byKind[kind] ||= []).push([disc, v]); }
html += `<h2 id="athome">Try it at home</h2>
  <p class="lead">After you publish a rule, the game suggests a safe kitchen-table version of the same experiment, and asks where the idea
  matters in real life. Always with an adult; nothing hot, sharp or electric from the wall; animals are watched, never kept.</p>`;
for (const [kind, rows] of Object.entries(byKind)) {
  html += `<h3>${esc(PUZZLE[kind] || kind)}</h3><table><tr><th>Science</th><th>At home</th><th>Where it matters</th></tr>
    ${rows.map(([disc, [task, use]]) => `<tr><td>${esc(disc)}</td><td>${esc(task)}</td><td>${esc(use)}</td></tr>`).join('')}</table>`;
}
out.innerHTML = html;
