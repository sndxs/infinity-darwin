// What stays in the browser between visits: one saved game and the settings.
// v5 has keys of its own, so it never touches a v4 save.
const SAVE = 'infinity-darwin-5-save', SETTINGS = 'infinity-darwin-5-settings';

const read = (key) => { try { return JSON.parse(localStorage.getItem(key)); } catch { return null; } };
const write = (key, value) => { try { localStorage.setItem(key, JSON.stringify(value)); return true; } catch { return false; } };

export const loadGame = () => read(SAVE);
export const saveGame = (state) => write(SAVE, state);
export const loadSettings = () => read(SETTINGS) ?? {};
export const saveSettings = (settings) => write(SETTINGS, settings);
