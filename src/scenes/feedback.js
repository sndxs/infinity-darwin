// Feedback for the game's creator. The text is typed in a real <textarea>.
// SEND opens a pre-filled GitHub issue (where feedback is stored and can be
// discussed) and, if FEEDBACK_EMAIL is configured, an e-mail draft. Nothing is
// sent automatically: the player confirms in GitHub or in their mail app.
// A copy is also kept on this device.
import { FEEDBACK_REPO, FEEDBACK_EMAIL, GAME_TITLE } from '../config.js';
import { INK, MUTED } from '../ui.js';
import { audio } from '../audio.js';

const KINDS = ['Idea', 'Bug', 'Classroom use', 'Science content', 'Other'];
const LOCAL_KEY = 'infinity-darwin-feedback';

export class FeedbackScene {
  constructor(game, context = {}) {
    this.game = game;
    this.opaque = true;
    this.context = context;
    this.kind = 0;
    this.status = '';
    const ta = document.createElement('textarea');
    ta.maxLength = 2000;
    ta.placeholder = 'What did you like? What was confusing? Ideas, bugs, classroom experiences... (English or Spanish)';
    Object.assign(ta.style, { position: 'fixed', background: '#fffdf4', color: INK, resize: 'none', outline: 'none', zIndex: 10, boxSizing: 'border-box' });
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); this.close(); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.send(); }
      else if (e.key === 'Tab') { e.preventDefault(); this.kind = (this.kind + (e.shiftKey ? KINDS.length - 1 : 1)) % KINDS.length; }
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
      left: `${r.left + 6 * s}px`, top: `${r.top + 34 * s}px`, width: `${164 * s}px`, height: `${80 * s}px`,
      font: `bold ${Math.round(5.5 * s)}px Consolas, "Courier New", monospace`, lineHeight: '1.25',
      border: `${Math.max(2, Math.round(s))}px solid ${INK}`, padding: `${Math.round(3 * s)}px`,
    });
  }

  send() {
    const text = this.ta.value.trim();
    if (text.length < 5) { this.status = 'Write a little more first.'; return; }
    const kind = KINDS[this.kind];
    const meta = `\n\n---\nType: ${kind}\nGame: ${GAME_TITLE}${this.context.where ? `\nWhere: ${this.context.where}` : ''}\nSent from the in-game feedback form.`;
    // local copy
    try {
      const all = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
      all.push({ at: new Date().toISOString(), kind, text });
      localStorage.setItem(LOCAL_KEY, JSON.stringify(all.slice(-50)));
    } catch { /* storage full or blocked */ }
    const title = `[Feedback] ${kind}: ${text.split('\n')[0].slice(0, 60)}`;
    const issue = `https://github.com/${FEEDBACK_REPO}/issues/new?labels=feedback&title=${encodeURIComponent(title)}&body=${encodeURIComponent(text + meta)}`;
    const win = window.open(issue, '_blank', 'noopener');
    if (FEEDBACK_EMAIL) location.href = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(`[${GAME_TITLE}] ${kind}`)}&body=${encodeURIComponent(text + meta)}`;
    audio.sfx('confirm');
    this.sent = true;
    this.status = win || FEEDBACK_EMAIL
      ? 'A new tab opened: press "Submit" there to send it. Thank you!'
      : 'Your browser blocked the new tab. Allow pop-ups and press Ctrl+Enter again.';
  }

  close() {
    if (this.ta) { this.ta.remove(); this.ta = null; }
    this.game.pop();
  }

  update() {
    this.place();
    const inp = this.game.input;
    if (inp.pressed('b') && document.activeElement !== this.ta) this.close();
  }

  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    ui.text('FEEDBACK FOR THE CREATOR', 88, 5, { size: 7, align: 'center' });
    ui.text('Help improve the game! Your message goes to the', 88, 15, { size: 4.5, align: 'center', color: MUTED });
    ui.text("project's public GitHub page (a GitHub account is needed).", 88, 21, { size: 4.5, align: 'center', color: MUTED });
    KINDS.forEach((k, i) => {
      const x = 8 + i * 33;
      if (i === this.kind) ui.rect(x - 1, 26.5, 32, 7, '#d8e8f8');
      ui.text(k, x + 15, 28, { size: 3.8, align: 'center', color: i === this.kind ? INK : MUTED });
    });
    if (this.status) ui.text(this.status, 88, 121, { size: 4.5, align: 'center', color: this.sent ? '#2e8a4a' : '#c83a3a' });
    ui.text('Tab: change topic   Ctrl+Enter: send   Esc: close', 88, 133, { size: 4.8, align: 'center', color: MUTED });
  }
}
