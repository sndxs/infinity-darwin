// All the words of the game. Each line: English, Spanish, Chinese.
import inquiry from './inquiry.js';
import laws from './laws.js';
import people from './people.js';
import world from './world.js';
import interfaceWords from './interface.js';
import questions from './questions.js';
import story from './story.js';

export const PARTS = { inquiry, laws, people, world, interface: interfaceWords, questions, story };
export const WORDS = Object.assign({}, ...Object.values(PARTS));
