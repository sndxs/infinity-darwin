import { msg, name } from '../text/message.js';
import { journal } from './journal.js';
import { mapScreen } from './atlas.js';
import { pickLanguage, LANGUAGE_NAMES } from './title.js';
import { SKILLS, LEVELS, level, title } from '../life/skills.js';
import { farmsMenu } from '../services/farms.js';
import { published } from '../life/notebook.js';

export async function menu(game) {
  for (let at = 0; ;) {
    const items = ['journal', 'map', 'farms', 'skills', 'language', 'save', 'close'];
    const act = await game.choose(items.map((value) => ({ value, label: msg(`menu.${value}`, { language: LANGUAGE_NAMES[game.brush.language] }) })), { x: 128, y: 0, width: 112, start: at });
    at = Math.max(0, items.indexOf(act));
    if (act === null || act === 'close') return undefined;
    if (act === 'journal') await journal(game);
    if (act === 'map') await mapScreen(game);
    if (act === 'farms') await farmsMenu(game);
    if (act === 'skills') await skills(game);
    if (act === 'language') await pickLanguage(game);
    if (act === 'save') { game.save(); await game.say(msg('menu.saved')); }
  }
}
const skills = (game) => game.choose([{ value: 0, label: msg('ui.back') }], {
  y: 0, height: 160, title: msg('skills.title', { title: msg(`title.${LEVELS[title(game.state)]}`), n: published(game.state) }),
  body: [...SKILLS.map((s) => msg('skills.row', { skill: msg(`skill.${s}`), level: msg(`level.${LEVELS[level(game.state, s)]}`), n: name(game.state.skills[s]?.n ?? 0) })), msg('skills.note')],
});
