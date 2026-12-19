// The Learning Paths page, built from the game's assessment model.
import { T } from './i18n.js';
import { CONSTRUCTS, LEVELS, THETA, OBSERVABLES, summary, ensureEcd, CORE } from './ecd/model.js';
import { taskShift, D_MAX } from './ecd/flow.js';
import { PATHS, BANDS, VARIABLE } from './ecd/paths.js';
import { variantFreq } from './noise.js';
import { loadGame } from './save.js';

const $ = (id) => document.getElementById(id);
// data text goes through the dictionary too (cycle 118): the page in the player's language
const esc = (s) => String(T(s)).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const COLORS = ['#d04040', '#e0a030', '#3d7fd6', '#2e9a46', '#1f7a7a', '#7a48b8', '#b0308a', '#1d2b26'];
const NL = LEVELS.length;

let save = null;
try { save = loadGame(); if (save) ensureEcd(save); } catch { save = null; }
const you = (cid) => (save ? summary(save, cid) : null);

// ------------------------------------------------------------ evidence
// Every observable that informs a construct, grouped by kind.
function evidenceFor(cid) {
  const out = [], seen = new Set();
  for (const [id, o] of Object.entries(OBSERVABLES)) {
    const w = o.c[cid];
    if (!w) continue;
    if (o.challenge) {
      const base = id.split('@')[0];
      if (seen.has(base)) continue;
      seen.add(base);
      const lv = [1, 2, 3].map((l) => OBSERVABLES[`${base}@${l}`].b);
      out.push({ id: base, o, w, kind: 'challenge', b: lv[1], levels: lv });
    } else if (VARIABLE[id]) out.push({ id, o, w, kind: 'variable', b: VARIABLE[id].from, v: VARIABLE[id] });
    else {
      // core field evidence gets harder with the puzzle's difficulty (ecd/model.js
      // evidence(): the task shift), up to the hardest puzzle
      const core = !o.diag && !o.oneSided && Object.entries(o.c).some(([k, x]) => CORE.includes(k) && x >= 0.5);
      out.push({ id, o, w, kind: o.diag ? 'test' : o.oneSided ? 'achievement' : 'field', b: o.b, top: core ? o.b + taskShift(D_MAX) : o.b });
    }
  }
  return out.sort((a, b) => a.b - b.b);
}

// The highest level a player can be placed at today: one level above the
// hardest task that counts (weight >= 0.5, can go either way), or open.
function ceiling(ev) {
  const counts = ev.filter((e) => e.w >= 0.5 && e.kind !== 'achievement');
  if (counts.some((e) => e.kind === 'variable')) return { open: true, level: NL - 1 };
  const maxB = Math.max(...counts.map((e) => (e.levels ? Math.max(...e.levels) : e.top ?? e.b)));
  const level = Math.max(3, THETA.findLastIndex((t) => t <= maxB + 1));
  return { open: false, level, maxB };
}

// ------------------------------------------------------------ the ladder
const TMIN = -2.5, TMAX = 7.2, W = 1160, PADL = 150, PADR = 30;
const X = (t) => PADL + ((Math.min(t, TMAX) - TMIN) / (TMAX - TMIN)) * (W - PADL - PADR);
const LANES = [
  { kind: 'field', name: 'Field & station work' },
  { kind: 'challenge', name: "Darwin's challenges" },
  { kind: 'test', name: 'Library' },
  { kind: 'variable', name: 'Open-ended tasks' },
  { kind: 'achievement', name: 'Achievements (logged)' },
];

function tip(e) {
  const o = e.o;
  const b = e.levels ? `difficulty ${e.levels.map((x) => x.toFixed(1)).join(' / ')} (levels 1-3)`
    : e.v ? `difficulty ${e.v.from} + ${e.v.per} per generation past 5, no limit` : `difficulty ${e.b.toFixed(1)}`;
  return `${e.id}\n${b} · weight ${e.w}${o.a ? ` · discrimination ${o.a}` : ''}\n+ ${o.good || ''}${o.bad ? `\n- ${o.bad}` : ''}${o.tip ? `\nTip: ${o.tip}` : ''}${e.kind === 'achievement' ? '\n(logged as an achievement: it cannot go wrong, so it does not move the level)' : ''}`;
}

function ladder(c, evAll, cap, me) {
  // a minor share in an open-ended task does not open the path: list it, but keep it off the ladder
  const ev = evAll.filter((e) => e.kind !== 'variable' || e.w >= 0.5);
  const lanes = LANES.filter((L) => ev.some((e) => e.kind === L.kind));
  const top = 34, laneH = 30, H = top + lanes.length * laneH + (me ? 46 : 14);
  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Learning path for ${esc(c.name)}">`;
  // level bands
  for (let l = 0; l < NL; l++) {
    const x1 = X(l === 0 ? TMIN : THETA[l] - 0.5), x2 = X(l === NL - 1 ? TMAX : THETA[l] + 0.5);
    const beyond = l > cap.level;
    s += `<rect x="${x1}" y="${top - 8}" width="${x2 - x1}" height="${lanes.length * laneH + 6}" fill="${COLORS[l]}" opacity="${beyond ? 0.04 : 0.11}"/>`;
    s += `<text x="${(x1 + x2) / 2}" y="${top - 14}" text-anchor="middle" font-size="12" font-weight="bold" fill="${COLORS[l]}" opacity="${beyond ? 0.45 : 1}">${LEVELS[l]}</text>`;
  }
  s += `<text x="${X(TMAX) + 4}" y="${top - 14}" font-size="13" class="muted">∞</text>`;
  // ceiling
  if (!cap.open) {
    const xc = X(THETA[cap.level] + 0.5);
    s += `<line x1="${xc}" y1="${top - 8}" x2="${xc}" y2="${top + lanes.length * laneH - 2}" stroke="#b04030" stroke-width="1.5" stroke-dasharray="4 3"/>`;
    s += `<text x="${xc + 4}" y="${top - 1}" font-size="10" fill="#b04030">ceiling today</text>`;
  }
  lanes.forEach((L, i) => {
    const y = top + i * laneH + 10;
    s += `<text x="${PADL - 10}" y="${y + 4}" text-anchor="end" font-size="11" class="muted">${L.name}</text>`;
    s += `<line x1="${PADL}" y1="${y}" x2="${X(TMAX)}" y2="${y}" stroke="#e2dccb"/>`;
    // stagger markers that sit close together
    const placed = [];
    for (const e of ev.filter((x) => x.kind === L.kind)) {
      const x = X(e.b);
      const k = placed.filter((p) => Math.abs(p - x) < 9).length;
      placed.push(x);
      const yy = y + (k % 2 ? 7 : 0) - (k > 1 ? 7 : 0);
      const r = 3 + 3 * e.w;
      const t = `<title>${esc(tip(e))}</title>`;
      if (e.kind === 'challenge') {
        const xs = e.levels.map(X);
        s += `<line x1="${xs[0]}" y1="${yy}" x2="${xs[2]}" y2="${yy}" stroke="#7a766c" stroke-width="1.2"/>`;
        xs.forEach((xx, j) => { s += `<path class="marker" d="M${xx} ${yy - r}L${xx + r} ${yy}L${xx} ${yy + r}L${xx - r} ${yy}Z" fill="#a06a10" opacity="${0.5 + 0.25 * j}">${t}</path>`; });
      } else if (e.kind === 'variable') {
        const gens = [5, 10, 20, 40];
        s += `<line x1="${x}" y1="${yy}" x2="${X(TMAX) - 4}" y2="${yy}" stroke="#2e9a46" stroke-width="3"/><path d="M${X(TMAX) - 6} ${yy - 5}L${X(TMAX) + 2} ${yy}L${X(TMAX) - 6} ${yy + 5}Z" fill="#2e9a46"/>`;
        for (const g of gens) {
          const bx = e.v.from + e.v.per * (g - 5);
          if (bx > TMAX) continue;
          s += `<circle class="marker" cx="${X(bx)}" cy="${yy}" r="4.5" fill="#2e9a46">${t}</circle><text x="${X(bx)}" y="${yy + 15}" text-anchor="middle" font-size="9" class="muted">gen ${g}</text>`;
        }
      } else if (e.kind === 'test') {
        s += `<rect class="marker" x="${x - r}" y="${yy - r}" width="${2 * r}" height="${2 * r}" fill="#3d7fd6">${t}</rect>`;
      } else if (e.kind === 'achievement') {
        s += `<circle class="marker" cx="${x}" cy="${yy}" r="${r}" fill="#fffdf6" stroke="#7a766c" stroke-width="1.5">${t}</circle>`;
      } else {
        s += `<circle class="marker" cx="${x}" cy="${yy}" r="${r}" fill="#1d2b26" opacity="${0.35 + 0.5 * e.w}">${t}</circle>`;
      }
    }
  });
  // your position
  if (me) {
    const y = top + lanes.length * laneH + 6;
    s += `<text x="${PADL - 10}" y="${y + 13}" text-anchor="end" font-size="11" font-weight="bold">You</text>`;
    for (let l = 0; l < NL; l++) {
      const x1 = X(l === 0 ? TMIN : THETA[l] - 0.5), x2 = X(l === NL - 1 ? TMAX : THETA[l] + 0.5);
      s += `<rect x="${x1 + 1}" y="${y}" width="${x2 - x1 - 2}" height="18" rx="3" fill="${COLORS[l]}" opacity="${0.08 + 0.92 * me.p[l]}"><title>${LEVELS[l]}: ${(100 * me.p[l]).toFixed(0)}%</title></rect>`;
    }
    const xr = X(me.rating);
    s += `<line x1="${xr}" y1="${top - 8}" x2="${xr}" y2="${y + 22}" stroke="#1d2b26" stroke-width="2"/>`;
    s += `<text x="${xr + 4}" y="${y + 34}" font-size="11" font-weight="bold">rating ${me.rating.toFixed(1)} · ${esc(me.label)} · ${me.n} pieces of evidence</text>`;
  }
  return s + '</svg>';
}

// ------------------------------------------------------------ overview
function overview(rows) {
  const cw = 118, rh = 30, L = 150, H = 40 + rows.length * rh;
  let s = `<svg viewBox="0 0 ${L + NL * cw + 10} ${H}" role="img" aria-label="Overview of all learning paths">`;
  LEVELS.forEach((lv, l) => {
    s += `<text x="${L + l * cw + cw / 2}" y="16" text-anchor="middle" font-size="12" font-weight="bold" fill="${COLORS[l]}">${lv}</text>`;
    s += `<text x="${L + l * cw + cw / 2}" y="29" text-anchor="middle" font-size="9" class="muted">${esc(BANDS[l].split(' (')[0])}</text>`;
  });
  rows.forEach(({ c, cap, me }, i) => {
    const y = 38 + i * rh;
    s += `<a href="#${c.id}"><text x="${L - 10}" y="${y + 17}" text-anchor="end" font-size="12" font-weight="bold">${esc(c.short)}</text></a>`;
    for (let l = 0; l < NL; l++) {
      const reach = l <= cap.level, has = !!PATHS[c.id]?.[l];
      s += `<rect x="${L + l * cw + 2}" y="${y + 2}" width="${cw - 4}" height="${rh - 6}" rx="4" fill="${COLORS[l]}" opacity="${!has ? 0.03 : reach ? 0.22 : 0.07}"><title>${esc(c.short)} · ${LEVELS[l]}: ${esc(PATHS[c.id]?.[l] || 'not part of this path')}${reach ? '' : ' (not measurable yet)'}</title></rect>`;
      if (me && me.n >= 3 && me.level === l) s += `<circle cx="${L + l * cw + cw / 2}" cy="${y + rh / 2 - 1}" r="7" fill="${COLORS[l]}" stroke="#fffdf6" stroke-width="2"><title>You: ${esc(me.label)}</title></circle>`;
    }
    if (cap.open) s += `<text x="${L + NL * cw - 6}" y="${y + 17}" text-anchor="end" font-size="13" fill="#2e7a3a">→ ∞</text>`;
  });
  return s + '</svg>';
}

// ------------------------------------------------------------ render
function render() {
  const rows = CONSTRUCTS.map((c) => { const ev = evidenceFor(c.id); return { c, ev, cap: ceiling(ev), me: you(c.id) }; });
  $('nav').innerHTML = `<a href="#overview">Overview</a>${rows.map(({ c }) => `<a href="#${c.id}">${esc(c.short)}</a>`).join('')}<a href="#variation">Variation</a>`
    + `<span class="you">${save ? `showing your saved game (${esc(save.profile?.name || 'researcher')})` : 'no saved game in this browser'}</span>`;
  let h = `<h2 id="overview">Overview</h2>
    <p class="lead">Each row is a skill, each column a level. Faded cells are levels the game cannot measure yet for that skill: the hardest
    task that counts for it is too easy to tell a Researcher from an Expert. Skills marked → ∞ have tasks that keep getting harder without limit.
    ${save ? 'The dots show your current level.' : ''} Click a skill to see its path.</p>
    <div class="card">${overview(rows)}</div>
    <p class="lead">How a level is reached: every piece of evidence moves a probability over the eight levels (each task has a difficulty and
    a discrimination, as in item response theory). The research levels need at least 12 pieces of evidence and success at tasks of
    nearly that difficulty. A rating on the same scale keeps rising without limit: Expert is about 1.5, Doctor 3.5.</p>`;
  for (const { c, ev, cap, me } of rows) {
    h += `<h2 id="${c.id}"><span>${esc(c.name)}</span> <small>${esc(c.short)}</small>
      ${cap.open ? '<span class="pill open">open-ended: no ceiling</span>' : `<span class="pill cap">${esc(`measurable up to ${LEVELS[cap.level]}`)}</span>`}</h2>
      <p class="lead">${esc(c.desc)} ${esc('To practise:')} ${esc(c.how)}</p>
      <div class="card">${ladder(c, ev, cap, me)}
        <div class="legend"><span>● field action (size = weight)</span><span style="color:#a06a10">◆ Darwin's challenge, levels 1-3</span>
        <span style="color:#3d7fd6">■ test question</span><span style="color:#2e9a46">━▶ open-ended, harder each generation</span>
        <span>○ achievement (logged, does not move the level)</span><span>Hover a mark for details.</span></div>
      </div>
      <div class="cols">
        <div class="card"><table><tr><th>Level</th><th>What it looks like</th></tr>
          ${PATHS[c.id].map((d, l) => d ? `<tr class="${me && me.n >= 3 && me.level === l ? 'here' : l > cap.level ? 'beyond' : ''}"><td class="lvl" style="color:${COLORS[l]}">${LEVELS[l]}</td><td>${esc(d)}<br><small class="muted" style="color:var(--muted)">${esc(BANDS[l])}</small></td></tr>` : '').join('')}
        </table></div>
        <div class="card"><table><tr><th>Evidence</th><th>Difficulty</th><th>Weight</th></tr>
          ${ev.map((e) => `<tr title="${esc(tip(e))}"><td>${esc(e.o.good || e.id)}</td><td>${e.levels ? e.levels.map((x) => x.toFixed(1)).join(' / ') : e.v ? `${e.v.from} → ∞` : e.b.toFixed(1)}</td><td>${e.w}${e.kind === 'achievement' ? ` ${esc('(logged)')}` : ''}</td></tr>`).join('')}
        </table></div>
      </div>`;
  }
  // variation and evolution
  const gens = [5, 8, 12, 20, 30, 40, 60, 80];
  const V = VARIABLE.stat_bestfit;
  const lvlAt = (b) => LEVELS[Math.max(0, Math.min(NL - 1, THETA.findLastIndex((t) => t - 0.5 <= b)))];
  h += `<h2 id="variation">Variation and evolution: the open end of the path</h2>
    <p class="lead">From generation 5 on, some individuals carry a genetic VARIANT and break their species' rule. The farther the lineage,
    the more variants, so the same decision (which idea fits best?) gets harder without limit. DNA tells variants from typical individuals.</p>
    <div class="card"><table><tr><th>Generation</th><th>Individuals with the variant</th><th>Difficulty of choosing the best idea</th><th>Level it tells apart</th></tr>
      ${gens.map((g) => { const b = V.from + V.per * (g - 5); return `<tr><td>${g}</td><td>${Math.round(100 * variantFreq({ tier: g }))}%</td><td>${b.toFixed(2)}</td><td>${lvlAt(b)}</td></tr>`; }).join('')}
    </table></div>
    <div class="card"><table><tr><th>Evolution reward</th><th>When</th><th>Grows with</th></tr>
      <tr><td>First variant found in a species</td><td>a DNA sample reveals a variant</td><td>the generation</td></tr>
      <tr><td>Lineage link</td><td>a species and its parent or child generation are both sequenced</td><td>the generation</td></tr>
      <tr><td>Evolution paper</td><td>3 or more generations in a row sequenced</td><td>the length of the lineage, without limit</td></tr>
      <tr><td>Population genetics paper</td><td>6, 12, 24, 48, 96 individuals of a species with variants sequenced</td><td>sample size and generation</td></tr>
      <tr><td>Peer review bonus</td><td>a rule established despite the variants</td><td>up to 2.5x the points</td></tr>
    </table></div>`;
  $('out').innerHTML = h;
}
render();
