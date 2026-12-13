# Infinity Darwin as a Socio-Technical Artifact for Gameful Science Learning

*White paper: design rationale and validity argument for the system as a whole*
*Sergio Araneda · version 0.2 · December 2026*

> **Status.** This is a working argument. It states what the game is for, what would make its
> design *correct* and its implementation *successful*, and what evidence would show that it works
> in classrooms. Most claims about design and implementation have backing today. Most claims about
> learning and classroom use are still open, and this paper lists the studies they need.

---

## 1. Purpose

Infinity Darwin is a browser game in which the player is a field researcher in an endless,
procedurally generated world. Players discover animal and plant species and find the hidden rules
behind their behaviour. They propose hypotheses, design experiments, sample individuals, sequence
DNA, publish papers, check other researchers' claims and apply for funding.

**Intended function (F).** *To afford gameful experiences through which students learn how
scientific inquiry works (forming and testing hypotheses, designing informative experiments, judging
evidence, sampling and replicating, revising beliefs, reasoning about evolution), as a recommended
complement to classroom science teaching.*

Two parts of F matter for evaluation:

1. **Gameful experience.** Play should feel like play: voluntary, autonomous and challenging
   (Deterding et al., 2011). It should not feel like a worksheet with sprites.
2. **Learning as a complement.** The game does not replace teaching. It is one element in a
   classroom system with a teacher, a curriculum and peers.

## 2. Theoretical frame: technical artifacts and their extension to socio-technical artifacts

### 2.1 The dual nature of technical artifacts (Kroes)

Kroes and Meijers (2006) and Kroes (2012) describe a technical artifact as having a **dual nature**:

- a **physical (structural) nature**: what it is materially. For software, this is the code, its
  algorithms and its run-time behaviour.
- an **intentional (functional) nature**: what it is *for*, which depends on human intentions, in
  design and in use.

A function is not a property of the structure alone. The **design** links the two: it is a
description of a structure together with the claim that this structure, used properly, realises
the function. This gives three distinct evaluative questions, which Kroes keeps apart:

| Question | Object | Infinity Darwin |
|---|---|---|
| Is the **design correct**? | the design (plan) | If the game were built exactly as designed and used according to its use plan, would it realise F? |
| Is the **implementation successful**? | the built artifact vs. the design | Does the running software actually have the structure and behaviour the design specifies? |
| Is the artifact **properly used**? | the use | Do students and teachers use it according to the use plan, under the assumed conditions? |

A failure at any level defeats the function claim, but for different reasons and with different
fixes. A correct design can be badly implemented (bugs, performance). A perfect implementation can
realise a wrong design (fun but teaches nothing). A good artifact can be misused (scores used as grades).

Following Houkes and Vermaas (2010), function ascriptions are made relative to a **use plan**: a
series of goal-directed actions that include manipulating the artifact. The use plan is part of
what is designed and evaluated.

### 2.2 Extension to socio-technical artifacts

In a classroom the function F is not realised by the software alone. It is realised by a
**socio-technical system**: the game, students, a teacher, school rules (time, devices, privacy
law, assessment policy) and a curriculum (Kroes, Franssen, van de Poel & Ottens, 2006). Such a
system has components of different kinds:

- **technical components** (the game, the devices, the browser),
- **human agents in roles** (student-player, teacher-facilitator, researcher-evaluator), each with a
  use plan they may or may not follow,
- **social and institutional rules** (lesson structure, grading policies, data protection).

Two consequences follow for design and evaluation:

1. **Function realisation is distributed.** Part of F depends on actions that the designer cannot
   control: a teacher debriefing after play, students comparing findings. The designer can only
   make those actions *possible, easy and likely*. These are **interface requirements** between the
   technical artifact and the rest of the system (Section 4).
2. **Correctness of design includes the use plans of all roles.** A design is correct for the
   socio-technical function only if the use plans of the human roles are feasible under the
   institutional rules. For example, a game that needs two-hour sessions is incorrectly designed for
   a school with 45-minute periods, however good the game is.

> *Author's note.* Section 2.2 will be aligned with the author's own extension of Kroes' theory to
> socio-technical artifacts, and references will be added. The structure used here (artifact +
> agents in roles + rules, with function realisation distributed across them) is the working version.

## 3. The design and why it should realise F (design correctness)

### 3.1 Inquiry mechanics

| Design element | Inquiry practice it instantiates | Rationale |
|---|---|---|
| Each species behaviour is a **hidden rule** (feeding preferences, numeric responses, habitat ranges, mate choice). | Scientific discovery as search in hypothesis and experiment spaces | Klahr & Dunbar (1988) |
| **OBSERVE** (natural data) vs. **TEST** (designed experiment) | Observation vs. experimentation; control of variables | Chen & Klahr (1999) |
| A hypothesis must fit **all** notes; only predictions made **after** proposing count as evidence; one failure refutes it | Falsification; prediction vs. accommodation | Popper; NGSS practices 3, 4, 7 |
| Peer review gives a counterexample when a claim only *happened* to fit | Severe testing; social validation of knowledge | |
| Papers need n ≥ 2 individuals; follow-ups at n = 4, 8, 16, 32 | Sampling, replication, statistical power (informally) | |
| Journals by fictional researchers, with real data and sometimes wrong conclusions | Critical reading of literature; replication | |
| DNA, lineages, generations that change with distance | Evolution, common descent, genetics | NGSS LS3, LS4 |
| Grant interviews scored with a rubric | Communicating a research plan; honesty about one's record | NGSS practice 8 |

### 3.2 Gameful mechanics

Gameful experience is supported through the three needs of self-determination theory, which
predict enjoyment and engagement in games (Ryan, Rigby & Przybylski, 2006):

- **Autonomy**: an endless open world, free choice of what to study, where to travel and which
  adventures to accept. A custom avatar with culturally diverse clothing.
- **Competence**: puzzles that grow harder with distance, degrees from B.Sc. to Laureate, clear
  feedback (refutations, peer review, coach tips).
- **Relatedness**: townsfolk, collaborators who co-author papers, fictional colleagues in journals,
  a shared class world (classroom code), and the creator in person (the penthouse of the Darwin Tower).

### 3.3 Embedded formative assessment

The game observes inquiry behaviour continuously with Evidence-Centered Design (Mislevy, Steinberg
& Almond, 2003) and returns formative feedback. Its separate validity argument is in
[whitepaper-assessment.md](whitepaper-assessment.md).

### 3.4 Threats to design correctness (rebuttals)

- **Fun without learning**: players may optimise for money or degrees with trial and error. The
  design reduces this with refutation and peer review (trial and error does not get published) and
  with an assessment that rewards strategy, not outcomes.
- **Learning without fun**: text-heavy screens can feel like schoolwork. The design keeps text in
  three-line boxes and makes most actions visual.
- **Transfer**: the species are fantastic. Transfer to real science content needs teacher
  bridging, which is part of the use plan (Section 4).

## 4. Interface requirements: what the classroom asks of the game

Treating the classroom as part of the system turns its constraints into requirements on the artifact:

| Classroom condition | Requirement on the game | Status |
|---|---|---|
| Lessons of 30–50 minutes, interrupted at any time | Auto-save, resumable sessions, meaningful 15–20 minute arcs | ✔ implemented |
| Whole-class discussion needs shared referents | **CLASSROOM code**: everyone with the same code explores the same world | ✔ implemented |
| Teachers need to see learning, not just play | **EXPORT MY DATA**: evidence log and estimates as JSON | ✔ implemented (a teacher dashboard is future work) |
| School devices (Chromebooks, tablets), unreliable networks | Runs in any browser, installable, offline after first load, no install rights needed | ✔ implemented |
| Privacy law for minors (e.g. FERPA, GDPR) | No accounts, no tracking, data stays on the device | ✔ implemented |
| Assessment policy: avoid unfair high-stakes use | All scores framed as formative; validity argument readable in-game | ✔ implemented |
| Diverse students | Avatar choices across skin tones, genders, cultures; bilingual grant officer | ✔ partly (UI is English only) |
| Teachers' time to prepare | Teacher guide, debrief questions, curriculum mapping | ✘ to do |
| Accessibility | Keyboard-only play; screen-reader and colour-blind support | ✘ partly |
| Continuous improvement | In-game FEEDBACK button: private messages to the creator (no account), or public GitHub issues | ✔ implemented |

### Use plans by role

- **Student**: create a researcher (or join a class world), explore, study at least two species
  per session, visit a Testing Station and read the coach page, share one finding in class.
- **Teacher**: choose a class code; introduce the game as "being a field scientist"; run 2–4
  sessions; debrief with prompts such as *"What convinced you your hypothesis was right? What would
  have proved it wrong?"*; optionally collect exported data; never grade with the scores.
- **Researcher/designer**: collect feedback and play data with consent, update the arguments.

## 5. Successful implementation

The implementation conforms to the design if the running software behaves as specified. Current backing:

- **Determinism**: the world is a pure function of `(seed, coordinates)`. The same seed (class
  code) always produces the same world, which the classroom requirement needs.
- **Rule correctness**: puzzle rules, hypothesis candidates, peer-review counterexamples and
  evidence rules are computed from the same rule objects. Scripted simulations exercised the
  officer, the puzzles and the assessment rules during development.
- **Robustness**: offline play, local saves with migration across versions.

Still needed: an automated test suite in the repository, testing on school hardware, and
accessibility audits.

## 6. Validity argument for the function claim

The overall claim is: *used according to its use plan in a classroom, Infinity Darwin produces
gameful experiences and contributes to students' understanding of scientific inquiry.* Following
argument-based validation (Kane, 2013; Toulmin, 1958), the claim breaks into inferences, each with
a warrant, backing and rebuttals:

| # | Inference | Warrant | Evidence needed | Status |
|---|---|---|---|---|
| 1 | **Design → function** (design correctness) | The mechanics instantiate inquiry practices and gameful needs (Section 3) | Expert review by science teachers, learning scientists and game designers; alignment with NGSS practices | Theoretical backing; reviews pending |
| 2 | **Built artifact → design** (implementation) | The software conforms to the specification | Automated tests, bug reports, device and accessibility testing | Partial |
| 3 | **Use → experience** (gamefulness) | Players experience autonomy, competence, relatedness; play is voluntary | Playtests; gameful experience questionnaire (e.g. GAMEFULQUEST; Högberg et al., 2019); voluntary play time outside class | Pending |
| 4 | **Experience → learning** | Engaged inquiry play improves inquiry skills | Pre/post tests of inquiry skills (e.g. control of variables, Chen & Klahr, 1999; Lawson, 1978) with a comparison group; in-game estimate growth | Pending |
| 5 | **Classroom fit** (socio-technical) | The use plans are feasible under school rules | Teacher interviews, fidelity-of-implementation logs, time cost, device problems | Pending |
| 6 | **Consequences** | Benefits outweigh harms, for all groups | Differential effects by gender, language, gaming experience; misuse reports | Pending |

### Types of evidence required

1. **Analytical evidence** for design correctness: theory mapping (this paper), expert panels, cognitive walkthroughs.
2. **Engineering evidence** for implementation: tests, simulations, issue tracking.
3. **Experiential evidence** for gamefulness: questionnaires, interviews, behavioural engagement (session length, return rate).
4. **Learning evidence**: quasi-experimental or randomised designs, transfer tasks, assessment data.
5. **Socio-technical evidence**: case studies of real classrooms, teacher use plans as enacted, institutional constraints.
6. **Consequential evidence**: equity analyses, unintended uses.

## 7. Research agenda

1. Expert review of design and of the ECD evidence rules (inferences 1 and the assessment's scoring).
2. Think-aloud playtests with 10–15 students aged 12–16.
3. Classroom pilots in 2–3 schools with teacher interviews and exported data.
4. A comparison study with pre/post inquiry measures.
5. Translation (Spanish first), teacher guide, accessibility.

## References

- AERA, APA, & NCME (2014). *Standards for Educational and Psychological Testing*.
- Chen, Z., & Klahr, D. (1999). All other things being equal: Acquisition and transfer of the control of variables strategy. *Child Development, 70*(5), 1098–1120.
- Deterding, S., Dixon, D., Khaled, R., & Nacke, L. (2011). From game design elements to gamefulness: Defining "gamification". *Proceedings of MindTrek 2011*.
- Högberg, J., Hamari, J., & Wästlund, E. (2019). Gameful Experience Questionnaire (GAMEFULQUEST). *User Modeling and User-Adapted Interaction, 29*, 619–660.
- Houkes, W., & Vermaas, P. E. (2010). *Technical Functions: On the Use and Design of Artefacts*. Springer.
- Kane, M. T. (2013). Validating the interpretations and uses of test scores. *Journal of Educational Measurement, 50*(1), 1–73.
- Klahr, D., & Dunbar, K. (1988). Dual space search during scientific reasoning. *Cognitive Science, 12*(1), 1–48.
- Kroes, P. (2012). *Technical Artefacts: Creations of Mind and Matter*. Springer.
- Kroes, P., Franssen, M., van de Poel, I., & Ottens, M. (2006). Treating socio-technical systems as engineering systems: Some conceptual problems. *Systems Research and Behavioral Science, 23*(6), 803–814.
- Kroes, P., & Meijers, A. (2006). The dual nature of technical artefacts. *Studies in History and Philosophy of Science, 37*(1), 1–4.
- Lawson, A. E. (1978). The development and validation of a classroom test of formal reasoning. *Journal of Research in Science Teaching, 15*(1), 11–24.
- Mislevy, R. J., Steinberg, L. S., & Almond, R. G. (2003). On the structure of educational assessments. *Measurement, 1*(1), 3–62.
- NGSS Lead States (2013). *Next Generation Science Standards*.
- Ryan, R. M., Rigby, C. S., & Przybylski, A. (2006). The motivational pull of video games: A self-determination theory approach. *Motivation and Emotion, 30*, 344–360.
- Toulmin, S. (1958). *The Uses of Argument*. Cambridge University Press.
