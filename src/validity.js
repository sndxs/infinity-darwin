// The two validity arguments shown inside the game. The long versions live in
// docs/whitepaper-assessment.md and docs/whitepaper-system.md.
//
// Each argument is a list of sections. Lines starting with '#' are headings,
// '+' marks backing we already have, '?' evidence still needed, '!' a rebuttal
// (a threat to the claim). Everything else is plain text.

export const ASSESSMENT_ARGUMENT = {
  title: 'VALIDITY OF THE LIBRARY ASSESSMENT',
  intro: 'An argument-based case (Kane) for how the scores in MY PROFILE may be interpreted and used.',
  sections: [
    { name: 'CLAIM', lines: [
      '# Intended interpretation',
      'The estimates in MY PROFILE describe how a player currently reasons about scientific inquiry in this world, on 9 constructs: hypotheses, experiments, evidence, sampling, belief revision, reasoning with variation, evolution, research ethics, and game understanding.',
      '# Intended use',
      'LOW-STAKES, FORMATIVE feedback: the coach tips for the player, and conversation material for a teacher. NOT grades, placement or any high-stakes decision.',
      '# How it works',
      'Evidence-Centered Design: rules turn your actions in play (proposing, testing, sampling, publishing...) into observables, and a Bayesian model updates an 8-level estimate for each construct (Novice to Frontier).',
    ] },
    { name: 'SCORING', lines: [
      '# Inference 1: action -> observable',
      'Warrant: each evidence rule captures a behaviour that experts agree shows the construct (e.g. a TEST that changes exactly one variable shows control of variables).',
      '+ Every rule is written down with its situation and scoring (docs/ECD.md) and is computed from the full game state, not from guesses.',
      '+ Scripted simulations check that rules fire when they should.',
      '? Expert review of each rule by science teachers and learning scientists.',
      '? Think-aloud studies: do players do these things for the reasons we assume?',
      '! Players may act "correctly" by trial and error or by copying a guide.',
    ] },
    { name: 'GENERALIZE', lines: [
      '# Inference 2: observables -> construct estimate',
      'Warrant: enough observables from varied species, behaviours and worlds give a stable estimate.',
      '+ The model reports its own uncertainty: estimates move slowly and need many independent pieces of evidence.',
      '+ Worlds are procedural, so situations vary and memorising answers does not help.',
      '? Reliability: compare estimates for the same player in two different worlds (seeds).',
      '? Calibrate the item parameters (a, b) with real play data instead of expert values.',
      '! Short play sessions give few observables; estimates for SAMPLING and EVOLUTION need long play.',
    ] },
    { name: 'EXTRAPOLATE', lines: [
      '# Inference 3: in-game skill -> inquiry skill in the world',
      'Warrant: the encounter puzzles share the logical structure of real inquiry tasks (hidden rules, hypotheses that must fit all data, falsification).',
      '? Correlate estimates with established measures, e.g. control-of-variables tasks or scientific reasoning tests.',
      '? Check that GAME understanding is not driving the other scores (construct-irrelevant variance); it is modelled separately on purpose.',
      '! Fantasy content may not transfer to real science content without teacher bridging.',
      '! ETHICS: choosing the best-reasoned answer to a dilemma shows which reasons a player recognises, not how they act. Use the dilemmas to open discussion, not as a measure of character.',
      '? Expert review of the ethics answer keys by science teachers and ethicists.',
    ] },
    { name: 'USE', lines: [
      '# Inference 4: estimate -> decision',
      'Warrant: feedback that names a next action helps players improve, and teachers can use profiles to plan discussion.',
      '+ Coach tips are tied to the weakest construct and name a concrete in-game action.',
      '? Do players who read the coach page change their behaviour afterwards? (the LOG makes this measurable)',
      '? Teacher interviews: are the profiles understandable and useful in a lesson?',
      '! Misuse: using the profile as a grade. The game says the scores are formative.',
      '! Fairness: reading load (English text) and gaming experience may disadvantage some players. Needs DIF analysis by language, gender and gaming background.',
    ] },
    { name: 'STATUS', lines: [
      '# Where the argument stands',
      'The SCORING inference has design backing. The GENERALIZATION, EXTRAPOLATION and USE inferences are plausible by design, but still need empirical evidence.',
      'So today the honest reading is: a promising formative tool, under validation. Please treat the numbers as conversation starters.',
      '# Help validate it',
      'Teachers and researchers: export your evidence log (EXPORT MY DATA) and send feedback from the title screen.',
    ] },
  ],
};

export const SYSTEM_ARGUMENT = {
  title: 'IS THIS GAME A GOOD TOOL?',
  intro: 'Infinity Darwin seen as a socio-technical artifact (after Peter Kroes), and what it would take to show it works.',
  sections: [
    { name: 'FUNCTION', lines: [
      '# The function',
      'To create GAMEFUL EXPERIENCES that help students learn how science works (inquiry, evidence, sampling, evolution) as a recommended COMPLEMENT to classroom teaching.',
      '# Dual nature (Kroes)',
      'A technical artifact has a physical (here: software) structure AND a function given by human intentions. The code alone is not a learning tool; it becomes one through a design that links structure to function and through people who use it as intended.',
    ] },
    { name: 'DESIGN', lines: [
      '# Is the design correct?',
      'A design is correct if an artifact built to it, used according to its use plan, would realise the function.',
      '+ Inquiry: every encounter is a small experiment with a hidden rule; ideas must fit ALL data and survive risky tests.',
      '+ Gameful: an open, endless world (autonomy), titles earned from the assessed skills, and papers (competence), townsfolk, collaborators and other researchers (relatedness).',
      '+ Assessment: Evidence-Centered Design turns play into formative feedback.',
      '? Expert review against science standards (NGSS practices) and gameful design theory.',
      '! The design could be fun without being educational, or educational without being fun.',
    ] },
    { name: 'BUILD', lines: [
      '# Is the implementation successful?',
      'An implementation is successful if the built artifact conforms to the design.',
      '+ Deterministic worlds: the same seed always gives the same world, so classes can share one.',
      '+ Runs offline in a browser, no account, no data leaves the device.',
      '+ Automated simulations of puzzles, officers and assessment rules.',
      '? Testing on school hardware (Chromebooks, tablets) and with assistive technology.',
    ] },
    { name: 'SOCIO', lines: [
      '# The socio-technical extension',
      'In a classroom, the function is realised by a SYSTEM: the game + students + teacher + school rules + curriculum. Each human role has a use plan, and the system works only if the parts fit.',
      '# Requirements the classroom places on the game',
      '+ Short, resumable sessions (auto-save, 15-20 minute arcs).',
      '+ A CLASSROOM code so a whole class shares the same world and can compare notes.',
      '+ Teacher-readable evidence: EXPORT MY DATA from any town Library.',
      '+ Privacy by default: local storage only.',
      '+ Low-stakes framing of every score.',
      '? Teacher guide and debrief questions, curriculum mapping, Spanish translation.',
    ] },
    { name: 'EVIDENCE', lines: [
      '# What evidence validates the tool?',
      '1. Design: expert reviews, theory mapping.',
      '2. Implementation: tests, bug reports, device checks.',
      '3. Experience: playtests, gameful-experience questionnaires, play logs.',
      '4. Learning: pre/post inquiry tests with a comparison group.',
      '5. Classroom fit: teacher interviews, fidelity of use, time costs.',
      '6. Consequences: who benefits, who is left out, any misuse.',
      'Today we have mainly 1 and 2. The rest is the research agenda: your feedback helps.',
    ] },
  ],
};
