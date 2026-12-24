// All the words of the game. Each line: English, Spanish, Chinese.
import inquiry from './inquiry.js';
import laws from './laws.js';
import people from './people.js';
import world from './world.js';
import interfaceWords from './interface.js';
import questions from './questions.js';
import story from './story.js';
import evolution from './evolution.js';
import learning from './learning.js';
import duel from './duel.js';
import places from './places.js';

export const PARTS = { inquiry, laws, people, world, interface: interfaceWords, questions, story, evolution, learning, duel, places };
export const WORDS = Object.assign({}, ...Object.values(PARTS));
