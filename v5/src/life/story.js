// THE STORY: one question, followed calmly from beginning to end.
//
// Why did the fireflies leave the meadow? Four ideas are checked one by one,
// the way everything is checked in this game. The rules that keep it easy to
// follow:
//   - one thing to do at a time, always written on the screen
//   - nothing happens by itself: a chapter begins when you talk to someone
//   - no clock: a chapter waits as long as you like
//   - few people, always in the same place
import { published } from './notebook.js';
import { clock } from './game-state.js';

export const NOTES = 3;
const HOME = '0,0', EAST = '1,0', WEST = '-1,0', SOUTH = '0,1';

// `who` tells the chapter; `needs` is what must happen before it can be told.
export const CHAPTERS = [
  { id: 'meadow', who: 'nila', site: HOME },
  { id: 'look', who: 'nila', site: HOME, needs: 'notes' },
  { id: 'method', who: 'nila', site: HOME, needs: 'paper' },
  { id: 'farmer', who: 'farmer', site: EAST },
  { id: 'ranger', who: 'ranger', site: WEST },
  { id: 'lamps', who: 'farmer', site: SOUTH },
  { id: 'test', who: 'nila', site: HOME },
  { id: 'night', who: 'nila', site: HOME, needs: 'night' },
  { id: 'swap', who: 'nila', site: HOME, needs: 'night' },
];
// The ideas, and the chapter that settles each one.
export const IDEAS = [{ id: 'caught', until: 'farmer' }, { id: 'ill', until: 'ranger' }, { id: 'hungry', until: 'ranger' }, { id: 'changed', until: 'swap', holds: true }];

export const newStory = (state) => ({ chapter: 0, since: clock(state).day });
export const chapter = (state) => CHAPTERS[state.story.chapter] ?? null;
export const isOver = (state) => !chapter(state);
export const isTold = (state, id) => state.story.chapter > CHAPTERS.findIndex((c) => c.id === id);
export const notesTaken = (state) => Object.values(state.journal).flatMap((e) => Object.values(e.studies)).reduce((n, s) => n + s.notes.length, 0);

export function isReady(state) {
  const needs = chapter(state)?.needs;
  if (needs === 'notes') return notesTaken(state) >= NOTES;
  if (needs === 'paper') return published(state) >= 1;
  if (needs === 'night') return clock(state).day > state.story.since;
  return true;
}
// Is this the person who has the next chapter?
export const hasChapter = (state, site, who) => { const c = chapter(state); return !!c && isReady(state) && c.site === site.key && c.who === who.role; };
export function turnPage(state) { state.story.chapter++; state.story.since = clock(state).day; }

export function ideaStatus(state, { until, holds }) { return !isTold(state, until) ? 'open' : holds ? 'holds' : 'out'; }

// Where to go next, or null when it can be done anywhere.
export function goalPlace(state, world) {
  const c = chapter(state);
  if (!c) return null;
  if (isReady(state)) { const site = world.siteByKey(c.site), who = site.people.find((p) => p.role === c.who); return who ? { x: who.x, y: who.y, who } : null; }
  const wanted = c.needs === 'night' ? 'hotel' : c.needs === 'paper' && Object.values(state.journal).some((e) => Object.values(e.studies).some((s) => s.status === 'ready')) ? 'station' : null;
  return wanted ? world.siteByKey(HOME).buildings.find((b) => b.kind === wanted).door : null;
}
// Fireflies avoid the light: they shine where there are no bare lamps.
export const fireflies = (state, site) => (site.kind === 'park' || site.key === EAST ? 26 : site.key === HOME ? (isOver(state) ? 26 : 2) : 0);
