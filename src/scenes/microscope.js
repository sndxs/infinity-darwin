// The MICROSCOPE at a field station. Swabbing a Biology species also smears
// cells on a slide. Under the microscope you see ONE cell from the slide:
// the animal's (or plant's) own, or something that lived on it or in its gut
// (a bacterium, a fungus, a bit of plant it ate). You classify it from the
// structures you can see, then say which structure proves it: a biologist's
// skill of reasoning from structure to kind.
import { RNG } from '../rng.js';
import { ChoiceScene } from './dialog.js';
import { evidence, once, logEvent } from '../ecd/model.js';
import { speciesById } from '../species.js';
import { audio } from '../audio.js';
import { T as tr } from '../i18n.js';

const LIGHT = '#efe8cf', MUTED = '#a8b0a0';
export const CELL_KINDS = ['animal', 'plant', 'fungus', 'bacterium'];
const KIND_LABEL = ['ANIMAL CELL', 'PLANT CELL', 'FUNGAL CELL', 'BACTERIUM'];
// the structure that settles each kind, and true-but-not-enough facts
const PROOF = [
  'A nucleus, but no cell wall',
  'A cell wall and chloroplasts',
  'A cell wall and a nucleus, but no chloroplasts',
  'No nucleus: its DNA lies loose in the cell',
];
const WEAK = ['It has a cell membrane', 'It is roughly round', 'It has DNA'];
const SOURCE = [
  (sp) => `cells of the ${sp.name} itself`, (sp) => (sp.kind === 'plant' ? `cells of the ${sp.name} itself` : `a bit of plant the ${sp.name} had eaten`),
  (sp) => `a fungus growing on the ${sp.name}`, (sp) => `a bacterium from the ${sp.name}'s gut`,
];

export function addSlide(st, sp, plant) {
  st.cells = st.cells || [];
  const r = new RNG((Date.now() ^ (st.cells.length * 7919)) >>> 0);
  const own = plant ? 1 : 0;
  const kind = r.next() < 0.4 ? own : r.pick([0, 1, 2, 3].filter((k) => k !== own));
  st.cells.push({ sp: sp.id, kind, seed: r.int(1, 1e9) });
  if (st.cells.length > 20) st.cells.shift();
  return st.cells.length;
}

export function openMicroscope(game) {
  const st = game.state;
  const slides = st.cells || [];
  if (!slides.length) {
    game.say(['A microscope. You have no cell slides.', 'When you swab a BIOLOGY species, you also smear a few of its cells on a slide. Bring them here to look at them.']);
    return;
  }
  const intro = once(st, 'scopeTip') ? [
    'Under the microscope you see one cell from a slide. What kind of cell is it?',
    'KEY: a thick double outline is a CELL WALL. A dark round body is a NUCLEUS. Green ovals are CHLOROPLASTS. A pale bubble is a VACUOLE.',
    'Animals, plants and fungi have a nucleus (eukaryotes). Bacteria do not (prokaryotes). Which structures tell the rest apart? That is up to you.',
  ] : [];
  const go = () => game.push(new MicroscopeScene(game, slides.shift()));
  intro.length ? game.say(intro, go) : go();
}

class MicroscopeScene {
  constructor(game, slide) {
    this.game = game;
    this.opaque = true;
    this.slide = slide;
    this.sp = speciesById(game.state.seed, slide.sp);
    this.cell = makeCell(slide);
    this.asked = false;
  }
  update() {
    if (this.asked) return;
    this.asked = true;
    const g = this.game, st = g.state, kind = this.slide.kind;
    g.push(new ChoiceScene(g, {
      x: 104, y: 74, w: 70, size: 6, lineH: 11, cancelable: false,
      options: KIND_LABEL,
      onSelect: (pickKind) => {
        const proofs = shuffle([PROOF[kind], WEAK[this.slide.seed % WEAK.length], PROOF[(kind + 1 + (this.slide.seed % 3)) % 4]], this.slide.seed);
        g.say(['Which structure shows it?'], () => g.push(new ChoiceScene(g, {
          x: 2, y: 92, w: 172, size: 5, lineH: 10, cancelable: false,
          options: proofs,
          onSelect: (p) => this.judge(pickKind === kind, proofs[p] === PROOF[kind]),
        })));
      },
    }));
  }
  judge(kindOk, proofOk) {
    const g = this.game, st = g.state, kind = this.slide.kind;
    // translated piece by piece, so the dictionary needs no sentence for every mix
    const what = `${tr(['an animal cell', 'a plant cell', 'a fungal cell', 'a bacterium'][kind])}: ${tr(SOURCE[kind](this.sp))}`;
    const why = tr(`${PROOF[kind]}.`), whyLow = why[0].toLowerCase() + why.slice(1);
    evidence(st, 'cell_id', kindOk && proofOk, KIND_LABEL[kind]);
    logEvent(st, `Microscope: ${kindOk && proofOk ? 'identified' : 'misidentified'} a ${KIND_LABEL[kind].toLowerCase()}`);
    let lines;
    if (kindOk && proofOk) {
      audio.sfx('item');
      st.notes.Biology = (st.notes.Biology || 0) + 3;
      lines = [`Right! It is ${what}.`, `${why}`];
    } else if (kindOk) {
      lines = [`It is indeed ${what}, but that structure does not prove it.`, `What settles it: ${whyLow}`];
    } else {
      audio.sfx('no');
      lines = [`Not quite: it is ${what}.`, `What settles it: ${whyLow}`];
    }
    const left = (st.cells || []).length;
    if (left) lines.push(`${left} slide${left > 1 ? 's' : ''} left. Look again at the microscope to see the next one.`);
    g.say(lines, () => g.pop());
  }
  draw(g) {
    g.fillStyle = '#10140f'; g.fillRect(0, 0, 176, 144);
    g.save();
    g.beginPath(); g.arc(56, 66, 52, 0, Math.PI * 2); g.clip();
    g.fillStyle = '#efe8cf'; g.fillRect(0, 0, 176, 144);
    drawCell(g, this.cell, 56, 66);
    g.restore();
    g.strokeStyle = '#3a3a34'; g.lineWidth = 3; g.beginPath(); g.arc(56, 66, 52, 0, Math.PI * 2); g.stroke();
  }
  drawUI(ui) {
    ui.text('MICROSCOPE', 140, 8, { size: 7, align: 'center', color: LIGHT });
    ui.text(`slide: ${this.sp?.name ?? '?'}`, 140, 20, { size: 5, align: 'center', color: MUTED });
    ui.text('x400', 140, 30, { size: 5, align: 'center', color: MUTED });
    ui.text('What kind of', 140, 50, { size: 5, align: 'center', color: LIGHT });
    ui.text('cell is it?', 140, 59, { size: 5, align: 'center', color: LIGHT });
  }
}

function shuffle(a, seed) {
  const r = new RNG(seed);
  for (let i = a.length - 1; i > 0; i--) { const j = r.int(0, i); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// ---------------------------------------------------------------- drawing
// Every cell looks a little different; only the diagnostic structures are fixed.
function makeCell(slide) {
  const r = new RNG(slide.seed);
  const k = slide.kind;
  const c = { kind: k, rot: r.next() * Math.PI, wob: Array.from({ length: 10 }, () => 0.85 + r.next() * 0.3) };
  if (k === 0) Object.assign(c, { rx: 30 + r.int(0, 8), ry: 24 + r.int(0, 8), nuc: [r.int(-8, 8), r.int(-6, 6)], dots: r.int(5, 10), seed: r.int(1, 1e6) });
  if (k === 1) Object.assign(c, { w: 56 + r.int(0, 12), h: 38 + r.int(0, 10), nuc: [r.int(-18, -10), r.int(-10, 10)], chl: r.int(6, 10), seed: r.int(1, 1e6) });
  if (k === 2) Object.assign(c, { segs: r.int(3, 4), seed: r.int(1, 1e6), bend: (r.next() - 0.5) * 0.5 });
  if (k === 3) Object.assign(c, { rod: r.next() < 0.6, flag: r.next() < 0.5, n: r.int(1, 3), seed: r.int(1, 1e6) });
  return c;
}
function blob(g, cx, cy, rx, ry, wob, rot) {
  g.beginPath();
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2, w = wob[Math.floor((i / 40) * wob.length) % wob.length];
    const x = Math.cos(a) * rx * w, y = Math.sin(a) * ry * w;
    const px = cx + x * Math.cos(rot) - y * Math.sin(rot), py = cy + x * Math.sin(rot) + y * Math.cos(rot);
    i ? g.lineTo(px, py) : g.moveTo(px, py);
  }
  g.closePath();
}
function nucleus(g, x, y, s = 7) {
  g.fillStyle = '#7a5a9a'; g.beginPath(); g.arc(x, y, s, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#4a3060'; g.beginPath(); g.arc(x + 1, y - 1, s / 3, 0, Math.PI * 2); g.fill();
}
function drawCell(g, c, cx, cy) {
  const r = new RNG(c.seed || 1);
  g.lineWidth = 1.5;
  if (c.kind === 0) { // animal: irregular membrane, nucleus, small organelles, no wall
    blob(g, cx, cy, c.rx, c.ry, c.wob, c.rot);
    g.fillStyle = '#f4c8b8'; g.fill(); g.strokeStyle = '#b06a58'; g.stroke();
    g.fillStyle = '#c07a62';
    for (let i = 0; i < c.dots; i++) { g.fillRect(cx + r.int(-20, 20), cy + r.int(-14, 14), 3, 2); }
    nucleus(g, cx + c.nuc[0], cy + c.nuc[1]);
  } else if (c.kind === 1) { // plant: thick wall, big vacuole, chloroplasts, nucleus at the side
    const x0 = cx - c.w / 2, y0 = cy - c.h / 2;
    g.fillStyle = '#7aa860'; g.fillRect(x0 - 4, y0 - 4, c.w + 8, c.h + 8);
    g.fillStyle = '#d8ecc0'; g.fillRect(x0, y0, c.w, c.h);
    g.strokeStyle = '#3e6a30'; g.lineWidth = 1; g.strokeRect(x0 - 4, y0 - 4, c.w + 8, c.h + 8); g.strokeRect(x0, y0, c.w, c.h);
    g.fillStyle = '#eef6ff'; g.fillRect(x0 + c.w * 0.32, y0 + 6, c.w * 0.58, c.h - 12);
    g.fillStyle = '#2f9a3a';
    for (let i = 0; i < c.chl; i++) {
      const side = r.int(0, 3), t = r.next();
      const px = side < 2 ? x0 + 3 + t * (c.w - 9) : side === 2 ? x0 + 2 : x0 + c.w - 7;
      const py = side === 0 ? y0 + 1 : side === 1 ? y0 + c.h - 4 : y0 + 3 + t * (c.h - 9);
      g.beginPath(); g.ellipse(px + 2, py + 1.5, 3, 1.8, 0, 0, Math.PI * 2); g.fill();
    }
    nucleus(g, cx + c.nuc[0], cy + c.nuc[1], 6);
  } else if (c.kind === 2) { // fungus: a hypha of walled segments (septa), a nucleus each, no chloroplasts
    const len = 26;
    g.save(); g.translate(cx - (c.segs * len) / 2, cy); g.rotate(c.bend);
    for (let s = 0; s < c.segs; s++) {
      const x = s * len;
      g.fillStyle = '#b8a070'; g.fillRect(x, -10, len, 20);
      g.fillStyle = '#f2e6c4'; g.fillRect(x + 2, -8, len - 4, 16);
      g.fillStyle = '#e0f0ff'; g.beginPath(); g.arc(x + len - 9, 2, 3, 0, Math.PI * 2); g.fill();
      nucleus(g, x + 9, -1, 4);
    }
    g.restore();
  } else { // bacterium: small, no nucleus, a coiled DNA loop, maybe a flagellum
    for (let n = 0; n < c.n; n++) {
      const ox = cx + (n - (c.n - 1) / 2) * 34, oy = cy + r.int(-12, 12);
      g.save(); g.translate(ox, oy); g.rotate(c.rot + n); g.scale(1.6, 1.6);
      g.fillStyle = '#8a9ad0'; g.strokeStyle = '#4a5a90'; g.lineWidth = 2;
      if (c.rod) { g.beginPath(); g.ellipse(0, 0, 13, 6, 0, 0, Math.PI * 2); } else { g.beginPath(); g.arc(0, 0, 7, 0, Math.PI * 2); }
      g.fill(); g.stroke();
      g.strokeStyle = '#2a3460'; g.lineWidth = 1; g.beginPath();
      for (let i = 0; i <= 12; i++) { const a = (i / 12) * Math.PI * 2; const x = Math.cos(a) * 5 + Math.sin(a * 3), y = Math.sin(a) * 2.5; i ? g.lineTo(x, y) : g.moveTo(x, y); }
      g.stroke();
      if (c.flag) { g.beginPath(); g.moveTo(c.rod ? 13 : 7, 0); for (let i = 1; i <= 8; i++) g.lineTo((c.rod ? 13 : 7) + i * 3, Math.sin(i) * 3); g.stroke(); }
      g.restore();
    }
  }
}
