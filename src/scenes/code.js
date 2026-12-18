// SEEING THE CODE (v4, the computer science guild). The world of Infinity
// Darwin is a program. A computer scientist learns to see it:
//   - CODE VISION (key C): the map turns into the numbers it is made of;
//     face any tile and press A to read what the program says about it.
//   - THE TERMINAL: read the REAL source files of this game, line by line.
//   - SCRIPTS (from level 3): write JavaScript that runs experiments for you
//     inside an encounter: loops over cases, compares ideas, picks tests.
// Reading the code does not show a creature's hidden rule: the rule is DATA
// (numbers drawn from the world's seed and fixed the first time the game needs
// it, at a difficulty chosen for you, ecd/flow.js); the code is the shape of
// every possible rule. Someone could re-run the code with the seed and work a
// rule out: that is reverse-engineering, not science, and the game says so.
import { getPrefs } from '../prefs.js';
import { INK, MUTED } from '../ui.js';
import { hiddenAt } from '../gen/secrets.js';
import { T, isSolid } from '../tiles.js';
import { logEvent } from '../ecd/model.js';
import { saveGame } from '../save.js';

const GREEN = '#46e07a', DIM = '#1f7a3e', BG = '#05140a';

// The game's own files a computer scientist can open.
export const SOURCES = [
  ['THE WORLD', 'src/world.js', 'How the endless map is made from one number, the seed.'],
  ['SPECIES', 'src/species.js', 'How every species, its family and its looks are generated.'],
  ['GENETICS', 'src/genetics.js', 'How individuals inherit their traits.'],
  ['PUZZLES', 'src/behaviours.js', 'The hidden rules creatures follow, and how ideas are checked.'],
  ['ENCOUNTERS', 'src/scenes/encounter.js', 'Everything that happens when you meet a creature.'],
  ['YOUR SKILLS', 'src/ecd/model.js', 'How the game gathers evidence about what you can do.'],
  ['RANDOMNESS', 'src/rng.js', 'Where "random" numbers really come from.'],
  ['SECRETS', 'src/gen/secrets.js', 'Where hidden things are buried in the world, and why only code can see them.'],
  ['THIS VIEWER', 'src/scenes/code.js', 'The code you are reading right now.'],
];

// A scrolling, green-on-black reader for one source file.
export class CodeScene {
  constructor(game, path, title, text = null) {
    this.game = game; this.opaque = true;
    this.title = title; this.path = path;
    this.lines = ['loading...']; this.top = 0; this.left = 0;
    if (text != null) { this.lines = text.replace(/\r/g, '').split('\n'); logEvent(game.state, `Read the code: ${title}`); return; }
    fetch(new URL(`../../${path}`, import.meta.url)).then((r) => r.text()).then((t) => { this.lines = t.replace(/\r/g, '').split('\n'); })
      .catch(() => { this.lines = ['(this file could not be read here)']; });
    logEvent(game.state, `Read the source: ${path}`);
  }
  update() {
    const inp = this.game.input, n = this.lines.length, page = 12;
    if (inp.pressed('b') || inp.pressed('start')) { this.game.pop(); return; }
    if (inp.pressed('down') || inp.down('down') && (this.t = (this.t || 0) + 1) % 3 === 0) this.top = Math.min(Math.max(0, n - page), this.top + 1);
    if (inp.pressed('up') || inp.down('up') && (this.t = (this.t || 0) + 1) % 3 === 0) this.top = Math.max(0, this.top - 1);
    if (inp.pressed('a')) this.top = Math.min(Math.max(0, n - page), this.top + page);
    if (inp.pressed('right')) this.left += 20;
    if (inp.pressed('left')) this.left = Math.max(0, this.left - 20);
  }
  draw(g) { g.fillStyle = BG; g.fillRect(0, 0, 176, 144); }
  drawUI(ui) {
    ui.text(`${this.path}  ${this.top + 1}/${this.lines.length}`, 4, 3, { size: 4.5, color: GREEN });
    for (let k = 0; k < 12; k++) {
      const i = this.top + k, line = this.lines[i];
      if (line == null) break;
      const s = line.replace(/\t/g, '  ').slice(this.left, this.left + 52);
      const comment = /^\s*\/\//.test(line);
      ui.text(String(i + 1).padStart(4), 2, 12 + k * 9.6, { size: 4, color: DIM });
      ui.text(s, 18, 12 + k * 9.6, { size: 4, color: comment ? '#9ad8a8' : GREEN });
    }
    ui.text('UP/DOWN scroll · A page · LEFT/RIGHT sideways · B close', 88, 131, { size: 4, align: 'center', color: DIM });
  }
}

// ---------------------------------------------------------------- code vision
const TNAME = Object.fromEntries(Object.entries(T).map(([k, v]) => [v, k]));
export const tileName = (t) => TNAME[t] || String(t);

// Drawn over the overworld: the tiles become their numbers, and code rains.
export function drawCodeVision(ui, scene) {
  const p = scene.player, cam = scene.cam;
  if (!cam) return;
  // The world stays visible, recoloured in green (so you still know what is
  // what), with its numbers showing through.
  const c = ui.ctx;
  c.save();
  c.globalCompositeOperation = 'saturation';
  ui.rect(0, 0, 176, 144, '#808080');
  c.globalCompositeOperation = 'multiply';
  ui.rect(0, 0, 176, 144, '#40ff70');
  c.globalCompositeOperation = 'source-over';
  ui.rect(0, 0, 176, 144, 'rgba(0,18,6,0.25)');
  c.restore();
  const t = scene.time || 0;
  c.save();
  c.globalAlpha = 0.55;
  for (let k0 = 0; k0 < 22; k0++) { // the rain
    const speed = 18 + ((k0 * 37) % 23), y0 = ((t * speed + k0 * 53) % 190) - 40;
    for (let k = 0; k < 6; k++) ui.text(String.fromCharCode(48 + ((k0 * 7 + k * 13 + Math.floor(t * 4)) % 42)), k0 * 8 + 2, y0 + k * 7, { size: 4.5, color: k === 5 ? '#c8ffd8' : DIM });
  }
  c.restore();
  const x0 = Math.floor(cam.x / 16), y0 = Math.floor(cam.y / 16);
  for (let y = y0; y <= y0 + 9; y++) for (let x = x0; x <= x0 + 11; x++) {
    const tile = scene.world.tile(x, y), sx = x * 16 - cam.x + 3, sy = y * 16 - cam.y + 1;
    if (sx < -8 || sx > 184 || sy < -8 || sy > 150) continue;
    ui.text(String(tile), sx, sy, { size: 4, color: isSolid(tile) ? DIM : GREEN });
  }
  // hidden things: invisible on the map, but the code knows where they are
  for (let cy = Math.floor(y0 / 16); cy <= Math.floor((y0 + 9) / 16); cy++) {
    for (let cx = Math.floor(x0 / 16); cx <= Math.floor((x0 + 11) / 16); cx++) {
      for (const h of scene.world.getChunk(cx, cy).hidden || []) {
        if (scene.world.picked[`h:${h.x},${h.y}`]) continue;
        const sx = h.x * 16 - cam.x, sy = h.y * 16 - cam.y;
        if (sx < -16 || sx > 176 || sy < -16 || sy > 144) continue;
        const blink = getPrefs().calm ? 1 : Math.floor(t * 3) % 2;
        ui.rect(sx + 1, sy + 1, 14, 14, blink ? 'rgba(255,255,255,0.35)' : 'rgba(200,255,216,0.2)');
        ui.text(h.kind === 'dig' ? 'bones' : 'hidden', sx + 8, sy + 9, { size: 4, align: 'center', color: '#ffffff' });
      }
    }
  }
  for (const n of scene.npcs || []) ui.text('npc', n.x * 16 - cam.x + 8, n.y * 16 - cam.y - 4, { size: 4, align: 'center', color: '#c8ffd8' });
  ui.text('@you', p.x * 16 - cam.x + 8, p.y * 16 - cam.y - 4, { size: 4, align: 'center', color: '#ffffff' });
  ui.rect(0, 133, 176, 11, 'rgba(0,12,4,0.8)');
  ui.text('CODE VISION · C to stop · A reads a tile', 88, 136, { size: 4, align: 'center', color: GREEN });
}

// The code behind one creature's puzzle: the shape of every possible rule,
// never the hidden numbers of this one.
export function creatureCode(B, sp) {
  const fns = ['outcome', 'sig'].filter((k) => typeof B[k] === 'function').map((k) => `${k}: ${B[k].toString()}`);
  return `// ${sp.name}: the ${B.label(sp)} puzzle ("${B.key}")\n// The hidden rule is DATA: an object of numbers, drawn\n// from the world's seed when you first needed it. Here is\n// what the program DOES with it. Every idea on your list is a different object\n// passed into the same code.\n\n${fns.join('\n\n')}\n`;
}

// What the program says about one tile.
export function readTile(scene, x, y) {
  const w = scene.world, t = w.tile(x, y);
  const town = w.townAtTile?.(x, y);
  return [
    `world.tile(${x}, ${y}) === ${t}   // T.${tileName(t)}`,
    `isSolid(${t}) === ${isSolid(t)}   // ${isSolid(t) ? 'you cannot walk here' : 'you can walk here'}`,
    `world.biome(${x}, ${y}) === "${w.biome(x, y)}"${town ? ` · town: "${town.name}"` : ''}`,
    `world.seed === ${w.seed}   // every tile comes from this one number. Same seed, same world.`,
    ...(() => { const h = hiddenAt(w, x, y); return h ? [`hiddenAt(${x}, ${y}) === { kind: "${h.kind}" }   // ${h.kind === 'dig' ? 'ancient human remains lie under this tile' : 'something is buried here: stop code vision (C), face it and press A'}`] : []; })(),
  ];
}

// ---------------------------------------------------------------- scripts
export const DEFAULT_SCRIPT = `// Your script runs INSIDE this encounter.
//   cases        every case you could test
//   ideas        the hypotheses: idea.text, idea.predict(c)
//   test(c)      really tests case c (costs patience), returns the result
//   log(...)     writes a line for you to read
// Example: test only where the ideas DISAGREE.
for (const c of cases) {
  const says = ideas.map((idea) => idea.predict(c));
  if (new Set(says).size > 1) {
    const result = test(c);
    log(JSON.stringify(c), '->', result);
    ideas = ideas.filter((idea) => idea.predict(c) === result);
    if (ideas.length === 1) { log('Only one idea left:', ideas[0].text); break; }
  }
}`;

// A text editor over the canvas (a real <textarea>).
export function editScript(game, initial, onRun) {
  const canvas = document.querySelector('canvas');
  const r = canvas.getBoundingClientRect();
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px;background:${BG};display:flex;flex-direction:column;z-index:50;font:12px monospace;`;
  const ta = document.createElement('textarea');
  ta.value = initial; ta.spellcheck = false;
  ta.style.cssText = `flex:1;background:${BG};color:${GREEN};border:1px solid ${DIM};font:12px/1.35 monospace;padding:6px;resize:none;tab-size:2;`;
  const bar = document.createElement('div');
  bar.style.cssText = 'display:flex;gap:6px;padding:4px;';
  const mk = (label, fn) => { const b = document.createElement('button'); b.textContent = label; b.style.cssText = `flex:1;background:${DIM};color:#fff;border:0;padding:5px;font:bold 12px monospace;cursor:pointer;`; b.onclick = fn; bar.append(b); return b; };
  const close = () => { box.remove(); game.paused = false; };
  mk('RUN (Ctrl+Enter)', () => { const code = ta.value; close(); onRun(code); });
  mk('RESET', () => { ta.value = DEFAULT_SCRIPT; });
  mk('CANCEL (Esc)', () => close());
  ta.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('  ', s, ta.selectionEnd, 'end'); }
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); const code = ta.value; close(); onRun(code); }
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    e.stopPropagation();
  });
  box.append(ta, bar);
  document.body.append(box);
  game.paused = true;
  setTimeout(() => ta.focus(), 0);
}

// Runs the player's script against an encounter. Every loop is given a step
// counter so a script that never ends is stopped, not frozen. This is not a
// security sandbox: it is your own code in your own browser.
export function runScript(enc, code) {
  const st = enc.game.state, B = enc.B, sp = enc.sp;
  const out = [], results = [], news = [];
  let tests = 0, ticks = 0;
  const cases = (B.inputs(sp) || []).map((c) => JSON.parse(JSON.stringify(c)));
  const ideas = enc.candidates.map((c) => ({ text: B.ruleText(sp, c), predict: (x) => B.outcome(c, x) }));
  const test = (c) => {
    if (enc.patience <= 0 && enc.freeTests <= 0) throw new Error('STOP: the creature lost patience.');
    if (enc.freeTests > 0) enc.freeTests--; else enc.patience--;
    enc.acts++; tests++;
    enc.testInput = JSON.parse(JSON.stringify(c));
    // scripts are never scored (docs/v4-papers.md, cycle 32): the test is
    // recorded as data, and what it means (refuted, enough evidence) is reported
    const said = enc.observe(enc.testInput, 'test').slice(1);
    for (const l of said) if (/REFUTED|enough evidence|replicates|contradicts|Same result|not new evidence/.test(l) && news.length < 6) news.push(l);
    results.push(enc.shown);
    return enc.shown.o;
  };
  const log = (...a) => { if (out.length < 40) out.push(a.map((v) => (typeof v === 'string' ? v : JSON.stringify(v))).join(' ')); };
  const __tick = () => { if (++ticks > 200000) throw new Error('STOP: a loop ran 200000 times. Does it ever end?'); };
  const guarded = code.replace(/\b(for|while)\s*(\([^)]*\))\s*\{/g, '$1 $2 { __tick();').replace(/\bdo\s*\{/g, 'do { __tick();');
  let err = null;
  try {
    // eslint-disable-next-line no-new-func
    new Function('cases', 'ideas', 'test', 'log', '__tick', 'game', 'window', 'document', 'localStorage', 'globalThis', `"use strict";\n${guarded}`)(cases, ideas, test, log, __tick);
  } catch (e) { err = String(e.message || e); }
  st.scripts = { ...(st.scripts || {}), last: code };
  st.scriptRuns = (st.scriptRuns || 0) + 1;
  logEvent(st, `Ran a script: ${tests} test${tests === 1 ? '' : 's'}${err ? `, stopped (${err.slice(0, 60)})` : ''}`);
  saveGame(st);
  const pages = [`Your script ran ${tests} test${tests === 1 ? '' : 's'}.`];
  if (out.length) pages.push(...chunk(out));
  if (err) pages.push(`ERROR: ${err}`);
  if (results.length) pages.push(`Your notes gained ${results.length} new observation${results.length === 1 ? '' : 's'}.`);
  pages.push(...news);
  return pages;
}
function chunk(lines) {
  const pages = [];
  for (let i = 0; i < lines.length; i += 2) pages.push(lines.slice(i, i + 2).join(' · '));
  return pages;
}
