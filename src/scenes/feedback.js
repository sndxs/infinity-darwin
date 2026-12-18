// Feedback for the game's creator. The text is typed in a real <textarea>.
// Ctrl+Enter sends it privately to the creator's Google Form (no account
// needed). Ctrl+G opens a pre-filled public GitHub issue instead.
// A copy is also kept on this device.
import { FEEDBACK_REPO, FEEDBACK_FORM, GAME_TITLE, GAME_VERSION } from '../config.js';
import { INK, MUTED } from '../ui.js';
import { audio } from '../audio.js';
import { speak } from '../prefs.js';
import { T } from '../i18n.js';

const KINDS = ['Idea', 'Bug', 'Classroom use', 'Science content', 'Other'];

// PRIVACY (cycle 74): children write their contact details even when asked
// not to, so before anything leaves the device the text is scrubbed of what
// looks like an email address, a phone number or a web address. Collect only
// what is needed (ICO Age Appropriate Design Code, standard 8, data
// minimisation; COPPA counts email and phone as a child's personal data).
export function scrub(text) {
  let n = 0;
  const out = String(text)
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, () => { n++; return '[email removed]'; })
    // a world seed is a long number too, and useful in a bug report: keep it
    .replace(/(\+?\d[\d\s().-]{6,}\d)/g, (m, _g, at, s) => (/(world|seed)\s*[#:]?\s*$/i.test(s.slice(Math.max(0, at - 12), at)) || m.replace(/\D/g, '').length < 7 ? m : (n++, '[number removed]')))
    .replace(/\b(https?:\/\/|www\.)\S+/gi, () => { n++; return '[link removed]'; });
  return { text: out, removed: n };
}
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
    // screen readers get a name for the field (WCAG 4.1.2), READ ALOUD the instructions (cycle 100)
    ta.setAttribute('aria-label', 'Feedback for the creator. Please do not write personal data. Tab changes the topic, Control Enter sends, Escape closes.');
    ta.placeholder = T('What did you like? What was confusing? Ideas, bugs, classroom experiences... (English or Spanish)');
    Object.assign(ta.style, { position: 'fixed', background: '#fffdf4', color: INK, resize: 'none', outline: 'none', zIndex: 10, boxSizing: 'border-box' });
    ta.addEventListener('keydown', (e) => {
      e.stopPropagation();
      if (e.key === 'Escape') { e.preventDefault(); this.close(); }
      else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.send(); }
      else if ((e.key === 'g' || e.key === 'G') && (e.ctrlKey || e.metaKey)) { e.preventDefault(); this.sendGitHub(); }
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

  message() {
    const text = this.ta.value.trim();
    if (text.length < 5) { this.status = 'Write a little more first.'; this.sent = false; return null; }
    const kind = KINDS[this.kind];
    const clean = scrub(text);
    this.removed = clean.removed;
    try {
      const all = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
      all.push({ at: new Date().toISOString(), kind, text: clean.text });
      localStorage.setItem(LOCAL_KEY, JSON.stringify(all.slice(-50)));
    } catch { /* storage full or blocked */ }
    const meta = `\n\n---\nGame: ${GAME_TITLE} ${GAME_VERSION}${this.context.where ? ` | Where: ${this.context.where}` : ''}`;
    return { kind, text: clean.text, meta };
  }

  // Private: straight to the creator's Google Form.
  async send() {
    if (this.busy) return;
    const m = this.message();
    if (!m) return;
    this.busy = true;
    this.status = 'Sending...';
    const body = new URLSearchParams({ [FEEDBACK_FORM.type]: m.kind, [FEEDBACK_FORM.message]: m.text + m.meta });
    try {
      // Google Forms does not allow reading the reply (no-cors), so success means "delivered to Google".
      await fetch(FEEDBACK_FORM.action, { method: 'POST', mode: 'no-cors', body });
      audio.sfx('confirm');
      this.sent = true;
      this.status = this.removed ? 'Sent, without the contact details we spotted. Thank you!' : 'Sent! Thank you, the creator will read it.';
      this.ta.value = '';
    } catch {
      this.sent = false;
      this.status = 'Could not send from here. Saved on this device; send it from sndxs.github.io/infinity-darwin';
    }
    this.busy = false;
  }

  // Public: a pre-filled GitHub issue (needs a GitHub account).
  sendGitHub() {
    const m = this.message();
    if (!m) return;
    const title = `[Feedback] ${m.kind}: ${m.text.split('\n')[0].slice(0, 60)}`;
    const url = `https://github.com/${FEEDBACK_REPO}/issues/new?labels=feedback&title=${encodeURIComponent(title)}&body=${encodeURIComponent(m.text + m.meta)}`;
    const win = window.open(url, '_blank', 'noopener');
    this.sent = !!win;
    this.status = win ? 'GitHub opened in a new tab: press "Submit" there.' : 'Pop-up blocked: allow pop-ups and try again.';
  }

  close() {
    if (this.ta) { this.ta.remove(); this.ta = null; }
    this.game.pop();
  }

  update() {
    const said = `${KINDS[this.kind]}|${this.status}`;
    if (this.said !== said) {
      speak(this.said === undefined ? `Feedback for the creator. Topic: ${KINDS[this.kind]}. Type your message. Please do not write personal data. Tab changes the topic, Control Enter sends, Escape closes.` : this.status && !this.said?.endsWith(this.status) ? this.status : `Topic: ${KINDS[this.kind]}`);
      this.said = said;
    }
    this.place();
    const inp = this.game.input;
    if (inp.pressed('b') && document.activeElement !== this.ta) this.close();
  }

  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    ui.text('FEEDBACK FOR THE CREATOR', 88, 5, { size: 7, align: 'center' });
    ui.text('Help improve the game! Your message goes privately', 88, 15, { size: 4.5, align: 'center', color: MUTED });
    ui.text('to the creator. Please do not write personal data.', 88, 21, { size: 4.5, align: 'center', color: MUTED });
    KINDS.forEach((k, i) => {
      const x = 8 + i * 33;
      if (i === this.kind) ui.rect(x - 1, 26.5, 32, 7, '#d8e8f8');
      ui.text(k, x + 15, 28, { size: 3.8, align: 'center', color: i === this.kind ? INK : MUTED });
    });
    if (this.status) ui.text(this.status, 88, 121, { size: 4.5, align: 'center', color: this.sent ? '#2a7d43' : '#c83a3a' });
    ui.text('Tab: topic  Ctrl+Enter: send  Esc: close', 88, 128, { size: 4.2, align: 'center', color: MUTED });
    ui.text('Ctrl+G: PUBLIC post on GitHub (needs an account, age 13+)', 88, 135, { size: 4.2, align: 'center', color: MUTED });
  }
}
