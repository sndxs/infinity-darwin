import { WIDTH, HEIGHT } from '../view/brush.js';
import { person } from '../view/people.js';
import { creature } from '../view/creature.js';
import { species } from '../life/species.js';
import { msg, name, LANGUAGES } from '../text/message.js';
import { loadGame } from '../kernel/store.js';
import { newGame } from '../life/game-state.js';

const LOOKS = [
  { hair: '#3a2a1a', skin: '#e0a878', shirt: '#d05050' }, { hair: '#d8b048', skin: '#f8d0a8', shirt: '#5070d0' },
  { hair: '#303038', skin: '#7a4a30', shirt: '#e0a030' }, { hair: '#b04030', skin: '#a86a48', shirt: '#40a0a0' },
];
export const LANGUAGE_NAMES = { en: name('ENGLISH'), es: name('ESPAÑOL'), zh: name('中文') };

class Backdrop {
  constructor() { this.opaque = true; this.t = 0; this.cast = ['biology/0/0', 'mathematics/3/0', 'computerScience/2/0', 'physics/1/0', 'chemistry/4/0'].map((id) => species(5, id)); }
  update(dt) { this.t += dt; }
  draw(brush) {
    this.t += 0.016;
    brush.rect(0, 0, WIDTH, HEIGHT, '#bfe0ee'); brush.rect(0, 74, WIDTH, 90, '#7dbb62');
    brush.picture((g) => this.cast.forEach((sp, i) => g.drawImage(creature(sp), 14 + i * 44, 48 + Math.round(Math.sin(this.t * 2 + i) * 2))));
    brush.text(msg('title.game'), WIDTH / 2, 13, { size: 18, align: 'center' });
    brush.text(msg('title.subtitle'), WIDTH / 2, 34, { size: 7, align: 'center' });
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
      ], { x: 50, width: 140, cancel: false });
      if (choice === 'language') await pickLanguage(game);
      if (choice === 'continue') return saved;
      if (choice === 'new' && (!saved || await game.agree(msg('title.replace')))) {
        const look = await game.play(new Wardrobe());
        const state = newGame((Date.now() ^ (Math.random() * 2 ** 31)) >>> 0, look);
        await game.say([msg('intro.1'), msg('intro.2'), game.hint('intro.controls')]);
        return state;
      }
    }
  } finally { back.leave(); }
}
export async function pickLanguage(game) {
  const code = await game.choose(LANGUAGES.map((c) => ({ value: c, label: LANGUAGE_NAMES[c] })), { x: 70, width: 100, start: LANGUAGES.indexOf(game.brush.language), cancel: false });
  game.setLanguage(code);
}

class Wardrobe {
  constructor() { this.at = 0; }
  update(_, input) {
    if (input.pressed('left')) this.at = (this.at + LOOKS.length - 1) % LOOKS.length;
    if (input.pressed('right')) this.at = (this.at + 1) % LOOKS.length;
    if (input.pressed('a')) this.leave(LOOKS[this.at]);
  }
  tap(x) { const i = Math.floor((x - 44) / 40); if (i === this.at) this.leave(LOOKS[i]); else if (LOOKS[i]) this.at = i; }
  draw(brush) {
    brush.box(30, 86, 180, 66);
    brush.text(msg('title.look'), WIDTH / 2, 93, { align: 'center', fit: 168 });
    LOOKS.forEach((look, i) => {
      if (i === this.at) brush.rect(44 + i * 40, 107, 32, 36, '#e0c878');
      brush.out.drawImage(person(look), (48 + i * 40) * brush.scale, 112 * brush.scale, 24 * brush.scale, 24 * brush.scale);
    });
  }
}
