// THE GAME: what every scene and service is given. It holds the parts
// together and speaks for them; it has no rules of its own.
import { Say, Choose } from './scenes/talk.js';
import { saveGame, saveSettings } from './kernel/store.js';
import { msg } from './text/message.js';
import { World } from './world/world.js';
import { Dice } from './kernel/random.js';
import { upgrade } from './life/game-state.js';
import { newStory } from './life/story.js';
import { Sound, Voice } from './kernel/sound.js';

export class Game {
  constructor(stage, brush, settings) {
    Object.assign(this, { stage, brush, settings, state: null, world: null });
    this.dice = new Dice(Date.now() & 0xffffffff, 1);
    this.sound = new Sound(settings); this.voice = new Voice(settings);
    this.banner = null;
  }
  begin(state) { this.state = upgrade(state); state.story ??= newStory(state); this.world = new World(state.seed); this.banner = null; this.#arrive(); }
  // A new game starts in the plaza of the first town.
  #arrive() {
    const { state } = this, town = this.world.site(0, 0);
    if (!state.arrived) Object.assign(state, { arrived: true, x: town.x, y: town.y });
    // towns have grown since some games were saved: nobody wakes up inside a wall
    const shut = (x, y) => { const t = this.world.tile(x, y); return t.solid || t.id === 'door'; };
    if (shut(state.x, state.y)) { const here = this.world.siteAt(state.x, state.y) ?? town; Object.assign(state, { x: here.x, y: here.y }); }
  }
  save() { if (this.state) saveGame(this.state); }
  setLanguage(code) { this.brush.language = this.settings.language = code; document.documentElement.lang = code; saveSettings(this.settings); }

  play(scene) { return this.stage.play(scene); }
  async say(messages, speaker = null) { for (const m of [messages].flat()) { this.voice.read(this.brush.words(m), this.brush.language); await this.play(new Say(m, speaker, speaker && this.#lookOf(speaker))); this.voice.stop(); } }
  // The face that goes with a name: someone of this place, or of the first town.
  #lookOf(speaker) {
    if (!this.world) return null;
    const who = this.brush.words(speaker), here = this.world.siteAt(this.state.x, this.state.y);
    return [...(here?.people ?? []), ...this.world.site(0, 0).people].find((p) => p.name === who)?.look ?? null;
  }
  choose(options, how) { if (how?.title) this.voice.read(this.brush.words(how.title), this.brush.language); return this.play(new Choose(options, how)); }
  async agree(question) { return (await this.choose([{ value: true, label: msg('ui.yes') }, { value: false, label: msg('ui.no') }], { title: question })) === true; }
  // What to press depends on what is in your hands.
  hint(key) { return msg(this.brush.touch ? `${key}.touch` : key); }
  // News at the top of the map; several things are listed downwards.
  announce(title, items = []) { this.banner = { title, items, left: 4.5 + items.length * 1.2 }; }
}
