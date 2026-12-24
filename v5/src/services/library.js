// THE LIBRARY: books, the map computer, and practice questions.
import { PHENOMENA } from '../inquiry/phenomena.js';
import { titleOf, whyOf } from '../inquiry/say.js';
import { reasoningQuestion, subjectQuestion } from '../inquiry/questions.js';
import { evolutionQuestion } from '../inquiry/evoquestions.js';
import { SUBJECTS } from '../inquiry/subjects.js';
import { show } from '../life/skills.js';
import { libraryAtlas } from '../scenes/atlas.js';
import { msg } from '../text/message.js';

export const librarian = (game) => game.say([msg('library.welcome'), msg('library.tour'), msg('library.stats')]);

export async function shelf(game) {
  const subject = await game.choose(SUBJECTS.map((value) => ({ value, label: msg(`subject.${value}`) })), { title: msg('library.shelf'), y: 0, height: 160 });
  if (!subject) return;
  const books = PHENOMENA.filter((p) => p.subject === subject), book = await game.choose(books.map((value) => ({ value, label: titleOf(value) })), { title: msg(`subject.${subject}`) });
  if (book) await game.say(whyOf(book));
}
export async function mapComputer(game) { await game.say(msg('library.map')); await libraryAtlas(game); }

export async function testComputer(game) {
  const kind = await game.choose([{ value: 'reasoning', label: msg('practice.reasoning') }, { value: 'subject', label: msg('practice.subject') }, { value: 'evolution', label: msg('practice.evolution') }], { title: msg('practice.title') });
  if (!kind) return;
  const subject = kind === 'subject' ? await game.choose(SUBJECTS.map((value) => ({ value, label: msg(`subject.${value}`) })), { title: msg('practice.which'), y: 0, height: 160 }) : null;
  if (kind === 'subject' && !subject) return;
  let right = 0;
  const N = 5;
  for (let i = 1; i <= N; i++) {
    const good = await poseQuestion(game, kind === 'evolution' ? evolutionQuestion(game.dice) : subject ? subjectQuestion(game.dice, subject) : reasoningQuestion(game.dice));
    if (good === null) break;
    right += good;
  }
  await game.say(msg('practice.end', { right, n: N }));
  game.save();
}
// Returns true, false, or null when the player walks away.
export async function poseQuestion(game, q) {
  const i = await game.choose(q.options.map((label, value) => ({ value, label })), { title: q.prompt, body: q.data, y: 0, height: 160, size: 7.5 });
  if (i === null) return null;
  const good = i === q.answer;
  show(game.state, 'answer', good, { skill: q.skill, strand: q.strand });
  await game.say([msg(good ? 'practice.right' : 'practice.wrong', { answer: q.options[q.answer] }), q.why]);
  return good;
}
