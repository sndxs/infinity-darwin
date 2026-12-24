// Puts the parts together and starts.
//
//   kernel   the frame loop, buttons, chance, storage        (knows nothing of the game)
//   inquiry  phenomena, laws, questions                      (the science)
//   world    continents, terrain, towns, farms, parks
//   life     species, notebook, skills, farming, time        (the rules)
//   text     messages and their words in three languages
//   view     drawing
//   services what people in the world do for you             (stories)
//   scenes   what fills the screen
import { Brush } from './view/brush.js';
import { Input } from './kernel/input.js';
import { Stage } from './kernel/stage.js';
import { loadSettings } from './kernel/store.js';
import { Game } from './game.js';
import { title } from './scenes/title.js';
import { Field } from './scenes/field.js';
import { Handheld } from './scenes/handheld.js';
import { LANGUAGES } from './text/message.js';

const brush = new Brush(document.getElementById('screen')), settings = loadSettings();
const guess = LANGUAGES.find((l) => (navigator.language ?? '').startsWith(l)) ?? 'en';
brush.language = settings.language ?? guess;
document.documentElement.lang = brush.language;

const input = new Input(window), stage = new Stage(brush, input), game = new Game(stage, brush, settings);
const handheld = game.handheld = new Handheld(game, input);
stage.afterFrame = () => handheld.update();
globalThis.game = game; // for tests and the console
stage.run();
game.sound.music('title');

game.begin(await title(game));
game.save();
game.play(new Field(game));
addEventListener('pagehide', () => game.save());
document.addEventListener('visibilitychange', () => { if (document.hidden) game.save(); }); // phones close pages without notice
