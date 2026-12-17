// Personal goals, set with the teacher (Zimmerman & Kitsantas 1997; Bandura &
// Schunk 1981). Near, concrete PROCESS goals that the learner chooses and
// tracks build skill and self-efficacy better than distant outcome goals;
// once the process is automatic, an OUTCOME goal takes over. Logged only:
// goals never feed the ECD model or titles.
import { logEvent } from '../ecd/model.js';

export const GOALS = [
  { id: 'risky', n: 2, title: '2 RISKY tests', text: 'Run 2 RISKY tests: cases where your idea and a rival idea predict different things.' },
  { id: 'cov', n: 3, title: 'Change ONE thing, 3 times', text: 'Three times, change only ONE thing between one test and the next.' },
  { id: 'novel', n: 4, title: '4 new cases', text: 'Try 4 cases you have never tested before.' },
  { id: 'revise', n: 1, title: 'Revise after a failure', text: 'When an idea fails, pick a new one that fits all your notes.' },
  // the outcome goal, offered once two process goals are met
  { id: 'paper', n: 1, title: 'Get a paper accepted', text: 'Take a well-tested idea to a FIELD STATION and get it accepted.', outcome: true },
];

const G = (st) => (st.goals ||= { met: 0, active: null });
export const goalOf = (st) => { const g = G(st).active; return g ? { ...GOALS.find((x) => x.id === g.id), done: g.done } : null; };
export const goalChoices = (st) => GOALS.filter((x) => !x.outcome || G(st).met >= 2);

export function setGoal(st, id) {
  G(st).active = { id, done: 0 };
  logEvent(st, `Set a goal: ${GOALS.find((x) => x.id === id).title}`);
}

// one step of progress; returns the line to show, or null
export function goalTick(st, kind) {
  const g = G(st), a = g.active;
  if (!a || a.id !== kind) return null;
  const def = GOALS.find((x) => x.id === kind);
  a.done++;
  if (a.done < def.n) return `YOUR GOAL: ${def.title} (${a.done}/${def.n}).`;
  g.active = null;
  g.met++;
  logEvent(st, `Goal met: ${def.title}`);
  return `GOAL MET: ${def.title}! You set it and you did it. Choose your next goal with the teacher at any LIBRARY.`;
}
