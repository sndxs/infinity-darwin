// SOUND, made of plain waves: no recordings. A piece of music is a list of
// steps of a scale; an effect is a few notes. It starts after the first press,
// as browsers ask.
const SCALE = [0, 2, 4, 7, 9]; // five notes that never clash
const EFFECTS = {
  step: [[0, 0.05]], open: [[5, 0.05], [7, 0.07]], right: [[5, 0.08], [7, 0.08], [10, 0.16]], wrong: [[3, 0.12], [1, 0.2]], hit: [[9, 0.05], [4, 0.09]], found: [[5, 0.06], [8, 0.06], [10, 0.12]],
  meet: [[2, 0.07], [5, 0.07], [3, 0.07], [7, 0.14]], fanfare: [[5, 0.12], [5, 0.06], [5, 0.06], [7, 0.12], [8, 0.12], [10, 0.4]], whistle: [[11, 0.2], [11, 0.4]],
};
const PIECES = {
  title: { beat: 0.42, notes: [5, null, 7, 8, null, 7, 5, null, 3, null, 5, 7, null, 5, 3, null], bass: [0, null, null, null, 3, null, null, null], wave: 'triangle' },
  field: { beat: 0.34, notes: [5, 7, null, 8, 7, null, 5, null, 3, 5, null, 7, null, null, null, null, 5, 3, null, 2, 3, null, 5, null, 7, null, 5, null, null, null, null, null], bass: [0, null, 2, null, 3, null, 2, null], wave: 'triangle' },
  night: { beat: 0.55, notes: [5, null, null, 3, null, null, 2, null, null, null, 3, null, null, null, null, null], bass: [0, null, null, null, null, null, null, null], wave: 'sine' },
  meeting: { beat: 0.24, notes: [5, null, 5, 7, null, 5, 8, null, 7, null, 5, 3, null, 5, null, null], bass: [0, null, 0, null, 2, null, 2, null], wave: 'triangle' },
  duel: { beat: 0.19, notes: [5, 5, 7, null, 8, null, 7, 5, 3, 3, 5, null, 7, null, 5, null, 8, 8, 10, null, 8, null, 7, 5, 7, null, 5, 3, 5, null, null, null], bass: [0, 0, null, 0, 2, 2, null, 2, 3, 3, null, 3, 2, 2, null, 1], wave: 'square' },
  sea: { beat: 0.6, notes: [2, null, null, 5, null, null, null, 4, null, null, 2, null, null, null, null, null], bass: [0, null, null, null, null, null, null, null], wave: 'sine' },
};
export const MODES = ['all', 'effects', 'off'];
const pitch = (step) => 196 * 2 ** ((SCALE[((step % 5) + 5) % 5] + 12 * Math.floor(step / 5)) / 12);

export class Sound {
  constructor(settings, target = globalThis) {
    this.settings = settings; this.piece = null; this.context = null;
    const wake = () => { this.context ??= this.#open(); if (this.context?.state === 'suspended' && !document.hidden) this.context.resume(); };
    for (const e of ['keydown', 'pointerdown']) target.addEventListener(e, wake);
    target.document?.addEventListener('visibilitychange', () => { if (document.hidden) this.context?.suspend(); else this.context?.resume(); });
    setInterval(() => this.#ahead(), 120);
  }
  get mode() { return this.settings.sound ?? 'all'; }
  #open() { const Context = globalThis.AudioContext ?? globalThis.webkitAudioContext; return Context ? new Context() : null; }
  #note(step, at, long, wave, loud) {
    const { context: c } = this, wavy = c.createOscillator(), gain = c.createGain();
    wavy.type = wave; wavy.frequency.value = pitch(step);
    gain.gain.setValueAtTime(0, at); gain.gain.linearRampToValueAtTime(loud, at + 0.012); gain.gain.exponentialRampToValueAtTime(0.0001, at + long);
    wavy.connect(gain).connect(c.destination); wavy.start(at); wavy.stop(at + long + 0.02);
  }
  play(id) {
    if (this.mode === 'off' || this.context?.state !== 'running') return;
    let at = this.context.currentTime + 0.01;
    for (const [step, long] of EFFECTS[id]) { this.#note(step + 2, at, long * 1.6, 'square', 0.035); at += long; }
  }
  // `notes` replaces the tune: each town hums its own.
  music(id, notes = null) {
    const key = `${id}:${notes ?? ''}`;
    if (this.piece?.key === key) return;
    this.piece = PIECES[id] ? { key, ...PIECES[id], ...(notes && { notes }), at: 0, next: 0, round: 0 } : null;
  }
  // Notes are written a moment before they sound.
  #ahead() {
    const { context: c, piece: p } = this;
    if (!p || this.mode !== 'all' || c?.state !== 'running') return;
    if (p.next < c.currentTime) p.next = c.currentTime + 0.08;
    while (p.next < c.currentTime + 0.4) {
      const n = p.notes[p.at % p.notes.length], b = p.bass[p.at % p.bass.length], loud = p.wave === 'square' ? 0.014 : 0.034;
      // now and then the tune rests, so that it does not tire
      if (n !== null && n !== undefined && Math.floor(p.at / p.notes.length) % 4 !== 3) this.#note(n, p.next, p.beat * 1.7, p.wave, loud);
      if (b !== null) this.#note(b - 5, p.next, p.beat * 2.2, 'sine', 0.05);
      p.at++; p.next += p.beat;
    }
  }
}

// READING ALOUD, with the voices the device has.
const TONGUES = { en: 'en', es: 'es', zh: 'zh' };
export class Voice {
  constructor(settings) { this.settings = settings; this.speech = globalThis.speechSynthesis ?? null; this.speech?.getVoices(); }
  voiceFor(language) { return this.speech?.getVoices().find((v) => v.lang.toLowerCase().startsWith(TONGUES[language])) ?? null; }
  read(words, language) {
    if (!this.settings.voice || !this.speech) return;
    this.stop();
    const voice = this.voiceFor(language);
    if (!voice) return;
    this.speech.speak(Object.assign(new SpeechSynthesisUtterance(words), { voice, lang: voice.lang, rate: 0.95 }));
  }
  stop() { if (this.settings.voice) this.speech?.cancel(); }
}
