// The library teacher: short lessons chosen for your ZONE OF PROXIMAL
// DEVELOPMENT (Vygotsky): what you cannot quite do alone yet, but can with a
// little help. Two sources decide what is "next" for you:
//   - SKILL lessons follow the ECD student model: a lesson aimed one level
//     above your current level in a skill is "your next step"; two levels
//     above is a stretch; further away is not offered yet.
//   - TOPIC lessons follow your open puzzles: the discipline and behaviour you
//     are studying now, and features of their difficulty (tie-breakers appear
//     around challenge 2, genetic variants from challenge 5; see ecd/flow.js).
// Lessons TEACH; they are not assessment. The check question at the end gives
// feedback only and is logged as an event, never scored (see docs/biblioteca.md).
// Lessons never reveal a creature's hidden rule.
import { summary, LEVELS, CONSTRUCT } from '../ecd/model.js';
import { speciesById } from '../species.js';
import { difficultyOf } from '../ecd/flow.js';

const L = (o) => o;

export const LESSONS = [
  // ---------------------------------------------------------------- skills
  // Research ethics (v4, cycle 26): one lesson per step of the ETH progression.
  L({ id: 'eth_rules', title: 'The three big no\'s', cid: 'ETH', lv: 1, book: 'ethics', pages: [
    'Three things break science: inventing data, changing data, and copying the work of others.',
    'They are not just rules. If one researcher lies, everybody who builds on that work builds on nothing.',
  ], check: { q: 'Your rule fits every note but one. What do you report?', options: ['All the notes, including the odd one', 'Only the notes that fit', 'The notes, with the odd one changed'], a: 0, why: 'Hiding or changing a note is falsification. The odd case may be the most important one.' } }),
  L({ id: 'eth_why', title: 'Why the rules exist', cid: 'ETH', lv: 2, book: 'ethics', pages: [
    'Rules about honesty protect TRUST. Rules about credit protect the people who did the work. Rules about animals protect creatures that cannot speak for themselves.',
    'Knowing WHY helps when a case is new and no rule fits exactly.',
  ], check: { q: 'Why should you name the student who gave you her counts?', options: ['She did the work, and readers know whom to ask', 'Because a rule says so', 'It does not matter'], a: 0, why: 'Credit is fair to her and useful to science.' } }),
  L({ id: 'eth_3rs', title: 'Replace, reduce, refine', cid: 'ETH', lv: 3, book: 'ethics', pages: [
    'Before any study that could hurt a creature, ask three questions.',
    'Can I REPLACE it, with old data or another method? Can I REDUCE how many creatures I need? Can I REFINE the method so it hurts less?',
    'Then weigh what remains: is the knowledge worth the harm that is left?',
  ], check: { q: 'Which plan follows the 3Rs best?', options: ['Use old notes, swab a few in the wild, cage the fewest, briefly', 'Cage 40 for a month: more data is better', 'Never study animals'], a: 0, why: 'It replaces, reduces and refines, and still answers the question.' } }),
  L({ id: 'eth_people', title: 'Many people, many views', cid: 'ETH', lv: 4, book: 'ethics', pages: [
    'Some questions have no single right answer. A village may see a creature as sacred; a town may want a discovery for power, another for war.',
    'A good decision weighs harms and benefits, looks for alternatives, listens to the people affected, and explains its reasons.',
  ], check: { q: 'A buyer wants your notes kept secret, for money. The best answer:', options: ['Publish openly and warn about the risks', 'Sell: what he does is his business', 'Burn the notes'], a: 0, why: 'Openness lets others check the work and make rules for its risky uses.' } }),
  L({ id: 'hyp_fit', title: 'An idea that fits ALL your notes', cid: 'HYP', lv: 1, book: 'falsify', pages: [
    'Let us start with something every scientist forgets sometimes.',
    'Before you pick a hypothesis, read ALL your notes, not only the last one. A good idea has to agree with every case you have seen.',
    'If an idea fits nine notes and contradicts one, it is wrong, at least near home where creatures follow their rule exactly.',
    'So: read, cross out the ideas that contradict a note, and keep the ones that are left.',
  ], check: { q: 'Your idea fits 5 of your 6 notes (near home, no variants). What now?', options: ['Drop it: one note contradicts it', 'Keep it: 5 of 6 is good', 'Ignore the odd note'], a: 0,
    why: 'Near home every individual follows the rule, so one contradicting note is enough to rule an idea out.' } }),
  L({ id: 'hyp_timing', title: 'When to commit to an idea', cid: 'HYP', lv: 2, book: 'induction', pages: [
    'Some researchers pick a hypothesis after a single observation. Others never pick one at all.',
    'Both are mistakes. One case fits too many ideas; but without an idea, you cannot design a test.',
    'A good moment is after a few varied observations, when the list of ideas that fit is short.',
    'Then commit: make it your working hypothesis and start testing it. You can always change it.',
  ], check: { q: 'When is the best moment to choose a working hypothesis?', options: ['After a few varied notes', 'After the very first note', 'Only when you are certain'], a: 0,
    why: 'One note fits too many ideas, and certainty only comes from testing: commit after a few varied notes.' } }),
  L({ id: 'hyp_simple', title: 'Simple first, then add a condition', cid: 'HYP', lv: 3, book: 'induction', pages: [
    'Harder puzzles have rules with two parts: a main condition, and a second one that decides ties or adds an exception.',
    'Start with the simplest rule that fits your notes. When a case breaks it, ask: is there a second condition that would explain this case?',
    'Look at the cases where the main condition gave a TIE. That is where a tie-breaker hides.',
  ], check: { q: 'Your simple rule fails only on cases where both options tie on the main trait. What is likely?', options: ['A tie-breaker decides those cases', 'The data are wrong', 'Rules never have two parts'], a: 0,
    why: 'Failures that cluster on ties point to a second condition that breaks the tie.' } }),
  L({ id: 'exp_novel', title: 'New cases teach more', cid: 'EXP', lv: 1, book: 'variables', pages: [
    'Here is a question: if you already saw a creature eat seed 6, what do you learn by offering seed 6 again?',
    'Almost nothing. A new case, one you have not tried, can surprise you. That is where information is.',
    'Repeating the same case on the same individual does not even count as new evidence.',
  ], check: { q: 'Which test is most informative?', options: ['A case you have never tried', 'The case that worked last time', 'Any case, it makes no difference'], a: 0,
    why: 'Information comes from cases whose outcome you cannot already predict for sure.' } }),
  L({ id: 'exp_control', title: 'One change at a time', cid: 'EXP', lv: 2, book: 'variables', pages: [
    'When a test has several settings, change only ONE from your last case.',
    'If you change the colour and the size together and the creature reacts differently, you cannot tell which change mattered.',
    'Scientists call this controlling variables. It is slower, but every result means something.',
  ], check: { q: 'Last test: red, size 3. Which next test isolates the effect of size?', options: ['Red, size 5', 'Blue, size 5', 'Blue, size 3'], a: 0,
    why: 'Only the size changed, so any difference comes from the size.' } }),
  L({ id: 'exp_range', title: 'Explore the edges', cid: 'EXP', lv: 3, book: 'variables', pages: [
    'Many rules only show their true shape at the edges: a threshold, a limit, a range with two ends.',
    'Testing only middle values can make two very different rules look the same.',
    'Try low, middle and high values. Then narrow in on where the behaviour changes, like a detective closing in.',
  ], check: { q: 'You suspect a threshold somewhere between 1 and 16. Smart next test?', options: ['The middle, around 8', 'Value 1 again', 'Value 2, then 3, then 4...'], a: 0,
    why: 'Halving the interval finds a threshold in few tests.' } }),
  L({ id: 'exp_split', title: 'Tests that split your rivals', cid: 'EXP', lv: 4, book: 'falsify', pages: [
    'At the research level, every test should earn its place.',
    'Before testing, list the ideas still alive and what each predicts for the case you are about to try.',
    'If they all predict the same thing, skip it. Choose the case where they disagree most: whatever happens, some ideas die.',
  ], check: { q: 'Three ideas left. Case A: all three predict YES. Case B: they predict YES, NO, NO. Which test?', options: ['Case B', 'Case A', 'Either one'], a: 0,
    why: 'Case B eliminates ideas whatever the result; case A cannot.' } }),
  L({ id: 'evi_risky', title: 'Try to break your own idea', cid: 'EVI', lv: 1, book: 'falsify', pages: [
    'Confirmations feel good. But a test your idea was sure to pass proves very little.',
    'A RISKY test is one where your idea could fail: a case where it predicts something different from the other ideas.',
    'Peer reviewers know this. They will look for the case you avoided.',
  ], check: { q: 'What makes a test "risky"?', options: ['Your idea could fail it', 'It is hard to set up', 'It uses rare items'], a: 0,
    why: 'Risky means the idea sticks its neck out: the result could refute it.' } }),
  L({ id: 'evi_enough', title: 'When is evidence enough?', cid: 'EVI', lv: 2, book: 'review', pages: [
    'Bringing a claim to review too early wastes your work; waiting forever wastes your time.',
    'Ask three questions: Did I confirm it several times? On different individuals? Did at least one test risk refuting it?',
    'If all three are yes, the claim is ready.',
  ], check: { q: 'Six confirmations, all on one individual, none risky. Ready for review?', options: ['No', 'Yes', 'Only if the reviewer is kind'], a: 0,
    why: 'One individual and no risky test: the evidence is thin, however many confirmations.' } }),
  L({ id: 'evi_critical', title: 'Reading papers critically', cid: 'EVI', lv: 3, book: 'review', pages: [
    'The journals on the rack contain papers by other researchers. Some are wrong.',
    'When you read one, ask: how big was the sample? Did they test cases that could break their rule? Does my own data agree?',
    'You can copy their data into your notes, but their CONCLUSION is a hypothesis for you to test.',
  ], check: { q: 'A paper claims a rule with n=2 and no risky tests. You should...', options: ['Test it yourself before trusting it', 'Trust it: it is published', 'Ignore all papers'], a: 0,
    why: 'Published is not the same as true; small samples and safe tests deserve a check.' } }),
  L({ id: 'samp_inds', title: 'Many individuals, not many repeats', cid: 'SAMP', lv: 1, book: 'sampling', pages: [
    'One creature is not the whole species. Your claims need confirmations from several individuals.',
    'Groups of two or three are a gift: you can test each one.',
    'And a DNA swab from each individual adds to your sample too.',
  ], check: { q: 'Which sample says more about a species?', options: ['4 individuals, 1 test each', '1 individual, 4 tests', 'They are equal'], a: 0,
    why: 'Different individuals show the species; repeats on one show one animal.' } }),
  L({ id: 'samp_sessions', title: 'Come back another day', cid: 'SAMP', lv: 2, book: 'sampling', pages: [
    'Evidence from one afternoon may hide something: the same group, the same place, the same conditions.',
    'Confirming an idea across several encounters, in different places, makes it far stronger.',
  ], check: { q: 'Why confirm across several encounters?', options: ['Different conditions and individuals', 'It is faster', 'Reviewers like long journals'], a: 0,
    why: 'New encounters bring new individuals and conditions that could break the idea.' } }),
  L({ id: 'samp_n', title: 'n = 2, 4, 8, 16...', cid: 'SAMP', lv: 3, book: 'sampling', pages: [
    'A first paper with n=2 is a start. A follow-up with n=8 is far more convincing.',
    'Bigger samples make it unlikely that a pattern is luck, and they let you see variation within a species.',
  ], check: { q: 'What does n stand for in a paper?', options: ['The number of individuals studied', 'The number of tests', 'The number of authors'], a: 0,
    why: 'n is the sample size: how many individuals.' } }),
  L({ id: 'rev_clue', title: 'A refutation is a clue', cid: 'REV', lv: 1, book: 'falsify', pages: [
    'When your idea is refuted, do not just pick another idea at random.',
    'Look at the case that broke it. What was special about it? That case is the most informative note you have.',
    'The next idea must fit ALL your notes, including the one that just surprised you.',
  ], check: { q: 'Your idea was refuted. The best next step?', options: ['Find an idea that also fits the surprising case', 'Pick any other idea', 'Retest until it works'], a: 0,
    why: 'The failed case tells you where the new idea has to differ from the old one.' } }),
  L({ id: 'rev_speed', title: 'Revise quickly, not rashly', cid: 'REV', lv: 2, book: 'falsify', pages: [
    'After a refutation, propose a revised idea soon, while the evidence is fresh.',
    'But do not panic: near far lineages, a single odd case may be a variant, not a refutation.',
    'Revise when the evidence says so; keep calm when the data are simply noisy.',
  ], check: { q: 'Near home (no variants), one case breaks your idea. You...', options: ['Revise it now', 'Wait for more failures', 'Keep it anyway'], a: 0,
    why: 'Without variants, one contradiction is decisive: revise.' } }),
  L({ id: 'stat_prop', title: 'Variants: think in proportions', cid: 'STAT', lv: 3, minD: 5, book: 'variation', pages: [
    'In far lineages some individuals carry a genetic variant and break the rule. One odd case is not a refutation anymore.',
    'Compare ideas by how many cases they fit. A rule that fits 18 of 20 can be right if about 10% are variants.',
    'But too many misses mean the idea is wrong. The game tells you how many misses the variants can explain.',
  ], check: { q: 'About 10% are variants. An idea fits 17 of 20 cases; a rival fits 11 of 20. Which is better?', options: ['The first', 'The rival', 'Neither: both have misses'], a: 0,
    why: 'Judge by fit: 3 misses are compatible with 10% variants; 9 are not.' } }),
  L({ id: 'stat_dna', title: 'Use DNA to explain odd cases', cid: 'STAT', lv: 4, minD: 5, book: 'genes', pages: [
    'The strongest move with a noisy sample: explain the odd individuals.',
    'SAMPLE them. If DNA shows a variant, its notes can be set apart honestly, because you decided why BEFORE checking the fit.',
    'If a TYPICAL individual breaks your idea, the idea is refuted for good.',
  ], check: { q: 'An odd individual is typical by DNA. What does its contradiction mean?', options: ['Your idea is refuted', 'Nothing: it is noise', 'The DNA test failed'], a: 0,
    why: 'Typical individuals follow the true rule, so the contradiction is real.' } }),

  // ---------------------------------------------------------------- topics
  L({ id: 't_bio_feed', title: 'What do animals eat?', disc: 'Biology', key: 'feed', book: 'selection', pages: [
    'Animals choose food by many cues: the kind of food, its colour, its size.',
    'A rule might depend on one cue, or combine two. So vary one cue at a time.',
    'Remember: colour, size and kind are separate variables.',
  ], check: { q: 'To test whether colour matters, you should...', options: ['Change only the colour', 'Change colour and size', 'Offer the same food again'], a: 0, why: 'Change only the variable you are testing.' } }),
  L({ id: 't_bio_hunt', title: 'Is the chase worth it?', disc: 'Biology', key: 'hunt', book: 'foraging', pages: [
    'Hunters balance the size of the prey against the distance to run.',
    'Some only care about distance, some only about size, some about both together.',
    'Hold one fixed while you change the other.',
  ], check: { q: 'To see if distance matters, you...', options: ['Keep size fixed, change distance', 'Change both at once', 'Only use big prey'], a: 0, why: 'Holding size fixed isolates the effect of distance.' } }),
  L({ id: 't_bio_court', title: 'Choosing a mate', disc: 'Biology', key: 'court', book: 'sexsel', pages: [
    'Animals compare suitors by traits: size, brightness, symmetry. Bright colours and symmetry can be honest signals of health.',
    'Some prefer the biggest; some prefer a middle size, which biologists call stabilising selection.',
    'Use the decoy to change one trait at a time against the rival.',
  ], check: { q: 'What is stabilising selection?', options: ['Favouring the middle', 'Favouring the biggest', 'Favouring the brightest'], a: 0, why: 'Stabilising selection favours intermediate values.' } }),
  L({ id: 't_bio_hab', title: 'Tolerance ranges', disc: 'Biology', key: 'habitat', book: 'tolerance', pages: [
    'Every species nests only within a range of temperatures.',
    'To find a range you must find BOTH edges, low and high.',
    'Some species do the opposite and avoid a middle band. Test both ends and the middle.',
  ], check: { q: 'To find a tolerance range you need...', options: ['Both its lower and upper edge', 'Only the middle', 'Only the hottest value'], a: 0, why: 'A range is defined by two edges.' } }),
  L({ id: 't_chem_feed', title: 'Acids, bases and big molecules', disc: 'Chemistry', key: 'feed', book: 'formula', pages: [
    'Chemical creatures may choose compounds by family (acid, base, salt), by an element they contain (nitrogen?), or by size (number of atoms).',
    'Read each formula carefully: count the atoms, spot the elements.',
    'Pick compounds that differ in only one of those properties.',
  ], check: { q: 'How many atoms are in H2SO4?', options: ['7', '3', '4'], a: 0, why: '2 hydrogen + 1 sulfur + 4 oxygen = 7.' } }),
  L({ id: 't_chem_hunt', title: 'Brewing: recipes and limits', disc: 'Chemistry', key: 'hunt', book: 'stoich', pages: [
    'When a creature brews, the bubbles depend on the drops you add, following a recipe.',
    'Some recipes are straight lines; some stop when an ingredient runs out (a limiting reagent); some only start after the first drops are neutralised.',
    'Try few drops, a medium amount and many drops, and watch the shape.',
  ], check: { q: 'More drops stop making more bubbles after a point. This suggests...', options: ['A limiting reagent', 'A straight-line recipe', 'Nothing at all'], a: 0, why: 'A levelling-off means something ran out.' } }),
  L({ id: 't_chem_hab', title: 'The pH scale', disc: 'Chemistry', key: 'habitat', book: 'ph', pages: [
    'pH 7 is neutral; lower is acidic, higher is basic.',
    'Creatures that soak in pools tolerate a band of pH, or avoid one.',
    'Test acidic, neutral and basic pools before narrowing down.',
  ], check: { q: 'Which is the most acidic?', options: ['pH 2', 'pH 7', 'pH 12'], a: 0, why: 'Lower pH means more acidic.' } }),
  L({ id: 't_chem_court', title: 'Scents: chains and groups', disc: 'Chemistry', key: 'court', book: 'groups', pages: [
    'A scent molecule has a carbon chain (C1 to C5), a functional group (-OH, -COOH, -CHO...) and a strength.',
    'Short chains evaporate fast; long chains linger.',
    'Change the chain, the group or the strength, one at a time.',
  ], check: { q: 'Which smell lasts longer?', options: ['A C5 chain', 'A C1 chain', 'They last the same'], a: 0, why: 'Longer chains evaporate more slowly.' } }),
  L({ id: 't_phys_feed', title: 'Colour versus brightness', disc: 'Physics', key: 'feed', book: 'light', pages: [
    'Light has a colour (its frequency) and a brightness.',
    'Higher frequency, towards violet, carries more energy per photon. Brightness is how many photons.',
    'Vary them separately to see which one the creature cares about.',
  ], check: { q: 'Which light has more energy per photon?', options: ['Violet', 'Red', 'They are equal'], a: 0, why: 'Higher frequency, more energy per photon.' } }),
  L({ id: 't_phys_hunt', title: 'Bounces: a share or a fixed loss?', disc: 'Physics', key: 'hunt', book: 'bounce', pages: [
    'A bouncer may keep a fraction of its drop height, or lose a fixed amount each time.',
    'For small drops the two can look alike. For big drops they differ a lot.',
    'So try a small drop AND a big drop.',
  ], check: { q: 'Bounces 2 from a drop of 4. Which test best tells a share from a fixed loss?', options: ['A drop of 16', 'A drop of 4 again', 'A drop of 3'], a: 0, why: 'A big drop separates "half" (8) from "lose 2" (14).' } }),
  L({ id: 't_phys_hab', title: 'Floating and density', disc: 'Physics', key: 'habitat', book: 'density', pages: [
    'Objects float in liquids denser than themselves and sink in lighter ones.',
    'Water is about 1.00 g/mL. A creature\'s body density decides where it floats.',
    'Find the threshold by halving the interval.',
  ], check: { q: 'A body of 1.10 g/mL in a liquid of 1.05 g/mL will...', options: ['Sink', 'Float', 'Hover'], a: 0, why: 'The liquid is lighter than the body, so it sinks.' } }),
  L({ id: 't_phys_court', title: 'Pitch, loudness, resonance', disc: 'Physics', key: 'court', book: 'waves', pages: [
    'A call has a frequency (pitch) and an amplitude (loudness).',
    'Some creatures respond to calls near their own natural frequency: resonance.',
    'Hold loudness fixed while you change pitch, and the other way round.',
  ], check: { q: 'Which property is loudness?', options: ['Amplitude', 'Frequency', 'Wavelength'], a: 0, why: 'Amplitude is the size of the wave: loudness.' } }),
  L({ id: 't_math_feed', title: 'Number families', disc: 'Math', key: 'feed', book: 'special', pages: [
    'Number creatures pick numbers by family: multiples, primes, squares, triangular numbers...',
    'Many numbers belong to several families. 6 is even, a multiple of 3 and triangular!',
    'Choose numbers that belong to one family but not the other.',
  ], check: { q: 'Which number is triangular but not even?', options: ['15', '6', '10'], a: 0, why: '1, 3, 6, 10, 15: 15 is triangular and odd.' } }),
  L({ id: 't_math_hunt', title: 'Patterns that grow', disc: 'Math', key: 'hunt', book: 'sequences', pages: [
    'A tower can grow by adding the same each day (arithmetic), doubling (geometric), or adding the last two days (Fibonacci).',
    'The first two or three days can fit several patterns.',
    'Look at day 5 or day 6 before deciding.',
  ], check: { q: 'Day 1: 1, day 2: 2, day 3: 4... what could day 4 be?', options: ['8 or 7, check it!', 'Only 8', 'Only 6'], a: 0, why: 'Doubling gives 8; adding 1, 2, 3 gives 7. Observe more days.' } }),
  L({ id: 't_math_hab', title: 'Groups and remainders', disc: 'Math', key: 'habitat', book: 'divis', pages: [
    'Flocking birds may join flocks that split evenly into groups, or that leave a remainder.',
    'Try sizes that separate the ideas: multiples of 2 that are not multiples of 4, and so on.',
  ], check: { q: '14 birds in groups of 4 leaves...', options: ['2', '0', '4'], a: 0, why: '3 groups of 4 = 12, so 2 are left over.' } }),
  L({ id: 't_math_court', title: 'Comparing dances', disc: 'Math', key: 'court', book: 'induction', pages: [
    'A dance is three numbers. Creatures may compare their total, their product, their symmetry or their pattern.',
    'Two dances can have the same total but different products: 2-2-2 and 1-2-3 both total 6, but their products are 8 and 6.',
    'Design rival dances that tie on one feature and differ on another.',
  ], check: { q: '2-2-2 versus 1-2-3: what is equal?', options: ['The total', 'The product', 'Nothing'], a: 0, why: 'Both total 6; the products are 8 and 6.' } }),
  // Several causes at once (Kuhn 2007): which factors matter, and how they add up.
  L({ id: 't_phys_factors', title: 'What sets a swing?', disc: 'Physics', key: 'factors', book: 'induction', pages: [
    'A swing can depend on the rope, the load and the push. Change ONE at a time to see each effect.',
    'Many people think a heavier load swings slower. Test it: for a pendulum, the length is what counts.',
    'Once you know each effect, ADD them up to predict a new set-up.',
  ], check: { q: 'Long rope adds 2 ticks, a big push adds 1. Short rope, small push: 3 ticks. Long rope, big push?', options: ['6 ticks', '5 ticks', '3 ticks'], a: 0, why: '3 + 2 + 1 = 6. Each effect adds on.' } }),
  L({ id: 't_chem_factors', title: 'What speeds a reaction?', disc: 'Chemistry', key: 'factors', book: 'induction', pages: [
    'Heat, a powder instead of a lump, and stirring can all make a reaction faster: more particles meet.',
    'The colour of the flask cannot change how often particles meet. Check such ideas with a test.',
    'Find each effect with a fair test, then add the effects to predict.',
  ], check: { q: 'Why does powder react faster than a lump?', options: ['More surface for particles to meet', 'Powder is hotter', 'Powder weighs less'], a: 0, why: 'Same amount, more surface: more collisions each second.' } }),
  L({ id: 't_bio_factors', title: 'What makes a chick grow?', disc: 'Biology', key: 'factors', book: 'induction', pages: [
    'A chick may grow faster when the nest is warm, the food is plentiful or the days are long.',
    'Not every factor matters for every species. Some that "should" matter do not.',
    'Change one factor at a time, then combine what you learned.',
  ], check: { q: 'Warm nest: +2 g. Extra food: +1 g. Cool nest, usual food: 1 g. Warm nest, extra food?', options: ['4 g', '3 g', '2 g'], a: 0, why: '1 + 2 + 1 = 4.' } }),
  L({ id: 't_math_factors', title: 'Points that add up', disc: 'Math', key: 'factors', book: 'induction', pages: [
    'In a card game each card may be worth some points, and two cards together may give a BONUS.',
    'Find each card\'s value alone first. Then play two together: if the total is more than the sum, there is a bonus.',
  ], check: { q: 'Red alone: +2. Blue alone: +3. No cards: 1 point. Red with blue scores 9. What is the bonus?', options: ['3', '0', '9'], a: 0, why: '1 + 2 + 3 = 6, and 9 - 6 = 3 extra.' } }),
  // Comparing two sides (Siegler 1976; Noelting 1980): conflict cases decide.
  L({ id: 't_phys_balance', title: 'Seesaws: weight AND distance', disc: 'Physics', key: 'balance', book: 'induction', pages: [
    'A seesaw turns by weight TIMES distance from the pivot. 2 weights at 3 steps balance 3 weights at 2 steps.',
    'Many people look only at the weights. A CONFLICT case shows the difference: more weights near the pivot against fewer far out.',
  ], check: { q: '3 weights at 1 step against 1 weight at 4 steps. Which side goes down?', options: ['The 1 weight at 4 steps', 'The 3 weights', 'It balances'], a: 0, why: '3 x 1 = 3, 1 x 4 = 4: the far side wins.' } }),
  L({ id: 't_chem_balance', title: 'How much acid is there?', disc: 'Chemistry', key: 'balance', book: 'stoich', pages: [
    'The amount of acid is its strength TIMES its volume. A weak acid can do as much as a strong one if there is more of it.',
    'Test a strong small beaker against a weak big one.',
  ], check: { q: '1 cup of strength-4 acid against 3 cups of strength-2. Which uses up more chalk?', options: ['The 3 cups of strength-2', 'The strength-4 cup', 'The same'], a: 0, why: '4 x 1 = 4, 2 x 3 = 6.' } }),
  L({ id: 't_bio_balance', title: 'Food per fish', disc: 'Biology', key: 'balance', book: 'foraging', pages: [
    'A fish does best where each fish gets the most food: food DIVIDED by the fish already there (Milinski 1979).',
    'A rich pond full of fish can be worse than a poor, empty one.',
  ], check: { q: '6 food and 3 fish, or 2 food and 1 fish?', options: ['Both give 2 food per fish', 'The 6-food pond', 'The 2-food pond'], a: 0, why: '6 / 3 = 2 and 2 / 1 = 2.' } }),
  L({ id: 't_math_balance', title: 'Shares, not differences', disc: 'Math', key: 'balance', book: 'special', pages: [
    'Which jug tastes stronger? Compare the SHARE of juice: juice / (juice + water).',
    'A common mistake is juice MINUS water. 2 juice + 1 water and 4 juice + 2 water have different differences but the same share.',
  ], check: { q: '1 juice + 1 water, or 3 juice + 2 water: which is stronger?', options: ['3 juice + 2 water', '1 juice + 1 water', 'The same'], a: 0, why: '1/2 = 0.5 and 3/5 = 0.6.' } }),
  L({ id: 't_math_chance', title: 'Are all totals equally likely?', disc: 'Math', key: 'chance', book: 'special', pages: [
    'With two dice, 11 can come up as 5+6 or 6+5: two ways. 12 only as 6+6: one way. So 11 is twice as likely.',
    'A very common idea is that random results are all equally likely. Count the ways before you believe it.',
  ], check: { q: 'Two 6-sided dice. In how many ways can you get 7?', options: ['6', '3', '1'], a: 0, why: '1+6, 2+5, 3+4, 4+3, 5+2, 6+1.' } }),
  L({ id: 't_chem_shift', title: 'A balance that pushes back', disc: 'Chemistry', key: 'shift', book: 'ph', pages: [
    'In A <=> B both reactions run all the time. At balance they run at the same speed.',
    'Change something and the balance pushes back: add A and more B is made; add B and some turns back into A.',
    'Heat favours the direction that ABSORBS heat. Which way that is depends on the reaction: test it.',
  ], check: { q: 'You add more B to A <=> B. The reaction shifts...', options: ['Back, toward A', 'Forward, toward B', 'Not at all'], a: 0, why: 'It uses up some of the extra B.' } }),
  L({ id: 't_bio_cross', title: 'Copies, not blends', disc: 'Biology', key: 'cross', book: 'selection', pages: [
    'Each parent passes ONE of its two copies of a colour gene to each chick. The copies do not blend.',
    'A bird can carry a hidden copy. Two MIXED birds can have a chick of the hidden colour: about 1 in 4.',
    'Some colours win over others (dominant). Some mix in one bird (medium), but still come back apart in its chicks.',
  ], check: { q: 'Dark wins. Two MIXED (dark-looking) birds have 4 chicks. On average:', options: ['3 dark, 1 pale', '4 medium', '4 dark'], a: 0, why: 'AA, Aa, aA, aa: three have a dark copy, one is pale.' } }),
  L({ id: 't_phys_circuit', title: 'Bulbs in a row, rows side by side', disc: 'Physics', key: 'circuit', book: 'waves', pages: [
    'A cell is not a tap of fixed current. It keeps a fixed PUSH (voltage) and the bulbs decide how much current flows.',
    'Two bulbs in a row share the push: each glows much less. Two rows side by side each get the full push: they glow as bright as one.',
    'Many people think rows side by side must share the current and dim. Test it!',
  ], check: { q: 'One bulb glows 9. You add a second bulb in a NEW ROW beside it (ideal cell). The first bulb glows...', options: ['9, the same', 'About 2', 'Half, 4 or 5'], a: 0, why: 'Each row gets the full voltage of the cell.' } }),
  // A mystery key (Klahr & Dunbar 1988): search ideas AND experiments.
  ...['Biology', 'Physics', 'Chemistry', 'Math'].map((disc) => L({ id: `t_${disc.slice(0, 4).toLowerCase()}_repeat`, title: 'What does REPEAT do?', disc, key: 'repeat', book: 'induction', pages: [
    'Many creatures end a pattern with their own REPEAT n. Your first idea may be "the whole thing n times". It may be wrong!',
    'Two ways to find out: think of other ideas (the last n steps? step number n?), and run patterns that tell them apart.',
    'Try n SMALLER than the length, and n BIGGER than it.',
  ], check: { q: 'Three steps A B C, then REPEAT 2 gives A B C B C. What did REPEAT do?', options: ['Played the last 2 steps again', 'Played everything twice', 'Played step 2 again'], a: 0, why: 'B C are the last two steps. "Everything twice" would give A B C A B C.' } })),
  L({ id: 't_ties', title: 'Rules with tie-breakers', minD: 2, book: 'induction', pages: [
    'Your current puzzles are getting richer: some rules have a tie-breaker.',
    'To see a tie-breaker, build cases where the main condition gives a tie. Only then does the second condition decide.',
  ], check: { q: 'Where does a tie-breaker show itself?', options: ['In cases that tie on the main condition', 'In any case', 'Only in big samples'], a: 0, why: 'Otherwise the main condition decides and the tie-breaker never acts.' } }),
];

export const lessonById = (id) => LESSONS.find((l) => l.id === id);

export function learnState(st) {
  st.learn ||= { done: {}, books: {}, last: null };
  return st.learn;
}

// The puzzles the player is working on now: open behaviours with notes.
function openPuzzles(st) {
  const out = [];
  for (const [id, e] of Object.entries(st.journal || {})) {
    const sp = speciesById(st.seed, id);
    for (const [key, rec] of Object.entries(e.beh || {})) {
      if (rec.status === 'done' || !(rec.obs?.length)) continue;
      out.push({ sp, key, d: difficultyOf(sp), recent: e.seen || 0 });
    }
  }
  return out;
}

// Lessons in the zone of proximal development, best first, with the reason.
export function zpdLessons(st, n = 3) {
  const S = learnState(st);
  const open = openPuzzles(st);
  const maxD = open.reduce((m, p) => Math.max(m, p.d), 0);
  const scored = [];
  for (const l of LESSONS) {
    if (l.minD && maxD < l.minD) continue;
    let score = 0, why = '';
    if (l.cid) {
      const s = summary(st, l.cid), cur = s.n < 3 ? 0 : s.level, gap = l.lv - cur;
      if (gap > 2) continue;
      score = gap === 1 ? 3 : gap === 2 ? 1.2 : 0.3;
      why = gap === 1 ? `Your next step in ${CONSTRUCT[l.cid].short} (now ${LEVELS[cur]}).` : gap === 2 ? `A stretch for your ${CONSTRUCT[l.cid].short} skill.` : `A review: you already work at this level.`;
    }
    if (l.disc) {
      const here = open.filter((p) => p.sp.disc === l.disc && p.key === l.key);
      if (!here.length) continue;
      score = Math.max(score, 2.6 + Math.min(1, here.length * 0.2));
      why = `You are studying ${here.slice(0, 2).map((p) => p.sp.name).join(' and ')} right now.`;
    } else if (l.minD) {
      score = Math.max(score, 2.4);
      why = 'Your puzzles have reached this kind of rule.';
    }
    if (S.done[l.id]) { score *= 0.15; why = `Seen before. ${why}`; }
    scored.push({ l, score, why });
  }
  scored.sort((a, b) => b.score - a.score);
  // always keep one place for what you are studying right now (if anything)
  const out = scored.slice(0, n);
  const topic = scored.find((x) => !x.l.cid && !S.done[x.l.id]);
  if (topic && !out.includes(topic)) { out[n - 1] = topic; out.sort((a, b) => b.score - a.score); }
  return out;
}

// ---------------------------------------------------------------- spaced review
// Practice testing + distributed practice (Dunlosky et al., 2013): the two
// "high utility" techniques. A lesson's quick check comes back later, as a
// retrieval question first (no pages), with feedback. Intervals grow after each
// right answer (Leitner boxes: 15, 45, 120, 300 minutes of play); a miss puts it
// back in the first box, like a flashcard to the back of the stack. Reviews mix
// topics (interleaving). Logged, never scored.
export const REVIEW_MIN = [15, 45, 120, 300];
export function reviewDue(st, n = 1) {
  const S = learnState(st), now = (st.playTime || 0) / 60;
  const due = [];
  for (const [id, d] of Object.entries(S.done || {})) {
    const l = lessonById(id);
    if (!l || (d.box || 0) >= REVIEW_MIN.length) continue;
    const at = (d.t || 0) / 60 + REVIEW_MIN[d.box || 0];
    if (now >= at) due.push({ l, late: now - at });
  }
  // the most overdue first, but never two from the same family in a row
  due.sort((a, b) => b.late - a.late);
  const fam = (l) => l.cid || l.disc || l.id.split('_')[1];
  const out = [];
  for (const x of due) if (out.length < n && !out.some((y) => fam(y.l) === fam(x.l)) && fam(x.l) !== S.lastReview) out.push(x);
  if (!out.length && due.length) out.push(due[0]);
  return out.map((x) => x.l);
}
export function recordReview(st, l, ok) {
  const S = learnState(st), d = S.done[l.id] ||= {};
  d.box = ok ? (d.box || 0) + 1 : 0;
  d.t = Math.round(st.playTime || 0);
  d.reviews = (d.reviews || 0) + 1;
  S.lastReview = l.cid || l.disc || l.id.split('_')[1];
}
