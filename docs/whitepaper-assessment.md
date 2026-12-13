# Validity Argument for the Infinity Darwin Assessment

*White paper: interpretation and use argument for the embedded inquiry assessment*
*Sergio Araneda · version 0.2 · December 2026*

> **Status.** The scoring inference has design backing. The generalization, extrapolation and
> use inferences are plausible by design but have no empirical backing yet. Until they do, the
> scores should be read as **conversation starters** for formative use only.

Technical specification: [ECD.md](ECD.md). System-level argument: [whitepaper-system.md](whitepaper-system.md).

---

## 1. What is assessed and why

The game includes a **stealth assessment** (Shute, 2011) built with **Evidence-Centered Design**
(ECD; Mislevy, Steinberg & Almond, 2003). The evidence comes from normal play. At Testing Stations
(purple roofs) players see their profile, coach tips, an evidence log and an optional diagnostic test.

### Constructs (student model)

| ID | Construct | Claim about the player |
|---|---|---|
| HYP | Hypothesis forming | Proposes explanations that fit all data, at the right moment, and commits to them |
| EXP | Experimental design | Designs informative tests: new cases, one variable at a time, tests where rivals disagree |
| EVI | Evidence & falsification | Tests ideas where they could fail; judges when evidence is enough; reads claims critically |
| SAMP | Sampling & replication | Gathers cases across individuals and encounters; replicates with larger samples |
| REV | Belief revision | Revises ideas after refutation, using the counterexample |
| EVO | Evolution & genetics | Explores generations, sequences and compares relatives |
| GAME | Game understanding | Understands the game's tools and research loop (modelled separately to absorb construct-irrelevant variance) |

Each construct has four levels (Novice, Developing, Proficient, Expert). Observables update the
posterior with an IRT-like likelihood, with recency weighting so players can improve.

## 2. Interpretation and Use Argument (IUA)

Following Kane (2006, 2013), we state the intended **interpretation** and **use** and then check
each inference in the chain from performance to decision.

**Interpretation.** *The profile describes the player's current proficiency in seven aspects of
scientific inquiry as shown in this game world.*

**Use.** *Low-stakes formative feedback to the player (coach tips), and material for teachers to
plan discussion and support. Not for grading, ranking, placement or certification.*

```
 Play actions ──(1 Scoring)──> Observables ──(2 Generalization)──> Construct estimates
      ──(3 Extrapolation)──> Inquiry skill beyond the game ──(4 Use)──> Feedback & teaching decisions
```

### Inference 1: Scoring (performance → observable)

- **Warrant**: each evidence rule identifies a behaviour that, according to research on scientific
  reasoning, shows the construct. Examples: a test that changes exactly one variable (control of
  variables; Chen & Klahr, 1999); proposing a hypothesis only after ≥ 3 observations; a test where
  live rival hypotheses predict different outcomes (a discriminating test).
- **Backing (available)**:
  - All rules are documented with situation, scoring condition and construct weights (ECD.md).
  - Rules are computed from the full game state (the true rule, candidates, notes), not from proxies.
  - Development-time simulations with scripted players.
- **Backing (needed)**:
  - Expert review of every rule by science educators.
  - Cognitive labs and think-alouds (response-process evidence, AERA/APA/NCME, 2014): do players
    act for the reasons the rules assume?
- **Rebuttals**: correct actions by chance or by following a walkthrough; interface slips (wrong
  button) scored as reasoning errors.

### Inference 2: Generalization (observables → construct estimate)

- **Warrant**: estimates based on many observables across varied species, behaviours and worlds
  generalise to the universe of possible game situations.
- **Backing (available)**:
  - Procedural generation varies the tasks, so memorising content does not help.
  - The Bayesian model reports uncertainty and labels estimates with fewer than 3 observations as "Not enough data".
- **Backing (needed)**:
  - Reliability: the same players in two worlds (seeds), comparing estimates.
  - Calibration of discrimination and difficulty parameters (currently expert-set) with play data.
  - Model fit checks.
- **Rebuttals**: short sessions give few observables, especially for SAMP and EVO; the recency
  weighting trades stability for responsiveness.

### Inference 3: Extrapolation (estimate → inquiry skill outside the game)

- **Warrant**: the puzzles share the logical structure of real inquiry tasks (hidden causal rules,
  hypothesis and experiment spaces; Klahr & Dunbar, 1988).
- **Backing (needed)**:
  - Convergent evidence: correlations with established measures (control-of-variables tasks;
    Lawson's Classroom Test of Scientific Reasoning, 1978).
  - Discriminant evidence: low correlation with reading speed or general gaming skill once GAME is controlled.
  - Teacher judgements of students' inquiry in class.
- **Rebuttals**: fantasy content and game conventions may limit transfer; reading load (English) is construct-irrelevant.

### Inference 4: Use (estimate → decision)

- **Warrant**: feedback that names a concrete next step improves performance (formative assessment).
- **Backing (available)**: coach tips target the weakest construct and name an in-game action; the
  game explicitly frames scores as formative; this argument is readable inside the game (**IS IT
  VALID?** at Testing Stations).
- **Backing (needed)**:
  - Behaviour change after reading the coach page (measurable from the evidence log).
  - Teacher interviews on interpretability and usefulness.
  - Studies of how exported data is used.
- **Rebuttals**: misuse as grades; over-trust in precise-looking bars; consequences for players
  who receive "Novice" labels.

### Fairness and consequences (cross-cutting)

- **Needed**: differential item functioning of observables by language background, gender and
  gaming experience; analysis of unintended consequences (Messick, 1989).
- **Design mitigations**: no time pressure, recency weighting (players can always improve),
  separate GAME construct, diverse avatars, data that stays on the device.

## 3. Evidence plan

| Phase | Study | Inferences |
|---|---|---|
| 1 | Expert panel review of evidence rules and items | Scoring |
| 2 | Think-aloud sessions (n ≈ 12) | Scoring, Use |
| 3 | Two-world reliability study (n ≈ 60) | Generalization |
| 4 | Convergent/discriminant study with external inquiry measures (n ≈ 150) | Extrapolation |
| 5 | Classroom pilots with teacher interviews and exported logs | Use, Consequences |
| 6 | DIF analysis across groups | Fairness |

## 4. How the game makes the argument visible

- **IS IT VALID?** at every Testing Station shows a summary of this argument by inference:
  claim, scoring, generalization, extrapolation, use and status. Backing is in green, evidence still
  needed in amber, and threats in red.
- **EXPORT MY DATA** downloads the evidence log, so teachers and researchers can inspect and help
  validate the scores.
- The creator, Sergio Araneda, presents the system-level argument in person in the game: the penthouse
  of the Darwin Tower, in the capital city of Meridian.

## References

- AERA, APA, & NCME (2014). *Standards for Educational and Psychological Testing*.
- Chen, Z., & Klahr, D. (1999). All other things being equal. *Child Development, 70*(5), 1098–1120.
- Kane, M. T. (2006). Validation. In R. L. Brennan (Ed.), *Educational Measurement* (4th ed., pp. 17–64).
- Kane, M. T. (2013). Validating the interpretations and uses of test scores. *Journal of Educational Measurement, 50*(1), 1–73.
- Klahr, D., & Dunbar, K. (1988). Dual space search during scientific reasoning. *Cognitive Science, 12*(1), 1–48.
- Lawson, A. E. (1978). The development and validation of a classroom test of formal reasoning. *Journal of Research in Science Teaching, 15*(1), 11–24.
- Messick, S. (1989). Validity. In R. L. Linn (Ed.), *Educational Measurement* (3rd ed., pp. 13–103).
- Mislevy, R. J., Steinberg, L. S., & Almond, R. G. (2003). On the structure of educational assessments. *Measurement, 1*(1), 3–62.
- Shute, V. J. (2011). Stealth assessment in computer-based games to support learning. In S. Tobias & J. D. Fletcher (Eds.), *Computer Games and Instruction* (pp. 503–524).
