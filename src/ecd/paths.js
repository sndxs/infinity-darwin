// Learning paths: what each level of each construct looks like in the game.
// Used by the Learning Paths page (paths.html). The levels and the evidence
// come from ecd/model.js; these are the words that describe each step.
// Sources: docs/mapa-constructos.md (N0-N4) and docs/techo-doctorado.md (N5+).

// The school/university/research equivalents of the eight levels.
export const BANDS = [
  'school: first steps', 'school', 'secondary / early undergraduate', 'undergraduate',
  "master's", 'PhD', 'postdoc, leading scientist', 'open research (no upper limit)',
];

// Observables whose difficulty is set per event, growing without limit.
// b = from + per * (generation - 5).
export const VARIABLE = {
  stat_bestfit: { from: 0.6, per: 0.12, note: 'grows with the generation of the lineage (gen 5 and beyond)' },
};

// One line per level: Novice ... Frontier.
export const PATHS = {
  HYP: [
    'Guesses or picks an idea after one or two cases; ideas often contradict the notes.',
    'Checks that an idea fits all the cases seen, mostly with one-attribute rules.',
    'Proposes compound ideas (AND/OR, intervals) that fit every note, then tests them.',
    'Keeps several ideas alive, knows which data would separate them, and makes risky predictions.',
    'Picks the idea that fits best when no idea fits every case (variable lineages).',
    'Poses their own questions about the world and turns them into testable claims.',
    'Builds theories that unify many findings across families.',
    'Open: ever harder lineages and questions the game generates.',
  ],
  EXP: [
    'Tests at random or repeats the same test on the same specimen.',
    'Tries new cases but changes several things at once.',
    'Changes one variable at a time.',
    'Designs tests where rival ideas disagree, and plans the fewest tests that settle the question.',
    'Replicates on different individuals and plans samples big enough for noisy data.',
    'Designs whole studies with controls and a budget, and defends the design.',
    'Designs research programmes and evaluates the designs of others.',
    'Open.',
  ],
  EVI: [
    'One confirmation "proves" the idea.',
    'Looks for confirming cases (positive testing); claims get rejected in peer review.',
    'Accepts that a counterexample refutes and starts testing where ideas can fail.',
    'Tests systematically where ideas could fail and claims only what the data support.',
    'Weighs evidence that is noisy: how many cases fit, how many misses variants can explain.',
    'Judges the strength of published evidence and writes claims that survive review.',
    'Reviews the work of others and spots errors in famous arguments.',
    'Open.',
  ],
  SAMP: [
    'One individual stands for the whole species.',
    'Gathers "some" cases because the game asks, without knowing why.',
    'Knows more individuals give more confidence; replicates in another encounter.',
    'Plans sample sizes before investigating; distrusts small samples in journals.',
    'Chooses sample sizes for variable data and estimates how common a variant is.',
    'Plans the power of a study before running it.',
    'Designs sampling for whole populations and lineages.',
    'Open.',
  ],
  REV: [
    'Ignores the case that contradicts the idea ("the animal got it wrong").',
    'Drops the idea but proposes another one the same case already refutes.',
    'Makes local changes that explain the new case.',
    'Restructures the idea using all the cases; revises published claims with own data.',
    'Tells a real refutation from noise: a variant individual is not a counterexample, a typical one is.',
    'Revises a theory when anomalies pile up.',
    'Changes the field: detects anomalies that force a new theory.',
    'Open.',
  ],
  STAT: [
    'Treats every case as certain; one odd case breaks everything.',
    'Notices that individuals of one species can differ.',
    'Compares ideas by how many cases each one fits.',
    'Uses DNA to tell variant individuals from typical ones.',
    'Chooses the best-fitting idea among rivals in variable lineages; collects 6+ notes before judging.',
    'Does the same far from home, where up to a third of individuals are variants.',
    'Reasons with variation in the hardest lineages (40% variants and more).',
    'Open: the variant gets more common with every generation, toward half the population.',
  ],
  EVO: [
    'Sees species as unrelated.',
    'Notices that species of one family look alike across generations.',
    'Explores farther generations and uses the lineage view.',
    'Sequences species together with their relatives.',
    'Joins lineages with DNA across three or more generations (evolution papers).',
    'Estimates how common a variant is in a population (population genetics papers).',
    'Reconstructs whole branches of the tree of life.',
    'Open.',
  ],
  // Research ethics (v4). After Saunders & Rennie 2013 (ethical inquiry into
  // socioscientific issues) and the INTEGRITY high-school course: from rules
  // obeyed for their own sake, to reasons, to weighing people and alternatives.
  ETH: [
    'Follows or breaks rules depending on whether someone is watching; "it worked" justifies the method.',
    'Knows the basic rules (do not invent data, do not copy, do not hurt animals) as rules.',
    'Explains WHY the rules exist: trust in data, credit, the welfare of the creatures, safety.',
    'Weighs harms against benefits and looks for alternatives (replace, reduce, refine) before deciding.',
    'Builds ethics into study design: sample sizes that avoid needless harm, safe disposal, honest reporting plans.',
    'Considers several stakeholders and cultural views (pluralism); defends a decision with reasons.',
    'Shapes the norms of a field: reviews the ethics of others\' work, mentors, speaks up about misconduct.',
    'Open: new dilemmas that the rules do not cover yet.',
  ],
  GAME: [
    'Wanders without using the tools.',
    'Uses observation and the basic items.',
    'Uses stations, lenses, bait and the journal on purpose.',
    'Runs the whole research cycle: field, station, peer review, funding.',
    'Plans expeditions to far lineages.',
    '', '', '',
  ],
};
