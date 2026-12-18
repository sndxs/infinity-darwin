// RECORDER: films the game for review. A development tool, like the autopilot:
// it is not part of the game and index.html never loads it.
//
// It speeds the game up (2x by default), writes captions over the picture that
// say what is happening and why, records the canvas to a .webm (no sound) and
// sends it to the dev server, which saves it in videos/ (not in git).
//
// Use (dev server, browser console, browser pane VISIBLE or the video stutters):
//   const R = await import('/tools/record.js');
//   await R.tour('cs');          // one guild, from a new game to playing it
//   R.TOURS                      // the guilds that have a tour
//
// Lower level: R.start({ speed, bitrate }), R.caption(text), await R.stop(name).
import * as A from './autopilot.js';
import { PROFS } from '../src/gen/professions.js';
import { T } from '../src/tiles.js';
import { HAB_TILE } from '../src/scenes/overworld.js';

const g = () => window.game;
const H = A.H;

// ---------------------------------------------------------------- speed
let orig = null;
function setSpeed(k) {
  const game = g();
  if (!orig) orig = game.frame;
  let real = null, virt = null;
  game.frame = k === 1 ? orig : function (t) {
    if (real == null) { real = t; virt = this.last || t; }
    virt += (t - real) * k; real = t;
    return orig.call(this, virt);
  };
  A.state.pace = k;
}

// ---------------------------------------------------------------- captions
let cap = { text: '', step: '' }, origRender = null, speedLabel = '';
export function caption(text, step) { cap.text = text; if (step != null) cap.step = step; }
function wrap(c, text, w) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const t = line ? line + ' ' + word : word;
      if (c.measureText(t).width > w && line) { out.push(line); line = word; } else line = t;
    }
    out.push(line);
  }
  return out;
}
function drawCaption() {
  const cv = g().canvas, c = cv.getContext('2d'), W = cv.width;
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.globalAlpha = 1;
  const fs = Math.max(12, Math.round(W / 40));
  c.font = `bold ${fs}px system-ui, sans-serif`;
  if (cap.text) {
    const lines = wrap(c, cap.text, W - 2 * fs);
    const h = lines.length * fs * 1.25 + fs * 0.8;
    c.fillStyle = 'rgba(8,12,24,0.82)';
    c.fillRect(0, 0, W, h);
    c.fillStyle = '#fff6c8';
    lines.forEach((l, i) => c.fillText(l, fs, fs * 1.3 + i * fs * 1.25));
  }
  const tag = [cap.step, speedLabel].filter(Boolean).join('  ·  ');
  if (tag) {
    c.font = `bold ${Math.round(fs * 0.8)}px system-ui, sans-serif`;
    const tw = c.measureText(tag).width + fs;
    c.fillStyle = 'rgba(8,12,24,0.75)';
    c.fillRect(W - tw, cv.height - fs * 1.5, tw, fs * 1.5);
    c.fillStyle = '#9fe8ff';
    c.fillText(tag, W - tw + fs / 2, cv.height - fs * 0.45);
  }
  c.restore();
}

// ---------------------------------------------------------------- recording
let rec = null, parts = [];
export function start({ speed = 2, bitrate = 450000 } = {}) {
  const game = g();
  setSpeed(speed);
  speedLabel = speed === 1 ? '' : `${speed}x`;
  if (!origRender) { origRender = game.render; game.render = function () { origRender.call(this); drawCaption(); }; }
  const stream = game.canvas.captureStream(30);
  const type = MediaRecorder.isTypeSupported('video/webm;codecs=vp9') ? 'video/webm;codecs=vp9' : 'video/webm';
  rec = new MediaRecorder(stream, { mimeType: type, videoBitsPerSecond: bitrate });
  parts = [];
  rec.ondataavailable = (e) => e.data.size && parts.push(e.data);
  rec.start(1000);
  rec.t0 = performance.now();
}
export async function stop(name) {
  if (!rec) return null;
  const stopped = new Promise((r) => (rec.onstop = r));
  rec.stop();
  await stopped;
  const secs = Math.round((performance.now() - rec.t0) / 1000);
  rec = null;
  setSpeed(1);
  speedLabel = '';
  cap = { text: '', step: '' };
  const blob = new Blob(parts, { type: 'video/webm' });
  const res = await fetch(`/api/video?name=${encodeURIComponent(name)}`, { method: 'POST', body: blob });
  return { ...(await res.json()), bytes: blob.size, secs };
}

// ---------------------------------------------------------------- tour helpers
// Play an encounter in full (on the road the tours just step away: A.state.quick).
async function full(f) { A.state.quick = false; try { await f(); } finally { A.state.quick = true; } }
const sleep = (ms) => H.sleep(ms);
const ow = () => H.ow();
// Hold a caption long enough to read (in real seconds of video).
async function say(text, secs = 3.5, step) { caption(text, step); await new Promise((r) => setTimeout(r, secs * 1000)); }
// Read dialog pages one by one, slowly enough to follow. A pick may set
// hold.ms to linger on a menu while its caption is read.
const hold = { ms: 900 };
async function read(home, pick, perPage = 1100) {
  for (let n = 0; n < 200 && H.top() !== home; n++) {
    const t = H.top();
    if (g().fading) { await sleep(80); continue; }
    if (t.pages) { await new Promise((r) => setTimeout(r, perPage)); await H.press('a', 50, 150); continue; }
    if (t.options && pick) {
      let i = pick(t.options.map(String));
      if (i == null || i < 0) i = t.options.length - 1;
      await new Promise((r) => setTimeout(r, hold.ms)); hold.ms = 900;
      let s = 0; while (t.cursor !== i && s++ < 20) await H.press(t.cursor < i ? 'down' : 'up', 40, 160);
      await new Promise((r) => setTimeout(r, 700));
      await H.press('a', 60, 300);
      continue;
    }
    await H.settle(home, pick || undefined, 1);
  }
}
// Choose an option in the menu on top (waits for it), slowly enough to see.
async function pick(word) {
  for (let k = 0; k < 60 && !H.top()?.options; k++) await sleep(80);
  const t = H.top(), i = t.options.findIndex((o) => String(o).trim().toUpperCase().startsWith(word));
  if (i < 0) throw new Error(`no ${word} in ${t.options}`);
  await new Promise((r) => setTimeout(r, 700));
  let s = 0; while (t.cursor !== i && s++ < 20) await H.press(t.cursor < i ? 'down' : 'up', 40, 160);
  await new Promise((r) => setTimeout(r, 600));
  await H.press('a', 60, 300);
}
// Read the dialog pages on top, one by one.
async function pages(perPage = 1300) {
  for (let k = 0; k < 40 && H.top()?.pages; k++) { await new Promise((r) => setTimeout(r, perPage)); await H.press('a', 50, 200); }
}
const choose = (...words) => (opts) => {
  for (const w of words) { const i = opts.findIndex((o) => o.trim().toUpperCase().startsWith(w)); if (i >= 0) return i; }
  return -1;
};
// The town of this guild nearest to the start.
function guildTown(prof) {
  const o = ow(), W = o.world, p = o.player;
  let best = null;
  for (let rx = -4; rx <= 4; rx++) for (let ry = -4; ry <= 4; ry++) {
    const t = W.node(rx, ry)?.town, b = t?.buildings?.find((b) => b.prof === prof) || (t?.boathouse?.prof === prof ? t.boathouse : null);
    if (!b) continue;
    const d = Math.hypot(t.x - p.x, t.y - p.y);
    if (!best || d < best.d) best = { town: t, bd: b, d };
  }
  return best;
}
async function goTo(town, bd, label) {
  // a whole route by land when there is one; otherwise legs, swimming if needed
  const o = ow(), p = o.player, at = (x, y) => x === bd.door.x && y === bd.door.y + 1;
  for (let k = 0; k < 30 && !at(p.x, p.y); k++) {
    if (H.top() !== o) { await read(o, choose('LEAVE', 'BACK', 'NO')); continue; }
    // around wild habitats when there is a way (encounters on the road are not the point)
    const wild = (x, y) => o.world.tile(x, y) === T.WATER || o.blocked(x, y, p);
    const r = H.bfs(p, at, (x, y) => wild(x, y) || (!!HAB_TILE[o.world.tile(x, y)] && !(x === bd.door.x && y === bd.door.y + 1)), 60000) || H.bfs(p, at, wild, 60000);
    if (!r && o.npcs.some((n) => n.x === bd.door.x && n.y === bd.door.y + 1)) { await sleep(800); continue; } // someone in the doorway: wait
    if (!r) { await H.travelTo(bd.door.x, bd.door.y + 2, label); break; }
    for (const [x, y] of r) if (!(await H.step(o, x, y))) break;
  }
  return H.enter(town, bd, label);
}
// Walk to and face a tile in a room, then press A.
async function useTile(room, x, y) {
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const spots = [];
  for (const [d, [dx, dy]] of Object.entries(DIRV)) { spots.push([x - dx, y - dy, d]); if (room.room.tile(x - dx, y - dy) === T.COUNTER) spots.push([x - 2 * dx, y - 2 * dy, d]); }
  const r = H.bfs(room.player, (a, b) => spots.some((s) => s[0] === a && s[1] === b), (a, b) => room.blocked(a, b, room.player) || room.room.tile(a, b) === T.MAT, 2000);
  for (const [a, b] of r || []) await H.step(room, a, b);
  const spot = spots.find((s) => s[0] === room.player.x && s[1] === room.player.y);
  if (!spot) return false;
  await H.face(room, spot[2]);
  await H.press('a', 60, 300);
  return true;
}
// Wander the land near the player until cond() (or a step budget runs out).
async function wander(cond, budget = 400) {
  for (let k = 0; k < budget && !cond(); k += 10) {
    const o = ow(), p = o.player;
    if (H.top() !== o) { await read(o, choose('LEAVE', 'BACK', 'NO')); continue; }
    const a = Math.random() * Math.PI * 2;
    const tx = Math.round(p.x + Math.cos(a) * 10), ty = Math.round(p.y + Math.sin(a) * 10);
    const r = H.bfs(p, (x, y) => Math.abs(x - tx) + Math.abs(y - ty) <= 2, (x, y) => o.world.tile(x, y) === T.WATER || o.blocked(x, y, p), 3000);
    for (const [x, y] of r || []) { if (cond() || H.top() !== o) break; await H.step(o, x, y); }
  }
  return cond();
}

// ---------------------------------------------------------------- the tours
export const TOURS = {};

TOURS.cs = { seed: 5252, async run() {
  const st = g().state, P = PROFS.cs;
  await say('GREMIO DE COMPUTACIÓN, desde una partida nueva.\nLos gremios son secretos: nadie te dice dónde están. La pista está en los letreros de los pueblos.', 6, 'inicio');
  const G = guildTown('cs');
  await say(`El letrero de ${G.town.name} menciona un REPAIR SHOP (taller de reparación). Ahí está el gremio. Vamos caminando.`, 5, '1 · encontrar el taller');
  const room = await goTo(G.town, G.bd, 'repair shop');
  if (!room) throw new Error('could not enter the repair shop');
  await say('Dentro: un computador viejo sobre el banco de trabajo. Lo examinamos (A frente a él).', 4, '2 · la pista');
  await useTile(room, room.room.clue.x, room.room.clue.y);
  caption('El computador te habla… por tu nombre. Algo raro pasa aquí.');
  await read(room);
  await say('Ahora hablamos con el encargado. Su acertijo: un robot mira al norte y repite 3 veces "avanza, gira a la derecha". ¿Dónde termina?', 6, '3 · el acertijo');
  caption('Norte, este, sur: tres lados de un cuadrado. Termina UN PASO A LA DERECHA de donde partió.');
  await H.talk(room, 'guildmaster');
  await read(room, choose('ONE STEP RIGHT'), 1500);
  await say('Prueba de campo: camina por el mundo (unos 40 pasos o más) con los ojos abiertos, hasta ver un GLITCH: el mundo haciendo lo mismo dos veces.', 6, '4 · buscar el glitch');
  await H.leave(room);
  const o = ow();
  caption('Caminando… (el glitch aparece al azar después de ~40 pasos)', '4 · buscar el glitch');
  await wander(() => st.guild?.cs?.glitch, 1200);
  caption('¡La misma mariposa, el mismo aleteo, dos veces! Un GLITCH.');
  await read(o, null, 1600);
  await say('De vuelta al taller, a contarle al encargado.', 3.5, '5 · las dos píldoras');
  const room2 = await goTo(G.town, G.bd, 'repair shop');
  await H.talk(room2, 'guildmaster');
  caption('Dos píldoras de azúcar. La píldora no hace nada: la DECISIÓN lo hace todo. Azul: vuelves a casa. Roja: ves de qué está hecho el mundo.');
  await read(room2, (opts) => {
    if (opts.some((o) => o.startsWith('REPORT'))) { caption('Última pregunta (ética): encuentras un bug que da créditos infinitos. Elegimos REPORTARLO: queda como evidencia de integridad.', '6 · juramento'); hold.ms = 4500; }
    return choose('THE RED PILL', 'REPORT THE BUG')(opts);
  }, 1700);
  await say('¡Ya eres del gremio! Ahora la parte divertida.', 3.5, 'dentro');
  await H.talk(room2, 'guildmaster');
  await pages();
  await say('El menú del gremio: TERMINAL muestra el código REAL de este juego.', 4, '7 · la terminal');
  await pick('TERMINAL');
  await pick('PUZZLES');
  await pages();
  caption('Es el código fuente de verdad (behaviours.js): cómo se hacen las reglas, no cuál le tocó a cada criatura. Mirar el código es ingeniería inversa, no ciencia.');
  await new Promise((r) => setTimeout(r, 3000));
  for (let k = 0; k < 12; k++) await H.press('down', 40, 250);
  await new Promise((r) => setTimeout(r, 2500));
  await H.press('b', 60, 500);
  await read(room2);
  await H.leave(room2);
  await say('Afuera: con C activas la VISIÓN DE CÓDIGO. El mundo se ve como números verdes.', 4, '8 · visión de código');
  await H.press('code', 60, 500);
  await sleep(1800);
  await say('Con la visión activa, a veces aparece VIDA DIGITAL: autómatas celulares que viven en el código. Caminemos.', 5, '9 · vida digital');
  const met = () => (H.top()?.constructor?.name === 'EncounterScene' && H.top().sp?.automaton) || (H.top()?.pages && /ALIVE/.test(H.top().pages.flat().join(' ')));
  await wander(met, 1500);
  caption('¡Un patrón que se redibuja fila por fila! Es un autómata celular: digital, pero vivo a su manera. Se estudia igual que cualquier criatura.', '9 · vida digital');
  await read(o, null, 1600);
  if (H.top()?.constructor?.name === 'EncounterScene') {
    caption('Observamos su regla, proponemos una idea y la ponemos a prueba, como con cualquier criatura.', '10 · estudiarlo');
    await full(() => H.encounter());
  }
  await read(o, choose('LEAVE', 'BACK'));
  await say('Con 3 papers sobre vida digital (nivel 3 del gremio) se pueden escribir SCRIPTS: programas que hacen experimentos por ti (BAG > SCRIPT).\nFin del recorrido.', 7, 'fin');
} };

// Talk to a person walking around outside (they move: re-plan until it works).
async function talkPerson(o, npc) {
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const p = o.player;
  for (let k = 0; k < 8; k++) {
    if (H.top() !== o) return true;
    const adj = Object.entries(DIRV).find(([, [dx, dy]]) => p.x + dx === npc.x && p.y + dy === npc.y);
    if (adj) { await H.face(o, adj[0]); await H.press('a', 60, 400); if (H.top() !== o) return true; continue; }
    const r = H.bfs(p, (x, y) => Math.abs(x - npc.x) + Math.abs(y - npc.y) === 1, (x, y) => o.world.tile(x, y) === T.WATER || o.blocked(x, y, p), 4000);
    for (const [x, y] of (r || []).slice(0, 6)) if (!(await H.step(o, x, y))) break;
  }
  return false;
}

TOURS.anth = { seed: 150, async run() {
  const st = g().state;
  await say('GREMIO DE ANTROPOLOGÍA, desde una partida nueva.\nComo todos los gremios, está escondido detrás de una tienda común. La pista está en el letrero del pueblo.', 6, 'inicio');
  const G = guildTown('anth');
  await say(`El letrero de ${G.town.name} dice: "${G.town.tagline}". Una CASA DE TÉ (TEAHOUSE). Vamos.`, 5, '1 · encontrar la casa de té');
  const room = await goTo(G.town, G.bd, 'teahouse');
  if (!room) throw new Error('could not enter the teahouse');
  await say('Un estante con cuadernos gastados, uno por pueblo, llenos de historias de personas. Lo examinamos.', 4.5, '2 · la pista');
  await useTile(room, room.room.clue.x, room.room.clue.y);
  caption('Cada historia termina igual: "Leída de vuelta a quien la contó. Aprobada."');
  await read(room, null, 1800);
  await say('La encargada pregunta: ¿por qué lee cada historia de vuelta a quien se la contó?', 4, '3 · la pregunta');
  caption('Respuesta: PARA QUE ESTÉN DE ACUERDO. Es SU historia: ellos deciden qué se guarda. Eso es el consentimiento.');
  await H.talk(room, 'guildmaster');
  await read(room, choose('SO THEY AGREE'), 1600);
  await say('Prueba de campo: escuchar a TRES personas del pueblo y PEDIR PERMISO antes de escribir su historia.', 5, '4 · escuchar');
  await H.leave(room);
  const o = ow();
  for (let n = 0; n < 12 && (st.guild.anth.heard || []).length < 3; n++) {
    const p = o.player;
    const npc = o.npcs.filter((m) => !m.stray && m.town === G.town && !(st.guild.anth.listened || []).some((k) => k.endsWith(`:${m.lineSeed ?? m.x * 31 + m.y}`)))
      .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0] || o.npcs.filter((m) => m.town === G.town)[n % 3];
    const story = (opts) => {
      if (opts[0] === 'ASK TO WRITE IT') { caption('Nos contó su vida. Tres opciones: PEDIR permiso para escribirla, escribirla sin preguntar, o solo escuchar. Pedimos permiso.'); hold.ms = 4500; }
      return choose('ASK TO WRITE IT')(opts);
    };
    const fresh = npc && !(st.guild.anth.listened || []).some((k) => k.endsWith(`:${npc.lineSeed ?? npc.x * 31 + npc.y}`));
    if (!fresh) {
      // nobody new outside: knock on a door (people at home have stories too)
      const homes = G.town.buildings.filter((b) => !b.lab && !b.test && !b.shop && !b.train && !b.bio && !b.prof && !b.tower);
      const bd = homes[n % homes.length];
      caption(`Historia ${(st.guild.anth.heard || []).length + 1} de 3: no queda nadie nuevo en la calle, así que tocamos la puerta de una casa.`, '4 · escuchar');
      const home = await goTo(G.town, bd, 'house');
      if (home && (await H.talk(home, 'resident'))) await read(home, story, 1700);
      if (home) await H.leave(home);
      continue;
    }
    caption(`Historia ${(st.guild.anth.heard || []).length + 1} de 3: hablamos con alguien del pueblo.`, '4 · escuchar');
    if (!(await talkPerson(o, npc))) continue;
    await read(o, (opts) => {
      if (opts[0] === 'ASK TO WRITE IT') { caption('Nos contó su vida. Tres opciones: PEDIR permiso para escribirla, escribirla sin preguntar, o solo escuchar. Pedimos permiso.'); hold.ms = 4500; }
      return choose('ASK TO WRITE IT')(opts);
    }, 1700);
  }
  await say('Tres historias, con permiso. De vuelta a la casa de té.', 3.5, '5 · volver');
  const room2 = await goTo(G.town, G.bd, 'teahouse');
  await H.talk(room2, 'guildmaster');
  await read(room2, (opts) => {
    if (opts[0] === 'ASK THEM FIRST') { caption('Juramento: alguien te muestra un bosque sagrado donde vive una criatura rara. ¿Publicas dónde está? Elegimos PREGUNTARLES PRIMERO.', '6 · juramento'); hold.ms = 5000; }
    return choose('ASK THEM FIRST')(opts);
  }, 1700);
  await say('¡Ya eres antropólogo/a! Los humanos entran a tu árbol de la vida, y cada persona te cuenta su historia una vez.', 5, 'dentro');
  await H.talk(room2, 'guildmaster');
  await pages();
  await say('STORIES: el cuaderno con las historias que te dejaron escribir.', 3.5, '7 · el menú');
  await pick('STORIES');
  await pages(2600);
  await say('COMMUNITIES: con 2 historias de un pueblo, puedes proponerle una ALIANZA. Te ofrecen favores, objetos y saberes; tú les debes crédito y respeto.', 6, '8 · comunidades');
  await pick('COMMUNITIES');
  await pages();
  const nm = G.town.name.slice(0, 11).toUpperCase();
  await pick(nm);
  caption(`Acordamos con la gente de ${G.town.name} cómo trabajar juntos: qué se puede escribir, qué queda privado, y que lean nuestros papers primero.`, '8 · comunidades');
  await pages(2200);
  await say('Con un pueblo aliado, su ESPÍRITU puede acompañarte como AMIGO: la memoria y buena voluntad de su gente.', 5, '9 · el espíritu');
  await pick('* ' + nm);
  await pages(1500);
  await pick('WALK WITH SPIRIT');
  caption('Una anciana enciende una lámpara, sopla… y la llama se vuelve una lucecita que te acompaña.', '9 · el espíritu');
  await pages(2200);
  await pick('BACK');
  await read(room2, choose('BYE'));
  await H.leave(room2);
  await say('Afuera, la lucecita del pueblo flota a tu lado. No come ni juega: ESCUCHA, recuerda y aprende.', 5, '10 · tu amigo');
  // walk a little: the light follows one tile behind
  const OPP = { left: 'right', right: 'left', up: 'down', down: 'up' };
  let last = null;
  for (let k = 0; k < 8; k++) {
    const p = o.player;
    const d = ['left', 'down', 'right', 'up'].find((d) => { const [dx, dy] = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[d]; return d !== OPP[last] && !o.blocked(p.x + dx, p.y + dy, p) && o.world.tile(p.x + dx, p.y + dy) !== T.WATER; });
    if (!d) break;
    await H.press(d, 120, 250); last = d;
    while (p.moving) await sleep(16);
  }
  await sleep(600);
  // turn around (a short tap turns without stepping), face it and press A
  await H.press(OPP[last], 55, 400);
  await H.press('a', 60, 400);
  if (H.top()?.options) {
    caption('Su menú: ESCUCHAR, ENSEÑAR, ¿CÓMO ESTÁ? y DESPEDIRSE. No hay comida ni juegos. Escuchamos un recuerdo del pueblo.', '10 · tu amigo');
    await new Promise((r) => setTimeout(r, 4000));
    await pick('LISTEN');
    await pages(2600);
  }
  await say('Se queda contigo mientras el pueblo confíe en ti. Si rompes su confianza, vuelve a casa.\nFin del recorrido.', 7, 'fin');
} };

// Walk to the nearest tile of a kind (not in `done`), face it and press A.
async function useNearest(tiles, done = () => false) {
  const o = ow(), p = o.player, W = o.world;
  const DIRV = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
  const target = (x, y) => Object.entries(DIRV).find(([, [dx, dy]]) => tiles.has(W.tile(x + dx, y + dy)) && !done(`${x + dx},${y + dy}`));
  for (let k = 0; k < 6; k++) {
    if (H.top() !== o) { await read(o, choose('LEAVE', 'BACK', 'NO')); continue; }
    if (!target(p.x, p.y)) {
      const wild = (x, y) => W.tile(x, y) === T.WATER || o.blocked(x, y, p);
      const r = H.bfs(p, (x, y) => !!target(x, y), (x, y) => wild(x, y) || !!HAB_TILE[W.tile(x, y)], 20000) || H.bfs(p, (x, y) => !!target(x, y), wild, 20000);
      if (!r) return false;
      for (const [x, y] of r) if (!(await H.step(o, x, y))) break;
      continue;
    }
    const [d] = target(p.x, p.y);
    await H.press(d, 55, 300);
    await H.press('a', 60, 400);
    return true;
  }
  return false;
}

// Most guilds follow the same shape: find the shop, examine the clue, answer
// the keeper, do a field task, come back, answer the oath, then try the new
// power once. `T0` gives the words and the field task.
function guildTour(id, T0) {
  return { seed: T0.seed, async run() {
    const st = g().state, gs = () => st.guild?.[id] || {};
    await say(`${T0.title}, desde una partida nueva.\nCada gremio está escondido detrás de una tienda común. La pista está en el letrero del pueblo.`, 6, 'inicio');
    const G = guildTown(id);
    await say(`El letrero de ${G.town.name} dice: "${G.town.tagline}" Ahí está el gremio: ${T0.shop}. Vamos.`, 5.5, '1 · encontrar la tienda');
    const room = await goTo(G.town, G.bd, id);
    if (!room) throw new Error(`could not enter the ${id} shop`);
    await say(T0.clue, 4.5, '2 · la pista');
    await useTile(room, room.room.clue.x, room.room.clue.y);
    await read(room, null, 1800);
    await say(T0.riddle, 6, '3 · la pregunta');
    await H.talk(room, 'guildmaster');
    await read(room, choose(T0.right || '§'), 1800);
    await say(T0.task, 6, '4 · prueba de campo');
    await H.leave(room);
    await T0.field(st, gs);
    await read(ow(), null, 1600);
    await say('Prueba cumplida. De vuelta a la tienda.', 3.5, '5 · volver');
    const room2 = await goTo(G.town, G.bd, id);
    await H.talk(room2, 'guildmaster');
    await read(room2, (opts) => {
      if (opts.some((o) => o.startsWith(T0.oath))) { caption(T0.oathText, '6 · juramento'); hold.ms = 5500; }
      return choose(T0.oath)(opts);
    }, 1800);
    await say(`¡Ya eres del gremio! ${T0.power}`, 6, 'dentro');
    await H.leave(room2);
    if (T0.after) await T0.after(st, gs);
    await read(ow(), choose('LEAVE', 'BACK', 'NO'), 1600);
    await say(`${T0.end}\nFin del recorrido.`, 7, 'fin');
  } };
}

const TREES = new Set([T.TREE, T.PINE, T.JUNGLE, T.PALM]), ROCKS = new Set([T.ROCK, T.BASALT]);
const PLANTS = new Set([T.FLOWER, T.FERN, T.CACTUS, T.SCRUB]), SWAMP = new Set([T.MUD, T.REEDS]), WATERS = new Set([T.WATER]);
const isEnc = () => H.top()?.constructor?.name === 'EncounterScene';
// Try a field power until it leads to a creature (or give up after n tries).
async function tryUntilEncounter(tiles, n, text) {
  const tried = new Set();
  for (let k = 0; k < n; k++) {
    if (!(await useNearest(tiles, (key) => tried.has(key)))) return false;
    const p = ow().player, d = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[p.dir];
    tried.add(`${p.x + d[0]},${p.y + d[1]}`);
    for (let w = 0; w < 20 && !H.top()?.pages && !isEnc(); w++) await sleep(60);
    if (H.top()?.pages && !isEnc()) { await pages(1600); }
    if (isEnc()) { caption(text, 'el poder nuevo'); await full(() => H.encounter()); return true; }
  }
  return false;
}

TOURS.ento = guildTour('ento', { seed: 8, title: 'GREMIO DE ENTOMOLOGÍA', shop: 'una tienda de jardín (GARDEN SHOP)',
  clue: 'Un helecho en maceta. Un escarabajo de siete puntos se limpia las antenas. El dueño te mira mirarlo. Lo examinamos.',
  riddle: 'El dueño nota que miraste el escarabajo. "Lo viste, ¿verdad? La mayoría pasa de largo."',
  task: 'Prueba de campo: mirar dentro de CINCO árboles distintos (A frente a un árbol) y contar qué vive ahí.',
  async field(st, gs) { for (let k = 0; k < 9 && (gs().trees || []).length < 5; k++) { caption(`Árbol ${(gs().trees || []).length + 1} de 5`, '4 · prueba de campo'); await useNearest(TREES, (key) => (gs().trees || []).includes(key)); await pages(1500); } },
  oath: 'ONLY WHAT I NEED', oathText: 'Juramento: ¿coleccionas todos los insectos que encuentras? Elegimos SOLO LO QUE NECESITO: queda como evidencia de cuidado.',
  power: 'Ahora puedes trepar a los árboles y buscar INSECTOS en el dosel.',
  async after() { await say('Buscamos en un árbol: en las ramas, muy quietos…', 3.5, 'el poder nuevo'); await tryUntilEncounter(TREES, 4, 'Un insecto del dosel. Se estudia como cualquier criatura: observar, proponer una idea, ponerla a prueba.'); },
  end: 'Con papers sobre insectos subes de rango en el gremio.' });

TOURS.geo = guildTour('geo', { seed: 60, title: 'GREMIO DE GEOLOGÍA', shop: 'un cantero (STONEMASON)',
  clue: 'En el estante, una piedra partida en dos: dentro, una concha de mar hecha piedra. La etiqueta dice que vino de lo ALTO de la cantera, 300 m sobre el mar.',
  riddle: 'Pregunta: una concha de mar, dentro de una roca, en lo alto de un cerro. ¿Cómo llegó ahí? Respuesta: era barro del fondo del mar, que se levantó.',
  right: 'OLD SEA MUD',
  task: 'Prueba de campo: golpear TRES rocas distintas (A frente a una roca) y escuchar su historia.',
  async field(st, gs) { for (let k = 0; k < 7 && (gs().rocks || []).length < 3; k++) { caption(`Roca ${(gs().rocks || []).length + 1} de 3`, '4 · prueba de campo'); await useNearest(ROCKS, (key) => (gs().rocks || []).includes(key)); await pages(1700); } },
  oath: 'ASK THE FARMER', oathText: 'Juramento: un fósil raro asoma en el campo de un granjero. Elegimos PREGUNTARLE AL GRANJERO.',
  power: 'Cada roca se puede estudiar, y las sedimentarias pueden esconder FÓSILES.',
  async after() { await say('Partimos rocas sedimentarias buscando un fósil.', 3.5, 'el poder nuevo'); await tryUntilEncounter(ROCKS, 6, '¡Un FÓSIL! Una criatura extinta: su comportamiento se deduce de las capas de roca.'); },
  end: 'Las rocas ígneas (basalto) no guardan fósiles: la lava lo derrite todo.' });

TOURS.bot = guildTour('bot', { seed: 279, title: 'GREMIO DE BOTÁNICA', shop: 'un herbolario (HERBALIST)',
  clue: 'Un libro grueso de plantas prensadas, cada una con fecha, lugar y nombre en latín. La última página está en blanco: "¿La tuya?"',
  riddle: 'Acertijo: dos plántulas, una en la ventana sin agua y otra regada pero a oscuras. Las dos están chiquitas. Respuesta: A CADA UNA LE FALTA ALGO.',
  right: 'EACH LACKS',
  task: 'Prueba de campo: mirar de cerca CUATRO plantas (flores, helechos, cactus o matorral).',
  async field(st, gs) { for (let k = 0; k < 8 && (gs().plants || []).length < 4; k++) { caption(`Planta ${(gs().plants || []).length + 1} de 4`, '4 · prueba de campo'); await useNearest(PLANTS, (key) => (gs().plants || []).includes(key)); await pages(1600); } },
  oath: 'LEAVE THEM', oathText: 'Juramento: quedan las últimas tres orquídeas raras y un coleccionista paga bien por una. Elegimos DEJARLAS Y AVISAR.',
  power: 'Entre las plantas comunes se esconde FLORA RARA.',
  async after() { await say('Buscamos entre las plantas.', 3, 'el poder nuevo'); await tryUntilEncounter(PLANTS, 8, '¡Una planta RARA! Las plantas también tienen reglas que descubrir.'); },
  end: 'Las plantas raras se cultivan en reservas, no en granjas.' });

TOURS.doctor = guildTour('doctor', { seed: 196, title: 'GREMIO DE MEDICINA', shop: 'una posada (INN)',
  clue: 'El libro de huéspedes: junto a tres nombres, "fiebre" en tinta roja. Abajo: "¿Pozo del este? Preguntar."',
  riddle: 'Acertijo: tres con fiebre tomaron del pozo del ESTE; cinco sanos, del OESTE; todos comieron la sopa. ¿Qué miras primero? EL POZO DEL ESTE: es lo que distingue a los enfermos.',
  right: 'THE EAST WELL',
  task: 'Esta vez no hay tarea afuera: el posadero quiere volver a hablar.',
  async field() { await sleep(500); },
  oath: 'ONLY WHAT HELPS', oathText: 'Juramento: el alcalde pide los nombres de los enfermos. Elegimos dar SOLO LO QUE AYUDA: la privacidad de los pacientes importa.',
  power: 'En la posada se abre la CLÍNICA: cuando la gente se enferma, investigas el patógeno como un detective.',
  end: 'Los patógenos humanos se estudian en la clínica de la posada, con casos que llegan con el tiempo.' });

TOURS.micro = guildTour('micro', { seed: 39, title: 'GREMIO DE MICROBIOLOGÍA', shop: 'una panadería (BAKERY)',
  clue: 'En la cocina, un frasco de masa madre que burbujea solo. Huele agrio… y de algún modo VIVO.',
  riddle: 'La panadera: "Lo viste, ¿verdad? La mayoría pasa de largo."',
  task: 'Prueba de campo: con un HISOPO de ADN, tomar muestras de un PANTANO (barro o juncos) y del MAR.',
  async field(st, gs) {
    caption('Muestra 1: el pantano (barro o juncos).', '4 · prueba de campo');
    await useNearest(SWAMP); await pages(1700);
    caption('Muestra 2: el mar. Frente al agua: SAMPLE (muestrear), SWIM (nadar) o STAY.', '4 · prueba de campo');
    const { isOcean } = await import('../src/gen/geo.js');
    await useNearest(WATERS, (key) => { const [x, y] = key.split(',').map(Number); return !isOcean(st.seed, x, y); });
    await read(ow(), choose('SAMPLE'), 1800);
  },
  oath: 'IN THE SAFE', oathText: 'Juramento: traen un hisopo de un paciente muy enfermo. ¿Dónde lo cultivas? EN EL GABINETE SEGURO.',
  power: 'Con un hisopo puedes muestrear agua, barro o mar, y mirar la muestra al MICROSCOPIO en la panadería.',
  end: 'Los microbios se ven al microscopio de la panadería: cada muestra puede traer uno nuevo.' });

// Swim out to open water at least `far` tiles from any shore, then snorkel.
async function snorkelFar(st, far = 28) {
  const { coastDistance } = await import('../src/gen/geo.js');
  const o = ow(), p = o.player;
  let best = null;
  for (let r = 10; r < 400 && !best; r += 6) for (let a = 0; a < 32 && !best; a++) {
    const x = Math.round(p.x + Math.cos(a / 32 * Math.PI * 2) * r), y = Math.round(p.y + Math.sin(a / 32 * Math.PI * 2) * r);
    if (coastDistance(st.seed, x, y) < -far - 6) best = { x, y };
  }
  if (!best) return false;
  // a margin past the line: the deep starts at 25 tiles from the shore
  await H.travelTo(best.x, best.y, 'open sea', (x, y) => coastDistance(st.seed, x, y) < -far - 3);
  await read(o, null, 1200);
  await H.press('a', 60, 500);
  await read(o, choose('SNORKEL'), 1500);
  for (let k = 0; k < 30 && H.top()?.constructor?.name !== 'UnderwaterScene'; k++) await sleep(100);
  return H.top()?.constructor?.name === 'UnderwaterScene';
}
// Swim around under water (arrows) until cond() or out of air.
async function dive(cond, steps = 30) {
  const u = H.top(), dirs = ['left', 'down', 'right', 'up'];
  for (let k = 0; k < steps && H.top() === u && !cond(); k++) {
    await H.press(dirs[Math.floor(k / 4) % 4], 140, 120);
    for (let w = 0; w < 20 && u.player.moving; w++) await sleep(20);
  }
}

TOURS.marine = guildTour('marine', { seed: 286, title: 'GREMIO DE BIOLOGÍA MARINA', shop: 'un cobertizo de botes (BOATHOUSE)',
  clue: 'Una carta náutica en la pared. Lejos de toda costa alguien dibujó un círculo negro: "EL AZUL DE ABAJO. BRILLAN."',
  riddle: 'El barquero: "Lo viste, ¿verdad? La mayoría pasa de largo."',
  task: 'Prueba de campo: nadar mar adentro, a MÁS DE 25 casillas de cualquier costa, y bucear (A mientras nadas: SNORKEL).',
  async field(st, gs) {
    caption('Nadando mar adentro, lejos de toda costa…', '4 · prueba de campo');
    if (!(await snorkelFar(st))) return;
    caption('Bajo el agua. El aire se acaba con cada paso: hay que mirar rápido.', '4 · prueba de campo');
    await dive(() => gs().deep || H.top()?.pages, 30);
    caption('El agua pasa de azul a negro… y algo brilla allá abajo.', '4 · prueba de campo');
    await pages(2000);
    await H.press('b', 60, 600);
    await read(ow(), null, 1200);
  },
  oath: 'NO, FILM IT', oathText: 'Juramento: ¿subirías una de las criaturas que brillan para el acuario del pueblo? Elegimos NO, FILMARLA.',
  power: 'Mar adentro, buceando, puedes encontrar VIDA DE LAS PROFUNDIDADES.',
  async after(st) {
    await say('Volvemos al mar profundo a buscarla.', 3.5, 'el poder nuevo');
    for (let t = 0; t < 5 && !isEnc(); t++) {
      if (!(await snorkelFar(st))) break;
      await dive(() => isEnc() || H.top()?.pages, 60);
      if (H.top()?.pages) await pages(1500);
      if (isEnc()) { caption('Una criatura de las profundidades: brilla para cazar, comunicarse o esconderse. ¿Cuál es su regla?', 'el poder nuevo'); await full(() => H.encounter()); break; }
      if (H.top()?.constructor?.name === 'UnderwaterScene') await H.press('b', 60, 600);
      await read(ow(), null, 1000);
    }
  },
  end: 'Bajo el agua el aire es limitado: cada paso cuenta.' });

// ---- driving an encounter by hand (the vet tour)
async function encWait(e, perMsg = 1300) {
  for (let n = 0; n < 80 && H.top() === e && e.mode !== 'menu'; n++) {
    if (e.mode === 'msg') { await new Promise((r) => setTimeout(r, perMsg)); await H.press('a', 50, 150); } else await sleep(60);
  }
  while (H.top() !== e && H.top()?.pages) await pages(perMsg);
}
async function encMenu(e, idx) {
  let s = 0;
  while (e.menuIdx !== idx && s++ < 8) {
    const r = Math.floor(e.menuIdx / 2), c = e.menuIdx % 2, tr = Math.floor(idx / 2), tc = idx % 2;
    await H.press(r < tr ? 'down' : r > tr ? 'up' : c !== tc ? 'right' : 'down', 40, 160);
  }
  await new Promise((r) => setTimeout(r, 400));
  await H.press('a', 60, 300);
}
async function encLeave(e) {
  if (H.top() === e) { await encWait(e, 400); await encMenu(e, 5); }
  for (let s = 0; s < 80 && (H.top() === e || H.top()?.pages); s++) { if (H.top()?.pages || e.mode === 'msg') await H.press('a', 50, 150); else await sleep(80); }
}
const MED_FOR = { flu: 'fluTonic', parasites: 'dewormer', injury: 'splint', blight: 'fungicide' };

TOURS.vet = guildTour('vet', { seed: 172, title: 'GREMIO DE VETERINARIA', shop: 'un refugio de animales (ANIMAL SHELTER)',
  clue: 'En una canasta, un animalito tose, estornuda y duerme todo el día. No ha tocado su agua.',
  riddle: 'El cuidador: "Tose, estornuda y solo duerme. ¿Qué crees que tiene?" Respuesta: GRIPE (FLU).',
  right: 'FLU',
  task: 'Prueba de campo: CURAR a DOS criaturas enfermas en estado salvaje. Primero EXAMINAR (síntomas → diagnóstico), después la medicina correcta.',
  async field(st, gs) {
    const M = await import('../src/gen/medicine.js');
    const o = ow(), p = o.player, cured = () => (st.medicine?.cured || 0) - (gs().base?.cured || 0);
    // 1. a region where many animals are sick
    let zone = null;
    for (let r = 0; r < 6 && !zone; r++) for (let dx = -r; dx <= r && !zone; dx++) for (let dy = -r; dy <= r && !zone; dy++) {
      const rx = Math.floor(p.x / 64) + dx, ry = Math.floor(p.y / 64) + dy;
      if (M.outbreakAt(st.seed, rx * 64, ry * 64)) zone = { x: rx * 64 + 32, y: ry * 64 + 32 };
    }
    caption('Los animales enfermos son raros… salvo en zonas de BROTE, donde enferman muchos de lo mismo. Vamos a buscar una.', '4 · prueba de campo');
    if (!zone) throw new Error('no outbreak nearby');
    await H.travelTo(zone.x, zone.y, 'outbreak', (x, y) => !!M.outbreakAt(st.seed, x, y) && !!HAB_TILE[o.world.tile(x, y)]);
    let disease = null, bought = false;
    for (let k = 0; k < 60 && cured() < 2; k++) {
      // walk in wild habitat until something turns up
      if (!isEnc()) {
        caption(cured() ? `Curados: ${cured()} de 2. Buscamos otro animal enfermo…` : 'Caminamos por el pasto: los animales aparecen al azar.', '4 · prueba de campo');
        await wander(() => isEnc() || (H.top() !== o && !H.top()?.pages), 40);
        if (!isEnc()) { if (H.top() !== o) await read(o, choose('LEAVE', 'BACK', 'NO')); continue; }
      }
      const e = H.top();
      await encWait(e, 900);
      const sick = e.group.some((i) => i.sick);
      if (!sick) { caption('Este está sano: seguimos buscando.', '4 · prueba de campo'); await encLeave(e); continue; }
      caption('¡Uno está enfermo! BAG > EXAMINE muestra un síntoma nuevo cada vez; el diagnóstico se estrecha hasta quedar uno.', '4 · diagnosticar');
      for (let x = 0; x < 6 && e.sickOne() && M.diagnoses(e.sickOne().symptoms).length > 1; x++) {
        await encMenu(e, 4); await pick('EXAMINE'); await encWait(e, 1500);
      }
      const ind = e.sickOne();
      if (!ind) { await encLeave(e); continue; }
      disease = ind.sick;
      const med = MED_FOR[disease], have = (st.items?.[med] || 0) > 0;
      if (!have) {
        caption(`Diagnóstico: ${M.DISEASES[disease].name}. No tenemos la medicina: la compramos en la FARMACIA del mercado más cercano.`, '5 · la medicina');
        await new Promise((r) => setTimeout(r, 4500));
        await encLeave(e);
        if (bought) break;
        // nearest town with a market
        let best = null;
        for (let rx = -4; rx <= 4; rx++) for (let ry = -4; ry <= 4; ry++) {
          const t = o.world.node(Math.floor(p.x / 64) + rx, Math.floor(p.y / 64) + ry)?.town, b = t?.buildings?.find((b) => b.shop);
          if (b) { const d = Math.hypot(t.x - p.x, t.y - p.y); if (!best || d < best.d) best = { t, b, d }; }
        }
        const back = { x: p.x, y: p.y };
        const shop = await goTo(best.t, best.b, 'market');
        await H.talk(shop, 'clerk'); await pages();
        await pick('PHARMACY');
        await pages(1800);
        for (let w = 0; w < 30 && !H.top()?.items; w++) await sleep(100);
        caption(`La farmacia: cada medicina dice qué enfermedad cura y sus síntomas. Compramos dos de la que cura ${M.DISEASES[disease].name}.`, '5 · la medicina');
        const L = H.top(), j = L.items.findIndex((it) => it?.id === med);
        for (let n = 0; n < 2; n++) {
          let s2 = 0; while (L.cursor !== j && s2++ < 20) await H.press(L.cursor < j ? 'down' : 'up', 40, 140);
          await new Promise((r) => setTimeout(r, 1500));
          await H.press('a', 60, 500);
          const L2 = H.top(); if (L2?.items) Object.assign(L, { cursor: L2.cursor });
        }
        bought = true;
        await read(shop, choose('BACK', 'BYE'));
        await H.leave(shop);
        caption(`Con la medicina, de vuelta a la zona del brote.`, '5 · la medicina');
        await H.travelTo(back.x, back.y, 'outbreak');
        continue;
      }
      caption(`Diagnóstico seguro: ${M.DISEASES[disease].name}. BAG > TREAT con la medicina que la cura.`, '6 · curar');
      await encMenu(e, 4); await pick('TREAT');
      const R2 = (await import('../src/gen/techdata.js')).RECIPES.find((r) => r.id === med);
      await pick(R2.name.slice(0, 5));
      await encWait(e, 1600);
      await encLeave(e);
    }
    caption(`Curados: ${cured()} de 2.`, '4 · prueba de campo');
    await new Promise((r) => setTimeout(r, 2500));
  },
  oath: 'A FEW FIRST', oathText: 'Juramento: un granjero quiere probar una medicina nueva en todo su rebaño a la vez. Aconsejamos POCOS PRIMERO, Y OBSERVAR.',
  power: 'En el refugio se abre la SALA: llegan criaturas enfermas y estudias los PARÁSITOS que viven en ellas.',
  end: 'Diagnosticar antes de tratar: cada síntoma descarta enfermedades.' });

// Run one tour from a new game, recorded.
export async function tour(id, { speed = 2, bitrate = 450000 } = {}) {
  const T0 = TOURS[id];
  if (!T0) throw new Error(`no tour for ${id}`);
  A.state.stopped = false;
  A.state.quick = true;
  await A.newGame(T0.seed);
  for (let i = 0; i < 10 && g().scenes.length > 1; i++) g().pop();
  start({ speed, bitrate });
  let err = null;
  try { await T0.run(); } catch (e) { err = e.message; console.error(e); }
  A.state.quick = false;
  const out = await stop(`guild-${id}.webm`);
  return { ...out, err, log: A.state.log.slice(-8) };
}
// For building new tours step by step in the console.
export const steps = { goTo, useTile, guildTown, read, pick, pages, wander, choose, say };
