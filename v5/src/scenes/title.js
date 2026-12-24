import { WIDTH } from '../view/brush.js';
import { person } from '../view/people.js';
import { creature } from '../view/creature.js';
import { drawDarwin } from '../view/darwin.js';
import { drawLogo } from '../view/logo.js';
import { drawEvening, drawFireflies } from '../view/evening.js';
import { portrait } from '../view/portraits.js';
import { species } from '../life/species.js';
import { msg, name, LANGUAGES } from '../text/message.js';
import { loadGame, loadOld } from '../kernel/store.js';
import { newGame, inherit } from '../life/game-state.js';

const LOOKS = [
  { hair: '#3a2a1a', skin: '#e0a878', shirt: '#d05050' }, { hair: '#d8b048', skin: '#f8d0a8', shirt: '#5070d0' },
  { hair: '#303038', skin: '#7a4a30', shirt: '#e0a030' }, { hair: '#b04030', skin: '#a86a48', shirt: '#40a0a0' },
];
export const LANGUAGE_NAMES = { en: name('ENGLISH'), es: name('ESPAÑOL'), zh: name('中文') };

// Evening on an island, long after the voyage. The creatures here are only
// the common ones: the strange ones are for the player to find.
class Backdrop {
  constructor() { this.opaque = true; this.t = 0; this.cast = ['biology/0/0', 'physics/1/0', 'chemistry/4/0'].map((id) => species(5, id)); }
  draw(brush) {
    this.t = performance.now() / 1000;
    brush.picture((g) => {
      drawEvening(g, this.t);
      this.cast.forEach((sp, i) => g.drawImage(creature(sp), 4 + i * 31, [79, 75, 80][i] + (Math.sin(this.t * 2.2 + i * 2) > 0.5 ? -1 : 0)));
      drawFireflies(g, this.t);
      drawDarwin(g, 124, 13, this.t);
      drawLogo(g, 2, 3, this.t, brush.language);
    });
    const words = msg('title.subtitle'), wide = Math.min(138, brush.width(words, 6.5) + 8);
    brush.rect(5, 57, wide, 10, 'rgba(26,28,56,0.85)'); brush.text(words, 9, 58.5, { size: 6.5, colour: '#ffe9a8', fit: 130 });
  }
}

export async function title(game) {
  const back = new Backdrop();
  game.play(back);
  try {
    if (!game.settings.language) await pickLanguage(game);
    for (;;) {
      const saved = loadGame();
      const choice = await game.choose([
        ...(saved ? [{ value: 'continue', label: msg('title.continue') }] : []),
        { value: 'new', label: msg('title.new') }, { value: 'language', label: msg('title.language', { language: LANGUAGE_NAMES[game.brush.language] }) },
      ], { x: 4, width: 128, cancel: false });
      if (choice === 'language') await pickLanguage(game);
      if (choice === 'continue') return saved;
      if (choice === 'new' && (!saved || await game.agree(msg('title.replace')))) {
        const look = await game.play(new Wardrobe());
        const state = newGame((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0, look);
        const old = loadOld();
        if (old?.ecd && await game.agree(msg('old.ask'))) { inherit(state, old); await game.say(msg('old.done')); }
        await game.say([msg('intro.1'), msg('intro.2')], name('Darwin'));
        await game.say(game.hint('intro.controls'));
        return state;
      }
    }
  } finally { back.leave(); }
}
export async function pickLanguage(game) {
  const code = await game.choose(LANGUAGES.map((c) => ({ value: c, label: LANGUAGE_NAMES[c] })), { x: 4, width: 100, start: LANGUAGES.indexOf(game.brush.language), cancel: false });
  game.setLanguage(code);
}

class Wardrobe {
  constructor() { this.at = 0; }
  update(_, input) {
    if (input.pressed('left')) this.at = (this.at + LOOKS.length - 1) % LOOKS.length;
    if (input.pressed('right')) this.at = (this.at + 1) % LOOKS.length;
    if (input.pressed('a')) this.leave(LOOKS[this.at]);
  }
  tap(x) { const i = Math.floor((x - 35) / 42); if (i === this.at) this.leave(LOOKS[i]); else if (LOOKS[i]) this.at = i; }
  draw(brush) {
    brush.box(30, 86, 180, 66);
    brush.text(msg('title.look'), WIDTH / 2, 93, { align: 'center', fit: 168 });
    LOOKS.forEach((look, i) => {
      if (i === this.at) brush.rect(35 + i * 42, 103, 42, 43, '#ffd878');
      brush.out.imageSmoothingEnabled = false; brush.out.drawImage(portrait(look), (36 + i * 42) * brush.scale, 105 * brush.scale, 36 * brush.scale, 36 * brush.scale); brush.out.drawImage(person(look), (68 + i * 42) * brush.scale - 8 * brush.scale, 121 * brush.scale, 16 * brush.scale, 24 * brush.scale);
    });
  }
}
