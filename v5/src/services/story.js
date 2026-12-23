// Telling the story: who says what, and the one line that says what to do now.
import { chapter, isReady, hasChapter, turnPage, isTold, isOver, goalPlace, notesTaken, ideaStatus, NOTES, IDEAS, CHAPTERS } from '../life/story.js';
import { show } from '../life/skills.js';
import { bearing } from '../world/geography.js';
import { msg, name } from '../text/message.js';

// One letter per line: n Nila, i Ivo, h whoever you are talking to,
// - what you notice, ? the player's turn to think.
const LINES = { meadow: 'nnnn', look: 'nnn', method: 'nnnn', farmer: 'hh-h', ranger: 'hhh-h', lamps: 'hh--', test: 'nn?nn', night: 'nin', swap: 'nni-nn' };

const person = (game, key) => name(game.world.siteByKey(key).people[0].name);
const cast = (game) => ({ farmer: person(game, '1,0'), ranger: person(game, '-1,0'), grower: person(game, '0,1') });

export async function storyTalk(game, site, who) {
  const { state } = game, speaker = name(who.name);
  if (hasChapter(state, site, who)) { await tell(game, speaker); return true; }
  if (who.role === 'nila') { await game.say(isOver(state) ? msg('nila.after') : [msg('nila.wait'), goal(game)], speaker); return true; }
  if (who.role === 'ivo') { await game.say(msg(`ivo.${isOver(state) ? 'after' : isTold(state, 'lamps') ? 'lamps' : isTold(state, 'method') ? 'ideas' : 'early'}`), speaker); return true; }
  return false;
}
async function tell(game, host) {
  const { state } = game, { id } = chapter(state), words = cast(game), voices = { n: name('Nila'), i: name('Ivo'), h: host, '-': null };
  let line = 0;
  for (const voice of LINES[id]) {
    if (voice === '?') await design(game);
    else await game.say(msg(`story.${id}.${++line}`, words), voices[voice]);
  }
  turnPage(state);
  game.save();
  if (!isOver(state)) game.announce(msg('story.now'), [goal(game)]);
}
// Which test would tell? A wrong choice is talked over, and you choose again.
async function design(game) {
  for (let first = true; ; first = false) {
    const pick = await game.choose(game.dice.shuffle(['half', 'all', 'ask']).map((value) => ({ value, label: msg(`design.${value}`) })), { title: msg('design.ask'), y: 0, height: 160, cancel: false });
    if (first) show(game.state, 'decidingTest', pick === 'half');
    if (pick === 'half') return;
    await game.say(msg(`design.${pick}.why`), name('Nila'));
  }
}

function goal(game) {
  const { state } = game, c = chapter(state);
  if (!c) return null;
  if (c.needs && isReady(state)) return msg('goal.back');
  return msg(`goal.${c.id}`, { ...cast(game), n: Math.min(NOTES, notesTaken(state)), all: NOTES });
}
// The goal with the way to it, for the bottom of the screen.
export function goalLine(game) {
  const words = goal(game), place = words && goalPlace(game.state, game.world);
  if (!place) return words;
  const { steps, way } = bearing(game.state, place);
  return steps < 4 ? words : msg('goal.way', { goal: words, steps, way: msg(`way.${way}`) });
}
// The whole story so far on one page.
export async function storyPage(game) {
  const { state } = game, last = CHAPTERS[state.story.chapter - 1];
  await game.choose([{ value: null, label: msg('ui.back') }], {
    y: 0, height: 160, size: 7.5, title: msg('story.title'),
    body: [
      msg(last ? `recap.${last.id}` : 'recap.start', cast(game)),
      ...(isTold(state, 'method') ? IDEAS.map((i) => msg(`idea.${ideaStatus(state, i)}`, { idea: msg(`suspect.${i.id}`) })) : []),
      ...(isOver(state) ? [] : [msg('story.nowIs', { goal: goal(game) })]),
    ],
  });
}
