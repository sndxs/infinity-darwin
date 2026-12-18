// The field journal: every species seen, its behaviours, lineage and genome.
import { HABITATS, localName } from '../species.js';
import { DISC_INFO, speciesById, getSpecies } from '../species.js';
import { behaviourFor, INDIVIDUALS_NEEDED, evidenceNeeded, ruleOf, speciesBehaviours, nextSample, paperTier, SAMPLE_TIERS } from '../behaviours.js';
import { geneticsOf, chromosomeCount, ploidyName, similarity, diversityOf, BASES_4, BASES_6 } from '../genetics.js';
import { specimenSprite, silhouette } from '../sprites.js';
import { discSummary } from '../ecd/model.js';
import { evidenceGoal } from '../noise.js';
import { MUTED, INK } from '../ui.js';
import { evidence, once, logEvent } from '../ecd/model.js';
import { speak } from '../prefs.js';

const ROWS = 6;
const GREEN = '#00805a'; // colour-blind safe (cycle 56)

export class JournalScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    const st = game.state;
    this.list = Object.keys(st.journal)
      .map((id) => ({ sp: speciesById(st.seed, id), e: st.journal[id] }))
      .sort((a, b) => a.sp.family - b.sp.family || a.sp.tier - b.sp.tier);
    this.cursor = 0;
    this.detail = false;
    this.page = 0;
  }
  // READ ALOUD (cycle 101): the journal described in words, once per view
  voice() {
    const key = `${this.detail}:${this.cursor}:${this.page}`;
    if (this.said === key || !this.list.length) return;
    this.said = key;
    const { sp, e } = this.list[this.cursor];
    if (!this.detail) return speak(`${sp.name}. Seen ${e.seen} times.${this.game.state.focus?.includes(sp.id) ? ' Focus.' : ''}`);
    if (this.page === 1) return speak(`${sp.name}, genome. ${e.dna?.inds?.length || 0} DNA samples analysed.`);
    const parts = speciesBehaviours(sp).map((k) => {
      const B = behaviourFor(sp, k), rec = e.beh?.[k];
      if (!rec || (!rec.obs?.length && rec.status !== 'done')) return 'one behaviour not observed yet';
      const what = B.label(sp).toLowerCase();
      if (rec.status === 'done') return `${what}: established, ${B.ruleText(sp, ruleOf(sp, k))}`;
      if (rec.status === 'claim') return `${what}: awaiting peer review`;
      if (rec.hyp) return `${what}: your hypothesis, ${B.ruleText(sp, rec.hyp)}`;
      return `${what}: ${rec.obs.length} observations, no hypothesis yet`;
    });
    speak(`${sp.name}. ${parts.join('. ')}.`);
  }
  update() {
    const inp = this.game.input, n = this.list.length;
    this.voice();
    if (this.detail) {
      if (inp.pressed('left') || inp.pressed('right')) {
        this.page ^= 1;
        const { sp, e } = this.list[this.cursor];
        const st = this.game.state;
        const anc = sp.tier > 0 ? getSpecies(st.seed, sp.family, sp.tier - 1) : null;
        if (this.page === 1 && e.dna?.inds?.length && anc && st.journal[anc.id]?.dna?.inds?.length && once(st, `lineage:${sp.id}`)) {
          evidence(st, 'lineage_view', true, `${sp.name} vs ${anc.name}`);
        }
      }
      if (inp.pressed('up') && this.cursor > 0) this.cursor--;
      if (inp.pressed('down') && this.cursor < n - 1) this.cursor++;
      if (inp.pressed('b')) this.detail = false;
      return;
    }
    if (inp.pressed('b') || inp.pressed('start')) { this.game.pop(); return; }
    if (!n) return;
    if (inp.pressed('up')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.pressed('a')) { this.detail = true; this.page = 0; }
    // FOCUS: only focus species appear in encounters (none set = all species)
    if (inp.pressed('right') || inp.pressed('left')) {
      const st = this.game.state, id = this.list[this.cursor].sp.id;
      st.focus ||= [];
      const i = st.focus.indexOf(id);
      if (i >= 0) st.focus.splice(i, 1); else st.focus.push(id);
      logEvent(st, `${i >= 0 ? 'Removed' : 'Set'} FOCUS on ${this.list[this.cursor].sp.name}`);
      if (i < 0 && once(st, 'focusTip')) this.game.say(['FOCUS set! From now on only your FOCUS species appear in encounters, so you save time on species you are done with.', 'Where none of them lives, nothing appears: check their habitat in the journal. Press < or > again to remove the FOCUS.']);
    }
  }

  draw(g) {
    g.fillStyle = '#f8f4e8';
    g.fillRect(0, 0, 176, 144);
  }

  drawUI(ui) {
    ui.box(0, 0, 176, 144);
    if (!this.list.length) {
      ui.text('FIELD JOURNAL', 8, 6);
      ui.text('No entries yet. Walk through tall grass', 8, 30, { size: 6 });
      ui.text('to find your first specimen!', 8, 40, { size: 6 });
      return;
    }
    if (this.detail) {
      const item = this.list[this.cursor];
      if (this.page === 0) this.drawOverview(ui, item); else this.drawDNA(ui, item);
      ui.text(`< ${this.page === 0 ? 'BEHAVIOUR' : 'GENOME'} >   up/down: species   B: back`, 88, 136, { size: 5, align: 'center', color: MUTED });
      return;
    }
    const docs = this.list.filter((x) => x.e.documented).length;
    ui.text('FIELD JOURNAL', 8, 6);
    ui.text(`${docs} described / ${this.list.length} seen`, 168, 8, { size: 6, align: 'right', color: MUTED });
    const start = Math.max(0, Math.min(this.cursor - 2, this.list.length - ROWS));
    for (let k = 0; k < ROWS && start + k < this.list.length; k++) {
      const { sp, e } = this.list[start + k];
      const y = 20 + k * 19;
      ui.sprite(e.documented ? specimenSprite(sp) : silhouette(sp), 22, y + 17, 18);
      ui.text(sp.name, 36, y + 1, { size: 7 });
      ui.text(`${sp.disc} · split ${sp.tier}`, 36, y + 10, { size: 5, color: DISC_INFO[sp.disc].color });
      if (this.game.state.focus?.includes(sp.id)) ui.text('FOCUS', 36 + ui.measure(sp.name, 7) + 4, y + 2, { size: 5, color: '#c04a10' });
      const behs = speciesBehaviours(sp);
      const done = behs.filter((b) => e.beh?.[b]?.status === 'done').length;
      ui.text(`${done}/${behs.length} behaviours`, 168, y + 2, { size: 5, align: 'right', color: done ? GREEN : MUTED });
      ui.text(e.dna?.inds?.length ? 'DNA done' : 'no DNA', 168, y + 10, { size: 5, align: 'right', color: e.dna?.inds?.length ? GREEN : MUTED });
      if (start + k === this.cursor) ui.cursor(5, y + 4);
    }
    const nf = this.game.state.focus?.length || 0;
    ui.text(`A: details   <>: focus${nf ? ` (${nf} set)` : ''}   B: close`, 88, 135, { size: 5, align: 'center', color: MUTED });
  }

  drawOverview(ui, { sp, e }) {
    const st = this.game.state;
    ui.sprite(e.documented ? specimenSprite(sp) : silhouette(sp), 32, 54, 48);
    ui.text(sp.name, 64, 7);
    // the scientific name exists once YOU describe it (a published paper);
    // before that, only what the locals call it
    ui.text(e.documented ? sp.sci : `locals: "${localName(sp)}"`, 64, 18, { size: 5, color: MUTED });
    ui.text(`${sp.disc.toUpperCase()} · SPLIT ${sp.tier}`, 64, 26, { size: 6, color: DISC_INFO[sp.disc].color });
    ui.text(`Seen ${e.seen}x · ${e.inds || e.seen} individuals`, 64, 35, { size: 5 });
    const anc = sp.tier > 0 ? getSpecies(st.seed, sp.family, sp.tier - 1) : null;
    const desc = getSpecies(st.seed, sp.family, sp.tier + 1);
    ui.text(`Older relative: ${anc ? (st.journal[anc.id] ? anc.name : '???') : 'none known'}`, 64, 42, { size: 5, color: MUTED });
    ui.text(`Newer relative: ${st.journal[desc.id] ? desc.name : '??? (look farther away)'}`, 64, 49, { size: 5, color: MUTED });

    ui.text('BEHAVIOURS', 8, 60, { size: 5, color: MUTED });
    // where to find it: the habitat it lives in and towns near sightings
    if (sp.kind !== 'plant') {
      const hab = Object.keys(e.habitats || {})[0];
      const where = hab ? `Lives in ${HABITATS[hab].name}${e.places?.length ? ` · near ${e.places.slice(-2).join(', ')}` : ''}` : 'Habitat: not recorded yet';
      ui.text(where, 168, 60, { size: 5, align: 'right', color: hab ? '#2a6e9a' : MUTED });
    }
    const degree = discSummary(st, sp.disc).level;
    const { need, inds: indsNeed } = evidenceGoal(sp, evidenceNeeded(sp, degree), INDIVIDUALS_NEEDED);
    let y = 68;
    for (const key of speciesBehaviours(sp)) {
      const B = behaviourFor(sp, key), rec = e.beh?.[key];
      let status, text = '', color = MUTED;
      if (!rec || !rec.obs?.length && rec.status !== 'done') { status = '???'; text = 'Not observed yet.'; }
      else if (rec.status === 'done') {
        const goal = nextSample(rec);
        status = `PAPER n=${SAMPLE_TIERS[paperTier(rec)]}${goal ? ` · next ${Math.min(rec.inds.length, goal)}/${goal}` : ''}`;
        color = GREEN; text = B.ruleText(sp, ruleOf(sp, key));
      }
      else if (rec.status === 'claim') { status = 'AWAITING PEER REVIEW'; color = '#2a6dc6'; text = B.ruleText(sp, rec.hyp); }
      else if (rec.hyp) { status = `HYPOTHESIS ${Math.min(rec.conf, need)}/${need} · inds ${rec.inds.length}/${indsNeed}`; color = INK; text = B.ruleText(sp, rec.hyp); }
      else { status = `${rec.obs.length} observations`; text = 'No hypothesis yet.'; }
      ui.text(status === '???' ? '???' : B.label(sp), 8, y, { size: 6 });
      if (status !== '???') ui.text(status, 168, y + 1, { size: 5, align: 'right', color });
      ui.wrap(text, 156, 5).slice(0, 2).forEach((l, k) => ui.text(l, 12, y + 8 + k * 6, { size: 5, color: status === '???' ? MUTED : INK }));
      y += 17 + (ui.wrap(text, 156, 5).length > 1 ? 4 : 0);
    }
  }

  drawDNA(ui, { sp, e }) {
    const st = this.game.state;
    ui.text(`GENOME · ${sp.name}`, 8, 5, { size: 7 });
    const n = e.dna?.inds?.length || 0;
    if (!n) {
      const pending = (st.samples || []).filter((s) => s.sp === sp.id).length;
      ui.wrap('No DNA analysed yet. Use SAMPLE during an encounter (needs a DNA SWAB), then visit a FIELD STATION to sequence it.', 156, 6)
        .forEach((l, k) => ui.text(l, 10, 30 + k * 10, { size: 6 }));
      if (pending) ui.text(`${pending} sample${pending > 1 ? 's' : ''} waiting for analysis.`, 10, 80, { size: 6, color: '#2a6dc6' });
      return;
    }
    const g = geneticsOf(sp);
    const rect = (x, y, w, h, c) => ui.rect(x, y, w, h, c);
    drawKaryotype(rect, sp, g, 8, 18);
    drawBarcode(rect, g, 16, 76);
    ui.text(`${n} sample${n > 1 ? 's' : ''}`, 168, 7, { size: 5, align: 'right', color: MUTED });
    ui.text(`2n = ${chromosomeCount(g)} (${ploidyName(g)}) · ${g.helix} helix · ${g.sizeMb} Mb · ${g.bases}-base code`, 8, 66, { size: 5 });
    ui.text('TRAITS', 8, 87, { size: 5, color: MUTED });
    g.features.slice(0, 3).forEach((f, k) => ui.text(`· ${f}`, 12, 94 + k * 7, { size: 5 }));
    let y = 116;
    if (n >= 3) ui.text(`Genetic diversity: ${diversityOf(sp).toFixed(1)}%`, 168, 87, { size: 5, align: 'right' });
    else ui.text(`diversity: need ${3 - n} more sample${3 - n > 1 ? 's' : ''}`, 168, 87, { size: 5, align: 'right', color: MUTED });
    if (sp.tier > 0) {
      const anc = getSpecies(st.seed, sp.family, sp.tier - 1);
      if (st.journal[anc.id]?.dna?.inds?.length) {
        ui.text(`vs older relative ${anc.name}: ${similarity(g, geneticsOf(anc))}% identical`, 8, y, { size: 5, color: '#2a6dc6' });
        ui.wrap(`Changes: ${g.events.join(', ')}`, 158, 5).slice(0, 2).forEach((l, k) => ui.text(l, 8, y + 7 + k * 6, { size: 5 }));
      } else ui.text('Sequence its older relative to compare genomes.', 8, y, { size: 5, color: MUTED });
    } else ui.text('Ancestral genome: the root of this family.', 8, y, { size: 5, color: MUTED });
  }
}

// Chromosomes drawn as banded bars, grouped in sets (pairs for diploids).
export function drawKaryotype(rect, sp, gen, x0, y0) {
  const n = gen.lengths.length;
  let bw = 3, gap = 4;
  let groupW = gen.ploidy * (bw + 1) + gap;
  if (groupW * n > 160) { bw = 2; gap = 3; groupW = gen.ploidy * (bw + 1) + gap; }
  const perRow = Math.max(1, Math.floor(160 / groupW));
  const rows = Math.ceil(n / perRow);
  const maxH = rows > 1 ? 18 : 38;
  const rowW = Math.min(n, perRow) * groupW - gap;
  const xs = x0 + Math.round((160 - rowW) / 2);
  gen.lengths.forEach((len, i) => {
    const row = Math.floor(i / perRow);
    const gx = xs + (i % perRow) * groupW;
    const h = Math.round((len / 140) * (maxH - 4)) + 4;
    const cy = y0 + row * (maxH + 4);
    const cen = Math.round(h * 0.38);
    for (let c = 0; c < gen.ploidy; c++) {
      const x = gx + c * (bw + 1);
      for (let yy = 0; yy < h; yy++) {
        if (yy === cen) { rect(x + 1, cy + yy, bw - 1, 1, sp.dark); continue; }
        rect(x, cy + yy, bw, 1, (yy + i) % 5 === 0 ? sp.dark : sp.color);
      }
    }
  });
}

export function drawBarcode(rect, gen, x, y) {
  const pal = gen.bases === 6 ? BASES_6 : BASES_4;
  rect(x - 1, y - 1, gen.code.length * 3 + 2, 10, INK);
  gen.code.forEach((b, i) => rect(x + i * 3, y, 3, 8, pal[b]));
}
