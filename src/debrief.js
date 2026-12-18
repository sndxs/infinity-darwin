// v4 cycle 53 (education at large, HCI and game studies)
//
// OPEN QUESTIONS (curiosity as an information gap): Loewenstein's theory, as
// used in game design by To, Ali, Kaufman & Hammer (2016); curiosity improves
// memory for what is learned while curious (Kang et al. 2009; Gruber, Gelman &
// Ranganath 2014). A gap only pulls you in when it feels closable, so the
// questions listed first are the ones you have the most evidence on.
//
// FIELD DAY DEBRIEF: in games for learning, much of the learning happens in
// the debrief, when play is linked back to the world (Garris, Ahlers &
// Driskell 2002; Crookall 2010, 2014; Roungas et al. 2018). At dusk, after a
// day with fieldwork, the game looks back on what you did and asks one
// question to think about. Never scored: it only goes in the log, for a
// teacher or parent to pick up.
import { speciesById } from './species.js';
import { behaviourFor } from './behaviours.js';
import { logEvent } from './ecd/model.js';
import { timeOf } from './clock.js';

const lbl = (B, sp) => (typeof B.label === 'function' ? B.label(sp) : B.label || '').toLowerCase();

// Open questions, closest to an answer first.
export function openQuestions(st, max = 6) {
  const out = [];
  for (const [id, e] of Object.entries(st.journal || {})) {
    let sp;
    try { sp = speciesById(st.seed, id); } catch { continue; }
    if (!sp) continue;
    const recs = Object.entries(e.beh || {});
    if (!recs.length) { out.push({ w: 0.5, q: `You have seen the ${sp.name}, but what does it do? Nobody has studied it yet.` }); continue; }
    for (const [key, rec] of recs) {
      if (rec.status === 'done') continue;
      let B;
      try { B = behaviourFor(sp, key); } catch { continue; }
      const what = lbl(B, sp) || key;
      const notes = (rec.obs || []).length;
      if (rec.status === 'claim') out.push({ w: 100 + notes, q: `The ${sp.name}'s ${what}: your idea holds up so far. Will other researchers agree? (peer review at a field station)` });
      else if (rec.hyp) out.push({ w: 50 + notes, q: `The ${sp.name}'s ${what}: you have an idea. What test could prove it WRONG?` });
      else if (notes) out.push({ w: 10 + notes, q: `The ${sp.name}'s ${what}: ${notes} note${notes > 1 ? 's' : ''}, no idea yet. What do the cases where it happens have in common?` });
      else out.push({ w: 1, q: `What rules the ${sp.name}'s ${what}?` });
    }
  }
  return out.sort((a, b) => b.w - a.w).slice(0, max).map((o) => o.q);
}

// ---------------------------------------------------------------- the day
// A snapshot at the start of the day; the debrief tells the difference.
function snapshot(st) {
  let rules = 0, notes = 0;
  for (const e of Object.values(st.journal || {})) for (const r of Object.values(e.beh || {})) { if (r.status === 'done') rules++; notes += (r.obs || []).length; }
  return { species: Object.keys(st.journal || {}).length, rules, notes, enc: st.fieldDay?.enc || 0 };
}

// Called by the overworld when an encounter starts.
export function countEncounter(st, sp = null) {
  st.fieldDay ||= { day: timeOf(st).day, base: null, enc: 0 };
  st.fieldDay.enc = (st.fieldDay.enc || 0) + 1;
  if (sp) st.fieldDay.last = sp.name; // for the talk-about-it line
}

// Call at dawn (or whenever a new day is seen): start counting the day.
export function startDay(st) {
  const day = timeOf(st).day;
  if (st.fieldDay?.day === day && st.fieldDay.base) return;
  st.fieldDay = { day, enc: 0, base: null, told: false };
  st.fieldDay.base = snapshot(st);
}

const QUESTIONS = [
  'Which test today told you the MOST? Why that one, and not the others?',
  'Was one of your ideas wrong today? What did being wrong teach you?',
  'Where near your real home could you watch something like what you studied today?',
  'If you could start today again, what would you test first, and why?',
  'What surprised you today? What did you expect instead?',
  'Which of today\'s notes would you show a friend, to convince them of your idea?',
  'Did you change only ONE thing at a time today? When was that hard?',
];

// The debrief at dusk, or null when there is nothing to look back on.
export function fieldDebrief(st) {
  const fd = st.fieldDay;
  if (!fd?.base || fd.told || timeOf(st).day !== fd.day) return null;
  const now = snapshot(st), b = fd.base;
  const enc = fd.enc || 0, sp = now.species - b.species, rules = now.rules - b.rules, notes = now.notes - b.notes;
  if (!enc && !rules && !notes) return null;
  fd.told = true;
  const bits = [];
  if (enc) bits.push(`met ${enc} creature${enc > 1 ? 's' : ''}${sp > 0 ? ` (${sp} new to your journal)` : ''}`);
  if (notes > 0) bits.push(`took ${notes} note${notes > 1 ? 's' : ''}`);
  if (rules > 0) bits.push(`settled ${rules} rule${rules > 1 ? 's' : ''}`);
  const list = bits.length > 1 ? `${bits.slice(0, -1).join(', ')} and ${bits[bits.length - 1]}` : bits[0];
  const q = QUESTIONS[(st.fieldDay.day + (st.seed || 0)) % QUESTIONS.length];
  const open = openQuestions(st, 1)[0];
  logEvent(st, `Field day ${fd.day} debrief: ${list}. Think-about question: ${q}`);
  return [
    `FIELD DAY ${fd.day}: the sun sets. Today you ${list}.`,
    `LOOKING BACK: ${q} (Nothing to answer here: think it over, or talk it over with someone.)`,
    ...(open ? [`STILL OPEN: ${open}`] : []),
    ...(fd.last ? [talkLine(st, fd)] : []),
  ];
}

// TALK ABOUT IT (cycle 71): science learned in play is remembered better
// when it is talked over at home afterwards with elaborative questions
// (Jant, Haden, Uttal & Babcock 2014, Child Development; Pagano, Haden,
// Uttal & Cohen 2019, Science Education), and explaining to someone else is
// itself a strong way to learn (Fiorella & Mayer 2013, 2014). So the
// debrief ends with a conversation starter about the day's creature: the
// player asks, the other person guesses, the player explains the test.
const TALK = [
  (n) => `TALK ABOUT IT: tonight, describe the ${n} to someone at home and ask them to guess its rule. Then tell them how you would TEST their guess.`,
  (n) => `TALK ABOUT IT: ask someone at home what THEY would test first about the ${n}. Would their test tell two ideas apart?`,
  (n) => `TALK ABOUT IT: explain to someone at home one thing you noticed about the ${n} today, and one thing you still do not know.`,
];
function talkLine(st, fd) { return TALK[(fd.day + (st.seed || 0)) % TALK.length](fd.last); }

// ---------------------------------------------------------------- the plan
// TOMORROW'S PLAN (cycle 67). Planning is the first phase of self-regulated
// learning (Zimmerman 2002), and a plan phrased as WHEN-THEN ("when I meet
// X, I will test Y") roughly doubles follow-through (implementation
// intentions: Gollwitzer & Sheeran 2006, meta-analysis of 94 studies,
// d = .65). After the dusk debrief the player may pick tomorrow's target;
// at dawn the game repeats it as a when-then plan, and says so when the
// target is met. Optional and never scored.
export function planOptions(st, max = 3) {
  const out = [];
  for (const [id, e] of Object.entries(st.journal || {})) {
    let sp;
    try { sp = speciesById(st.seed, id); } catch { continue; }
    if (!sp) continue;
    for (const [key, rec] of Object.entries(e.beh || {})) {
      if (rec.status === 'done' || rec.status === 'claim') continue;
      let B;
      try { B = behaviourFor(sp, key); } catch { continue; }
      const notes = (rec.obs || []).length;
      const then = rec.hyp ? 'test it where your idea and a rival idea DISAGREE'
        : notes ? 'look at what the cases where it happens have in common, and pick an idea'
        : 'collect a few notes, changing ONE thing at a time';
      out.push({ w: (rec.hyp ? 50 : 10) + notes, id, key, name: sp.name, what: lbl(B, sp) || key, then });
    }
  }
  return out.sort((a, b) => b.w - a.w).slice(0, max);
}

export function setPlan(st, o) {
  st.plan = o ? { id: o.id, key: o.key, name: o.name, what: o.what, then: o.then, day: timeOf(st).day + 1, met: false } : null;
  if (o) logEvent(st, `Plan for tomorrow: ${o.name} ${o.what}`);
}

// at dawn: the plan as a when-then sentence, once
export function planReminder(st) {
  const p = st.plan;
  if (!p || p.told === timeOf(st).day) return null;
  if (st.journal?.[p.id]?.beh?.[p.key]?.status === 'done') { st.plan = null; return null; }
  p.told = timeOf(st).day;
  return [`TODAY'S PLAN: WHEN you meet a ${p.name}, THEN ${p.then} (its ${p.what}).`];
}

// an encounter started: is it the planned species?
export function planMet(st, sp) {
  const p = st.plan;
  if (!p || p.id !== sp.id || p.met === timeOf(st).day) return false;
  p.met = timeOf(st).day;
  logEvent(st, `Plan met: ${p.name}`);
  return true;
}
