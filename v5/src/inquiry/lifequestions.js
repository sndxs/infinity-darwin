// What is known about the real tree of life: who is whose kin, and why.
import { msg } from '../text/message.js';
import { question } from './questions.js';

const fixed = (id) => (dice) => ({ ...question(dice, 'evolution', msg(`q.${id}`), msg(`q.${id}.right`), [1, 2, 3].map((i) => msg(`q.${id}.w${i}`)), msg(`q.${id}.why`)), strand: 'ancestry' });
export const LIFE = Object.fromEntries(['whale', 'mushroom', 'crocodile', 'tuna', 'spider', 'chimp', 'coral', 'wings', 'letters'].map((id) => [id, fixed(id)]));
export const lifeQuestion = (dice) => LIFE[dice.pick(Object.keys(LIFE))](dice);
