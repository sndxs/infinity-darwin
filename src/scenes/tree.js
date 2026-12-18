// The TREE OF LIFE: every family you have met, as branches of one tree that
// grow generation by generation. Shown at field stations.
//   o  seen          ●  described          ◉  DNA sequenced
//   a thick green link joins two neighbouring generations sequenced with DNA
//   (a lineage link); a thin line is a relationship you have not confirmed yet.
import { speciesById, getSpecies, DISCIPLINES, DISC_INFO, PLANT_BASE, TIER_DISTANCE, isPlantFamily, branchOf } from '../species.js';
import { variantFreq } from '../noise.js';
import { INK, MUTED } from '../ui.js';
import { speak } from '../prefs.js';

const GREEN = '#2e9a4a', GREY = '#b8b0a0';
const X0 = 22, DX = 11, Y0 = 24, DY = 9, ROWS = 9, COLS = 14;

export class TreeScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    this.build();
    this.row = 0;
    this.tier = this.rows[0]?.seen[0] ?? 0;
    this.top = 0;
    this.left = 0;
  }

  // One row per family seen, grouped by discipline (animals, then plants).
  build() {
    const st = this.game.state, fams = new Map();
    for (const id of Object.keys(st.journal || {})) {
      const sp = speciesById(st.seed, id);
      if (!sp) continue;
      if (!fams.has(sp.family)) fams.set(sp.family, { family: sp.family, disc: sp.disc, plant: isPlantFamily(sp.family), branch: branchOf(sp)?.name || null, fixed: !!branchOf(sp)?.fixed, seen: [] });
      fams.get(sp.family).seen.push(sp.tier);
    }
    const order = (f) => (f.branch ? 100 + f.family : DISCIPLINES.indexOf(f.disc) * 10 + (f.plant ? 5 : 0));
    this.rows = [...fams.values()].sort((a, b) => order(a) - order(b) || a.family - b.family);
    for (const r of this.rows) { r.seen.sort((a, b) => a - b); r.max = r.seen[r.seen.length - 1]; r.last = r.fixed ? r.max : r.max + 1; } // one species (humans): no later generation
    this.maxTier = Math.max(0, ...this.rows.map((r) => r.max));
    const seqd = (f, t) => !!st.journal[getSpecies(st.seed, f, t).id]?.dna?.inds?.length;
    this.seqd = seqd;
    this.links = 0;
    for (const r of this.rows) for (let t = 0; t < r.max; t++) if (seqd(r.family, t) && seqd(r.family, t + 1)) this.links++;
  }

  update() {
    const inp = this.game.input, n = this.rows.length;
    if (inp.pressed('b') || inp.pressed('start')) { this.game.pop(); return; }
    if (!n) { if (inp.pressed('a')) this.game.pop(); return; }
    if (inp.pressed('up')) this.row = (this.row + n - 1) % n;
    if (inp.pressed('down')) this.row = (this.row + 1) % n;
    const r = this.rows[this.row];
    if (inp.pressed('left')) this.tier = Math.max(0, this.tier - 1);
    if (inp.pressed('right')) this.tier = Math.min(r.last, this.tier + 1);
    this.tier = Math.min(this.tier, r.last);
    // READ ALOUD (cycle 105): the species under the cursor, or that it is unknown
    const key = `${this.row}:${this.tier}`;
    if (this.said !== key) {
      this.said = key;
      const st = this.game.state, sp = getSpecies(st.seed, r.family, this.tier), known = !!st.journal[sp.id];
      speak(`${r.disc} family, split ${this.tier}: ${known ? `${sp.name}${this.seqd(r.family, this.tier) ? ', DNA sequenced' : ''}` : 'not found yet'}.`);
    }
    if (this.row < this.top) this.top = this.row;
    if (this.row >= this.top + ROWS) this.top = this.row - ROWS + 1;
    if (this.tier < this.left) this.left = this.tier;
    if (this.tier >= this.left + COLS) this.left = this.tier - COLS + 1;
  }

  draw(g) { g.fillStyle = '#f8f4e8'; g.fillRect(0, 0, 176, 144); }

  line(ui, x1, y1, x2, y2, color, w = 1, dash = null) {
    const c = ui.ctx, s = ui.scale;
    c.save();
    c.strokeStyle = color;
    c.lineWidth = w * s;
    if (dash) c.setLineDash(dash.map((d) => d * s));
    c.beginPath();
    c.moveTo(x1 * s, y1 * s);
    c.lineTo(x2 * s, y2 * s);
    c.stroke();
    c.restore();
  }

  dot(ui, x, y, r, fill, stroke, w = 1) {
    const c = ui.ctx, s = ui.scale;
    c.save();
    c.beginPath();
    c.arc(x * s, y * s, r * s, 0, Math.PI * 2);
    if (fill) { c.fillStyle = fill; c.fill(); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = w * s; c.stroke(); }
    c.restore();
  }

  drawUI(ui) {
    const st = this.game.state;
    ui.box(0, 0, 176, 144);
    const nSp = Object.keys(st.journal || {}).length;
    ui.text('TREE OF LIFE', 8, 5, { size: 7 });
    ui.text(`${this.rows.length} families · ${nSp} species · ${this.links} DNA links`, 168, 7, { size: 5, align: 'right', color: MUTED });
    if (!this.rows.length) {
      ui.wrap('Your tree is empty. Every species you meet becomes a leaf; sequence relatives at a field station to join the branches.', 150, 6)
        .forEach((l, i) => ui.text(l, 12, 50 + i * 10, { size: 6 }));
      return;
    }
    // generation ruler
    for (let c = 0; c < COLS; c++) {
      const t = this.left + c;
      if (t > this.maxTier + 1) break;
      if (t % 5 === 0 || c === 0) ui.text(`${t}`, X0 + c * DX, 15, { size: 4, align: 'center', color: MUTED });
    }
    const vis = this.rows.slice(this.top, this.top + ROWS);
    const yOf = (i) => Y0 + i * DY;
    // trunk: one common ancestor, a branch per discipline, a twig per family
    const lastY = yOf(vis.length - 1);
    this.line(ui, 5, Y0 - 3, 5, lastY, INK, 1.2);
    let i0 = 0;
    vis.forEach((r, i) => {
      if (i === vis.length - 1 || vis[i + 1].disc !== r.disc) {
        const col = DISC_INFO[r.disc].color;
        this.line(ui, 5, yOf(i0), 10, yOf(i0), INK, 1.2);
        this.line(ui, 10, yOf(i0), 10, yOf(i), col, 1.2);
        i0 = i + 1;
      }
    });
    vis.forEach((r, i) => {
      const y = yOf(i), col = DISC_INFO[r.disc].color;
      const x0 = X0 + (0 - this.left) * DX;
      this.line(ui, 10, y, Math.max(10, Math.min(x0, X0 - 4)), y, col, 1);
      // links between generations
      for (let t = Math.max(0, this.left - 1); t < Math.min(r.max, this.left + COLS - 1); t++) {
        const xa = X0 + (t - this.left) * DX, xb = xa + DX;
        const both = this.seqd(r.family, t) && this.seqd(r.family, t + 1);
        const seenBoth = r.seen.includes(t) && r.seen.includes(t + 1);
        if (both) this.line(ui, xa, y, xb, y, GREEN, 2);
        else if (seenBoth) this.line(ui, xa, y, xb, y, INK, 0.6);
        else this.line(ui, xa, y, xb, y, GREY, 0.6, [1, 1.5]);
      }
      // nodes
      for (let c = 0; c < COLS; c++) {
        const t = this.left + c;
        if (t > r.max) break;
        const x = X0 + c * DX;
        const id = getSpecies(st.seed, r.family, t).id, e = st.journal[id];
        if (!e) { this.dot(ui, x, y, 0.8, GREY); continue; }
        const dna = this.seqd(r.family, t);
        if (r.plant) {
          ui.rect(x - 2.2, y - 2.2, 4.4, 4.4, col);
          if (!e.documented) ui.rect(x - 1.2, y - 1.2, 2.4, 2.4, '#f8f4e8');
        } else this.dot(ui, x, y, 2.2, e.documented ? col : '#f8f4e8', col, 1);
        if (dna) this.dot(ui, x, y, 3.6, null, GREEN, 0.9);
        if (e.variantFound) ui.rect(x + 2, y - 4, 1.6, 1.6, '#c03030');
      }
    });
    // cursor
    const ci = this.row - this.top, cx = X0 + (this.tier - this.left) * DX, cy = yOf(ci);
    ui.rect(cx - 5, cy - 5, 10, 1, INK); ui.rect(cx - 5, cy + 4, 10, 1, INK);
    ui.rect(cx - 5, cy - 5, 1, 10, INK); ui.rect(cx + 4, cy - 5, 1, 10, INK);
    if (this.top > 0) ui.text('▲', 168, Y0 - 4, { size: 4, align: 'right', color: MUTED });
    if (this.top + ROWS < this.rows.length) ui.text('▼', 168, yOf(ROWS - 1), { size: 4, align: 'right', color: MUTED });
    this.drawInfo(ui);
  }

  drawInfo(ui) {
    const st = this.game.state, r = this.rows[this.row], t = this.tier;
    const sp = getSpecies(st.seed, r.family, t), e = st.journal[sp.id];
    const y = 108;
    ui.rect(6, y - 2, 164, 0.6, GREY);
    const col = DISC_INFO[r.disc].color;
    if (!e) {
      ui.text(`Split ${t} of this ${r.plant ? 'plant ' : ''}family: not found yet`, 8, y, { size: 6, color: col });
      ui.text(`Look about ${TIER_DISTANCE * t} tiles from the first town.`, 8, y + 9, { size: 5, color: MUTED });
    } else {
      ui.text(`${sp.name}`, 8, y, { size: 7, color: col });
      ui.text(`split ${t} · ${r.branch || r.disc}${r.plant ? ' plant' : ''}`, 168, y + 1, { size: 5, align: 'right', color: MUTED });
      const done = Object.values(e.beh || {}).filter((b) => b.status === 'done').length;
      const n = e.dna?.inds?.length || 0;
      const parts = [e.documented ? 'described' : 'seen', `${done} rule${done === 1 ? '' : 's'}`, n ? `DNA n=${n}` : 'no DNA'];
      const v = variantFreq(sp);
      if (v > 0) parts.push(e.variantFound ? `variant found (~${Math.round(v * 100)}%)` : 'variants likely');
      ui.text(parts.join(' · '), 8, y + 9, { size: 5 });
      const up = t > 0 && this.seqd(r.family, t - 1), down = this.seqd(r.family, t + 1);
      const msg = n && (up || down) ? 'DNA-confirmed link to its relatives. Longer runs of sequenced relatives make bigger papers.'
        : n ? 'Sequence its older or newer relative to join the branches.'
          : 'Swab individuals (SAMPLE) and bring the DNA to a field station.';
      ui.wrap(msg, 160, 4).slice(0, 2).forEach((l, i) => ui.text(l, 8, y + 16 + i * 6, { size: 4, color: MUTED }));
    }
    ui.text('o seen  ● described  ◉ DNA  ━ DNA link  ■ plant  B: back', 8, 136, { size: 4, color: MUTED });
  }
}
