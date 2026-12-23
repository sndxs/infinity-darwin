import { msg, name } from '../text/message.js';
import { journal } from './journal.js';
import { mapScreen } from './atlas.js';
import { pickLanguage, LANGUAGE_NAMES } from './title.js';
import { SCREENS } from './handheld.js';
import { saveSettings } from '../kernel/store.js';
import { SKILLS, LEVELS, level, title } from '../life/skills.js';
import { farmsMenu } from '../services/farms.js';
import { storyPage } from '../services/story.js';
import { published } from '../life/notebook.js';

export async function menu(game) {
  for (let at = 0; ;) {
    const items = ['story', 'journal', 'map', 'farms', 'skills', 'language', 'screen', 'save', 'close'];
    const act = await game.choose(items.map((value) => ({ value: value === 'close' ? null : value, label: msg(`menu.${value}`, { language: LANGUAGE_NAMES[game.brush.language], mode: msg(`screen.${game.settings.screen ?? 'auto'}`) }) })), { x: 128, y: 0, width: 112, start: at });
    at = Math.max(0, items.indexOf(act));
    if (act === null) return undefined;
    if (act === 'story') await storyPage(game);
    if (act === 'journal') await journal(game);
    if (act === 'map') await mapScreen(game);
    if (act === 'farms') await farmsMenu(game);
    if (act === 'skills') await skills(game);
    if (act === 'language') await pickLanguage(game);
    if (act === 'screen') await pickScreen(game);
    if (act === 'save') { game.save(); await game.say(msg('menu.saved')); }
  }
}
async function pickScreen(game) {
  const mode = await game.choose(SCREENS.map((value) => ({ value, label: msg(`screen.${value}`) })), { title: msg('screen.ask'), start: SCREENS.indexOf(game.settings.screen ?? 'auto') });
  if (!mode) return;
  game.settings.screen = mode; saveSettings(game.settings);
  game.handheld.fit();
}
const skills = (game) => game.choose([{ value: 0, label: msg('ui.back') }], {
  y: 0, height: 160, title: msg('skills.title', { title: msg(`title.${LEVELS[title(game.state)]}`), n: published(game.state) }),
  body: [...SKILLS.map((s) => msg('skills.row', { skill: msg(`skill.${s}`), level: msg(`level.${LEVELS[level(game.state, s)]}`), n: name(game.state.skills[s]?.n ?? 0) })), msg('skills.note')],
});
