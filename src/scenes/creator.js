// The penthouse of the Darwin Tower in the capital: the game's creator,
// Sergio Araneda, explains what the game is for and how it should be judged.
import { ChoiceScene } from './dialog.js';
import { ReaderScene } from './reader.js';
import { FeedbackScene } from './feedback.js';
import { SYSTEM_ARGUMENT, ASSESSMENT_ARGUMENT } from '../validity.js';
import { playerName } from '../avatar.js';
import { evidence, once, logEvent } from '../ecd/model.js';
import { saveGame } from '../save.js';

export const CREATOR = 'Sergio Araneda';

// What this world is, said once and plainly (cycle 49). Everything else in the
// game agrees with it: the libraries' history happened on Earth; the people
// here have lived here for thousands of years; Charles is a portrait of the
// real Darwin; and the creatures follow rules I wrote, so the CS guild can
// glimpse the code underneath.
export const WORLD_TRUTH = [
  'This world is a MODEL: a world I built so you can do real science in it. It runs on a computer, so the computer science guild sometimes glimpses the code underneath.',
  'Its wild creatures are invented, but they follow real rules that you can discover, and real biology: DNA, cells, relatives that split apart over time. The farm animals and bees in town are the old, well-known kinds, as on Earth.',
  'Its people have lived here for thousands of years. They have their own names for the creatures and their own knowledge, long before any field station.',
  'The history in its libraries happened on EARTH, the real world: Eratosthenes, Semmelweis, John Snow, Rosalind Franklin. People here study it, as you do.',
  'And Charles? He is a portrait of the real Charles Darwin (1809-1882), written from his own letters and books, so that he could walk beside you. This tower carries his name in his honour.',
  'Nothing here is magic. If something looks like magic, that is a question worth testing.',
];

export function openCreator(game) {
  const st = game.state;
  const first = once(st, 'met:creator');
  const menu = () => game.push(new ChoiceScene(game, {
    x: 60, y: 4, w: 112, size: 6.5, lineH: 12,
    options: ['WHAT IS THIS WORLD?', "THE GAME'S ARGUMENT", "THE TEST'S ARGUMENT", 'WHY A GAME?', 'LEAVE FEEDBACK', 'BYE'],
    onSelect: (j) => {
      // cycle 49: one honest answer that ties the world together
      if (j === 0) return game.say(WORLD_TRUTH, menu);
      const i = j - 1;
      if (i === 0) game.push(new ReaderScene(game, SYSTEM_ARGUMENT, menu));
      else if (i === 1) game.push(new ReaderScene(game, ASSESSMENT_ARGUMENT, menu));
      else if (i === 2) game.say([
        'Philosophers of technology like Peter Kroes say an artifact has a dual nature: a physical structure, and a function that comes from human intentions.',
        'This game is code, but its function is to create GAMEFUL experiences where you learn how science works: guessing, testing, being wrong, and trying again.',
        'In a classroom it becomes part of a bigger socio-technical system: you, your classmates, your teacher, the school\'s rules. It only works if all of those fit together.',
        'So I cannot just claim it works. I have to argue it, with evidence, and let the evidence prove me wrong. Just like you do with your species!',
      ], menu);
      else if (i === 3) game.push(new FeedbackScene(game, { where: 'Penthouse' }));
      else game.say(`Good luck out there, ${playerName(st)}. The world is endless, and so are the questions.`);
    },
  }));
  if (first) {
    evidence(st, 'explore', true, 'Darwin Tower');
    logEvent(st, `Met ${CREATOR}, the game's creator`);
    st.bag.lens = (st.bag.lens || 0) + 1;
    saveGame(st);
    game.say([
      `Oh, a visitor all the way up here! Welcome to the penthouse, ${playerName(st)}. I'm ${CREATOR}: I made this world.`,
      'From up here you can see the whole capital. Out there, the species keep changing the farther you travel: lineages split as they spread.',
      'I built this place to make playing feel like doing science. But a tool for learning has to earn trust, so I keep my arguments here for anyone to read.',
      'Take this LENS as a thank-you for climbing all those stairs. Then ask me anything.',
    ], menu);
  } else game.say(`Back again, ${playerName(st)}? What would you like to know?`, menu);
}
