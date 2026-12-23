// How a law, a case and an outcome are put into words. Every phenomenon
// follows the same naming of keys, so a new one needs no code here.
import { msg } from '../text/message.js';

const value = (v) => (typeof v === 'number' ? v : msg(`value.${v}`));
const values = (params) => Object.fromEntries(Object.entries(params).map(([k, v]) => [k, value(v)]));

export const titleOf = (ph) => msg(`ph.${ph.id}`);
export const sceneOf = (ph) => msg(`ph.${ph.id}.scene`);
export const whyOf = (ph) => msg(`ph.${ph.id}.why`);
export const lawText = (ph, idea) => msg(`law.${ph.id}.${idea.law}`, values(idea.params));
export const knobText = (ph, knob) => msg(`knob.${knob}`);
export const valueText = value;
export const outcomeText = (ph, seen) => (ph.outcome === 'number' ? msg(`ph.${ph.id}.out`, { n: seen }) : msg(`ph.${ph.id}.${seen}`));
export const settingText = (knob, v) => msg('case.setting', { knob: msg(`knob.${knob}`), value: value(v) });
export const caseText = (given) => {
  const parts = Object.entries(given).map(([k, v]) => settingText(k, v));
  return parts.reduce((a, b) => msg('case.and', { a, b }));
};
export const noteText = (ph, note) => msg('case.note', { given: caseText(note.given), seen: outcomeText(ph, note.seen) });
