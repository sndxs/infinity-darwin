# Infinity Darwin

**Play it in your browser: https://sndxs.github.io/infinity-darwin/** (installable as an app, works offline)

In **English, Español and 中文**. Free, no account, no ads. **Start at the [wiki](https://sndxs.github.io/infinity-darwin/wiki.html)**: every page about the game in one place, and [all versions](https://sndxs.github.io/infinity-darwin/versions.html). New here? Read the **[Guide](https://sndxs.github.io/infinity-darwin/guide.html)**, or the page **[for teachers](https://sndxs.github.io/infinity-darwin/teachers.html)**. What the game keeps and sends: **[Privacy and research](https://sndxs.github.io/infinity-darwin/privacy.html)**.

**Species Atlas: https://sndxs.github.io/infinity-darwin/atlas.html**: a god's-eye view of every species in a world
(lineages, habitats, behaviour puzzles with blurred answers, remnants, DNA and the technology each species inspires).

**Tech Catalogue: https://sndxs.github.io/infinity-darwin/techs.html**: every tech line and its items, essence
mixtures, medicines, diseases and the medical career.

**Items: https://sndxs.github.io/infinity-darwin/items.html**: the field kit and prices, every medicine, tea and special item, and the materials.

**Library: https://sndxs.github.io/infinity-darwin/library.html**: every book, the science journals, Darwin's challenges and the experiments to try at home.

**Hidden guilds: https://sndxs.github.io/infinity-darwin/guilds.html**: the nine professions, as riddles with optional spoilers.

**Learning Paths: https://sndxs.github.io/infinity-darwin/paths.html**: the eight skills the game assesses, their
eight levels (Novice to an open Frontier), and every game action placed on the path at its difficulty. With a saved
game in the same browser, it also shows where you are on each path.

A Game Boy-style exploration RPG about **how science works**. You are a field researcher in a
world that never ends. You document species and plants by finding the hidden rules behind their
behaviour: you propose hypotheses, design experiments, collect samples, publish papers and earn degrees.

The game is meant as a **gameful complement to science classes**. It has a built-in formative
assessment (Evidence-Centered Design) and a public validity argument:

- 📄 [White paper: the assessment and its validity argument](docs/whitepaper-assessment.md)
- 📄 [White paper: the game as a socio-technical artifact for gameful science learning](docs/whitepaper-system.md)
- 🔧 [Technical design of the assessment (ECD)](docs/ECD.md)

Created by **Sergio Araneda**. You can meet him in the game: he lives in the penthouse of the
Darwin Tower, in the capital city of Meridian.

## Feedback

Use **FEEDBACK** on the title screen (or in the creator's penthouse). Messages go privately to the
creator, with no account needed. Press Ctrl+G there to post it publicly as a GitHub issue instead,
or [open an issue](https://github.com/sndxs/infinity-darwin/issues/new?labels=feedback) directly.
Ideas, bugs, classroom experiences and science corrections are all welcome, in English, Spanish or Chinese.

## For teachers

- **CLASSROOM** on the title screen: every student who types the same class code (for example
  `7B-BIOLOGY`) gets the *same* world, so the class can compare notes about the same species.
- Sessions are short and resumable: the game saves automatically in the browser.
- **EXPORT MY DATA** at the SKILLS terminal of any town Library downloads the student's evidence log and skill
  estimates as a JSON file. Games stay on the device: only an anonymous new-player note (language, version, age band)
  and feedback the student writes are sent. Research logs are asked for only from players aged 18 or older
  ([privacy](https://sndxs.github.io/infinity-darwin/privacy.html)).
- Scores are **formative and low-stakes**. Read **IS IT VALID?** at the SKILLS terminal before using them.
  Please do not use them as grades.

## Run it locally

```
npm start
```

Then open http://localhost:8080 (the server only listens on your own computer). Any static file
server also works. To play a specific world, use `?seed=anything`.

## Controls

| Key | Action |
|---|---|
| Arrows / WASD | Walk (tap to turn) |
| Shift | Run |
| Z / Space | Talk, interact, confirm |
| X / Esc | Back |
| Enter | Menu (Journal, Library, Quests, Career, Bag, Map, Save) |
| M | World map |
| N | Sound on/off |

## How it plays

- **Create your researcher**: pick a name, pronouns, skin tone, hair, and clothes inspired by many
  cultures (Andean poncho, kente, huipil, kurta, thobe, Nordic knit...).
- **Four habitats**, each with its own species: **tall grass**, **forest ferns**, **desert scrub** and
  **open water** (face the water and press A to swim). Every habitat has species of all four sciences,
  and each area has one common species per habitat and a few rarer ones. Your JOURNAL records where
  you saw each species; a **FIELD GUIDE** from the market lists who lives around a town.
- Individuals differ in size, shade, marks and sex, and appear alone or in groups.
- **Rare plants** (bushes with a big flower) can be studied too: what nourishes them, how light shapes
  their growth, at which temperatures they bloom. Each plant is one individual that stays in its spot:
  you tag it, and coming back finds the same plant (it does not count twice in your sample).
- Every species has **behaviours**, each a different puzzle: feeding (which offerings?), courtship
  (which suitor?), a numeric response (find the function), habitat (which range?).
- **OBSERVE** and **TEST** (an experiment you design), then propose a **HYPOTHESIS** that fits all notes.
  Only predictions made *after* proposing count as evidence, and one failed prediction refutes it.
- **Field Stations** (teal roofs): peer review, DNA sequencing, papers with growing sample sizes
  (n = 2, 4, 8, 16, 32), degrees from B.Sc. to Laureate, and **research grants**: an interview with a
  funding officer who scores your proposal with a rubric.
- **Journals**: papers by other (fictional) researchers. Their data is real, but their conclusions
  can be wrong, especially with small samples. Copy their data into your notes and check their
  claims. Refuting or replicating them is part of science.
- **Notice boards** in every town post **adventures** from locals: censuses, gene banks,
  collaborations with other scientists, replications of published claims, botanical surveys and expeditions.
- **Genetic variants and evolution rewards**: from generation 5 on, some individuals carry a VARIANT and
  break their species' rule, more of them the farther you go (up to almost half). One odd case no longer refutes
  an idea: HYPOTHESIS shows how many notes each idea fits, and a DNA sample tells variants from typical
  individuals (a typical one that breaks your idea refutes it for good). Rules found through the variants are
  worth more. Sequencing pays off: LINEAGE LINKS between relatives earn prizes, three or more generations in a
  row make an EVOLUTION PAPER (longer lineages, bigger papers), and 6, 12, 24... sequenced individuals of a
  variable species make POPULATION GENETICS PAPERS. The career screen tracks all of it.
- **Every town has every service**: field station, testing station, market, railway station and biotech lab.
- **People in the wild**: field researchers, farmers, rangers, travellers and students live out in the countryside.
  They share local news, directions and tips, and many give you a small gift (bait, a lens or a DNA swab) the first time you meet.
- **The tree of life**: at any field station, ask the scientist for the TREE OF LIFE: every family you have met,
  generation by generation, with DNA-confirmed links between sequenced relatives.
- **Feedback from anywhere**: FEEDBACK is on the title screen and in the in-game START menu.
- **An open-ended skills profile**: eight levels per skill (Novice to Expert, then Researcher, Doctor, Luminary
  and Frontier) plus a rating with no upper limit. Research levels need 12+ pieces of evidence and success in
  hard contexts (far lineages); achievements that cannot fail are logged but do not raise the level.
- **Charles Darwin** is your first friend: you meet him in the field just outside the first town, where he
  shares tips and stories from his own work as a naturalist before wandering off. After a stretch of free
  play (30-60 minutes) he turns up every 25-35 minutes with a **challenge** from his notebooks: revising a
  refuted idea, knowing when a sample is big enough, designing a fair experiment, or diagnosing a patient.
  He picks the skill your evidence profile knows least about or shows as weakest, one level above your
  estimate, and brings back the ones you miss. You can put him off once. See `docs/desafios-darwin.md`.
- **Markets** (orange roofs), **railway stations** (grey roofs) and an **evolving world**: the farther you
  travel, the more evolved the species.
- **Remnants**: creatures and plants sometimes leave something behind. Each species has two: a **part**
  (a digging claw, a fin ray, a petal...) and an **essence** (musk, venom, nectar...). Both carry free DNA.
- **Biotech Labs** (red roofs): every family of species inspires its own **tech line** (48 in total, one per
  science × habitat pair plus the plants) with **three different items**, built in order from the family's
  parts and the science you established about it (rules, then sequenced DNA, then parts from two generations).
  Items do very different things: bait or credits while you walk, radars for crates and rare plants, gliding
  through cover, swimming, bigger groups, rarer species, free tests, ruled-out hypotheses, a beacon home,
  immunity to illnesses... A built line is also a **machine** that turns more parts into **products**; each
  market pays 1.5x for one family's products. The lab also mixes **scent lures** for species whose diet you know.
- **Essence mixing**: each essence has two of eight properties (bitter, sweet, sour, salty, fragrant, glowing,
  sticky, fizzy). Mix 2–3 essences from different families: a recipe forms when all its properties are in the flask
  (medicines, super bait, smoke clouds, flares, focus drops, net glue...). Properties are hidden until you study
  the family or mix it once.
- **Medicine**: some wild animals are sick (many more during regional **outbreaks**). EXAMINE them to reveal
  symptoms, narrow down the disease (blight, parasites, injury, flu share symptoms), then TREAT with the right
  medicine. Cured animals calm down and leave an essence. You can fall ill too: **poisoned** by venomous animals,
  a **rash** from stinging plants, **fever** from contagious animals, **chilled** after long swims. A medical career
  (First Aider → Doctor) grows with every cure, and notice boards post **outbreak** adventures.
- Every market has a **pharmacy**: ready-made medicines for you and for sick animals (one on offer each
  season), and a CONSULT that treats all your illnesses on the spot.
- **Farms and reserves** (menu > FARMS): publish every behaviour of a species and you know enough to keep it.
  Tame species can be **farmed** (plants in a **garden**; this also needs their sequenced DNA) and give their part
  and essence every 90 steps. Wild-only species (venomous, shy, migratory...) can only be protected in a
  **reserve**: rangers send what they shed every 150 steps, plus a small stipend. Up to 3 of each.
- Every building has its **name on the facade**. The market also buys your spare supplies.
- The **SKILLS terminal** in every town Library shows your skills profile, coaching tips, an evidence log,
  a short diagnostic test, and the assessment's validity argument.

## Architecture

Everything is a pure function of `(seed, coordinates)`, so the world is generated on demand,
forever, in every direction. Vanilla JavaScript ES modules, no build step, no dependencies to play.

```
index.html, manifest.webmanifest, sw.js   page, installable app, offline cache
src/
  config.js        constants (capital city, officer mode, feedback channel)
  world.js, rng.js chunk cache, hashing, seeded RNG
  gen/             terrain, roads, towns, interiors, items, plants, dialogue,
                   literature.js (journals), quests.js (adventures), officer.js (grant officer)
  species.js       animal and plant genomes, lineages, names
  behaviours.js    behaviour puzzles, individuals, hypotheses and evidence
  genetics.js      chromosomes, DNA barcodes, mutations
  ecd/             Evidence-Centered Design: student, evidence and task models
  validity.js      the two in-game validity arguments
  avatar.js        character creation options
  scenes/          title, creation, overworld, encounter, journal, library, quests,
                   market, grants, train, assessment, creator, feedback, reader
server.js          tiny local static server (plus the optional LLM officer endpoint)
grant-officer.js   optional: grant officer played by Claude (disabled by default)
```

### Optional: LLM grant officer

By default the grant officers are scripted and work offline. Setting `OFFICER_MODE = 'llm'` in
`src/config.js` makes Claude play them, through `grant-officer.js` on the local server
(`npm install`, then sign in with `ant auth login` or set `ANTHROPIC_API_KEY`). This mode does not
work on the static GitHub Pages version.
