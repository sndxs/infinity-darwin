// The library's books: short, accurate introductions to real science, one
// shelf per topic. They teach the ideas behind the puzzles (what a pH scale
// is, why a risky test matters, what a Fibonacci sequence is) without ever
// telling a creature's hidden rule: each book ends with IN THE FIELD, a hint
// on how to USE the idea, not what to conclude.
//
// A book is a ReaderScene document: { id, title, sections: [{ name, lines }] }.
// Lines starting with '#' are headings, '+' good practice, '!' a pitfall,
// '?' a question to think about.

const book = (id, title, by, sections) => ({ id, title, by, sections });

export const SHELVES = {
  method: [
    book('falsify', 'Guess, Then Try to Break It', 'A field guide to hypotheses', [
      { name: 'GUESS', lines: [
        '# A hypothesis is a bet',
        'A scientific hypothesis is a guess that could turn out to be WRONG. "This creature eats even numbers" is a good hypothesis: one odd number it eats would prove it false.',
        '"This creature eats what it likes" is not: no observation could ever contradict it.',
        '+ A good hypothesis forbids things. The more it forbids, the more it tells you.',
      ] },
      { name: 'BREAK IT', lines: [
        '# Falsification',
        'The philosopher Karl Popper (1902-1994) noticed that no number of confirmations can prove a general rule. A thousand white swans do not prove all swans are white; one black swan proves they are not.',
        'So scientists look for the test that could break their idea: a RISKY prediction.',
        '! Testing only cases that you already know work is called positive testing. It feels good and teaches nothing.',
      ] },
      { name: 'RIVALS', lines: [
        '# Tests that tell ideas apart',
        'Most data fit more than one idea. The most useful test is a case where your idea and its rivals predict DIFFERENT things.',
        'If both ideas say "it will eat it", watching it eat tells you nothing about which idea is right.',
        '? Before each test, ask: what would each of my ideas predict here?',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Look at the HYPOTHESIS list: the other ideas there are your rivals.',
        '+ Choose TEST cases where your idea says one thing and a rival says another.',
        '+ A refutation is good news: it removes a wrong idea and points to a better one.',
      ] },
    ]),
    book('variables', 'Change One Thing at a Time', 'Notes on controlled experiments', [
      { name: 'VARIABLES', lines: [
        '# What is a variable?',
        'A variable is anything that can change: the colour of the food, its size, the temperature, the number on a seed.',
        'In an experiment you change one variable on purpose (the independent variable) and watch what happens (the dependent variable).',
      ] },
      { name: 'CONTROL', lines: [
        '# Keep everything else the same',
        'If you change the colour AND the size at once and the creature reacts, which one caused it? You cannot tell. The two changes are confounded.',
        'Change one thing, keep the rest fixed. Then any difference must come from the one thing you changed.',
        '! Changing several things at once saves time but wastes evidence.',
      ] },
      { name: 'COVERAGE', lines: [
        '# Explore the whole range',
        'A rule may only show itself at the edges: very small sizes, very high pH, a seed number above 20.',
        'Try low, middle and high values before deciding what the rule is.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ In TEST, change one row at a time from your last case.',
        '+ Try cases you have never tried: new information beats repeated information.',
        '+ Repeating the exact same case on the same individual adds no new evidence.',
      ] },
    ]),
    book('sampling', 'How Many Is Enough?', 'Sampling for field researchers', [
      { name: 'ONE IS NOT ALL', lines: [
        '# Individuals differ',
        'One creature is one creature. To say something about a SPECIES you need several individuals, and from different places and days.',
        'This is why peer review asks for confirmations from more than one individual.',
      ] },
      { name: 'SAMPLE SIZE', lines: [
        '# Bigger samples, stronger claims',
        'With 2 individuals, a strange result could be luck. With 8, it is much less likely. With 32, a pattern is hard to argue with.',
        'Scientists write the sample size as n. "n = 8" means eight individuals were studied.',
        '+ That is why follow-up papers with n = 4, 8, 16... are worth publishing: they make the finding stronger.',
      ] },
      { name: 'REPEATS', lines: [
        '# Repeats are not new individuals',
        'Testing the same animal ten times in the same way tells you about that animal, not about the species.',
        '! Counting repeats as if they were new cases is called pseudo-replication. It makes weak evidence look strong.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Groups of 2 or 3 creatures let you test several individuals in one encounter.',
        '+ Come back another day and test new individuals: evidence across encounters counts.',
        '+ A DNA swab from each individual also builds your sample.',
      ] },
    ]),
    book('variation', 'When Most Is Not All', 'Reasoning with variable data', [
      { name: 'NOISE', lines: [
        '# Real data are messy',
        'In some lineages a few individuals carry a genetic VARIANT and break the species rule. In real biology too: not every bird migrates, not every plant flowers on time.',
        'When data vary, a single odd case does not refute a rule.',
      ] },
      { name: 'PROPORTIONS', lines: [
        '# Think in proportions',
        'If a rule fits 18 of 20 cases, it may still be the best rule, especially if about 10% of individuals are known to be variants.',
        'Compare ideas by how well they fit MOST of the cases, not by whether they fit every single one.',
        '! But do not ignore too many misses: if a rule fails 8 of 20 times, the variants cannot explain that.',
      ] },
      { name: 'EXPLAIN IT', lines: [
        '# Find the cause of the odd cases',
        'The best way to deal with an odd case is to explain it. A DNA test can show whether an individual carries the variant. Then its data can be set apart honestly.',
        '+ Setting data apart is only honest when you have a reason decided BEFORE looking at whether it fits.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ In far lineages, SAMPLE the odd individuals: DNA tells variants from typical ones.',
        '+ Gather bigger samples there: more cases make proportions clearer.',
      ] },
    ]),
    book('review', 'Peer Review and Replication', 'How science checks itself', [
      { name: 'REVIEW', lines: [
        '# Other eyes on your work',
        'Before a paper is published, other scientists (peers) read it and look for weaknesses: not enough data, a test that could not fail, a conclusion that goes too far.',
        'Peer review is not perfect, but it catches many mistakes.',
      ] },
      { name: 'REPLICATE', lines: [
        '# Do it again, somewhere else',
        'A result becomes trustworthy when OTHER researchers repeat the study and get the same answer. This is replication.',
        'When a result does not replicate, science changes its mind. That is a strength, not a weakness.',
      ] },
      { name: 'READ CRITICALLY', lines: [
        '# Published is not the same as true',
        'Even published papers can be wrong. Ask: how big was the sample? Did they test cases that could break their idea? Could another rule explain the same data?',
        '+ The journals rack in this library has papers by other researchers. Some of them are wrong. Can you tell which?',
      ] },
    ]),
    // v4 (cycle 26): research ethics across the fields.
    // cycle 73: CONTENT FIRST, then the word (Brown & Ryoo 2008, JRST,
    // "Teaching science as a language"; Brown & Spang 2008): each entry
    // says the idea in everyday words, and only then gives it its name.
    book('words', 'Words Scientists Use', 'The idea first, then its name', [
      { name: 'IDEAS', lines: [
        '# Guessing well',
        'A guess about why something happens, one that could turn out to be wrong: a HYPOTHESIS.',
        'What your guess says will happen in a test you have not done yet: a PREDICTION.',
        'Another guess that also fits what you have seen so far: a RIVAL hypothesis.',
        'A rule that says what happens in every case, not just the ones you saw: a LAW or general rule.',
      ] },
      { name: 'TESTS', lines: [
        '# Fair tests',
        'Something you can change, or that changes on its own: a VARIABLE.',
        'Keeping everything the same except the one thing you are testing: CONTROLLING variables.',
        'A test your guess could easily fail, if it were wrong: a RISKY test.',
        'One case that does not fit a rule, and so shows the rule is wrong: a COUNTEREXAMPLE.',
      ] },
      { name: 'DATA', lines: [
        '# What you write down',
        'Something you saw happen, written down as it was: an OBSERVATION.',
        'The individuals you actually looked at, out of all there are: a SAMPLE. How many: n.',
        'An individual that follows a slightly different rule from most of its kind: a VARIANT.',
        'Two things that tend to change together, whether or not one causes the other: a CORRELATION.',
      ] },
      { name: 'CHECKS', lines: [
        '# How science checks itself',
        'Other experts reading your work and looking for mistakes before it is published: PEER REVIEW.',
        'Someone repeating a study to see whether they get the same result: REPLICATION.',
        'How well your feeling of being sure matches how often you are right: CALIBRATION.',
        'Saying who did the work and whose ideas you used: giving CREDIT, or CITING.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ When you meet a new word in a dialog, try to say the IDEA in your own words first.',
        '? Which of these words could you explain to a friend without the book?',
      ] },
    ]),
    book('ethics', 'Doing Science Right', 'Research ethics for young scientists', [
      { name: 'HONESTY', lines: [
        '# Science runs on trust',
        'Nobody can repeat every experiment. So researchers trust each other\'s data. Inventing data (fabrication), changing it (falsification) or copying (plagiarism) breaks that trust.',
        'Report the results that do NOT fit too. A refutation is a finding.',
        '! Trying twenty ways to analyse your data and reporting only the one that "works" is a quiet way of fooling readers.',
        '+ Give credit: name who collected the data and whose ideas you used.',
      ] },
      { name: 'CREATURES', lines: [
        '# Replace, reduce, refine',
        'In 1959 William Russell and Rex Burch proposed three rules for research with animals, the 3Rs, still used today:',
        'REPLACE: use existing data, models or other methods when you can.',
        'REDUCE: use the fewest animals that can answer the question (no more, but no fewer, or the study is wasted).',
        'REFINE: change the method so it causes less pain and stress: a swab instead of a capture, a short visit instead of a cage.',
      ] },
      { name: 'SAFETY', lines: [
        '# What could go wrong?',
        'Every experiment has a safety step: who could be hurt, and where will the waste go? Acids are neutralised, not poured into streams.',
        'Moving a species to a new place is an experiment that cannot be undone: newcomers can spread disease or push out the locals.',
      ] },
      { name: 'PEOPLE', lines: [
        '# Who gains, who could be harmed?',
        'A discovery can be used well or badly (dual use). Scientists share responsibility for the uses they can foresee: they publish openly, warn about risks and help communities make rules.',
        'People see the same question differently, because of their culture, beliefs or needs. Listen, ask for consent, and explain your reasons.',
        '+ There is often no single "right" answer. A good answer weighs the harms, the benefits, the alternatives and the people affected, and says why.',
      ] },
    ]),
  ],

  history: [
    book('darwin', 'The Voyage of the Beagle', 'Charles Darwin, 1809-1882', [
      { name: 'VOYAGE', lines: [
        '# Five years around the world',
        'In 1831 a young Charles Darwin joined HMS Beagle as a naturalist. For five years he collected fossils, plants and animals, and filled notebook after notebook.',
        'In the Galapagos Islands he noticed that mockingbirds were different on different islands, and that locals could tell which island a giant tortoise came from by its shell.',
      ] },
      { name: 'THE IDEA', lines: [
        '# Descent with modification',
        'Back home, Darwin spent twenty years gathering evidence: pigeon breeding, barnacles, earthworms, letters from naturalists everywhere.',
        'His idea: individuals vary, some variations help them survive and have offspring, and those variations are passed on. Over many generations species change and split.',
        'Alfred Russel Wallace reached the same idea independently. Both were presented together in 1858; On the Origin of Species came out in 1859.',
      ] },
      { name: 'LESSON', lines: [
        '+ Darwin did not publish quickly. He looked for every observation that could break his idea, and wrote a whole chapter of "Difficulties on Theory".',
        '+ Careful notes, many individuals, many places: the habits of a good naturalist.',
      ] },
    ]),
    book('mendel', 'The Monk and the Peas', 'Gregor Mendel, 1822-1884', [
      { name: 'PEAS', lines: [
        '# Eight years of counting',
        'In a monastery garden in Brno, Gregor Mendel crossed pea plants with different traits: round or wrinkled seeds, yellow or green, tall or short.',
        'Between 1856 and 1863 he grew and counted thousands of plants.',
      ] },
      { name: 'RATIOS', lines: [
        '# 3 to 1',
        'When he crossed two hybrid plants, about 3 of every 4 offspring showed the dominant trait and 1 showed the hidden (recessive) one. Mendel saw this ratio again and again.',
        'He concluded that traits are carried by paired "factors" (today: genes), one from each parent.',
      ] },
      { name: 'LESSON', lines: [
        '+ Mendel found the pattern because his samples were BIG. With ten plants, 3:1 would have looked like noise.',
        '! His 1866 paper was almost ignored for 34 years. Good science is not always recognised at once.',
      ] },
    ]),
    book('franklin', 'Photo 51', 'Rosalind Franklin and the shape of DNA', [
      { name: 'X-RAYS', lines: [
        '# Light through a crystal',
        'Rosalind Franklin (1920-1958) was an expert in X-ray crystallography: shining X-rays through a crystal and reading the pattern they make to work out the shape of its molecules.',
        'In 1952 her team took a very sharp image of DNA, later called Photo 51. Its X-shaped pattern pointed to a helix.',
      ] },
      { name: 'THE HELIX', lines: [
        '# 1953',
        'James Watson and Francis Crick used her data, shown to them without her knowledge, to build their double-helix model of DNA in 1953.',
        'The two strands pair up base by base, which explained how DNA can copy itself.',
      ] },
      { name: 'LESSON', lines: [
        '+ Careful measurement can reveal a shape no one can see.',
        '! Science is done by people, and credit is not always shared fairly. Today Franklin\'s role is widely recognised.',
      ] },
    ]),
    book('lavoisier', 'Nothing Is Lost', 'Antoine Lavoisier, 1743-1794', [
      { name: 'WEIGHING', lines: [
        '# The balance as a tool',
        'Antoine Lavoisier weighed everything before and after a reaction, even the gases, sealing his experiments in closed vessels.',
        'He found that the total mass never changes: matter is rearranged, not created or destroyed. This is the conservation of mass.',
      ] },
      { name: 'OXYGEN', lines: [
        '# Burning explained',
        'Many chemists thought burning released a substance called phlogiston. Lavoisier showed that burning metals gain weight: they combine with a gas from the air, which he named oxygen.',
        'Working with Marie-Anne Paulze Lavoisier, who drew the apparatus and translated papers, he helped turn chemistry into a science of measurement.',
      ] },
      { name: 'LESSON', lines: [
        '+ A precise measurement can overturn a popular idea.',
        '+ In a reaction, amounts matter: so many units of one substance react with so many of another.',
      ] },
    ]),
    book('archimedes', 'Eureka!', 'Archimedes of Syracuse, about 287-212 BC', [
      { name: 'THE LEGEND', lines: [
        '# The crown and the bath',
        'A famous story (probably a legend) says King Hiero asked Archimedes whether his crown was pure gold. Stepping into a bath, Archimedes saw the water rise and shouted "Eureka!": I have found it!',
        'Gold is denser than silver. A crown mixed with silver would push away more water than the same weight of pure gold.',
      ] },
      { name: 'THE PRINCIPLE', lines: [
        '# Buoyancy',
        'What Archimedes really wrote down: an object in a fluid is pushed up by a force equal to the weight of fluid it pushes aside.',
        'So an object floats in a fluid denser than itself, and sinks in a fluid lighter than itself.',
      ] },
      { name: 'LESSON', lines: [
        '+ One clear principle explains ships, balloons, icebergs and floating creatures.',
      ] },
    ]),
    book('eratosthenes', 'Measuring the Earth with a Stick', 'Eratosthenes, about 276-194 BC', [
      { name: 'SHADOWS', lines: [
        '# Two cities, one noon',
        'Eratosthenes heard that at noon on midsummer day, in the city of Syene, the sun shone straight down a well. In Alexandria, further north, a stick still cast a shadow.',
        'The shadow\'s angle was about one fiftieth of a full circle.',
      ] },
      { name: 'THE EARTH', lines: [
        '# A round planet',
        'If the Earth is round and the sun\'s rays are parallel, the distance between the cities must be one fiftieth of the Earth\'s circumference.',
        'His answer was remarkably close to the true size, more than 2,200 years ago.',
      ] },
      { name: 'LESSON', lines: [
        '+ A good assumption, a simple measurement and some mathematics can reach very far.',
      ] },
    ]),
    book('semmelweis', 'Wash Your Hands', 'Ignaz Semmelweis, 1818-1865', [
      { name: 'TWO WARDS', lines: [
        '# A natural experiment',
        'In a Vienna hospital in the 1840s, many more mothers died of fever in the ward run by doctors than in the ward run by midwives.',
        'Semmelweis compared the two wards, ruling out cause after cause. The doctors came straight from examining bodies; the midwives did not.',
      ] },
      { name: 'THE TEST', lines: [
        '# Chlorinated lime',
        'In 1847 he made doctors wash their hands in a chlorine solution. Deaths fell dramatically.',
        'Many doctors rejected his idea: there was no germ theory yet, and the idea that they were the cause was unwelcome.',
      ] },
      { name: 'LESSON', lines: [
        '+ Compare groups that differ in ONE thing to find a cause.',
        '! Good evidence can still be ignored. Scientists must be willing to be wrong.',
      ] },
    ]),
  ],

  biology: [
    book('mcclintock', 'Genes That Jump', 'Barbara McClintock, 1902-1992', [
      { name: 'SPOTTED CORN', lines: [
        '# Patience with maize',
        'Barbara McClintock studied maize (corn), whose kernels can be speckled with colour. For years she grew plants, crossed them, and looked at their chromosomes under the microscope.',
        'In the 1940s she found that some pieces of DNA can MOVE to a new place in the chromosomes, switching nearby genes on or off. That explained the speckles.',
      ] },
      { name: 'IGNORED', lines: [
        '# Too strange to believe',
        'When she presented her "jumping genes" in 1951, many listeners did not understand or accept the idea.',
        'Decades later, other scientists found jumping genes in bacteria, animals and people. In 1983 she received the Nobel Prize, alone.',
      ] },
      { name: 'LESSON', lines: [
        '+ Careful, patient observation of VARIATION can reveal a whole new mechanism.',
        '! Being rejected is not the same as being wrong. Evidence wins in the end, but it can take time.',
      ] },
    ]),
    book('selection', 'Natural Selection in Four Steps', 'Evolution made simple', [
      { name: 'FOUR STEPS', lines: [
        '# Variation, inheritance, struggle, selection',
        '1. Individuals of a species VARY: size, colour, behaviour.',
        '2. Much of that variation is INHERITED from parents.',
        '3. More young are born than can survive.',
        '4. Those whose traits suit the environment survive and reproduce more. Their traits become more common.',
      ] },
      { name: 'LINEAGES', lines: [
        '# Why species change with distance',
        'When a population spreads into new land, the groups at the edge stop meeting the ones at home. Over many generations each group changes in its own way, and the lineage SPLITS.',
        'Spread farther, and it splits again. So the farther you travel from where a family began, the more splits lie between the species there and their relatives at home. Darwin saw the same with the finches spread across the islands.',
        'Related species share more DNA the more recently they split.',
        '+ That is why sequencing a species and its relatives reveals its history.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Sequence a species AND its older or newer relative: lineage links tell how they evolved apart.',
      ] },
    ]),
    book('sexsel', 'Peacocks and Honest Signals', 'Sexual selection', [
      { name: 'CHOOSY MATES', lines: [
        '# Why so showy?',
        'A peacock\'s tail is heavy and easy for predators to spot. Darwin\'s answer: peahens CHOOSE mates with impressive tails, so those genes spread anyway. This is sexual selection.',
      ] },
      { name: 'HONEST', lines: [
        '# Signals that cannot be faked',
        'Biologist Amotz Zahavi argued that costly ornaments are HONEST signals: only a healthy animal can afford them.',
        'Symmetry is another honest signal: an animal that grew up healthy tends to be more symmetrical.',
      ] },
      { name: 'NOT TOO MUCH', lines: [
        '# Stabilising preferences',
        'Some animals prefer an average size: very small mates may be weak, very large ones may be costly. Selection that favours the middle is called stabilising selection.',
        'Others prefer one extreme (directional selection). Which kind a species shows is something you can test.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Offer decoys that differ in only one trait to see which trait matters.',
        '+ If two suitors tie on the main trait, what decides? Test ties on purpose.',
      ] },
    ]),
    book('foraging', 'Is the Meal Worth the Run?', 'Optimal foraging', [
      { name: 'ENERGY', lines: [
        '# Every chase has a cost',
        'A predator spends energy chasing prey. A big prey far away might be worth it; a tiny prey far away is not.',
        'Optimal foraging theory predicts that animals choose food that gives the most energy for the effort.',
      ] },
      { name: 'RULES OF THUMB', lines: [
        '# Simple decisions',
        'Real animals do not do arithmetic, but evolution shapes simple rules: "chase only if close", "chase only if big", or a balance of size and distance.',
        '+ Rules that compare two variables (size against distance) need tests that vary both, one at a time.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Hold the distance fixed and change the size. Then hold the size fixed and change the distance.',
      ] },
    ]),
    book('tolerance', 'Too Hot, Too Cold, Just Right', 'Tolerance ranges', [
      { name: 'RANGES', lines: [
        '# Every species has limits',
        'Each species survives and breeds only within a range of conditions: temperature, humidity, acidity. Outside it, the animal moves away.',
        'In the early 1900s the ecologist Victor Shelford described these limits as a law of tolerance.',
      ] },
      { name: 'FINDING THEM', lines: [
        '# Search for the edges',
        'To find a range you need to know where it starts and where it ends. Testing only the middle tells you the animal likes it there, not how far its range goes.',
        '+ Some species avoid a middle range instead: test both ends and the middle.',
      ] },
    ]),
    book('genes', 'Genes, Chromosomes and Variants', 'The code inside every cell', [
      { name: 'DNA', lines: [
        '# Instructions in a molecule',
        'DNA is a long molecule made of four kinds of units (bases). Their order is a code: the genes.',
        'Genes are packed into chromosomes. Many animals are diploid: they carry two copies of each chromosome, one from each parent.',
      ] },
      { name: 'VARIANTS', lines: [
        '# Small differences',
        'A mutation is a change in the DNA code. Most are harmless; some change how an animal looks or behaves.',
        'A variant carried by some individuals of a population explains why they behave differently from the rest.',
        '+ Counting how many individuals carry a variant is population genetics.',
      ] },
    ]),
  ],

  chemistry: [
    book('ph', 'Acids, Bases and the pH Scale', 'A taste of chemistry', [
      { name: 'ACIDS', lines: [
        '# Sour and corrosive',
        'Acids release hydrogen ions (H+) in water. Lemon juice, vinegar and stomach acid are acids. A strong acid such as sulfuric acid (H2SO4) is dangerous.',
      ] },
      { name: 'BASES', lines: [
        '# Bitter and slippery',
        'Bases take up hydrogen ions or release hydroxide ions (OH-). Baking soda (NaHCO3) is a mild base; caustic soda (NaOH) is a strong one.',
        'An acid and a base neutralise each other, making water and a salt.',
      ] },
      { name: 'pH', lines: [
        '# From 0 to 14',
        'The pH scale measures acidity: pH 7 is neutral (pure water). Below 7 is acidic, above 7 is basic (alkaline).',
        'Each step is a factor of ten: pH 3 is ten times more acidic than pH 4.',
        '+ Many living things only tolerate a narrow band of pH.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ When a creature chooses pools by pH, test acidic, neutral and basic water before deciding.',
      ] },
    ]),
    book('formula', 'Reading a Chemical Formula', 'What the letters and numbers mean', [
      { name: 'ATOMS', lines: [
        '# Symbols for elements',
        'Each letter stands for an element: H hydrogen, C carbon, N nitrogen, O oxygen, Na sodium, Ca calcium, S sulfur, Cl chlorine.',
        'A small number after a symbol tells how many atoms: H2O has 2 hydrogen and 1 oxygen.',
      ] },
      { name: 'SIZE', lines: [
        '# Counting atoms',
        'Glucose, C6H12O6, has 6 + 12 + 6 = 24 atoms: a big molecule. NaCl (table salt) has 2.',
        '+ Some properties depend on which elements are present (is there nitrogen?), others on size (how many atoms?).',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Compare compounds that differ in one way: same size but different elements, or same elements but different size.',
      ] },
    ]),
    book('groups', 'Functional Groups and Smells', 'Organic chemistry for noses', [
      { name: 'CHAINS', lines: [
        '# Carbon backbones',
        'Organic molecules are built on chains of carbon atoms. C1 has one carbon, C5 has five.',
        'Attached groups of atoms, called FUNCTIONAL GROUPS, give the molecule its character.',
      ] },
      { name: 'GROUPS', lines: [
        '# The usual suspects',
        '-OH: alcohols (like ethanol).',
        '-COOH: carboxylic acids (vinegar, the sharp smell of sweat).',
        '-CHO: aldehydes (almond, cinnamon).',
        '-CO-: ketones (nail-polish remover).',
        '-COO-: esters (the fruity smells of banana and pineapple).',
      ] },
      { name: 'VOLATILITY', lines: [
        '# Short chains fly, long chains linger',
        'Small molecules with short chains evaporate easily: their smell spreads fast but fades fast. Longer chains evaporate slowly: the scent lasts longer.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ A scent has a chain, a group and a strength. Change one of them at a time.',
      ] },
    ]),
    book('stoich', 'Recipes for Reactions', 'Stoichiometry without fear', [
      { name: 'RATIOS', lines: [
        '# Fixed proportions',
        'Reactions follow recipes: 2 molecules of hydrogen react with 1 of oxygen to make 2 of water. The numbers are called coefficients.',
        'Double the ingredients and you double the product, as long as nothing runs out.',
      ] },
      { name: 'LIMITING', lines: [
        '# What runs out first',
        'If one ingredient runs out, the reaction stops, however much of the other you add. The ingredient that runs out is the LIMITING REAGENT.',
      ] },
      { name: 'EXCESS', lines: [
        '# Neutralised first',
        'Sometimes the first part of what you add is used up by something else, for example neutralised by a base already present. Only after that does the reaction you can see begin.',
        '+ Graph product against amount added: a straight line, a line that levels off, or a line that starts late all mean different things.',
      ] },
    ]),
  ],

  physics: [
    // cycle 66: counter-stereotypical scientists (Miller, Nolla, Eagly & Uttal
    // 2018, Draw-a-Scientist meta-analysis; Dasgupta & Asgari 2004)
    book('wu', 'Is the Mirror Fair?', 'Chien-Shiung Wu, 1912-1997', [
      { name: 'A LAW', lines: [
        '# Left and right',
        'For a long time physicists took it for granted that the laws of nature do not care about left and right: a process and its mirror image should happen in the same way.',
        'In 1956 the theorists Tsung-Dao Lee and Chen-Ning Yang pointed out that nobody had actually TESTED this for one of nature\'s forces, the weak force.',
      ] },
      { name: 'THE TEST', lines: [
        '# Cold cobalt',
        'Chien-Shiung Wu, already famous for very careful experiments, designed the test: atoms of radioactive cobalt, cooled to near absolute zero and lined up by a magnet.',
        'Early in 1957 her team reported that the particles flew out more in one direction than in its mirror image. The "law" was broken.',
        'Lee and Yang won the Nobel Prize that year. Wu did not, although her experiment had settled the question; she later received many other honours.',
      ] },
      { name: 'LESSON', lines: [
        '+ Even an idea that EVERYONE believes is a hypothesis until someone tests it.',
        '+ A careful experiment can overturn a law.',
      ] },
    ]),
    book('haytham', 'The Dark Room', 'Ibn al-Haytham, about 965-1040', [
      { name: 'TWO IDEAS', lines: [
        '# How do we see?',
        'Some ancient thinkers believed that the eye sends out rays that touch the things we see. Others believed something enters the eye.',
        'Ibn al-Haytham, working in Cairo about a thousand years ago, decided to settle it with experiments rather than with arguments.',
      ] },
      { name: 'THE TESTS', lines: [
        '# Light in a dark room',
        'He studied light passing through a small hole into a dark room, and showed that light travels in straight lines and that we see when light from an object enters the eye.',
        'His Book of Optics was translated into Latin and read by European scientists for centuries.',
        'He advised readers to question what they read, even from authors they admired, and to check it for themselves.',
      ] },
      { name: 'LESSON', lines: [
        '+ When two ideas disagree, design a test that only one of them can pass.',
      ] },
    ]),
    book('density', 'Why Things Float', 'Density and buoyancy', [
      { name: 'DENSITY', lines: [
        '# Mass in a volume',
        'Density is how much mass fits in a volume, measured in grams per millilitre (g/mL). Water is about 1.00 g/mL; sea water about 1.03; olive oil about 0.92.',
      ] },
      { name: 'FLOATING', lines: [
        '# The rule',
        'An object floats in a liquid denser than itself and sinks in a liquid lighter than itself. If the densities are equal it hovers, neither rising nor sinking.',
        'Fish adjust a gas-filled swim bladder to hover at the depth they like.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ To find a threshold, narrow it down: try a low and a high value, then the middle, then the middle of the half that changed.',
      ] },
    ]),
    book('bounce', 'Bounces and Energy', 'Where does the energy go?', [
      { name: 'BOUNCE', lines: [
        '# Never quite as high',
        'A dropped ball never bounces back to the height it fell from. Some energy turns into heat and sound when it hits the ground.',
      ] },
      { name: 'TWO KINDS', lines: [
        '# A share, or a fixed loss',
        'Some balls keep a fixed SHARE of their energy: they bounce back to, say, 3/4 of the drop height, whatever the height.',
        'Others lose a fixed AMOUNT each time. The two look alike for small drops but differ for big ones.',
        '+ Physicists call the share the coefficient of restitution.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Compare a small drop and a big drop: a share and a fixed loss predict very different bounces for big drops.',
      ] },
    ]),
    book('light', 'Light, Colour and Energy', 'From red to violet', [
      { name: 'COLOUR', lines: [
        '# Frequency',
        'Light is a wave. Its colour depends on its frequency: red is the lowest frequency we can see, violet the highest.',
        'Higher frequency means each particle of light (photon) carries more energy.',
      ] },
      { name: 'THRESHOLD', lines: [
        '# Brightness is not enough',
        'Shine red light on certain metals and nothing happens, however bright the light. Shine blue light, even dim, and electrons fly off.',
        'Albert Einstein explained this photoelectric effect in 1905: what matters is the energy of each photon (its colour), not how many photons there are (brightness).',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Change colour and brightness separately: does one matter, the other, or both?',
      ] },
    ]),
    book('waves', 'Calls, Waves and Resonance', 'The physics of sound', [
      { name: 'WAVES', lines: [
        '# Frequency and amplitude',
        'A sound wave has a frequency (how high the pitch is) and an amplitude (how loud it is). They are independent: a low note can be loud or soft.',
      ] },
      { name: 'RESONANCE', lines: [
        '# Matching frequencies',
        'Every object has a natural frequency. A wave at that same frequency makes it vibrate strongly: resonance. A singer can shatter a glass this way.',
        'An animal tuned to its own frequency may respond most to calls close to it.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ Hold the loudness fixed and change the pitch, then the other way around.',
      ] },
    ]),
  ],

  math: [
    book('nightingale', 'The Rose Diagram', 'Florence Nightingale, 1820-1910', [
      { name: 'COUNTING', lines: [
        '# Data in a war hospital',
        'Florence Nightingale is remembered as a nurse, but she was also a pioneering statistician.',
        'In the military hospitals of the Crimean War (1854-1856) she and others kept careful records of how soldiers died.',
      ] },
      { name: 'THE PICTURE', lines: [
        '# Showing the numbers',
        'The records showed that far more soldiers died from diseases such as cholera and typhus than from wounds. After a sanitary commission cleaned drains and improved ventilation in 1855, the death rate fell sharply.',
        'To persuade the government, she drew the data as a "rose" (polar area) diagram, in which each slice of the circle is a month. In 1858 she became the first woman elected to the Royal Statistical Society.',
      ] },
      { name: 'LESSON', lines: [
        '+ A clear picture of honest data can change what people decide.',
        '? Which of your notes would make a good chart?',
      ] },
    ]),
    book('johnson', 'Check the Machine', 'Katherine Johnson, 1918-2020', [
      { name: 'COMPUTERS', lines: [
        '# People who computed',
        'Before electronic computers were trusted, "computers" were people who did calculations by hand. Katherine Johnson was one of them at NASA\'s Langley centre, where Black women worked in a separate, segregated group at first.',
        'She calculated the paths of spacecraft: where they would go and how to bring them safely home.',
      ] },
      { name: 'ONE MORE CHECK', lines: [
        '# 1962',
        'Before John Glenn became the first American to orbit the Earth in 1962, the orbit was calculated by a new electronic computer. Glenn asked for Katherine Johnson to check the numbers by hand.',
        'She did, and they agreed. In 2015 she received the Presidential Medal of Freedom.',
      ] },
      { name: 'LESSON', lines: [
        '+ An independent check of a result, by another method, is how we come to trust it: that is REPLICATION.',
      ] },
    ]),
    book('divis', 'Multiples, Factors and Remainders', 'Number sense for naturalists', [
      { name: 'MULTIPLES', lines: [
        '# Counting in steps',
        'The multiples of 3 are 3, 6, 9, 12... A number is a multiple of 3 if it splits evenly into groups of 3.',
        'Divisors (factors) go the other way: the divisors of 12 are 1, 2, 3, 4, 6 and 12.',
      ] },
      { name: 'REMAINDERS', lines: [
        '# What is left over',
        '14 split into groups of 4 makes 3 groups with 2 left over: the remainder is 2.',
        '+ Numbers with the same remainder form a family: 2, 6, 10, 14... all leave 2 when divided by 4.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '+ If a creature likes 6 and 12, it might like multiples of 2, of 3, or of 6. Find a number that separates those ideas (like 9 or 8).',
      ] },
    ]),
    book('special', 'Primes, Squares and Triangles', 'Numbers with personality', [
      { name: 'PRIMES', lines: [
        '# Only two divisors',
        'A prime has exactly two divisors, 1 and itself: 2, 3, 5, 7, 11, 13... Euclid proved about 2,300 years ago that there are infinitely many.',
      ] },
      { name: 'SQUARES', lines: [
        '# n x n',
        'Square numbers come from arranging dots in a square: 1, 4, 9, 16, 25...',
      ] },
      { name: 'TRIANGLES', lines: [
        '# 1 + 2 + 3 + ...',
        'Triangular numbers come from stacking dots in a triangle: 1, 3, 6, 10, 15, 21...',
        'A story says the young Carl Friedrich Gauss added 1 to 100 in seconds by pairing numbers: 50 pairs of 101 make 5050.',
      ] },
    ]),
    book('sequences', 'Patterns in Sequences', 'Arithmetic, geometric and Fibonacci', [
      { name: 'ARITHMETIC', lines: [
        '# Add the same each time',
        '2, 5, 8, 11... adds 3 each step. This is an arithmetic sequence. On a graph it is a straight line.',
      ] },
      { name: 'GEOMETRIC', lines: [
        '# Multiply the same each time',
        '3, 6, 12, 24... doubles each step: a geometric sequence. It grows slowly at first, then explosively.',
      ] },
      { name: 'FIBONACCI', lines: [
        '# Add the last two',
        '1, 1, 2, 3, 5, 8, 13... each number is the sum of the two before. Leonardo of Pisa (Fibonacci) described it in 1202 with a puzzle about rabbits.',
        'It appears in sunflower seeds and pine cones.',
      ] },
      { name: 'IN THE FIELD', lines: [
        '! The first few terms can fit several patterns: 1, 2, 4 could be doubling, or adding 1 then 2 then 3. Look further along before deciding.',
      ] },
    ]),
    book('induction', 'Finding the Rule', 'From examples to a general law', [
      { name: 'MANY RULES', lines: [
        '# Few points, many patterns',
        'Through any two points you can draw a straight line, and also many curves. A few examples are always compatible with more than one rule.',
      ] },
      { name: 'CHOOSING', lines: [
        '# Simple first, then test',
        'Scientists often start with the simplest rule that fits (this is called Occam\'s razor), then hunt for the example that would prove it wrong.',
        '+ A rule is never proven by examples, only made more trustworthy by surviving tests.',
      ] },
      { name: 'TIES', lines: [
        '# Rules with two parts',
        'Some rules have a main condition and a tie-breaker: "choose the bigger total; if the totals are equal, choose the bigger product".',
        '+ To see a tie-breaker you must test cases where the main condition gives a TIE.',
      ] },
    ]),
  ],
};

export const allBooks = () => Object.values(SHELVES).flat();
export const bookById = (id) => allBooks().find((b) => b.id === id);
