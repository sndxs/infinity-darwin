// THE LIBRARY: books, the map computer, and practice questions.
import { PHENOMENA } from '../inquiry/phenomena.js';
import { titleOf, whyOf } from '../inquiry/say.js';
import { reasoningQuestion, subjectQuestion } from '../inquiry/questions.js';
import { evolutionQuestion } from '../inquiry/evoquestions.js';
import { statisticsQuestion, ethicsQuestion, gamesQuestion } from '../inquiry/morequestions.js';
import { SUBJECTS, GUILDS, guildOfSubject } from '../inquiry/subjects.js';
import { SKILLS, CRAFTS, show } from '../life/skills.js';
import { libraryAtlas } from '../scenes/atlas.js';
import { skillPath, levelText } from '../scenes/path.js';
import { msg } from '../text/message.js';

// The teacher shows everything that can be learned here, and how it is judged.
export async function librarian(game) {
  await game.say(msg('library.welcome'));
  for (let at = 0; ;) {
    const acts = ['paths', 'how', 'tour'], act = await game.choose([...acts.map((value) => ({ value, label: msg(`teacher.${value}`) })), { value: null, label: msg('ui.back') }], { title: msg('teacher.ask'), start: at });
    if (!act) return;
    at = acts.indexOf(act);
    if (act === 'how') await game.say([1, 2, 3].map((i) => msg(`teacher.how.${i}`)));
    if (act === 'tour') await game.say([msg('library.tour'), msg('library.stats')]);
    if (act === 'paths') await paths(game);
  }
}
async function paths(game) {
  const kinds = { science: SKILLS, guilds: CRAFTS }, row = (value) => ({ value, label: msg('teacher.row', { skill: msg(`skill.${value}`), level: levelText(game.state, value) }) });
  for (;;) {
    const kind = await game.choose(Object.keys(kinds).map((value) => ({ value, label: msg(`teacher.${value}`) })), { title: msg('teacher.which') });
    if (!kind) return;
    for (let at = 0; ;) {
      const skill = await game.choose(kinds[kind].map(row), { title: msg(`teacher.${kind}`), y: 0, height: 160, start: at });
      if (!skill) break;
      at = kinds[kind].indexOf(skill);
      await skillPath(game, skill);
    }
  }
}

// A question that says something about one skill.
export function questionOn(dice, skill) {
  if (CRAFTS.includes(skill)) return subjectQuestion(dice, GUILDS[skill].subject);
  const own = { evolution: evolutionQuestion, statistics: statisticsQuestion, ethics: ethicsQuestion, games: gamesQuestion }[skill];
  if (own) return own(dice);
  for (;;) { const q = dice.chance(0.6) ? reasoningQuestion(dice) : subjectQuestion(dice); if (q.skill === skill) return q; }
}

const BOOKS = ['voyage', 'wrong', 'split'], PAGES = 5;
export async function shelf(game) {
  const kind = await game.choose(['laws', 'books'].map((value) => ({ value, label: msg(`shelf.${value}`) })), { title: msg('shelf.ask') });
  if (kind === 'laws') return laws(game);
  const book = kind && await game.choose(BOOKS.map((value) => ({ value, label: msg(`book.${value}`) })), { title: msg('shelf.books') });
  return book ? game.say(Array.from({ length: PAGES }, (_, i) => msg(`book.${book}.${i + 1}`))) : undefined;
}
async function laws(game) {
  const subject = await game.choose(SUBJECTS.map((value) => ({ value, label: msg(`subject.${value}`) })), { title: msg('library.shelf'), y: 0, height: 160 });
  if (!subject) return;
  const books = PHENOMENA.filter((p) => p.subject === subject), book = await game.choose(books.map((value) => ({ value, label: titleOf(value) })), { title: msg(`subject.${subject}`) });
  if (book) await game.say(whyOf(book));
}
export async function mapComputer(game) { await game.say(msg('library.map')); await libraryAtlas(game); }

export async function testComputer(game) {
  const kind = await game.choose([{ value: 'reasoning', label: msg('practice.reasoning') }, { value: 'subject', label: msg('practice.subject') }, ...['evolution', 'statistics', 'ethics', 'games'].map((value) => ({ value, label: msg(`practice.${value}`) }))], { title: msg('practice.title') });
  if (!kind) return;
  const subject = kind === 'subject' ? await game.choose(SUBJECTS.map((value) => ({ value, label: msg(`subject.${value}`) })), { title: msg('practice.which'), y: 0, height: 160 }) : null;
  if (kind === 'subject' && !subject) return;
  let right = 0;
  const N = 5;
  for (let i = 1; i <= N; i++) {
    const good = await poseQuestion(game, subject ? subjectQuestion(game.dice, subject) : kind === 'reasoning' ? reasoningQuestion(game.dice) : questionOn(game.dice, kind));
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
  if (guildOfSubject(q.subject)) show(game.state, 'answer', good, { skill: guildOfSubject(q.subject) });
  game.sound.play(good ? 'right' : 'wrong');
  await game.say([msg(good ? 'practice.right' : 'practice.wrong', { answer: q.options[q.answer] }), q.why]);
  return good;
}
