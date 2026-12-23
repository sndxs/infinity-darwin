// All the words of the game. Each line: English, Spanish, Chinese.
import inquiry from './inquiry.js';
import laws from './laws.js';
import people from './people.js';
import world from './world.js';
import interfaceWords from './interface.js';
import questions from './questions.js';

export const PARTS = { inquiry, laws, people, world, interface: interfaceWords, questions };
export const WORDS = Object.assign({}, ...Object.values(PARTS));
