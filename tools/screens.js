// Dev tool: opens as many screens of the game as it can, one after another,
// and steps through their lists and pages, so tools/overflow.js can see them.
//   const S = await import('/tools/screens.js'); await S.visitAll(log)
// It never presses A on a menu (no purchases, no choices with effects):
// lists are walked by moving the cursor, readers by turning pages.
import { SHELVES } from '../src/gen/knowledge.js';

// draw a frame by hand: when the page is hidden the browser stops animation
// frames, and nothing would be drawn (or checked)
const frame = () => { try { window.game.render(); } catch { /* a screen mid-change */ } };
const wait = async (ms) => { await new Promise((r) => setTimeout(r, ms)); frame(); };

async function press(g, b, n = 1) {
  for (let i = 0; i < n; i++) {
    const top = g.scenes.at(-1);
    const real = g.input.pressed;
    g.input.pressed = (x) => x === b;
    try { top.update?.(1 / 60); } catch { /* a screen that closes itself */ }
    g.input.pressed = real;
    await wait(60);
  }
}
const close = (g, depth) => {
  while (g.scenes.length > depth) g.pop();
  document.querySelectorAll('textarea, input').forEach((e) => e.remove()); // left by FEEDBACK or naming
};

// open(): pushes the screen; then walk it with the given keys
async function visit(g, name, open, keys = [['down', 12]], log) {
  const depth = g.scenes.length;
  try {
    open();
    await wait(200);
    for (const [k, n] of keys) await press(g, k, n);
    await wait(120);
  } catch (e) { log?.(`${name}: ${e.message}`); }
  close(g, depth);
}

export async function visitAll(log = () => {}) {
  const g = window.game;
  const st = g.state;
  const M = await import('../src/scenes/menu.js');
  const L = await import('../src/scenes/library.js');
  const D = await import('../src/scenes/dialog.js');
  const W = await import('../src/gen/wanderers.js');
  const town = W.nearestTown(g.world, st.player.x, st.player.y);
  const mods = {
    journal: await import('../src/scenes/journal.js'), tree: await import('../src/scenes/tree.js'),
    quests: await import('../src/scenes/quests.js'), assess: await import('../src/scenes/assessment.js'),
    feedback: await import('../src/scenes/feedback.js'), market: await import('../src/scenes/market.js'),
    farms: await import('../src/scenes/farms.js'), biotech: await import('../src/scenes/biotech.js'),
    grants: await import('../src/scenes/grants.js'), creator: await import('../src/scenes/creator.js'),
    micro: await import('../src/scenes/microscope.js'), map: await import('../src/scenes/map.js'),
  };
  const say = (keys) => [['a', 30], ...(keys || [])];

  await visit(g, 'journal', () => g.push(new mods.journal.JournalScene(g)), [['down', 10], ['right', 4], ['a', 2], ['down', 6]], log);
  await visit(g, 'tree', () => g.push(new mods.tree.TreeScene(g)), [['down', 8], ['right', 8]], log);
  await visit(g, 'questlog', () => g.push(new mods.quests.QuestLogScene(g)), [['down', 8]], log);
  await visit(g, 'career', () => g.push(new M.CareerScene(g)), [['down', 8], ['right', 4]], log);
  await visit(g, 'profile', () => g.push(new mods.assess.ProfileScene(g)), [['down', 10], ['right', 4]], log);
  await visit(g, 'test', () => g.push(new mods.assess.TestScene(g)), [['down', 4]], log);
  await visit(g, 'feedback', () => g.push(new mods.feedback.FeedbackScene(g)), [['right', 5]], log);
  await visit(g, 'map', () => g.push(new mods.map.MapScene(g)), [['a', 3]], log);
  for (const fn of ['openMarket', 'openPharmacy', 'openHospital', 'openShelter']) await visit(g, fn, () => mods.market[fn](g, town), say([['down', 10]]), log);
  await visit(g, 'farms', () => mods.farms.openFarms(g), say([['down', 8]]), log);
  await visit(g, 'biotech', () => mods.biotech.openBiotech(g), say([['down', 8]]), log);
  await visit(g, 'funding', () => mods.grants.openFunding(g, () => {}), say([['down', 8]]), log);
  await visit(g, 'creator', () => mods.creator.openCreator(g), say([['down', 8]]), log);
  await visit(g, 'microscope', () => mods.micro.openMicroscope(g), say([['down', 6]]), log);
  await visit(g, 'teacher', () => L.openTeacher(g, town), say([['down', 8]]), log);
  await visit(g, 'librarian', () => L.openLibrarian(g, town), say([['down', 8]]), log);
  await visit(g, 'chalkboard', () => L.readChalkboard(g), say(), log);
  // every shelf, and every book page by page
  for (const top of Object.keys(SHELVES)) {
    await visit(g, `shelf ${top}`, () => L.openShelf(g, top), [['down', (SHELVES[top] || []).length + 1]], log);
    for (const b of SHELVES[top] || []) {
      await visit(g, `book ${b.id}`, () => L.readBook(g, b, () => {}), [['down', 6], ['right', (b.sections || []).length]], log);
    }
  }
  // Darwin's challenges: every one at every level, answering the first option
  const CH = await import('../src/scenes/challenge.js');
  const { CHALLENGES } = await import('../src/gen/challenges.js');
  for (const id of Object.keys(CHALLENGES)) for (const lvl of [1, 2, 3]) {
    await visit(g, `challenge ${id} ${lvl}`, () => CH.runChallenge(g, id, lvl), [['a', 40], ['down', 3], ['a', 20]], log);
  }
  // a grant interview with each funder
  for (const f of mods.grants.FUNDERS) await visit(g, `grant ${f.name}`, () => g.push(new mods.grants.GrantChatScene(g, f, () => {})), [['a', 25], ['down', 3], ['a', 25]], log);
  const UW = await import('../src/scenes/underwater.js');
  await visit(g, 'underwater', () => g.push(new UW.UnderwaterScene(g, g.scenes[0])), [['down', 6], ['left', 6]], log);
  const CODE = await import('../src/scenes/code.js');
  await visit(g, 'code', () => g.push(new CODE.CodeScene(g, 'src/main.js', 'main.js')), [['down', 20], ['right', 3]], log);
  // the start menu and every choice list it opens (without choosing)
  await visit(g, 'startmenu', () => M.openStartMenu(g), [['down', 14]], log);
  void D;
}
