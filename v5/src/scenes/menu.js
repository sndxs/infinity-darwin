import { msg } from '../text/message.js';
import { journal } from './journal.js';
import { mapScreen } from './atlas.js';
import { pickLanguage, LANGUAGE_NAMES } from './title.js';
import { SCREENS } from './handheld.js';
import { saveSettings } from '../kernel/store.js';
import { treeMenu } from './tree.js';
import { profile } from './profile.js';
import { bagMenu } from '../services/bag.js';
import { farmsMenu } from '../services/farms.js';
import { storyPage } from '../services/story.js';
import { friendMenu } from '../services/friend.js';
import { MODES } from '../kernel/sound.js';

export async function menu(game) {
  for (let at = 0; ;) {
    const items = ['story', 'journal', 'tree', 'bag', 'map', 'farms', 'friend', 'skills', 'sound', 'language', 'screen', 'save', 'close'];
    const act = await game.choose(items.map((value) => ({ value: value === 'close' ? null : value, label: msg(`menu.${value}`, { language: LANGUAGE_NAMES[game.brush.language], mode: msg(value === 'sound' ? `sound.${game.sound.mode}` : `screen.${game.settings.screen ?? 'auto'}`) }) })), { x: 128, y: 0, width: 112, start: at });
    at = Math.max(0, items.indexOf(act));
    if (act === null) return undefined;
    if (act === 'story') await storyPage(game);
    if (act === 'journal') await journal(game);
    if (act === 'tree') await treeMenu(game);
    if (act === 'bag') await bagMenu(game);
    if (act === 'map') await mapScreen(game);
    if (act === 'farms') await farmsMenu(game);
    if (act === 'friend') await friendMenu(game);
    if (act === 'sound') await pickSound(game);
    if (act === 'skills') await profile(game);
    if (act === 'language') await pickLanguage(game);
    if (act === 'screen') await pickScreen(game);
    if (act === 'save') { game.save(); await game.say(msg('menu.saved')); }
  }
}
async function pickSound(game) {
  const { settings } = game;
  for (;;) {
    const act = await game.choose([...MODES.map((value) => ({ value, label: msg(`sound.${value}`) })), { value: 'voice', label: msg(settings.voice ? 'voice.on' : 'voice.off') }, { value: null, label: msg('ui.back') }], { title: msg('sound.ask'), start: MODES.indexOf(game.sound.mode) });
    if (!act) return;
    if (act !== 'voice') { settings.sound = act; saveSettings(settings); return; }
    game.voice.stop();
    if (!settings.voice && !game.voice.voiceFor(game.brush.language)) { await game.say(msg('voice.none')); continue; }
    settings.voice = !settings.voice; saveSettings(settings);
  }
}
async function pickScreen(game) {
  const mode = await game.choose(SCREENS.map((value) => ({ value, label: msg(`screen.${value}`) })), { title: msg('screen.ask'), start: SCREENS.indexOf(game.settings.screen ?? 'auto') });
  if (!mode) return;
  game.settings.screen = mode; saveSettings(game.settings);
  game.handheld.fit();
}
