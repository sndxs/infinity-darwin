// Research funding: choose a funder, then chat with its funding officer (an
// LLM agent run by the local server, see /grant-officer.js). The officer
// interviews you about your proposal and finally scores it with a rubric.
// Awards are computed here from that rubric, and the scores feed the ECD model.
import { T as tr } from '../i18n.js';
import { span } from '../clock.js';
import { ChoiceScene } from './dialog.js';
import { audio } from '../audio.js';
import { evidence, logEvent } from '../ecd/model.js';
import { speciesById, DISCIPLINES } from '../species.js';
import { careerTitle, discTitle } from '../ecd/model.js';
import { behaviourFor, SAMPLE_TIERS, paperTier } from '../behaviours.js';
import { addMoney, moneyBox, money, CURRENCY } from './market.js';
import { saveGame } from '../save.js';
import { INK, MUTED } from '../ui.js';
import { OFFICER_MODE } from '../config.js';
import { scriptedOfficer, officerGreeting } from '../gen/officer.js';

export const COOLDOWN = 200; // steps before you can apply to the same funder again

export const FUNDERS = [
  {
    id: 'gov', name: 'SCIENCE FUND GRANTS', kind: 'This continent\'s public science fund', officer: 'Officer Valcarcel',
    likes: 'A clear question, a solid method and a big enough sample.',
    pays: 'Pays money for supplies.',
  },
  {
    id: 'trust', name: 'HELIX TRUST', kind: 'Private foundation', officer: 'Dr. Hale',
    likes: 'Genetics and evolution: DNA, chromosomes, ancestors and relatives.',
    pays: 'Sends DNA swabs and bait directly.',
  },
  {
    id: 'frontier', name: 'EXPLORERS\' SOCIETY', kind: 'Private explorers club', officer: 'Captain Okoro',
    likes: 'Expeditions: distant places, new species, later splits of the tree of life.',
    pays: 'Gives money and free train passes.',
  },
];

const CRIT_NAMES = {
  question: 'Research question', method: 'Method', sample: 'Sample size',
  feasibility: 'Feasibility', fit: 'Fit with funder', evidence: 'Honest record',
};

// What the officer may know about you: your own notes and results only
// (never the hidden rules of the creatures).
export function researchContext(st) {
  const out = [];
  out.push(`Papers published: ${st.papers || 0}. Money: ${money(st)} ${CURRENCY}. Steps of fieldwork: ${st.steps}.`);
  const degs = DISCIPLINES.map((d) => `${d} ${discTitle(st, d)}`);
  out.push(`Titles (from assessed research skills): ${careerTitle(st)} in Science; ${degs.join(', ')}.`);
  out.push(`Supplies: ${st.bag.swab || 0} swabs, ${st.bag.bait || 0} bait, ${st.bag.lens || 0} lenses. Unsequenced DNA samples: ${(st.samples || []).length}.`);
  const ids = Object.keys(st.journal || {});
  if (!ids.length) out.push('Species met: none yet.');
  for (const id of ids.slice(-20)) {
    const sp = speciesById(st.seed, id), e = st.journal[id];
    const parts = [`${sp.name} (${sp.disc}, split ${sp.tier})${e.documented ? ' described' : ''}${e.dna?.inds?.length ? `, DNA sequenced from ${e.dna.inds.length}` : ''}`];
    for (const [k, rec] of Object.entries(e.beh || {})) {
      const B = behaviourFor(sp, k);
      const label = B.label(sp).toLowerCase();
      if (rec.status === 'done') parts.push(`${label}: published "${B.ruleText(sp, rec.hyp)}" with n=${SAMPLE_TIERS[paperTier(rec)]}`);
      else if (rec.hyp) parts.push(`${label}: working hypothesis "${B.ruleText(sp, rec.hyp)}" (${rec.conf} confirmations, ${rec.inds.length} individuals)`);
      else parts.push(`${label}: ${rec.obs.length} observations, no hypothesis yet`);
    }
    const rem = (st.remnants || {})[id];
    if (rem?.length) parts.push(`remnants collected: ${rem.length}`);
    out.push(`- ${parts.join('; ')}.`);
  }
  const past = (st.grants?.history || []).slice(-3).map((h) => `${h.f}: ${h.ok ? 'funded' : 'declined'} ${h.total ?? h.score}`);
  if (past.length) out.push(`Previous applications: ${past.join(', ')}.`);
  return out.join('\n');
}

// Award from the rubric: computed by the game, not by the model.
function award(st, funder, level) {
  const k = { small: 0.35, standard: 0.65, large: 1 }[level] || 0;
  if (!k) return null;
  if (funder.id === 'gov') {
    const m = Math.round(30 + 100 * k);
    addMoney(st, m);
    return `${m} ${CURRENCY}`;
  }
  if (funder.id === 'trust') {
    const s = Math.round(2 + 7 * k), b = Math.round(1 + 2 * k);
    st.bag.swab = (st.bag.swab || 0) + s;
    st.bag.bait = (st.bag.bait || 0) + b;
    return `${s} DNA SWABS and ${b} BAIT`;
  }
  const m = Math.round(15 + 45 * k), p = level === 'large' ? 3 : level === 'standard' ? 2 : 1;
  addMoney(st, m);
  st.bag.pass = (st.bag.pass || 0) + p;
  return `${m} ${CURRENCY} and ${p} TRAIN PASS${p > 1 ? 'ES' : ''}`;
}

export function openFunding(game, onDone) {
  const st = game.state;
  st.grants = st.grants || { last: {}, history: [] };
  game.push(new ChoiceScene(game, {
    x: 4, y: 26, w: 168, size: 7, lineH: 13,
    options: [...FUNDERS.map((f) => f.name), 'CANCEL'],
    drawExtra: (ui, cur) => {
      moneyBox(ui, st);
      ui.box(0, 96, 176, 48);
      const f = FUNDERS[cur];
      if (!f) { ui.text('Maybe later.', 8, 104, { size: 6 }); return; }
      ui.text(f.kind, 8, 100, { size: 6, color: '#3a6ec8' });
      ui.wrap(`Likes: ${f.likes}`, 160, 6).slice(0, 2).forEach((l, k) => ui.text(l, 8, 110 + k * 9, { size: 6 }));
      ui.text(f.pays, 8, 130, { size: 6, color: '#2a7d43' });
    },
    onCancel: onDone,
    onSelect: (i) => {
      const f = FUNDERS[i];
      if (!f) return onDone?.();
      const last = st.grants.last[f.id];
      if (last != null && st.steps - last < COOLDOWN) {
        game.say(`The ${f.name} is still reviewing other applications. Come back after ${span(COOLDOWN - (st.steps - last)).replace('about ', 'about ')} more of fieldwork.`, onDone);
        return;
      }
      game.push(new GrantChatScene(game, f, onDone));
    },
  }));
}

// cycle 50: the player only hears what happens in the world; the technical
// cause goes to the console for whoever runs the game
const OFFLINE = {
  'no-auth': 'Nobody answers the call: the funding office is closed today. Try again another day.',
  'rate-limit': 'The funding office is very busy right now. Please try again in a minute.',
  network: 'The line is dead: the call does not go through. Try again later.',
};
const TECH = {
  'no-auth': 'Grants: no Claude API credentials. Start the server with ANTHROPIC_API_KEY set (see README).',
  network: 'Grants: the game server cannot be reached. Is it running?',
};

// A chat with the funding officer. The log is drawn on the canvas; you type in
// a real <textarea> below it (Enter sends, Shift+Enter new line, Esc leaves).
export class GrantChatScene {
  constructor(game, funder, onDone) {
    this.game = game;
    this.funder = funder;
    this.onDone = onDone;
    this.opaque = true;
    this.music = 'lab';
    this.api = [];      // conversation exactly as the API needs it
    this.log = [];      // what we show: { who: 'you'|'officer'|'note', text }
    this.waiting = false;
    this.scroll = 0;    // lines scrolled up from the bottom
    this.t = 0;
    game.state.grants = game.state.grants || { last: {}, history: [] };
    this.context = researchContext(game.state);
    this.log.push({ who: 'note', text: `${funder.officer} of the ${funder.name} joins the video call. Write in English or Spanish.` });
    if (OFFICER_MODE !== 'llm') this.log.push({ who: 'officer', text: officerGreeting(funder.id, false) });

    const ta = document.createElement('textarea');
    ta.maxLength = 600;
    ta.placeholder = 'Write here... (Enter: send, Esc: leave)';
    Object.assign(ta.style, { position: 'fixed', background: '#fffdf4', color: INK, resize: 'none', outline: 'none', zIndex: 10, boxSizing: 'border-box' });
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); this.leave(); }
      else if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); this.send(); }
      else if (e.key === 'PageUp') { e.preventDefault(); this.scroll += 4; }
      else if (e.key === 'PageDown') { e.preventDefault(); this.scroll = Math.max(0, this.scroll - 4); }
    });
    document.body.appendChild(ta);
    this.ta = ta;
    this.place();
    setTimeout(() => ta.focus(), 30);
  }

  place() {
    if (!this.ta) return;
    const r = this.game.canvas.getBoundingClientRect();
    const s = r.width / 176;
    Object.assign(this.ta.style, {
      left: `${r.left + 4 * s}px`, top: `${r.top + 110 * s}px`, width: `${168 * s}px`, height: `${24 * s}px`,
      font: `bold ${Math.round(5 * s)}px Consolas, "Courier New", monospace`, lineHeight: '1.2',
      border: `${Math.max(2, Math.round(s))}px solid ${INK}`, padding: `${Math.round(2 * s)}px`,
    });
    this.ta.disabled = this.waiting || !!this.done;
  }

  removeInput() { if (this.ta) { this.ta.remove(); this.ta = null; } }

  leave() {
    this.removeInput();
    this.game.pop();
    if (this.done) { this.onDone?.(); return; }
    this.game.say(this.api.length ? 'You withdraw your application. You can come back any time.' : 'Maybe another time.', this.onDone);
  }

  async send() {
    const text = this.ta?.value.trim();
    if (!text || this.waiting || this.done) return;
    this.ta.value = '';
    this.log.push({ who: 'you', text });
    this.api.push({ role: 'user', content: text });
    this.scroll = 0;
    this.waiting = true;
    audio.sfx('blip');
    try {
      if (OFFICER_MODE !== 'llm') {
        await new Promise((r) => setTimeout(r, 500 + Math.random() * 500)); // the officer "reads"
        const data = scriptedOfficer(this.game.state, this.funder.id, this.api);
        this.api.push({ role: 'assistant', content: data.text || '...' });
        if (data.text) this.log.push({ who: 'officer', text: data.text });
        if (data.decision) this.decide(data.decision);
        audio.sfx('blip');
        this.waiting = false;
        this.scroll = 0;
        this.ta?.focus();
        return;
      }
      const res = await fetch('/api/grant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ funder: this.funder.id, context: this.context, messages: this.api }),
      });
      const data = await res.json().catch(() => ({ error: 'network' }));
      if (!res.ok || data.error) throw new Error(data.error || 'network');
      if (data.content) this.api.push({ role: 'assistant', content: data.content });
      if (data.text) this.log.push({ who: 'officer', text: data.text });
      if (data.refused || !data.content) { this.done = true; this.log.push({ who: 'note', text: 'The interview has ended. Press Esc to leave.' }); }
      else if (data.decision) this.decide(data.decision);
      audio.sfx('blip');
    } catch (err) {
      // drop the unanswered message so the conversation stays valid
      this.api.pop();
      if (TECH[err.message] || !OFFLINE[err.message]) console.warn(TECH[err.message] || `Grants error: ${err.message}`);
      this.log.push({ who: 'note', text: OFFLINE[err.message] || 'The call drops halfway. Try again.' });
      this.ta && (this.ta.value = text);
      audio.sfx('no');
    }
    this.waiting = false;
    this.scroll = 0;
    this.ta?.focus();
  }

  decide(d) {
    const st = this.game.state, f = this.funder;
    this.done = true;
    this.decision = d;
    const total = Object.values(d.scores).reduce((a, b) => a + b, 0);
    const got = d.funded ? award(st, f, d.award) : null;
    d.total = total;
    d.got = got;
    st.grants.last[f.id] = st.steps;
    const first = this.api.find((m) => m.role === 'user')?.content || '';
    st.grants.history.push({ f: f.id, s: st.steps, total, ok: !!got, scores: d.scores, text: first.slice(0, 300), turns: this.api.filter((m) => m.role === 'user').length });
    if (st.grants.history.length > 20) st.grants.history.shift();

    // ECD evidence from the officer's rubric
    evidence(st, 'prop_question', d.scores.question >= 2, f.name);
    evidence(st, 'prop_method', d.scores.method >= 2, f.name);
    evidence(st, 'prop_sample', d.scores.sample >= 2, f.name);
    evidence(st, 'prop_fit', d.scores.fit >= 2 && d.scores.feasibility >= 2, f.name);
    // honesty is only evidence when you claimed something that could be checked
    // (saying nothing is not honesty); an outside officer gives no flag: it decides
    if (d.claimed !== false) evidence(st, 'prop_honest', d.scores.evidence >= 2, f.name);
    logEvent(st, `Grant interview with ${f.name}: ${total}/18 ${got ? 'FUNDED' : 'declined'}`);
    audio.sfx(got ? 'fanfare' : 'no');
    saveGame(st);
    this.removeInput();
  }

  update(dt) {
    this.t += dt;
    if (this.decision) {
      const inp = this.game.input;
      if (inp.pressed('a') || inp.pressed('b')) this.leave();
      if (inp.pressed('up')) this.scroll = Math.max(0, this.scroll - 1);
      if (inp.pressed('down')) this.scroll += 1;
      return;
    }
    if (this.done && !this.ta) { if (this.game.input.pressed('b') || this.game.input.pressed('a')) this.leave(); return; }
    this.place();
    if (this.ta && !this.waiting && document.activeElement !== this.ta) this.ta.focus();
  }

  // ---------------------------------------------------------- drawing
  chatLines(ui) {
    const lines = [];
    for (const m of this.log) {
      const color = m.who === 'you' ? '#3a6ec8' : m.who === 'officer' ? INK : MUTED;
      const prefix = m.who === 'you' ? 'YOU: ' : m.who === 'officer' ? `${this.funder.officer.toUpperCase()}: ` : '';
      ui.wrap(prefix + m.text, 160, 5).forEach((t) => lines.push({ t, color }));
      lines.push({ t: '', color });
    }
    if (this.waiting) lines.push({ t: `${this.funder.officer} is thinking${'.'.repeat(1 + Math.floor(this.t * 3) % 3)}`, color: MUTED });
    return lines;
  }

  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    ui.text(this.funder.name, 6, 5, { size: 6, color: '#3a6ec8' });
    if (this.decision) return this.drawDecision(ui);
    const bottom = this.done ? 136 : 106, top = 14, lh = 7;
    const lines = this.chatLines(ui);
    const fit = Math.floor((bottom - top) / lh);
    this.scroll = Math.min(this.scroll, Math.max(0, lines.length - fit));
    const start = Math.max(0, lines.length - fit - this.scroll);
    lines.slice(start, start + fit).forEach((l, k) => ui.text(l.t, 8, top + k * lh, { size: 5, color: l.color }));
    if (start > 0) ui.text('PgUp', 152, 5, { size: 5, color: MUTED });
    if (this.done) ui.text('Esc / X: leave', 110, 136, { size: 5, color: MUTED });
    else ui.text('Enter: send   Shift+Enter: new line   Esc: leave', 6, 136, { size: 5, color: MUTED });
  }

  drawDecision(ui) {
    const d = this.decision;
    const rows = [];
    rows.push({ t: d.got ? `FUNDED! You receive ${d.got}.` : 'NOT FUNDED this time.', color: d.got ? '#2a7d43' : '#c83a3a', size: 6 });
    rows.push({ t: `Rubric score: ${d.total}/18`, color: INK, size: 5 });
    for (const [c, v] of Object.entries(d.scores)) rows.push({ t: `${tr(CRIT_NAMES[c]).padEnd(18)}${'#'.repeat(v)}${'.'.repeat(3 - v)} ${v}/3`, color: v >= 2 ? '#2a7d43' : '#c83a3a', size: 5 });
    const W = (txt, color) => ui.wrap(txt, 160, 5).forEach((t) => rows.push({ t, color, size: 5 }));
    if (d.strengths.length) { rows.push({ t: 'STRENGTHS', color: '#2a7d43', size: 5 }); d.strengths.forEach((s) => W(`+ ${s}`, INK)); }
    if (d.improvements.length) { rows.push({ t: 'HOW TO IMPROVE', color: '#c83a3a', size: 5 }); d.improvements.forEach((s) => W(`- ${s}`, INK)); }
    if (d.closing) W(`"${d.closing}"`, MUTED);
    const fit = 17;
    this.scroll = Math.min(this.scroll, Math.max(0, rows.length - fit));
    rows.slice(this.scroll, this.scroll + fit).forEach((r, k) => ui.text(r.t, 8, 14 + k * 7, { size: r.size, color: r.color }));
    ui.text('up/down: scroll   A: close', 70, 136, { size: 5, color: MUTED });
  }
}
