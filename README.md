# Infinity Darwin

**Play it in your browser: https://sndxs.github.io/infinity-darwin/** (installable as an app, works offline)

**Species Atlas: https://sndxs.github.io/infinity-darwin/atlas.html**: a god's-eye view of every species in a world
(lineages, habitats, behaviour puzzles with blurred answers, remnants, DNA and the technology each species inspires).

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
Ideas, bugs, classroom experiences and science corrections are all welcome, in English or Spanish.

## For teachers

- **CLASSROOM** on the title screen: every student who types the same class code (for example
  `7B-BIOLOGY`) gets the *same* world, so the class can compare notes about the same species.
- Sessions are short and resumable: the game saves automatically in the browser.
- **EXPORT MY DATA** at any Testing Station (purple roof) downloads the student's evidence log and skill
  estimates as a JSON file. Nothing is ever sent anywhere: all data stays on the device.
- Scores are **formative and low-stakes**. Read **IS IT VALID?** at a Testing Station before using them.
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
- **Markets** (orange roofs), **railway stations** (grey roofs), **remnants** that creatures leave behind
  (free DNA, diet clues), and an **evolving world**: the farther you travel, the more evolved the species.
- **Biotech Labs** (red roofs): every species can inspire **its own instrument** (for example a KAVO DIFFUSER),
  built from that species' **remnants** plus the science about it, in three levels: level 1 needs an
  established rule, level 2 its sequenced DNA, level 3 all its rules and a remnant from a **relative**
  (same family, another generation). Each discipline's instruments share an effect (Biology brushes save
  swabs, Math scanners rule out hypotheses, Physics fins help you swim, Chemistry diffusers add patience),
  and every instrument calms its own species. Each instrument is also a **machine**: it turns more
  remnants of its species into **products** (pigment, felt, armour tiles...) that markets buy; better
  instruments and more evolved species make pricier products, and each market pays 1.5x for one product.
  If you know what a species eats, the lab mixes a **scent lure** that only works in its habitat.
- Every building has its **name on the facade**. The market also buys your spare supplies.
- **Testing Stations** (purple roofs) show your skills profile on 7 inquiry constructs, coaching
  tips, an evidence log, a short diagnostic test, and the assessment's validity argument.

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
