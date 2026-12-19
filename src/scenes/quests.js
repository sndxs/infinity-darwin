// The town notice board (take adventures) and your adventure log.
import { withPronoun } from '../gen/pronouns.js';
import { ChoiceScene } from './dialog.js';
import { boardQuests, acceptQuest, questState, taskText, abandonQuest, MAX_ACTIVE } from '../gen/quests.js';
import { audio } from '../audio.js';
import { INK, MUTED } from '../ui.js';
import { T as tr } from '../i18n.js';

const REWARD = { swab: 'DNA SWABS', bait: 'BAIT', lens: 'LENS', pass: 'TRAIN PASS', panacea: 'PANACEA' };
const rewardText = (r) => Object.entries(r).map(([k, v]) => (k === 'money' ? `${v} cr`
  : k === 'journal' ? 'a journal issue'
  : k === 'items' ? Object.entries(v).map(([id, n]) => `${n} ${REWARD[id] || id.toUpperCase()}`).join(', ')
  : `${v} ${REWARD[k] || k.toUpperCase()}`)).join(', ');

export function openBoard(game, town) {
  const st = game.state;
  const Q = questState(st);
  const list = boardQuests(game.world, town, st.steps).filter((q) => !Q.done.includes(q.id) && !(q.type === 'replicate' && st.lit?.verdict?.[q.paper] && !Q.active.some((a) => a.id === q.id)));
  if (!list.length) { game.say('The notice board is empty. Come back later: new adventures are posted as time passes.'); return; }
  const pick = (cursor = 0) => game.push(new ChoiceScene(game, {
    x: 4, y: 4, w: 168, size: 6, lineH: 11, cursor,
    options: [...list.map((q) => `${Q.active.some((a) => a.id === q.id) ? `${tr('[taken]')} ` : ''}${tr(q.title)}`.slice(0, 30)), 'LEAVE'],
    drawExtra: (ui, cur) => {
      const q = list[cur];
      ui.box(0, 62, 176, 82);
      if (!q) { ui.text(`Active adventures: ${Q.active.length}/${MAX_ACTIVE}`, 8, 70, { size: 6, color: MUTED }); return; }
      let y = 67;
      ui.wrap(q.text, 160, 5).slice(0, 6).forEach((l) => { ui.text(l, 8, y, { size: 5 }); y += 7; });
      y += 2;
      ui.wrap(`${tr('TASK:')} ${tr(q.task(q.goal))}`, 160, 5).slice(0, 2).forEach((l) => { ui.text(l, 8, y, { size: 5, color: '#3a6ec8' }); y += 7; });
      ui.text(tr(`REWARD: ${rewardText(q.reward)}`).slice(0, 44), 8, Math.min(y + 1, 136), { size: 5, color: '#2a7d43' });
    },
    onSelect: (i) => {
      const q = list[i];
      if (!q) return;
      if (Q.active.some((a) => a.id === q.id)) { game.say('You already took this adventure. See QUESTS in the menu.', () => pick(i)); return; }
      if (Q.active.length >= MAX_ACTIVE) { game.say(`You can carry at most ${MAX_ACTIVE} adventures. Finish or drop one (menu > QUESTS).`, () => pick(i)); return; }
      acceptQuest(st, q);
      audio.sfx('confirm');
      game.say([`You took the adventure "${q.title}".`, q.task(q.goal)], () => pick(i));
    },
  }));
  game.say(['The NOTICE BOARD is covered in notes from local people.'], () => pick());
}

export class QuestLogScene {
  constructor(game) { this.game = game; this.opaque = true; this.cursor = 0; }
  update() {
    const inp = this.game.input, Q = questState(this.game.state);
    const n = Q.active.length;
    if (inp.pressed('b') || inp.pressed('start')) { this.game.pop(); return; }
    if (!n) { if (inp.pressed('a')) this.game.pop(); return; }
    if (inp.pressed('up')) this.cursor = (this.cursor + n - 1) % n;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % n;
    if (inp.pressed('a')) {
      const q = Q.active[this.cursor];
      this.game.push(new ChoiceScene(this.game, {
        x: 96, y: 100, w: 76, size: 6, lineH: 11, options: ['KEEP', 'DROP IT'],
        onSelect: (i) => { if (i === 1) { abandonQuest(this.game.state, q.id); this.cursor = 0; } },
      }));
    }
  }
  drawUI(ui) {
    const Q = questState(this.game.state);
    ui.box(0, 0, 176, 144);
    ui.text('ADVENTURES', 6, 5, { size: 8 });
    ui.text(`completed: ${Q.done.length}`, 170, 8, { size: 5, align: 'right', color: MUTED });
    if (!Q.active.length) {
      ui.wrap('No active adventures. Read the NOTICE BOARD in any town (next to the town square).', 160, 6).forEach((l, k) => ui.text(l, 8, 30 + k * 9, { size: 6, color: MUTED }));
      return;
    }
    let y = 22;
    Q.active.forEach((q, i) => {
      if (i === this.cursor) ui.cursor(3, y);
      ui.text(q.title.slice(0, 32), 10, y, { size: 6, color: INK });
      ui.text(tr(`from ${withPronoun(q.giver.name)}, ${q.town}`).slice(0, 48), 10, y + 8, { size: 4, color: MUTED });
      ui.wrap(taskText(q), 156, 5).slice(0, 2).forEach((l, k) => ui.text(l, 10, y + 15 + k * 7, { size: 5, color: '#3a6ec8' }));
      ui.text(`${Math.min(q.progress, q.goal)}/${q.goal}`, 170, y, { size: 6, align: 'right', color: '#2a7d43' });
      y += 38;
    });
    ui.text('A: drop an adventure   B: back', 6, 136, { size: 5, color: MUTED });
  }
}
