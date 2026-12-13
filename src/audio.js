// Simple chiptune music and sound effects with the Web Audio API.
// Songs are composed procedurally from a seed (pentatonic melody over a
// four-chord loop), so there are no audio files. N toggles sound.
import { RNG } from './rng.js';

const MUTE_KEY = 'infinity-darwin-muted';

// semitone offsets from the song's root
const SCALES = {
  major: [0, 2, 4, 7, 9, 12, 14, 16],
  minor: [0, 3, 5, 7, 10, 12, 15, 17],
};

const SONGS = {
  title: { seed: 11, bpm: 92, root: 57, scale: 'major', chords: [0, 5, 3, 4], lead: 'triangle', density: 0.5 },
  field: { seed: 23, bpm: 104, root: 55, scale: 'major', chords: [0, 3, 5, 4], lead: 'square', density: 0.6 },
  town: { seed: 37, bpm: 88, root: 60, scale: 'major', chords: [0, 4, 5, 3], lead: 'triangle', density: 0.7 },
  home: { seed: 53, bpm: 80, root: 62, scale: 'major', chords: [0, 3, 0, 4], lead: 'triangle', density: 0.45 },
  lab: { seed: 67, bpm: 96, root: 60, scale: 'major', chords: [0, 5, 3, 4], lead: 'triangle', density: 0.55 },
  encounter: { seed: 41, bpm: 132, root: 57, scale: 'minor', chords: [0, 5, 3, 4], lead: 'square', density: 0.8 },
};
// scale degree -> chord root semitones (major-ish)
const DEGREE_SEMI = [0, 2, 4, 5, 7, 9, 11];

const freq = (midi) => 440 * 2 ** ((midi - 69) / 12);

function compose(def) {
  const r = new RNG(def.seed);
  const sc = SCALES[def.scale];
  const bars = [];
  // two phrases of 4 bars: A A' B A
  const phrase = () => Array.from({ length: 4 }, () => Array.from({ length: 8 }, () => (r.next() < def.density ? r.int(0, sc.length - 1) : -1)));
  const A = phrase(), B = phrase();
  const A2 = A.map((bar) => bar.map((n) => (n >= 0 && r.next() < 0.3 ? Math.min(sc.length - 1, n + 1) : n)));
  for (const p of [A, A2, B, A]) bars.push(...p);
  return bars.map((bar, i) => ({ notes: bar.map((n) => (n < 0 ? null : def.root + 12 + sc[n])), chord: def.root - 12 + DEGREE_SEMI[def.chords[i % 4]] }));
}

class Audio {
  constructor() {
    this.ctx = null;
    this.muted = localStorage.getItem(MUTE_KEY) === '1';
    this.song = null;
    this.want = null;
    this.timer = null;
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
      } catch { return; }
    }
    if (this.ctx.state === 'suspended') this.ctx.resume();
    if (this.want && (!this.song || this.song.name !== this.want)) this.play(this.want);
  }

  toggleMute() {
    this.muted = !this.muted;
    localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    if (this.master) this.master.gain.value = this.muted ? 0 : 0.5;
    return this.muted;
  }

  tone(type, f, t, dur, vol) {
    const o = this.ctx.createOscillator(), g = this.ctx.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.master);
    o.start(t);
    o.stop(t + dur + 0.02);
  }

  play(name) {
    this.want = name;
    if (!this.ctx || this.song?.name === name) return;
    const def = SONGS[name];
    this.song = { name, def, bars: compose(def), step: 0, next: this.ctx.currentTime + 0.1 };
    if (!this.timer) this.timer = setInterval(() => this.schedule(), 50);
  }

  stop() { this.song = null; this.want = null; }

  schedule() {
    const s = this.song;
    if (!s || !this.ctx) return;
    const eighth = 60 / s.def.bpm / 2;
    while (s.next < this.ctx.currentTime + 0.25) {
      const bar = s.bars[Math.floor(s.step / 8) % s.bars.length];
      const k = s.step % 8;
      const note = bar.notes[k];
      if (note) this.tone(s.def.lead, freq(note), s.next, eighth * 1.6, s.def.lead === 'square' ? 0.05 : 0.12);
      if (k % 4 === 0) this.tone('triangle', freq(bar.chord), s.next, eighth * 3.5, 0.16);
      if (k % 2 === 1) this.tone('triangle', freq(bar.chord + 12 + (k === 3 ? 7 : 4)), s.next, eighth * 0.8, 0.05);
      s.next += eighth;
      s.step++;
    }
  }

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
