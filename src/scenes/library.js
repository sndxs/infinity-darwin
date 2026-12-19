// The town LIBRARY and your journal collection.
//   JournalsScene (exported as LibraryScene too): your journal issues with
//   papers by other (fictional) researchers; copy their data, then test
//   whether their conclusions hold.
//   openShelf: the bookshelves, one topic each (gen/knowledge.js).
//   openTeacher: lessons for your zone of proximal development (gen/lessons.js).
//   restInArmchair, readChalkboard: the cozy corners of the reading room.
import { GOALS, goalOf, goalChoices, setGoal } from '../gen/goals.js';
import { getIssue, litState, citeOf } from '../gen/literature.js';
import { speciesById, localName } from '../species.js';
import { behaviourFor, behaviourRecord } from '../behaviours.js';
import { evidence, once, logEvent } from '../ecd/model.js';
import { SHELVES, allBooks, bookById } from '../gen/knowledge.js';
import { zpdLessons, learnState, LESSONS, reviewDue, recordReview } from '../gen/lessons.js';
import { SHELF_TOPICS } from '../gen/interiors.js';
import { ReaderScene } from './reader.js';
import { T as tr } from '../i18n.js';
import { ChoiceScene } from './dialog.js';
import { cureStatus, hasStatus } from '../gen/medicine.js';
import { RNG } from '../rng.js';
import { audio } from '../audio.js';
import { INK, MUTED } from '../ui.js';

const GREEN = '#2a7d43', RED = '#c83a3a', BLUE = '#3a6ec8';

export class LibraryScene {
  constructor(game) {
    this.game = game;
    this.opaque = true;
    this.level = 'issues'; // issues -> papers -> paper
    this.cursor = 0;
    this.issue = null;
    this.paper = null;
    this.scroll = 0;
  }

  get L() { return litState(this.game.state); }

  items() {
    const st = this.game.state;
    if (this.level === 'issues') return [...this.L.owned].sort((a, b) => b - a).map((v) => getIssue(st.seed, v));
    if (this.level === 'papers') return this.issue.papers;
    return [];
  }

  update() {
    const inp = this.game.input;
    if (this.level === 'paper') {
      if (inp.pressed('up')) this.scroll = Math.max(0, this.scroll - 1);
      if (inp.pressed('down')) this.scroll++;
      if (inp.pressed('a')) this.importData();
      if (inp.pressed('b')) { this.level = 'papers'; this.scroll = 0; }
      return;
    }
    const list = this.items();
    if (inp.pressed('up')) this.cursor = (this.cursor + list.length - 1) % list.length;
    if (inp.pressed('down')) this.cursor = (this.cursor + 1) % list.length;
    if (inp.pressed('a') && list.length) {
      if (this.level === 'issues') { this.issue = list[this.cursor]; this.level = 'papers'; this.cursor = 0; }
      else { this.open(list[this.cursor]); }
      audio.sfx('blip');
    }
    if (inp.pressed('b')) {
      if (this.level === 'papers') { this.level = 'issues'; this.cursor = 0; } else this.game.pop();
    }
  }

  open(p) {
    const st = this.game.state;
    this.paper = p;
    this.level = 'paper';
    this.scroll = 0;
    if (!this.L.read[p.id]) {
      this.L.read[p.id] = 1;
      if (once(st, `read:${p.id}`)) evidence(st, 'lit_read', true, citeOf(p));
    }
  }

  importData() {
    const st = this.game.state, p = this.paper;
    if (this.L.imported[p.id]) { this.game.say('You already copied this data into your notes.'); return; }
    const sp = speciesById(st.seed, p.sp);
    const entry = st.journal[sp.id] || (st.journal[sp.id] = { seen: 0, documented: false, inds: 0, fromLit: true });
    const rec = behaviourRecord(entry, p.key);
    for (const o of p.data) rec.obs.push({ i: JSON.parse(JSON.stringify(o.i)), o: o.o, src: p.id });
    while (rec.obs.length > 40) rec.obs.shift();
    this.L.imported[p.id] = 1;
    audio.sfx('item');
    this.game.say([`You copy ${p.data.length} observations from ${citeOf(p)} into your ${sp.name} notes.`,
      'Their data are real, but check their conclusion yourself: you still need your own confirmations.']);
  }

  drawUI(ui) {
    const st = this.game.state;
    ui.box(0, 0, 176, 144);
    if (this.level === 'paper') return this.drawPaper(ui);
    const list = this.items();
    ui.text(this.level === 'issues' ? 'JOURNALS' : `${this.issue.journal.toUpperCase()}`, 6, 5, { size: this.level === 'issues' ? 8 : 5, color: this.level === 'issues' ? INK : BLUE });
    if (this.level === 'papers') ui.text(`Volume ${this.issue.vol}`, 6, 12, { size: 5, color: MUTED });
    const top = 22;
    list.slice(0, 7).forEach((it, i) => {
      const y = top + i * 15;
      if (i === this.cursor) ui.cursor(4, y);
      if (this.level === 'issues') {
        const unread = it.papers.filter((p) => !this.L.read[p.id]).length;
        ui.text(`Vol ${it.vol}  ${it.journal}`.slice(0, 34), 12, y, { size: 5 });
        ui.text(unread ? `${unread} unread` : 'read', 12, y + 7, { size: 4, color: unread ? BLUE : MUTED });
      } else {
        const sp = speciesById(st.seed, it.sp);
        const v = this.L.verdict[it.id];
        ui.text(tr(it.title).slice(0, 34), 12, y, { size: 5, color: this.L.read[it.id] ? INK : BLUE });
        ui.text(`${it.authors.join(', ')}  n=${it.n}`.slice(0, 40), 12, y + 7, { size: 4, color: MUTED });
        if (v) ui.text(v === 'refuted' ? 'REFUTED' : 'REPLICATED', 170, y, { size: 4, align: 'right', color: v === 'refuted' ? RED : GREEN });
        void sp;
      }
    });
    if (!list.length) ui.text('No journals yet.', 12, top, { size: 6, color: MUTED });
    ui.text('A: open   B: back', 6, 136, { size: 5, color: MUTED });
  }

  drawPaper(ui) {
    const st = this.game.state, p = this.paper;
    const sp = speciesById(st.seed, p.sp);
    const B = behaviourFor(sp, p.key);
    const rows = [];
    const W = (t, color = INK, size = 5) => ui.wrap(t, 160, size).forEach((l) => rows.push({ t: l, color, size }));
    W(p.title, INK, 6);
    W(`${p.authors.join(', ')}`, MUTED);
    W(`${p.journal}, vol ${p.vol}`, BLUE);
    rows.push({ t: '' });
    // cycle 49: before anyone has described the species, other researchers
    // can only call it by its local name (the scientific name comes with the
    // first formal description, which is yours to write)
    const described = this.game.state.journal?.[sp.id]?.documented;
    W(`We studied ${B.label(sp).toLowerCase()} in ${described ? `${sp.name} (${sp.sci}` : `the creature known locally as the "${localName(sp)}" (not yet described`}, ${sp.disc}, split ${sp.tier}) with a sample of n=${p.n} individual${p.n > 1 ? 's' : ''}.`);
    W('Data:', MUTED);
    for (const o of p.data) { const [l, r] = B.obsText(sp, o); rows.push({ t: `  ${l}  ->  ${r}`, color: INK, size: 5 }); }
    W(`Conclusion: "${B.ruleText(sp, p.claim)}"`, INK, 5);
    rows.push({ t: '' });
    const v = this.L.verdict[p.id];
    if (v) W(v === 'refuted' ? 'Your own data contradict this conclusion.' : 'Your published work replicates this conclusion.', v === 'refuted' ? RED : GREEN);
    else W(p.n <= 3 ? 'Note: a small sample. Is the conclusion really supported?' : 'Test it yourself before you rely on it.', MUTED);
    const fit = 16;
    this.scroll = Math.min(this.scroll, Math.max(0, rows.length - fit));
    rows.slice(this.scroll, this.scroll + fit).forEach((r, k) => ui.text(r.t, 8, 6 + k * 7.6, { size: r.size || 5, color: r.color }));
    ui.text(this.L.imported[p.id] ? 'B: back   (data copied)' : 'A: copy data to my notes   B: back', 6, 136, { size: 5, color: MUTED });
  }
}

export { LibraryScene as JournalsScene };

// ---------------------------------------------------------------- shelves
const SHELF_OF = Object.fromEntries(Object.entries(SHELVES).flatMap(([top, list]) => list.map((b) => [b.id, top])));
export const shelfName = (top) => SHELF_TOPICS[top] || top.toUpperCase();

export function openShelf(game, top) {
  const st = game.state;
  if (top === 'journals') {
    const L = litState(st);
    if (!L.owned.length) { game.say(['A rack of science journals. Your own subscription is empty for now.', 'Publish a paper at a FIELD STATION and new issues will arrive here and in your bag (JOURNALS in the menu).']); return; }
    game.say(['The journal rack. Papers by other researchers: read them, copy their data, and check whether their conclusions hold.'], () => game.push(new LibraryScene(game)));
    return;
  }
  const S = learnState(st);
  const list = SHELVES[top] || [];
  const pick = (cursor = 0) => game.push(new ChoiceScene(game, {
    x: 4, y: 4, w: 168, size: 5.5, lineH: 11, cursor,
    options: [...list.map((b) => `${S.books[b.id] ? '  ' : '* '}${tr(b.title)}`), 'CLOSE'],
    drawExtra: (ui, i) => {
      const h = (list.length + 1) * 11 + 10;
      ui.box(4, h + 6, 168, 30);
      ui.text(shelfName(top), 10, h + 10, { size: 5, color: BLUE });
      ui.text(`${list.filter((b) => S.books[b.id]).length}/${list.length} read  ·  * = new to you`, 166, h + 10, { size: 4.5, align: 'right', color: MUTED });
      const b = list[i];
      if (b) ui.wrap(b.by, 156, 4.8).slice(0, 2).forEach((l, k) => ui.text(l, 10, h + 19 + k * 6, { size: 4.8, color: MUTED }));
    },
    onSelect: (i) => {
      const b = list[i];
      if (!b) return;
      readBook(game, b, () => pick(i));
    },
  }));
  pick();
}

export function readBook(game, b, onClose) {
  const st = game.state, S = learnState(st);
  const first = !S.books[b.id];
  S.books[b.id] = 1;
  if (first) logEvent(st, `Read "${b.title}" in the library`);
  audio.sfx('blip');
  game.push(new ReaderScene(game, { title: tr(b.title).toUpperCase(), sections: b.sections }, () => {
    const total = allBooks().length, n = Object.keys(S.books).length;
    if (first && (n === 5 || n === 10 || n === 20 || n === total)) {
      audio.sfx('fanfare');
      game.say([n === total ? `You have read every book in the library (${n})! The librarian stamps your card with a golden star.` : `You have read ${n} of the ${total} library books. The librarian stamps your reading card.`], onClose);
    } else onClose?.();
  }));
}

// ---------------------------------------------------------------- teacher
const TEACHER = 'Teacher Amara';

export function openTeacher(game, town) {
  const st = game.state, S = learnState(st);
  const first = !S.met;
  S.met = 1;
  const menu = () => {
    const reviews = reviewDue(st, 1).map((l) => ({ l, review: true, why: `A quick question about something you learned ${ago(st, l)}. Remembering it again is what makes it stick.` }));
    const picks = [...reviews, ...zpdLessons(st, 3 - reviews.length)];
    const opts = [...picks.map((p) => (p.review ? `REVIEW: ${p.l.title}` : p.l.title)), 'MY GOAL', 'WHAT I LEARNED', 'BYE'];
    game.push(new ChoiceScene(game, {
      x: 4, y: 4, w: 168, size: 5.5, lineH: 11,
      options: opts,
      drawExtra: (ui, i) => {
        const h = opts.length * 11 + 10, p = picks[i];
        ui.box(4, h + 6, 168, 26);
        const g = goalOf(st);
        const txt = p ? p.why : i === picks.length ? (g ? `Your goal: ${g.title} (${g.done}/${g.n}).` : 'Choose a small goal for your next trip. You pick it; I will not grade it.') : i === picks.length + 1 ? 'The lessons you have taken, and the books you have read.' : 'See you soon!';
        ui.wrap(txt, 156, 5).slice(0, 3).forEach((l, k) => ui.text(l, 10, h + 11 + k * 7, { size: 5, color: p ? '#2e7a4a' : MUTED }));
      },
      onSelect: (i) => {
        if (picks[i]) teach(game, picks[i].l, menu, !!picks[i].review);
        else if (i === picks.length) chooseGoal(game, menu);
        else if (i === picks.length + 1) learned(game, menu);
      },
    }));
  };
  if (first) game.say([
    `Welcome to the ${town.name} library! I am ${TEACHER}, the teacher here.`,
    'I keep an eye on what you are working on: your open puzzles, and how your research skills are growing.',
    'Then I pick lessons that are just one step ahead of you: not what you already know, not what is still too far.',
    'The bookshelves have more to read on every topic. The fire is lit, the armchairs are soft. Take your time.',
  ], menu);
  else game.say(['Hello again! Here is what I think would help you most right now.'], menu);
}

function chooseGoal(game, back) {
  const st = game.state, cur = goalOf(st), list = goalChoices(st);
  const pick = () => game.push(new ChoiceScene(game, {
    x: 4, y: 4, w: 168, size: 5.5, lineH: 11, options: [...list.map((x) => x.title), 'NOT NOW'],
    drawExtra: (ui, i) => {
      const h = (list.length + 1) * 11 + 10;
      ui.box(4, h + 6, 168, 26);
      const txt = list[i] ? list[i].text : 'Maybe later.';
      ui.wrap(txt, 156, 5).slice(0, 3).forEach((l, k) => ui.text(l, 10, h + 11 + k * 7, { size: 5, color: '#2e7a4a' }));
    },
    onSelect: (i) => {
      if (!list[i]) return back();
      setGoal(st, list[i].id);
      game.say([`Good choice: "${list[i].title}". ${list[i].text}`, 'I will keep count for you: you will see your progress during your encounters.'], back);
    },
  }));
  const intro = (st.goals?.met || 0) >= 2 && !cur
    ? ['Scientists set small goals they can reach soon. You have met a few process goals already, so you can now aim for a result too.']
    : ['Scientists set small goals they can reach soon, about HOW they work. Pick one for your next trip.'];
  if (cur) game.say([`Your goal now: ${cur.title} (${cur.done}/${cur.n}). ${cur.text}`, 'Want to change it?'], () => game.push(new ChoiceScene(game, {
    x: 116, y: 74, w: 56, size: 7, lineH: 12, options: ['KEEP', 'CHANGE'],
    onSelect: (j) => (j === 0 ? back() : pick()),
  })));
  else game.say(intro, pick);
}

function ago(st, l) {
  const d = learnState(st).done[l.id];
  const min = Math.max(1, Math.round(((st.playTime || 0) - (d?.t || 0)) / 60));
  return min >= 90 ? `${Math.round(min / 60)} hours ago` : `${min} minutes ago`;
}

function teach(game, l, back, review = false) {
  const st = game.state, S = learnState(st);
  const r = new RNG((Math.random() * 4294967296) >>> 0);
  const order = l.check.options.map((o, k) => k);
  for (let k = order.length - 1; k > 0; k--) { const j = r.int(0, k); [order[k], order[j]] = [order[j], order[k]]; }
  // Pretesting (Richland, Kornell & Kao 2009): trying the question BEFORE the
  // lesson, even when the guess is wrong, makes the lesson stick better. So a
  // new lesson opens with its question as a guess; the lesson then answers it.
  let guess = null;
  const ask = (pre = false) => game.push(new ChoiceScene(game, {
    x: 4, y: 52, w: 168, size: 5.5, lineH: 11, cancelable: false,
    options: order.map((k) => l.check.options[k]),
    drawExtra: (ui) => {
      ui.box(4, 4, 168, 44);
      ui.text(review ? 'REVIEW: DO YOU STILL REMEMBER?' : pre ? 'TAKE A GUESS FIRST (ANY ANSWER IS FINE)' : 'QUICK CHECK', 10, 8, { size: 5, color: BLUE });
      ui.wrap(l.check.q, 156, 5.5).slice(0, 4).forEach((t, k) => ui.text(t, 10, 17 + k * 7.5, { size: 5.5 }));
    },
    onSelect: (i) => {
      if (pre) {
        guess = order[i];
        logEvent(st, `Lesson "${l.title}": guessed ${guess === l.check.a ? 'right' : 'wrong'} before the lesson`);
        return game.say([`You guessed: "${l.check.options[guess]}". Hold on to that guess while I explain.`, `${tr(l.title).toUpperCase()}`, ...l.pages,
          'Now, with all that: what is your answer? Change it or keep it.'], () => ask());
      }
      const ok = order[i] === l.check.a;
      // teaching, not assessment: logged as an event, never scored
      if (review) recordReview(st, l, ok);
      else S.done[l.id] = { ok: ok ? 1 : 0, t: Math.round(st.playTime || 0), box: 0 };
      logEvent(st, `${review ? 'Review' : 'Lesson'} "${l.title}": check ${ok ? 'right' : 'missed'}`);
      audio.sfx(ok ? 'confirm' : 'blip');
      const b = l.book && bookById(l.book);
      game.say([
        ok ? (review ? 'You remembered! I will ask again in a while, a little later each time.' : 'Exactly right!') : `Not quite. The answer is: ${l.check.options[l.check.a]}.`,
        ...(guess !== null && guess !== l.check.a && ok ? ['Your first guess was different, and you changed your mind with the evidence. That is exactly what scientists do.'] : []),
        l.check.why,
        ...(review && !ok ? ['No problem: forgetting is normal. I will ask you again soon, and it will stick a little better each time.'] : []),
        ...(b ? [`If you want more, read "${b.title}" on the ${shelfName(SHELF_OF[b.id]).toLowerCase().replace(/^the /, "")} shelf.`] : []),
      ], back);
    },
  }));
  if (review) game.say([`Let's see if you remember "${l.title}". Try to recall it before you look at the options.`], () => ask());
  else game.say([`Before I explain "${l.title}", take a guess at this question. Do not worry about getting it wrong: a guess gets your brain ready to learn.`], () => ask(true));
}

function learned(game, back) {
  const st = game.state, S = learnState(st);
  const lessons = LESSONS.filter((l) => S.done[l.id]).map((l) => l.title);
  const books = allBooks().filter((b) => S.books[b.id]).map((b) => b.title);
  const lines = [];
  lines.push(lessons.length ? `Lessons (${lessons.length}/${LESSONS.length}): ${lessons.join('; ')}.` : 'No lessons yet. Pick one from my list!');
  lines.push(books.length ? `Books read (${books.length}/${allBooks().length}): ${books.join('; ')}.` : 'No books read yet. The shelves are waiting.');
  game.say(lines, back);
}

// ---------------------------------------------------------------- cozy corners
export function restInArmchair(game) {
  const st = game.state, S = learnState(st);
  const cured = hasStatus(st, 'chill') && cureStatus(st, 'chill');
  const unread = allBooks().filter((b) => !S.books[b.id]);
  const lines = ['You sink into the soft armchair by the fire. The room smells of old paper and tea.'];
  if (cured) lines.push('The warmth soaks into your bones: your chill is gone!');
  if (unread.length) {
    const b = unread[Math.floor(Math.random() * unread.length)];
    lines.push(`Someone left a book on the armrest: "${b.title}". Read it?`);
    game.say(lines, () => game.push(new ChoiceScene(game, {
      x: 116, y: 74, w: 56, size: 7, lineH: 12, options: ['READ', 'REST'],
      onSelect: (i) => { if (i === 0) readBook(game, b); else game.say('You rest a while, listening to the fire.'); },
    })));
  } else {
    lines.push('You have read every book here. You close your eyes and listen to the fire.');
    game.say(lines);
  }
}

export function readChalkboard(game) {
  const st = game.state;
  const rv = reviewDue(st, 1)[0];
  if (rv) { game.say(['The chalkboard. In the corner, a reminder:', `"REVIEW TODAY: ${rv.title}"`, 'Ask the teacher: remembering it again makes it stick.']); return; }
  const p = zpdLessons(st, 1)[0];
  game.say(p
    ? ['The chalkboard. Today\'s lesson, in Teacher Amara\'s neat handwriting:', `"${p.l.title}"`, 'Talk to the teacher to take it.']
    : ['The chalkboard is covered in arrows: OBSERVE -> HYPOTHESIS -> RISKY TEST -> REVISE -> PEER REVIEW.']);
}

// ---------------------------------------------------------------- librarian
export function openLibrarian(game, town) {
  const st = game.state, S = learnState(st);
  const total = allBooks().length, n = Object.keys(S.books).length;
  const menu = () => game.push(new ChoiceScene(game, {
    x: 84, y: 4, w: 88, size: 7, lineH: 12,
    options: ['READING CARD', 'WHAT IS HERE?', 'BYE'],
    onSelect: (i) => {
      if (i === 0) {
        const perShelf = Object.entries(SHELVES).map(([top, list]) => `${shelfName(top)}: ${list.filter((b) => S.books[b.id]).length}/${list.length}`);
        game.say([`Your reading card: ${n} of ${total} books.`, perShelf.join('. ') + '.', n < total ? 'Stamps at 5, 10, 20 and all of them!' : 'A golden star. Well read!'], menu);
      } else if (i === 1) {
        game.say([
          'Shelves along the walls: method, history, biology, chemistry, physics and mathematics. The journal rack is in the corner.',
          'Teacher Amara by the chalkboard explains whatever you are ready to learn next.',
          'By the door, two computers: SKILLS & TESTS for your research profile, and GRANTS to apply for funding.',
          'And the armchairs by the fire are for everyone.',
        ], menu);
      }
    },
  }));
  if (!S.metLibrarian) {
    S.metLibrarian = 1;
    game.say([`Welcome to the ${town.name} library! Shh... just kidding, talk all you like.`, 'Everything here is free: books, lessons, the fire. I will keep your reading card.', 'Our history shelf tells of EARTH, the world where people first worked out how to do science. Its story is everyone\'s to learn from.'], menu);
  } else game.say(['Welcome back! Have a look around.'], menu);
}
