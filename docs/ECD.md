# Infinity Darwin: Evidence-Centered Design

The game includes a stealth assessment built with **Evidence-Centered Design** (ECD; Mislevy,
Steinberg & Almond). Normal play produces the evidence. The librarian in every town LIBRARY
(they replaced the old Testing Stations; see [biblioteca.md](biblioteca.md)) shows the resulting
estimates and gives feedback.

Code: `src/ecd/model.js` (student and evidence models), `src/ecd/items.js` (diagnostic task
model), `src/scenes/assessment.js` (presentation), with evidence rules wired into
`scenes/encounter.js`, `scenes/menu.js`, `scenes/overworld.js` and `scenes/journal.js`.

## 1. Student model (constructs)

Each construct is a discrete latent variable with eight levels: Novice, Developing, Proficient,
Expert, Researcher, Doctor, Luminary and Frontier, at θ = -1.5, -0.5, ... 5.5 (one apart). The prior
is (.33, .33, .18, .09, .04, .02, .007, .003). An open-ended rating on the same scale (`rating`,
shown as XP) keeps rising without limit; it moves toward the difficulty of what you can do.

| ID | Construct | Claim we want to make |
|---|---|---|
| HYP | Hypothesis forming | Proposes explanations that fit all data, after enough observations, and commits to them |
| EXP | Experimental design | Designs informative tests: new cases, control of variables, discriminating tests |
| EVI | Evidence & falsification | Tests ideas where they could fail; claims survive peer review |
| SAMP | Sampling & replication | Gathers cases across individuals and encounters; builds DNA samples |
| REV | Belief revision | Revises ideas after refutation, using the counterexample |
| STAT | Reasoning with variation | Picks the best-fitting idea when individuals vary, gathers enough notes, uses DNA to set variants apart |
| EVO | Evolution & genetics | Explores generations, sequences and compares relatives |
| ETH | Research ethics (v4) | Reports honestly and gives credit, cares for the creatures studied (3Rs), works safely, and weighs who could be helped or harmed, with reasons |
| GAME | Game understanding | Understands the game's tools, items, stations and research loop |

## 2. Evidence model

### Evidence rules (work product → observable)

| Observable | Situation (task) | Scored good when… | Constructs (weight) |
|---|---|---|---|
| hyp_consistent | Proposing a hypothesis | it fits every note | HYP 1, EVI .5 |
| hyp_timing | Proposing a hypothesis | ≥ 3 observations of that behaviour exist | HYP 1, SAMP .4 |
| hyp_commit | Leaving an encounter | ≥ 4 obs: a hypothesis proposed in it (good), or none at all (bad) | HYP 1 |
| test_novel | TEST | input not already in notes (repeat on same individual = bad) | EXP 1 |
| test_discrim | TEST without a hypothesis, ≥ 2 live candidates | live candidates predict different outcomes | EXP 1, EVI .3 |
| test_cov | Consecutive TESTs (feeding, courtship) | exactly one variable changed | EXP 1 |
| test_risky | TEST with a working hypothesis | some live rival predicts differently (a severe test) | EVI 1 |
| peer_review | Field Station | claim accepted (rejected = bad) | EVI 1, SAMP .5 |
| revise | First proposal after a refutation | consistent with notes | REV 1, HYP .3 |
| revise_speed | Encounter with a refutation | revised idea proposed before leaving | REV 1 |
| multi_session | Hypothesis reaches claim | confirmations span ≥ 2 encounters | SAMP 1 |
| sample_dna | Encounter, unsequenced species, swabs available | sampled (not sampling = bad) | SAMP 1, EVO .4 |
| pop_sample | SAMPLE on already-sampled species | (achievement: logged, not scored) | SAMP 1, EVO .5 |
| seq_relative | Sequencing a new species | a known relative is also sequenced | EVO 1 |
| lineage_view | Journal genome page | viewed a sequenced ancestor comparison (once per species; achievement) | EVO 1 |
| explore_tier | Encounter | first time reaching a higher generation (achievement) | EVO 1, GAME .3 |
| bait_timing / lens_use | Item use | bait at patience ≤ 2 / lens with ≥ 2 wrong candidates left | GAME 1 |
| encounter_use | Leaving an encounter | ≥ 2 actions (0 actions = bad) | GAME 1 |
| explore, forage, use_tools, station_use | Overworld, menus, stations | (achievements; explore and use_tools once per town or tool) | GAME (+SAMP .2) |
| replication | Field Station | (achievement) follow-up paper with a bigger sample (n=4..32) | SAMP 1, EVI .3 |
| prop_question / prop_method / prop_sample / prop_fit / prop_honest | Grant interview (scripted officer by default; optional LLM officer) | officer's rubric score ≥ 2/3 (question; method; sample; fit + feasibility; honest record) | HYP / EXP / SAMP / GAME .6 + HYP .4 / EVI |
| lit_read | Library | read a paper by another researcher (once per paper; achievement) | GAME .6, EVI .3 |
| lit_critical | Encounter / Field Station | your own data refutes, or your published paper replicates, a journal claim (achievement) | EVI 1, REV .3 |
| quest_done | Any | completed an adventure from a notice board (achievement) | GAME .5, EXP .3 |
| tech_build | Biotech lab | built a tech-line item from the family's parts plus established science (or tried without the science) | GAME .6, EVI .2 |
| diagnose | Encounter | treated a sick animal once its symptoms fit a single disease (or treated on a guess) | EVI .6, HYP .4 |
| mix_plan | Biotech lab | mixed essences whose known properties predicted a reaction (or could not react) | HYP .5, EVI .3 |
| lure_use | Overworld | a scent lure worked in the right habitat (achievement) | EXP .5, GAME .3 |
| habitat_known | Encounter | found a known species again in its recorded habitat (achievement) | EXP .6, GAME .2 |
| diag_* | Library test item (SKILLS & TESTS) | correct answer | the item's construct, a = 1.6 |
| stat_* , evo_* | Far lineages with variants (see [techo-doctorado.md](techo-doctorado.md)) | best fit, enough notes; the rest are achievements | STAT, EVO |
| prop_honest | Grant interview | only when you claimed something that can be checked (saying nothing is not evidence of honesty) | EVI 1, ETH .6 |
| guild riddles | Guild initiation | each riddle scores its own skill: geology and botany `hyp_consistent`, doctor `sur_cause`, vet `diagnose`, anthropology `eth_society`; the computer science riddle is logged only | (as listed) |

**Achievements** (marked `oneSided` in `model.js`) can only go well. They are logged and shown as
activity, but they do not move the estimate: an outcome that cannot fail says nothing about the level.
Only decisions that can go either way lift a player into the research levels.

**Puzzle difficulty.** Core evidence (HYP, EXP, EVI, SAMP, REV with weight ≥ .5) happens inside a
puzzle of difficulty *d* (ecd/flow.js). Its item difficulty is shifted by 0.25·(d − 2), so solving
harder puzzles is stronger evidence. Scripts written by computer scientists are never scored.

### Measurement model

For an observable with discrimination *a*, difficulty *b* and construct weight *w*:

P(good | level ℓ) = 1 / (1 + exp(-a·w·(θℓ - b)))

Each construct keeps a log-likelihood vector over its eight levels. Every scored observation adds
log P(outcome | ℓ). Before each update the existing vector is multiplied by a **decay of 0.985**,
which makes the estimate a recency-weighted posterior (roughly the last 65 observations). Recent
practice counts more, so the profile can show learning.

The posterior is softmax(log prior + log-likelihood). The report shows the full distribution, the
most likely level and the evidence count. A level is only shown after 3 pieces of evidence.

**Simplification:** this is a set of naive-Bayes updates, one per construct. An observable that
loads on several constructs updates each one independently, with its weight. A full Bayes net
would model the dependencies between constructs.

## 3. Task model

- **Field tasks.** Encounters with four behaviour puzzles: classification, comparison, function
  and interval. Task features are discipline, generation (difficulty), group size and patience.
  Field Stations (peer review, sequencing) and exploration are also tasks.
- **Diagnostic tasks.** Library test items are generated procedurally, one per construct, in
  random order:
  - EXP: control of variables (change only X)
  - EVI: pick the test that separates two hypotheses
  - HYP: which function fits three data points
  - REV: which idea fits all notes after a refutation
  - SAMP: whose claim is best supported, or the risk of a single individual
  - EVO: closest relative from DNA similarity, chromosome fusion, or where descendants live
  - GAME: mechanics questions

  Each item gives immediate formative feedback with an explanation.

## 4. Assembly and delivery (four-process architecture)

1. **Activity selection:** the player chooses freely; the encounter picks a behaviour, favouring
   ones with an open hypothesis.
2. **Presentation:** encounters and Library test items.
3. **Evidence identification:** the evidence rules above (`evidence()` calls).
4. **Evidence accumulation:** `model.js`, which updates the posteriors.

The librarian has three screens:
- **SKILLS:** posterior bars per construct; press A for detail (belief per level, per-observable
  evidence, focused feedback).
- **COACH:** strengths, things to improve with concrete tips, constructs with too little
  evidence, and a next step.
- **LOG:** the scored activity log.

## 5. Data stored (`state.ecd`, saved with the game)

| Field | Content |
|---|---|
| `ll[C]` | Decayed log-likelihood over the 8 levels: the sufficient statistic for the posterior |
| `rating[C]`, `maxB[C]`, `disc` | Open-ended rating per construct and per discipline, and the hardest item done well |
| `task` | The puzzle context of the open encounter (cleared when a game is loaded) |
| `n[C]` | Number of evidence pieces per construct |
| `stats[obs]` | `{ n, g, r }`: totals and the last 12 outcomes as a string, used by feedback |
| `log` | The last 250 entries `{ s: steps, o: observable, g: 0/1, d: detail }` plus unscored context events |
| `flags`, `maxTier` | Rate limits and once-only keys (towns visited, lineage views, tool use) |

This is enough to rebuild the posteriors, explain each estimate from its evidence, and export the
raw log for offline psychometric analysis, such as calibrating *a* and *b* from real play data.

Grant interviews are the only open-ended task. By default a **scripted officer** (`src/gen/officer.js`)
reads the player's messages for standard research terms (species and behaviour names, hypotheses,
controls, falsification, sample sizes, needs) in English or Spanish, checks claims against the
record, asks for what is missing, and scores the same six-criterion rubric. Optionally
(`OFFICER_MODE = 'llm'`), an LLM (Claude) plays the officer instead: it
interviews the player over several turns, sees a summary of the player's own research record (never
the hidden rules) and ends by calling a `submit_decision` tool with a strict schema. That tool
returns a score from 0 to 3 for each of six criteria, plus strengths and advice. The game, not the
model, turns those scores into ECD observables and the award. Results go to `state.grants.history`
(funder, step, scores, total, first message, number of turns).

## 6. Feedback generation

For each observable with ≥ 3 outcomes (the recent window if it has ≥ 4):
- **Strengths:** success rate ≥ 75%.
- **To improve:** success rate < 60%, ranked by (1 − rate) · log(n + 1) · a. Each one comes with
  its tip.
- **Next step:** the top improvement tip. If there is none, the tip of the strongest observable
  of the weakest construct.
- Constructs with fewer than 3 pieces of evidence get a "how to show this skill" hint.

## 7. Known limitations and next steps

- The *a* and *b* parameters are expert guesses and have not been calibrated with data.
- Constructs are assumed independent. A Bayes net with a general "scientific reasoning" parent
  would let evidence spread between related skills.
- `test_discrim` and `test_risky` judge informativeness against the candidate set shown in the
  encounter, not against the full space of hypotheses.


## Validity

The interpretation and use argument for these scores is in
[whitepaper-assessment.md](whitepaper-assessment.md). A summary can be read in the game: **IS IT VALID?** at any town library.

## Construct map

How each construct develops from a complete beginner to an expert, the disciplinary content of the
puzzles, links to standards (NGSS, PISA 2025, Common Core, Chilean curriculum) and the gaps found are in
[mapa-constructos.md](mapa-constructos.md) (in Spanish).

## Titles and flow (2026-12-17)

Titles now come only from this model, and puzzle difficulty follows a flow model instead of distance: see [flujo.md](flujo.md).

The testing stations are now town LIBRARIES (teacher with ZPD lessons, bookshelves, journals, and the librarian who keeps this assessment): see [biblioteca.md](biblioteca.md). Lessons are logged as events and are never scored.

## Research ethics (v4, cycle 26)

ETH is one of the nine constructs (HYP, EXP, EVI, SAMP, REV, STAT, EVO, ETH, GAME). It cuts across all four fields and has four strands:

| Strand | Observable | Where the evidence comes from | b |
|---|---|---|---|
| Honesty (data) | `eth_integrity` | dilemmas: the note that does not fit; twenty ways to look | -0.6 |
| Credit | `eth_credit` | dilemma: whose data? | -0.2 |
| Care for creatures (3Rs) | `eth_care` | dilemma: the stress study | 0.2 |
| Safety and environment | `eth_safety` | dilemmas: the leftover brew; far from home (releasing a species) | 0 |
| People and society | `eth_society` | dilemmas: the secret buyer (dual use); the sacred grove (consent, pluralism); anthropology: asking before you write a life story, the teahouse riddle, a partnership agreed with a community (once per community) | 0.8 |
| (all) | `diag_ETH` | Library test: one dilemma per test, from a random field | 0 |
| Honesty with funders | `prop_honest` (now EVI 1 + ETH 0.6) | grant proposals, the journalist | 0 |
| Credit, honesty (in play) | `eth_credit`, `eth_integrity` | publishing (cycle 27): cite notes taken from papers; report notes that do not fit | as above |

**Scoring rule.** Each dilemma has one answer with the best REASONS: it weighs
harms and benefits, looks for alternatives and respects the people affected.
The wrong answers are of two kinds: breaking a norm (fabricating, plagiarising,
polluting) and refusing all action ("never study animals", "burn the notes").
The second kind is wrong because it ignores the benefits of research and the
responsibility to manage risks, not because of an opinion. The feedback always
gives the reason. The difficulty order (honesty first, consequences for people
last) follows the learning progression in `src/ecd/paths.js`.

**Delivery.** Dilemmas appear as one-time surprises on the road (a staged
scene with a choice), never twice. The Library has the book "Doing Science
Right" and four ETH lessons (one per level, as for the other constructs).

**Limits.** A multiple choice shows which reason a player RECOGNISES, not how
they would argue. Teachers should use the dilemmas to open discussion
(Saunders & Rennie 2013), not as a grade. The answer keys were written by the
developer and need review by science teachers and ethicists.

