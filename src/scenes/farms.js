// FARMS: the species you know well enough to keep (farm / garden) or to
// protect (reserve). Opened from the start menu.
import { span } from '../clock.js';
import { ChoiceScene } from './dialog.js';
import { ListScene, wrapTo } from './biotech.js';
import { audio } from '../audio.js';
import { logEvent } from '../ecd/model.js';
import { saveGame } from '../save.js';
import { withPronoun } from '../gen/pronouns.js';
import { hash32 } from '../rng.js';
import { speciesById, branchOf } from '../species.js';
import { remnantName } from '../remnants.js';
import { stewardKnowledge, stewardOf, establish, release, kindName, countKind, nextYield, yieldEvery,
  MAX_FARMS, MAX_RESERVES, FARM_COST, STIPEND } from '../gen/farming.js';

const MUTED = '#736e62', GOOD = '#357d35', BAD = '#b04030', BLUE = '#2a6e9a';

const HOW = [
  'Once you have published every behaviour of a species, you know what it eats, how it courts and where it settles: enough to look after it.',
  'Some species can be FARMED (plants in a GARDEN). They breed in your care and give their PART and ESSENCE while you travel. Breeding also needs their sequenced DNA. Farm stock is bred in care: never taken from the wild.',
  'Wild creatures live in protected zones of the NATIONAL PARKS. WILD ONLY species (dangerous, too shy, or in need of a big territory) can only be looked after there, as a RESERVE, with a park RANGER and by the park\'s rules: no captures, no cages; they breed wild, the ranger counts them, and you only receive what they shed.',
  `You can keep ${MAX_FARMS} farms or gardens and ${MAX_RESERVES} reserves. RELEASE one to make room.`,
];

// The park ranger who watches a reserve (one per species, always the same).
const RANGERS = ['Ama', 'Bodhi', 'Celia', 'Dov', 'Esi', 'Farid', 'Greta', 'Hemi', 'Ilse', 'Jonas', 'Kiri', 'Luca', 'Mele', 'Noor', 'Oren', 'Paz'];
export const rangerOf = (st, sp) => `Ranger ${RANGERS[hash32(st.seed, sp.family, sp.tier, 5151) % RANGERS.length]}`;

export function openFarms(game) {
  const st = game.state;
  // Species you have studied, best known first; the ones you keep on top.
  const list = () => Object.keys(st.journal || {})
    .map((id) => speciesById(st.seed, id))
    .map((sp) => ({ sp, k: stewardKnowledge(st, sp), on: stewardOf(st, sp.id) }))
    .filter((x) => x.k.done > 0 || x.on)
    .sort((a, b) => (!!b.on - !!a.on) || (b.k.ready - a.k.ready) || (b.k.done / b.k.total - a.k.done / a.k.total));

  const open = (cursor = 0) => {
    const items = [...list(), 'how'];
    if (items.length === 1) {
      game.say(['You do not know any species well enough yet.', ...HOW.slice(0, 1), 'Publish behaviours at a FIELD STATION to get started.']);
      return;
    }
    game.push(new ListScene(game, {
      title: `FARMS ${countKind(st, 'farm')}/${MAX_FARMS}  RESERVES ${countKind(st, 'reserve')}/${MAX_RESERVES}`, items, cursor: Math.min(cursor, items.length - 1),
      row: (it) => {
        if (it === 'how') return { name: 'HOW?', sub: 'farms and reserves' };
        const { sp, k, on } = it;
        if (on) return { sp, name: sp.name, sub: `${kindName(sp, on.kind)} · next in ${span(nextYield(st, on))}${on.held ? ` · ${on.held} parcel${on.held > 1 ? "s" : ""} waiting` : ""}`, subColor: GOOD };
        if (k.ready) return { sp, name: sp.name, sub: `ready: ${k.farm ? kindName(sp, 'farm') : 'RESERVE'}`, subColor: BLUE };
        return { sp, name: sp.name, sub: `behaviours ${k.done}/${k.total}${k.needDna && !k.dna ? ' · DNA' : ''}` };
      },
      detail: (ui, it) => {
        if (it === 'how') { let y = 9; for (const l of HOW.slice(0, 3)) y = wrapTo(ui, l, y, 4.5) + 2; return; }
        const { sp, k, on } = it;
        let y = wrapTo(ui, sp.name.toUpperCase(), 9, 5);
        y = wrapTo(ui, k.farm ? (sp.kind === 'plant' ? 'CAN BE GROWN' : 'CAN BE FARMED') : 'WILD ONLY', y + 1, 4.5, k.farm ? GOOD : BAD);
        y = wrapTo(ui, k.reason, y + 1, 4.5);
        y += 2;
        if (on) {
          const kinds = on.kind === 'farm' ? `${remnantName(sp, 'part')} or ${remnantName(sp, 'essence')}, in turn` : branchOf(sp)?.id === 'fossil' ? `minerals, +${STIPEND} cr` : `mostly ${remnantName(sp, 'part')}, +${STIPEND} cr`;
          y = wrapTo(ui, `Your ${kindName(sp, on.kind).toLowerCase()} gives ${kinds} every ${span(yieldEvery(on.kind)).replace("about ", "")} or so of travel.`, y, 4.5, BLUE);
          wrapTo(ui, `Given so far: ${on.n}. A: release`, y + 1, 4.5, MUTED);
          return;
        }
        y = wrapTo(ui, `behaviours ${k.done}/${k.total}`, y, 4.5, k.done === k.total ? GOOD : BAD);
        if (k.needDna) y = wrapTo(ui, `DNA sequenced: ${k.dna ? 'yes' : 'no'}`, y, 4.5, k.dna ? GOOD : BAD);
        if (k.farm) y = wrapTo(ui, `cost: ${FARM_COST} cr`, y, 4.5, (st.money ?? 0) >= FARM_COST ? GOOD : BAD);
        if (k.ready) wrapTo(ui, `A: start a ${k.farm ? kindName(sp, 'farm') : 'RESERVE'}`, y + 2, 4.5, BLUE);
      },
      onSelect: (it, j) => {
        if (it === 'how') return game.say(HOW, () => open(j));
        const { sp, k, on } = it;
        if (on) return confirmRelease(sp, on, j);
        if (!k.ready) {
          const need = [k.done < k.total ? `publish ${k.total - k.done} more behaviour${k.total - k.done > 1 ? 's' : ''}` : '', k.needDna && !k.dna ? 'sequence its DNA' : ''].filter(Boolean).join(' and ');
          return game.say(`Not yet: ${need} first.`, () => open(j));
        }
        const err = establish(st, sp);
        if (err) return game.say(err, () => open(j));
        const on2 = stewardOf(st, sp.id);
        audio.sfx('fanfare');
        logEvent(st, `Started a ${kindName(sp, on2.kind).toLowerCase()} for the ${sp.name}`);
        saveGame(st);
        game.say(on2.kind === 'farm'
          ? [`You set up a ${kindName(sp, 'farm').toLowerCase()} for the ${sp.name}, using everything you know about what it eats and where it settles.`, `Every ${span(yieldEvery('farm')).replace("about ", "")} or so of travel it gives you ${remnantName(sp, 'part')} or ${remnantName(sp, 'essence')}, by the post, anywhere on this continent. (Across the sea, it waits for you at any FIELD STATION.)`]
          : [`The ${sp.name}'s home becomes a protected zone of the national park. Its ranger, ${withPronoun(rangerOf(st, sp))}, meets you there.`,
            branchOf(sp)?.id === 'fossil' ? '"Park rules: nothing leaves the fossil bed without a record of where it lay. I keep the collectors out."' : '"Park rules: no captures and no cages. They breed wild, here, in their own time. I count them and keep poachers out."',
            `"Every ${span(yieldEvery('reserve')).replace("about ", "")} or so I will send you what they shed (for a fossil bed, the loose rocks around it). I count them; you write up the park report from my counts, with both our names on it, and the park trust pays you ${STIPEND} cr for it."`], () => open(j));
      },
    }));
  };

  const confirmRelease = (sp, on, j) => game.push(new ChoiceScene(game, {
    // the safe choice comes first and holds the cursor (cycle 64): a quick
    // double press must never undo hours of work (Shneiderman: permit easy
    // reversal; Norman 2013 on slips), as in the title screen and quests
    x: 100, y: 4, w: 72, size: 7, lineH: 13, options: ['KEEP', 'RELEASE'],
    onCancel: () => open(j),
    onSelect: (i) => {
      if (i !== 1) return open(j);
      release(st, sp.id);
      game.say(on.kind === 'farm' ? `You release the ${sp.name} back into the wild. The ${kindName(sp, 'farm').toLowerCase()} is free for another species.` : `You hand the ${sp.name} reserve over to the rangers for good. You can start another reserve.`, () => open(j));
    },
  }));

  open(0);
}
