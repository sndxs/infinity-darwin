// GRANTS: a proposal has four parts, and each says something about a skill.
import { show } from '../life/skills.js';
import { clock } from '../life/game-state.js';
import { msg } from '../text/message.js';

export const PROJECTS = ['bees', 'trees', 'frogs'], PARTS = { question: 'grantQuestion', control: 'grantControl', sample: 'grantSample', care: 'grantCare' };
const PAY = 20, NEEDED = 3;
export async function grants(game) {
  const { state, dice } = game, { day } = clock(state);
  if (state.grantDay === day) return game.say(msg('grant.wait'));
  if (!await game.agree(msg('grant.offer'))) return undefined;
  const project = await game.choose(PROJECTS.map((value) => ({ value, label: msg(`grant.${value}`) })), { title: msg('grant.topic') });
  if (!project) return undefined;
  let n = 0;
  for (const [i, part] of Object.keys(PARTS).entries()) {
    const pick = await game.choose(dice.shuffle(['right', 'w1', 'w2']).map((value) => ({ value, label: msg(`grant.${project}.${part}.${value}`) })), { title: msg('grant.part', { part: msg(`grant.${part}`), i: i + 1 }), cancel: false }), good = pick === 'right';
    n += good; show(state, PARTS[part], good); game.sound.play(good ? 'right' : 'wrong');
    await game.say(msg(good ? 'grant.good' : 'grant.bad', { why: msg(`grant.${part}.why`) }));
  }
  state.grantDay = day;
  const pay = n * PAY;
  if (n >= NEEDED) state.money += pay;
  game.save();
  return game.say(msg(n >= NEEDED ? 'grant.yes' : 'grant.no', { n, pay }));
}
