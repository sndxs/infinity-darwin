// Music and sound effects with the Web Audio API. There are no audio files:
// every piece is composed procedurally from a seed, in one of several STYLES.
//   baroque  - the music of Newton's time: harpsichord, walking bass, Alberti
//              figures and circle-of-fifths sequences (motif repeated on each chord)
//   minuet   - a courtly dance in 3/4, also of that era
//   chip     - classic 8-bit adventure/battle music: pulse lead, octave bass,
//              rapid arpeggios, noise drums
//   modern   - today's music: lo-fi (swing, 7th chords), synthwave (pulsing
//              bass, four-on-the-floor) and pop (I-V-vi-IV, syncopated bass)
//   ambient  - slow glassy pads for the sea
// All melodies are original, generated note by note. Each place has a list of
// styles; every time a place's music starts (and every two loops) the next
// piece is composed, so the soundtrack keeps changing. N toggles sound.
import { RNG } from './rng.js';

const MUTE_KEY = 'infinity-darwin-muted';
const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);
const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], harm: [0, 2, 3, 5, 7, 8, 11], dorian: [0, 2, 3, 5, 7, 9, 10] };
const deg = (scale, tonic, i) => tonic + 12 * Math.floor(i / 7) + scale[((i % 7) + 7) % 7];
const strHash = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

// Which styles each place cycles through, and its default mood.
const CONTEXTS = {
  title: { styles: ['baroque', 'minuet'] },
  field: { styles: ['chip', 'baroque', 'modern', 'minuet', 'chip', 'modern'] },
  town: { styles: ['minuet', 'modern', 'baroque', 'chip'] },
  home: { styles: ['modern', 'minuet'] },
  lab: { styles: ['baroque', 'modern'] },
  encounter: { styles: ['chip', 'modern', 'baroque'], mood: 'minor' },
  sea: { styles: ['ambient', 'ambient', 'modern'] },
  deep: { styles: ['ambient'], mood: 'minor' },
};

// --- composition helpers ---------------------------------------------------
const newPiece = (meter, bars) => ({ meter, bars: Array.from({ length: bars }, () => Array.from({ length: meter }, () => [])) });
const put = (P, b, s, v, m, d) => { if (s < P.meter) P.bars[b][s].push({ v, m, d }); };

function rhythmBar(r, meter, cells) {
  const out = [];
  let s = 0;
  while (s < meter) {
    let g = r.pick(cells);
    if (s + g.reduce((a, b) => a + b, 0) > meter) g = [meter - s];
    for (const d of g) { out.push([s, d]); s += d; }
  }
  return out;
}

// A motif: a rhythm plus a contour of scale steps relative to the chord root,
// so it can be laid on any chord (a Baroque "sequence").
function motif(r, meter, cells, span) {
  let off = r.pick([0, 2, 4]);
  return rhythmBar(r, meter, cells).map(([s, d]) => {
    const o = off;
    off += r.pick(s % 4 === 0 ? [-2, -1, 1, 2, 3, -3] : [-1, 1, -1, 1, 2, -2]);
    if (off > span) off -= 3;
    if (off < -3) off += 3;
    return { s, d, off: o };
  });
}
const snap = (off, strong) => { const m = ((off % 7) + 7) % 7; return !strong || m === 0 || m === 2 || m === 4 ? off : off - 1; };

function melody(P, r, o) {
  const { scale, tonic, prog, cells, voice, rest = 0.1, span = 6 } = o;
  let set = null;
  for (let b = 0; b < P.bars.length; b++) {
    if (b % 8 === 0) set = { A: motif(r, P.meter, cells, span), A2: motif(r, P.meter, cells, span), B: motif(r, P.meter, cells, span) };
    const c = prog[b % prog.length], pos = b % 8;
    if (pos === 7) { put(P, b, 0, voice, deg(scale, tonic + 12, c === 0 ? 7 : c), P.meter); continue; } // cadence: one long note
    const mot = pos === 3 ? set.B : pos % 2 ? set.A2 : set.A;
    for (const n of mot) {
      if (n.s > 0 && r.next() < rest) continue;
      let i = c + snap(n.off, n.s % 4 === 0);
      while (i > 10) i -= 7;
      while (i < -1) i += 7;
      put(P, b, n.s, voice, deg(scale, tonic + 12, i), n.d);
    }
  }
}
const chord = (scale, tonic, c, seventh) => [0, 2, 4, ...(seventh ? [6] : [])].map((k) => deg(scale, tonic, c + k));

// --- styles ----------------------------------------------------------------
function compose(style, seed, mood, ctx) {
  const r = new RNG(seed);
  const minor = mood === 'minor';
  const tonic = r.pick([55, 57, 60, 62, 64]);
  if (style === 'baroque') {
    const scale = minor ? SCALES.harm : SCALES.major;
    const prog = r.pick(minor ? [[0, 3, 6, 2, 5, 1, 4, 0], [0, 5, 3, 4, 0, 5, 4, 0], [0, 3, 4, 0, 5, 1, 4, 0]]
      : [[0, 3, 6, 2, 5, 1, 4, 0], [0, 4, 5, 2, 3, 0, 3, 4], [0, 4, 5, 3, 0, 3, 4, 0]]);
    const P = newPiece(16, 16);
    melody(P, r, { scale, tonic, prog, cells: [[1, 1], [2], [2], [1, 1, 1, 1], [4], [2, 1, 1]], voice: 'harp', rest: 0.04 });
    for (let b = 0; b < 16; b++) {
      const c = prog[b % prog.length], next = prog[(b + 1) % prog.length], ch = chord(scale, tonic - 12, c);
      if (b % 2 === 0) [0, 2, 1, 2, 0, 2, 1, 2].forEach((k, i) => put(P, b, i * 2, 'harp2', ch[k], 2)); // Alberti bass
      else [0, 1, 2, 1].forEach((k, i) => put(P, b, i * 4, 'harp2', ch[k] + (i === 2 ? 12 : 0), 4));
      const root = deg(scale, tonic - 24, c);
      [root, deg(scale, tonic - 24, c + 2), deg(scale, tonic - 24, c + 4), deg(scale, tonic - 24, next + (next > c ? -1 : 1))]
        .forEach((m, i) => put(P, b, i * 4, 'bass', m, 4)); // walking bass toward the next chord
    }
    return { bpm: r.int(92, 116) + (ctx === 'encounter' ? 14 : 0), P };
  }
  if (style === 'minuet') {
    const scale = minor ? SCALES.harm : SCALES.major;
    const prog = r.pick([[0, 3, 4, 0, 5, 1, 4, 0], [0, 4, 0, 4, 3, 0, 4, 0], [0, 1, 4, 0, 3, 4, 0, 0]]);
    const P = newPiece(12, 16);
    melody(P, r, { scale, tonic, prog, cells: [[4], [4], [2, 2], [8], [6, 2], [2, 2, 4], [3, 1]], voice: r.next() < 0.6 ? 'harp' : 'soft', rest: 0.05 });
    for (let b = 0; b < 16; b++) {
      const c = prog[b % prog.length], ch = chord(scale, tonic - 12, c);
      put(P, b, 0, 'bass', deg(scale, tonic - 24, c), 4);
      for (const s of [4, 8]) { put(P, b, s, 'harp2', ch[1], 3); put(P, b, s, 'harp2', ch[2], 3); }
    }
    return { bpm: r.int(118, 142), P };
  }
  if (style === 'chip') {
    const scale = minor ? SCALES.minor : SCALES.major;
    const prog = r.pick(minor ? [[0, 5, 6, 0], [0, 3, 4, 0], [0, 6, 5, 6], [0, 5, 3, 4]] : [[0, 5, 3, 4], [0, 3, 4, 4], [5, 3, 0, 4], [0, 4, 5, 3]]);
    const P = newPiece(16, 16), fight = ctx === 'encounter';
    melody(P, r, { scale, tonic, prog, cells: [[2], [2], [2, 2], [1, 1], [4], [3, 1], [6, 2], [2, 1, 1]], voice: 'lead', rest: 0.12 });
    for (let b = 0; b < 16; b++) {
      const c = prog[b % prog.length], root = deg(scale, tonic - 24, c), ch = chord(scale, tonic, c);
      for (let s = 0; s < 16; s += 2) put(P, b, s, 'bass', root + (s % 4 ? 12 : 0), 2); // octave bounce
      if (b >= 8 || fight) for (let s = 0; s < 16; s++) put(P, b, s, 'arp', ch[s % 3] + 12, 1); // fast arpeggio
      put(P, b, 0, 'kick', 0, 1); put(P, b, 8, 'kick', 0, 1);
      if (fight) put(P, b, 10, 'kick', 0, 1);
      put(P, b, 4, 'snare', 0, 1); put(P, b, 12, 'snare', 0, 1);
      for (let s = 2; s < 16; s += 4) put(P, b, s, 'hat', 0, 1);
    }
    return { bpm: r.int(118, 146) + (fight ? 14 : 0), P };
  }
  if (style === 'modern') {
    const sub = ctx === 'home' || ctx === 'lab' ? 'lofi' : ctx === 'encounter' ? 'synth' : minor ? r.pick(['synth', 'synth', 'lofi']) : r.pick(['pop', 'lofi', 'synth']);
    const P = newPiece(16, 16);
    if (sub === 'lofi') {
      const scale = minor ? SCALES.dorian : SCALES.major;
      const prog = r.pick([[1, 4, 0, 5], [0, 5, 3, 4], [3, 4, 2, 5], [0, 3, 1, 4]]);
      melody(P, r, { scale, tonic, prog, cells: [[4], [2, 2], [6, 2], [8], [3, 1], [2, 4, 2]], voice: 'soft', rest: 0.35 });
      for (let b = 0; b < 16; b++) {
        const c = prog[b % prog.length];
        for (const m of chord(scale, tonic - 12, c, true)) put(P, b, 0, 'pad', m, 16);
        put(P, b, 0, 'bass', deg(scale, tonic - 24, c), 6); put(P, b, 10, 'bass', deg(scale, tonic - 24, c + 4), 4);
        put(P, b, 0, 'kick', 0, 1); put(P, b, 10, 'kick', 0, 1); put(P, b, 4, 'snare', 0, 1); put(P, b, 12, 'snare', 0, 1);
        for (let s = 0; s < 16; s += 2) put(P, b, s, 'hat', 0, 1);
      }
      return { bpm: r.int(72, 86), swing: 0.22, P };
    }
    if (sub === 'synth') {
      const scale = SCALES.minor;
      const prog = r.pick([[0, 5, 2, 6], [0, 6, 5, 6], [0, 3, 5, 4], [5, 6, 0, 0]]);
      melody(P, r, { scale, tonic, prog, cells: [[4], [2, 2], [8], [6, 2], [3, 3, 2]], voice: 'lead', rest: 0.2 });
      for (let b = 0; b < 16; b++) {
        const c = prog[b % prog.length];
        for (const m of chord(scale, tonic - 12, c)) put(P, b, 0, 'pad', m, 16);
        for (let s = 0; s < 16; s += 2) put(P, b, s, 'saw', deg(scale, tonic - 24, c), 2); // pulsing bass
        for (let s = 0; s < 16; s += 4) put(P, b, s, 'kick', 0, 1);
        put(P, b, 4, 'snare', 0, 1); put(P, b, 12, 'snare', 0, 1);
        for (let s = 2; s < 16; s += 4) put(P, b, s, 'hat', 0, 1);
      }
      return { bpm: r.int(100, 116) + (ctx === 'encounter' ? 12 : 0), P };
    }
    const scale = SCALES.major; // pop
    const prog = r.pick([[0, 4, 5, 3], [5, 3, 0, 4], [0, 3, 5, 4], [0, 5, 3, 4]]);
    melody(P, r, { scale, tonic, prog, cells: [[2], [2, 2], [1, 1], [3, 1], [4], [3, 3, 2]], voice: 'lead', rest: 0.2 });
    for (let b = 0; b < 16; b++) {
      const c = prog[b % prog.length], lo = deg(scale, tonic - 24, c);
      for (const m of chord(scale, tonic - 12, c)) put(P, b, 0, 'pad', m, 16);
      [[0, 3, lo], [3, 3, lo], [6, 2, lo + 7], [8, 3, lo], [11, 3, lo], [14, 2, lo + 7]].forEach(([s, d, m]) => put(P, b, s, 'bass', m, d));
      put(P, b, 0, 'kick', 0, 1); put(P, b, 6, 'kick', 0, 1); put(P, b, 8, 'kick', 0, 1);
      put(P, b, 4, 'snare', 0, 1); put(P, b, 12, 'snare', 0, 1);
      for (let s = 0; s < 16; s += 2) put(P, b, s, 'hat', 0, 1);
    }
    return { bpm: r.int(100, 120), P };
  }
  // ambient
  const scale = minor ? SCALES.minor : SCALES.major;
  const prog = r.pick(minor ? [[0, 5, 3, 6], [0, 3, 0, 4]] : [[0, 3, 0, 4], [0, 5, 3, 4], [3, 0, 4, 0]]);
  const P = newPiece(16, 16);
  melody(P, r, { scale, tonic, prog, cells: [[4], [8], [6, 2], [4, 4], [12, 4]], voice: 'sine', rest: 0.45 });
  for (let b = 0; b < 16; b++) for (const m of chord(scale, tonic - 12, prog[b % prog.length])) put(P, b, 0, 'glass', m, 16);
  return { bpm: r.int(56, 66), P };
}

class Audio {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(MUTE_KEY) === '1';
    this.song = null;
    this.want = null;
    this.timer = null;
    this.visits = {}; // how many pieces each place has played: the next one is new
    const unlock = () => { this.init(); };
    addEventListener('keydown', unlock);
    addEventListener('pointerdown', unlock);
  }

  init() {
    if (!this.ctx) {
      try {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.muted ? 0 : 0.5;
        this.master.connect(this.ctx.destination);
        const n = this.ctx.sampleRate;
        this.noiseBuf = this.ctx.createBuffer(1, n, n);
        const d = this.noiseBuf.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      } catch { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.want && (!this.song || this.song.key !== this.want)) this.play(this.want);
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(type, f, t, dur, vol, attack = 0.01, cutoff = 0) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    dur = Math.max(dur, attack + 0.05);
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    if (cutoff) {
      const fl = this.ctx.createBiquadFilter();
      fl.type = 'lowpass';
      fl.frequency.value = cutoff;
      o.connect(fl).connect(g);
    } else o.connect(g);
    g.connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  noise(t, dur, vol, hp) {
    const s = this.ctx.createBufferSource(), f = this.ctx.createBiquadFilter(), g = this.ctx.createGain();
    s.buffer = this.noiseBuf;
    f.type = 'highpass';
    f.frequency.value = hp;
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(this.master);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  }

  voice(v, m, t, dur) {
    const f = freq(m);
    switch (v) {
      case 'harp': this.tone('square', f, t, Math.min(dur, 0.45) + 0.08, 0.045, 0.004, 3200); this.tone('sawtooth', f * 2, t, 0.08, 0.018, 0.003, 4000); break;
      case 'harp2': this.tone('square', f, t, Math.min(dur, 0.35) + 0.05, 0.028, 0.004, 2200); break;
      case 'lead': this.tone('square', f, t, dur * 0.9, 0.04); break;
      case 'soft': this.tone('triangle', f, t, dur * 0.95, 0.11, 0.02); break;
      case 'bass': this.tone('triangle', f, t, dur * 0.9, 0.15); break;
      case 'saw': this.tone('sawtooth', f, t, dur * 0.8, 0.04, 0.005, 650); break;
      case 'pad': this.tone('sawtooth', f, t, dur, 0.014, 0.3, 1000); break;
      case 'glass': this.tone('sine', f, t, dur, 0.04, 0.8); break;
      case 'sine': this.tone('sine', f, t, dur, 0.09, 0.03); this.tone('sine', f * 2, t + 0.4, dur * 0.7, 0.025, 0.03); break;
      case 'arp': this.tone('square', f, t, dur * 0.9, 0.011); break;
      case 'kick': {
        const o = this.ctx.createOscillator(), g = this.ctx.createGain();
        o.frequency.setValueAtTime(140, t);
        o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
        g.gain.setValueAtTime(0.22, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
        o.connect(g).connect(this.master);
        o.start(t); o.stop(t + 0.22);
        break;
      }
      case 'snare': this.noise(t, 0.12, 0.07, 1500); break;
      case 'hat': this.noise(t, 0.035, 0.022, 7000); break;
    }
  }

  // key = "place|seed|mood"; e.g. "field|3,-1|minor", "town|Rookport", "encounter|57"
  play(key) {
    this.want = key;
    if (!this.ctx || this.song?.key === key) return;
    const [ctx, seed = '', mood] = key.split('|');
    const C = CONTEXTS[ctx] || CONTEXTS.field;
    const n = (this.visits[key] = (this.visits[key] ?? -1) + 1);
    this.song = { key, ctx, base: strHash(key), mood: mood || C.mood || 'major', n, styles: C.styles, step: 0, next: this.ctx.currentTime + 0.1 };
    this.compose(this.song);
    if (!this.timer) this.timer = setInterval(() => this.schedule(), 50);
  }

  compose(s) {
    const style = s.styles[(s.base + s.n) % s.styles.length];
    s.style = style;
    s.piece = compose(style, (s.base ^ Math.imul(s.n + 1, 2654435761)) >>> 0, s.mood, s.ctx);
    s.step = 0;
  }

  stop() { this.song = null; this.want = null; }

  schedule() {
    const s = this.song;
    if (!s || !this.ctx) return;
    const { bpm, swing = 0, P } = s.piece;
    const sixteenth = 60 / bpm / 4;
    while (s.next < this.ctx.currentTime + 0.25) {
      const b = Math.floor(s.step / P.meter) % P.bars.length, k = s.step % P.meter;
      const t = s.next + (k % 2 ? swing * sixteenth : 0);
      for (const e of P.bars[b][k]) this.voice(e.v, e.m, t, e.d * sixteenth);
      s.next += sixteenth;
      // after two loops a new piece, often in another style
      if (++s.step >= P.meter * P.bars.length * 2) { s.n = this.visits[s.key] = s.n + 1; this.compose(s); s.next += sixteenth * 4; }
    }
  }

  // what is playing now (handy for tests and debugging)
  get nowPlaying() { return this.song ? `${this.song.style} #${this.song.n}` : ''; }

  sfx(kind) {
    if (!this.ctx || this.muted) return;
    const t = this.ctx.currentTime + 0.01;
    const seq = {
      blip: [[88, 0, 0.05]],
      yes: [[76, 0, 0.08], [83, 0.08, 0.12]],
      no: [[60, 0, 0.1], [55, 0.1, 0.16]],
      confirm: [[72, 0, 0.08], [76, 0.08, 0.08], [79, 0.16, 0.16]],
      refute: [[64, 0, 0.1], [60, 0.1, 0.1], [56, 0.2, 0.2]],
      fanfare: [[72, 0, 0.12], [76, 0.12, 0.12], [79, 0.24, 0.12], [84, 0.36, 0.4]],
      item: [[79, 0, 0.07], [84, 0.07, 0.14]],
    }[kind];
    if (!seq) return;
    for (const [m, dt, d] of seq) this.tone('square', freq(m), t + dt, d, 0.07);
  }
}

export const audio = new Audio();
