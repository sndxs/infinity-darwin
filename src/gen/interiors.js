// Building interiors: one small room per building, generated from its door
// position, so every house in the infinite world has its own furniture.
import { cultureAt, dressPal } from './culture.js';
import { RNG, hash32 } from '../rng.js';
import { T, isSolid } from '../tiles.js';
import { randomPal } from './towns.js';
import { PROFS, RUMOURS } from './professions.js';

export const ROOM_W = 10, ROOM_H = 8;

export const CLERK_PAL = { hair: '#8a5a2a', skin: '#f0c098', shirt: '#e07a30', pants: '#404858' };
export const TICKET_PAL = { hair: '#303030', skin: '#e0a878', shirt: '#2a4a8a', pants: '#303030' };
const SHOPPER_LINES = [
  ['Swabs are cheaper than a trip back home.', 'I always carry a few spares.'],
  ['I heard the funders love proposals that mention their sample size.'],
  ['Collectors buy the things creatures leave behind. Feathers, horns, even droppings!'],
];
const TRAVELLER_LINES = [
  ['The express line goes really far.', 'They say the species there look nothing like ours.'],
  ['Trains are the fastest way to reach far relatives of the species here.'],
  ['I fell asleep on the train once and woke up three regions away.'],
];
export const ASSESSOR_PAL = { hair: '#2a2030', skin: '#e0a878', shirt: '#8a5cc8', pants: '#303030', coat: '#5e3a94' };
export const SCIENTIST_PAL = { hair: '#d0d0d0', skin: '#f0c098', shirt: '#f4f4ee', pants: '#405a40', coat: '#c8c8c0' };

const BOOKS = [
  '"On the Origin of Infinite Species". The margins are full of notes.',
  '"One Case Is Not a Law: Sample Size for Field Researchers".',
  '"Karyotypes for Beginners". A chapter on chromosome fusions is bookmarked.',
  '"The Falsifiable Beast". It says: a good hypothesis makes risky predictions.',
  '"Counting Pebbles: Creatures that Do Arithmetic".',
  '"Courtship Displays of the Northern Roads". Lots of pictures of marks and crests.',
  '"Peer Review and How to Survive It".',
  '"Atlas of the Roads". It ends with a blank page labelled: ...and so on.',
  'A cookbook. Someone crossed out every recipe with beetles.',
  '"Habitats: Warmth, Light and Acidity". The tolerance tables are dog-eared.',
];

const HOUSE_THINGS = {
  [T.BED]: ['A cozy bed. It is still warm.', 'A neatly made bed with a specimen-shaped pillow.'],
  [T.STOVE]: ['Something is simmering. It smells like berries and burnt sugar.', 'The kettle is just about to whistle.'],
  [T.TABLE]: ['A half-finished field journal lies open on the table.', 'Teacups, a magnifying glass and a pile of maps.'],
  [T.PLANT]: ['A potted plant. A tiny beetle is living in it.', 'The plant has been labelled in Latin.'],
  [T.IWINDOW]: ['Outside, the road goes on and on.', 'You can see tall grass swaying in the distance.'],
};
const LAB_THINGS = {
  [T.SEQUENCER]: ['The DNA SEQUENCER hums. The scientist runs your samples through it.'],
  [T.TANK]: ['A specimen tank. Something orange and very calm floats inside.'],
  [T.MICROSCOPE]: ['A microscope. On the slide: onion cells, each with its dark nucleus.', 'A microscope. Someone left a slide of diatoms: tiny algae with shells of glass.'],
  [T.BOARD]: ['A whiteboard: "HYPOTHESIS -> PREDICTION -> TEST -> REPEAT".', 'A chart of titles: B.Sc., M.Sc., Ph.D., Professor, Laureate. "Earned by how you do research, not by what you collect."'],
  [T.PLANT]: ['A lab plant. Its label reads: "Do not feed to specimens".'],
};

const HOUSE_LINES = [
  ['I used to be a field researcher, like you.', 'My knees retired before I did.'],
  ['My grandmother swore the beasts near the first town were the ancestors of all the others.', 'Funny how they look a bit alike. My teacher says they are cousins, not grandparents: the real ancestors died out long ago.'],
  ['When I was little I thought one sighting was enough to know a creature.', 'Then I met its cousin. Completely different habits!'],
  ['I collect DNA swabs in case a researcher passes by.', 'Science should be shared.'],
  ['Make yourself at home. Just do not touch the specimen jars.'],
  ['Did you know some creatures choose mates by their marks?', 'I counted them once. It took all afternoon.'],
  ['The Field Station scientist is very strict.', 'If your idea only worked by luck, the reviewers will catch it!'],
];
const VISITOR_LINES = [
  ['I am waiting for my peer review results...', 'Three confirmations, two individuals. I hope it is enough!'],
  ['Sequence relatives! Their DNA tells you how they evolved.', 'Fusions, fissions, gained traits... it is all in there.'],
  ['A refuted hypothesis is not a failure.', 'It just tells you where NOT to look.'],
  ['Groups are great: you can test several individuals in one go.'],
];

function freeTile(room, r, xs, ys) {
  for (let i = 0; i < 80; i++) {
    const x = r.int(xs[0], xs[1]), y = r.int(ys[0], ys[1]);
    if (!isSolid(room.tile(x, y)) && room.tile(x, y) !== T.MAT && !room.npcs.some((n) => n.x === x && n.y === y)
      && !(x === 4 && y === 4) // the spot in front of the counter stays free for you
      && Math.abs(x - room.mat.x) + Math.abs(y - room.mat.y) > 1) return { x, y }; // the doorway stays clear
  }
  return null;
}

const ENGINEER_PAL = { hair: '#c04030', skin: '#e0a878', shirt: '#e0a030', pants: '#404858', coat: '#f4f4ee', outfit: 'field' };
const CREATOR_PAL = { hair: '#2a2a2a', skin: '#d8a878', shirt: '#2a3a5a', pants: '#303038', coat: '#e8e8e8', hairStyle: 'short', outfit: 'field' };

// v4 cultures: the townsfolk met indoors wear the local dress (staff in
// uniform, who have fixed palettes, keep them)
export function buildInterior(seed, town, b) {
  const room = buildRoom(seed, town, b);
  const cult = town.culture || (town.culture = cultureAt(seed, town.x, town.y));
  for (const n of room.npcs) if ((n.role === 'visitor' || n.role === 'resident') && n.pal && !n.pal.outfit) n.pal = dressPal(n.pal, cult, (n.x || 0) * 13 + (n.y || 0) + b.door.x);
  return room;
}

function buildRoom(seed, town, b) {
  if (b.test) return buildLibrary(seed, town, b);
  if (b.hospital) return buildHospital(seed, town, b);
  if (b.shelter) return buildShelter(seed, town, b);
  if (b.museum) return buildMuseum(seed, town, b);
  if (b.prof && !b.lab) { const room = buildGuildShop(seed, town, b); if (b.ferry) room.npcs.push({ x: 7, y: 2, pal: TICKET_PAL, role: 'ferry', fixed: true, dir: 'down' }); return room; }
  const r = new RNG(hash32(seed, b.door.x, b.door.y, 555));
  const W = ROOM_W, H = ROOM_H;
  const lab = b.lab || b.bio;
  const t = new Array(W * H).fill(lab ? T.FLOOR_LAB : T.FLOOR);
  const set = (x, y, v) => { t[y * W + x] = v; };
  const room = {
    W, H, lab, tiles: t, npcs: [], gift: null,
    mat: { x: 4, y: H - 1 },
    tile(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? T.VOID : t[y * W + x]; },
    key: `${b.door.x},${b.door.y}`,
  };
  for (let x = 0; x < W; x++) set(x, 0, lab ? T.IWALL_LAB : T.IWALL);
  set(room.mat.x, room.mat.y, T.MAT);

  if (b.tower) {
    // the penthouse at the top of the Darwin Tower: a wall of windows over the city
    for (let x = 0; x < W; x++) set(x, 0, T.IWINDOW);
    set(0, 1, T.PLANT); set(9, 1, T.PLANT); set(1, 1, T.SHELF); set(2, 1, T.SHELF); set(7, 1, T.BOARD); set(8, 1, T.TERMINAL);
    set(4, 3, T.TABLE); set(5, 3, T.TABLE);
    set(0, 6, T.PLANT); set(9, 6, T.PLANT); set(1, 5, T.SHELF); set(8, 5, T.SHELF);
    room.penthouse = true;
    room.npcs.push({ x: 5, y: 2, pal: CREATOR_PAL, role: 'creator', fixed: true, dir: 'down' });
  } else if (b.bio) {
    set(1, 0, T.BOARD); set(4, 0, T.IWINDOW); set(8, 0, T.BOARD);
    set(0, 1, T.TANK); set(9, 1, T.SHELF); set(2, 1, T.WORKBENCH); set(7, 1, T.WORKBENCH);
    for (let x = 0; x < W; x++) set(x, 3, T.COUNTER);
    set(1, 5, T.WORKBENCH); set(8, 5, T.MICROSCOPE); set(0, 6, T.PLANT); set(9, 6, T.PLANT);
    room.npcs.push({ x: 4, y: 2, pal: ENGINEER_PAL, role: 'engineer', fixed: true, dir: 'down' });
  } else if (b.shop) {
    set(1, 0, T.IWINDOW); set(8, 0, T.IWINDOW);
    for (const x of [0, 1, 2, 7, 8, 9]) set(x, 1, T.GOODS);
    for (let x = 0; x < W; x++) set(x, 3, T.COUNTER);
    set(0, 5, T.GOODS); set(9, 5, T.GOODS); set(0, 6, T.PLANT); set(9, 6, T.PLANT);
    room.npcs.push({ x: 4, y: 2, pal: CLERK_PAL, role: 'clerk', fixed: true, dir: 'down' });
    const v = freeTile(room, r, [2, 7], [4, 6]);
    if (v) room.npcs.push({ ...v, pal: randomPal(r), role: 'visitor', lines: r.pick(SHOPPER_LINES) });
  } else if (b.fund) {
    // the continent's SCIENCE FUND: an office with the programme officer
    set(1, 0, T.BOARD); set(4, 0, T.IWINDOW); set(5, 0, T.IWINDOW); set(8, 0, T.BOARD);
    set(0, 1, T.SHELF); set(1, 1, T.SHELF); set(8, 1, T.TERMINAL); set(9, 1, T.PLANT);
    for (let x = 0; x < W; x++) set(x, 3, T.COUNTER);
    for (const x of [1, 2, 7, 8]) set(x, 5, T.BENCH);
    set(0, 6, T.PLANT); set(9, 6, T.PLANT);
    room.npcs.push({ x: 4, y: 2, pal: TICKET_PAL, role: 'fund', fixed: true, dir: 'down' });
  } else if (b.boat) {
    // the HARBOUR: a ferry office with a sea chart on the wall
    set(2, 0, T.RAILMAP); set(7, 0, T.IWINDOW); set(4, 0, T.IWINDOW);
    for (let x = 0; x < W; x++) set(x, 3, T.COUNTER);
    for (const x of [1, 2, 7, 8]) set(x, 5, T.BENCH);
    set(0, 1, T.PLANT); set(9, 1, T.SHELF);
    room.npcs.push({ x: 4, y: 2, pal: TICKET_PAL, role: 'ferry', fixed: true, dir: 'down' });
    room.harbour = true;
    const v = freeTile(room, r, [1, 8], [4, 6]);
    if (v) room.npcs.push({ ...v, pal: randomPal(r), role: 'visitor', lines: r.pick(SAILOR_LINES) });
  } else if (b.train) {
    // the PLATFORM: the track runs along the back wall (trains come in from
    // the side, through the station's wall), the ticket booth is on the right
    set(2, 0, T.RAILMAP); set(5, 0, T.IWINDOW); set(7, 0, T.RAILMAP);
    for (let x = 0; x < W; x++) { set(x, 1, T.TRACK); set(x, 2, T.PLATFORM); }
    for (const x of [7, 8, 9]) set(x, 4, T.COUNTER);
    set(1, 4, T.BENCH); set(2, 4, T.BENCH); set(0, 6, T.PLANT); set(9, 6, T.PLANT);
    room.npcs.push({ x: 8, y: 3, pal: TICKET_PAL, role: 'ticket', fixed: true, dir: 'down' });
    room.platform = { x: 4, y: 2 };
    const v = freeTile(room, r, [1, 6], [3, 6]);
    if (v) room.npcs.push({ ...v, pal: randomPal(r), role: 'visitor', lines: r.pick(TRAVELLER_LINES) });
  } else if (lab) {
    set(1, 0, T.BOARD); set(5, 0, T.BOARD); set(8, 0, T.IWINDOW);
    set(0, 1, T.TANK); set(1, 1, T.TANK); set(7, 1, T.SEQUENCER); set(8, 1, T.SEQUENCER); set(9, 1, T.SHELF);
    set(3, 1, T.PLANT);
    for (let x = 0; x < W; x++) set(x, 3, T.COUNTER);
    set(1, 5, T.MICROSCOPE); set(8, 5, T.MICROSCOPE);
    set(0, 6, T.PLANT); set(9, 6, T.PLANT);
    room.npcs.push({ x: 4, y: 2, pal: SCIENTIST_PAL, role: 'scientist', fixed: true, dir: 'down' });
    if (b.prof === 'micro') {
      // the microbiologist works at the bench by the microscope
      set(7, 5, T.TABLE);
      room.clue = { x: 7, y: 5 };
      room.npcs.push({ x: 6, y: 5, pal: PROFS.micro.owner, role: 'guildmaster', prof: 'micro', fixed: true, dir: 'down' });
    }
    const v = freeTile(room, r, [2, 7], [4, 6]);
    if (v) room.npcs.push({ ...v, pal: randomPal(r), role: 'visitor', lines: r.pick(VISITOR_LINES) });
  } else {
    const xs = [1, 3, 6, 8];
    set(r.pick(xs), 0, T.IWINDOW);
    set(r.pick(xs.filter((x) => t[x] === T.IWALL)), 0, T.IWINDOW);
    const left = r.next() < 0.5;
    set(left ? 0 : 9, 1, T.BED);
    set(left ? 9 : 0, 1, T.STOVE);
    const shelves = r.int(1, 2);
    for (let i = 0; i < shelves; i++) set(left ? 2 + i : 7 - i, 1, T.SHELF);
    const tx = r.int(3, 5);
    set(tx, 4, T.TABLE); set(tx + 1, 4, T.TABLE);
    set(tx - 1, 4, T.CHAIR); set(tx + 2, 4, T.CHAIR);
    if (r.next() < 0.7) { set(tx, 5, T.RUG); set(tx + 1, 5, T.RUG); }
    for (const [px, py] of [[0, 6], [9, 6], [0, 3], [9, 3]]) if (r.next() < 0.45) set(px, py, T.PLANT);
    const spot = freeTile(room, r, [1, 8], [2, 6]);
    if (spot) room.npcs.push({ ...spot, pal: randomPal(r), role: 'resident', lines: r.pick(HOUSE_LINES), lineSeed: r.int(0, 1e9) });
    if (r.next() < 0.5) room.gift = r.pick(['bait', 'swab', 'swab', 'lens']);
  }
  room.thing = (x, y) => {
    const tile = room.tile(x, y);
    if (tile === T.TERMINAL) return 'TERMINAL';
    if (tile === T.GOODS) return 'Shelves of jars, swab kits, bait tins and lenses. Prices are on little tags.';
    if (tile === T.BENCH) return 'A wooden bench, worn smooth by many travellers.';
    if (tile === T.WORKBENCH) return 'A workbench: pliers, a soldering iron, jars of feathers and crystal shards. A sketch reads "FINS v2".';
    if (tile === T.TRACK) return 'The track. Stand back from the yellow line: trains come through here fast.';
    if (tile === T.RAILMAP) return room.harbour ? 'A sea chart. Dotted lines cross the blue: the ferry routes to every harbour in reach, even across to other continents.' : 'A railway map. The lines run off the edges of the paper.';
    const table = lab ? LAB_THINGS : HOUSE_THINGS;
    if (tile === T.SHELF) return BOOKS[hash32(seed, b.door.x, x, y) % BOOKS.length];
    const opts = table[tile] || (lab ? null : null);
    return opts ? opts[hash32(seed, b.door.y, x, y) % opts.length] : null;
  };
  return room;
}

// ---------------------------------------------------------------- v4 places
// Big rooms (the camera scrolls) for the hospital and the museum, and the
// animal shelter. Anyone can use their services; in some towns one of the
// people inside is also the keeper of a secret guild.
export const NURSE_PAL = { hair: '#3a2a1a', skin: '#e0a878', shirt: '#7ac0d0', pants: '#7ac0d0' };
export const VETNURSE_PAL = { hair: '#c04030', skin: '#f8d0a8', shirt: '#60a060', pants: '#404858' };
const CURATOR_PAL = { hair: '#d0d0d0', skin: '#c88a5a', shirt: '#4a3a5a', pants: '#303030', coat: '#6a5a7a', outfit: 'field' };
const DOCTOR_PAL = { hair: '#5a5a5a', skin: '#f0c098', shirt: '#7ac0d0', pants: '#404858', coat: '#f4f4ee', outfit: 'field' };
const PATIENT_LINES = [
  ['The nurse says I can go home tomorrow.', 'I only wanted to see the deep sea... and I swam for two hours.'],
  ['Wash your hands, researcher. It sounds boring.', 'It saves more lives than any medicine.'],
  ['I got a rash from a plant I tried to sample.', 'Next time: gloves.'],
  ['They gave me a fever tea. It tastes like old socks.', 'It works, though.'],
];
const SHELTER_LINES = [
  ['I found this little one by the road with a hurt leg.', 'The shelter splinted it. Look at it run now!'],
  ['Farm animals get sick too. The vet here visits farms.', 'Mine had worms. Not a nice week.'],
];
const MUSEUM_LINES = [
  ['A museum is a library of things.', 'Every label says where and when. Without that, a specimen is just a curiosity.'],
  ['I come here to draw the beetles.', 'They hold very still.'],
  ['That shell came from the top of a hill. A HILL!', 'How does a sea shell get up there?'],
];

function bigRoom(W, H, floorT, wallT, b) {
  const t = new Array(W * H).fill(floorT);
  const room = {
    W, H, lab: false, big: true, floorT, wallT, tiles: t, npcs: [], gift: null,
    mat: { x: Math.floor(W / 2), y: H - 1 },
    tile(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? T.VOID : t[y * W + x]; },
    key: `${b.door.x},${b.door.y}`,
  };
  const set = (x, y, v) => { t[y * W + x] = v; };
  for (let x = 0; x < W; x++) set(x, 0, wallT);
  return [room, set];
}

// The HOSPITAL: a ward of beds, the reception desk (the nurse treats your
// illnesses and runs the pharmacy for people) and the head doctor's office.
function buildHospital(seed, town, b) {
  const r = new RNG(hash32(seed, b.door.x, b.door.y, 557));
  const [room, set] = bigRoom(16, 12, T.FLOOR_LAB, T.IWALL_LAB, b);
  for (const x of [2, 5, 10]) set(x, 0, T.IWINDOW);
  set(13, 0, T.BOARD); // the ward board
  // the ward: two rows of beds
  for (const y of [2, 4, 6]) { set(0, y, T.BED); set(3, y, T.BED); }
  // the reception desk facing the door, the pharmacy shelves behind it
  for (let x = 6; x <= 9; x++) set(x, 7, T.DESK);
  set(6, 5, T.SHELF); set(7, 5, T.SHELF); set(9, 5, T.SHELF);
  // the head doctor's office
  set(12, 4, T.DESK); set(13, 4, T.DESK); set(15, 2, T.SHELF); set(15, 3, T.SHELF); set(11, 2, T.PLANT);
  for (const [x, y] of [[0, 11], [15, 11], [5, 11], [10, 11], [15, 8]]) set(x, y, T.PLANT);
  set(12, 8, T.BENCH); set(13, 8, T.BENCH);
  set(room.mat.x, room.mat.y, T.MAT);
  room.npcs.push({ x: 7, y: 6, pal: NURSE_PAL, role: 'nurse', fixed: true, dir: 'down' });
  if (b.prof === 'doctor') {
    room.npcs.push({ x: 12, y: 3, pal: PROFS.doctor.owner, role: 'guildmaster', prof: 'doctor', fixed: true, dir: 'down' });
    room.clue = { x: 13, y: 0 };
  } else room.npcs.push({ x: 12, y: 3, pal: DOCTOR_PAL, role: 'visitor', fixed: true, dir: 'down', lines: ['"Most of medicine is listening. The rest is washing your hands."', '"If you feel unwell out there, come to the desk. That is what we are here for."'] });
  for (const [x, y] of [[1, 3], [2, 5]].slice(0, r.int(1, 2))) room.npcs.push({ x, y, pal: randomPal(r), role: 'visitor', lines: r.pick(PATIENT_LINES) });
  room.thing = (x, y) => {
    const k = room.tile(x, y);
    if (k === T.BED) return 'A hospital bed with clean white sheets.';
    if (k === T.BOARD) return 'The ward board: names, beds and treatments, in neat marker.';
    if (k === T.SHELF) return x > 10 ? 'Heavy books on anatomy and a box of stethoscopes.' : 'The pharmacy shelves: medicines for PEOPLE, each with a label and a dose.';
    if (k === T.DESK) return x > 10 ? 'The head doctor\'s desk: charts, a lamp, a cold cup of tea.' : 'The reception desk. A bell, a pen on a string, a jar of plasters.';
    if (k === T.BENCH) return 'A waiting bench.';
    if (k === T.PLANT) return 'A potted plant. Someone waters it every morning.';
    if (k === T.IWINDOW) return 'Bright light, open windows: good for patients.';
    return null;
  };
  return room;
}

// The ANIMAL SHELTER: the vet nurse runs the pharmacy for ANIMALS, heals your
// friend and visits your farms. In some towns the keeper is a vet of the guild.
function buildShelter(seed, town, b) {
  const r = new RNG(hash32(seed, b.door.x, b.door.y, 558));
  const W = ROOM_W, H = ROOM_H;
  const t = new Array(W * H).fill(T.FLOOR);
  const set = (x, y, v) => { t[y * W + x] = v; };
  const room = {
    W, H, lab: false, tiles: t, npcs: [], gift: null, mat: { x: 4, y: H - 1 },
    tile(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? T.VOID : t[y * W + x]; },
    key: `${b.door.x},${b.door.y}`,
  };
  for (let x = 0; x < W; x++) set(x, 0, T.IWALL);
  set(2, 0, T.IWINDOW); set(7, 0, T.IWINDOW);
  set(0, 1, T.SHELF); set(1, 1, T.TANK); set(8, 1, T.SHELF); set(9, 1, T.SHELF);
  for (let x = 0; x < W; x++) set(x, 3, T.COUNTER);
  set(0, 5, T.BED); set(1, 6, T.RUG); set(9, 6, T.PLANT); set(8, 5, T.BED);
  set(room.mat.x, room.mat.y, T.MAT);
  room.npcs.push({ x: 6, y: 2, pal: VETNURSE_PAL, role: 'vetnurse', fixed: true, dir: 'down' });
  if (b.prof === 'vet') {
    room.npcs.push({ x: 3, y: 2, pal: PROFS.vet.owner, role: 'guildmaster', prof: 'vet', fixed: true, dir: 'down' });
    room.clue = { x: 8, y: 5 };
  }
  const v = freeTile(room, r, [2, 7], [4, 6]);
  if (v) room.npcs.push({ ...v, pal: randomPal(r), role: 'visitor', lines: r.pick(SHELTER_LINES) });
  room.thing = (x, y) => {
    const k = room.tile(x, y);
    if (k === T.BED) return x === 8 && b.prof === 'vet' ? PROFS.vet.clueText : 'A basket with a blanket. A sleepy stray lifts its head and yawns.';
    if (k === T.SHELF) return x < 4 ? 'Bags of feed, bowls and a box of collars.' : 'The animal pharmacy: medicines for ANIMALS only. "Never give these to people," says a sign.';
    if (k === T.TANK) return 'A tank with a recovering newt.';
    if (k === T.RUG) return 'A rug covered in fur.';
    if (k === T.PLANT) return 'A potted plant, slightly chewed.';
    if (k === T.IWINDOW) return 'In the yard, two rescued creatures chase each other around a post.';
    return null;
  };
  return room;
}

// The MUSEUM: an INSECT HALL on the left and a ROCK HALL on the right. In a
// museum town, one of the two keepers is a guild keeper.
function buildMuseum(seed, town, b) {
  const [room, set] = bigRoom(18, 10, T.LIBFLOOR, T.LIBWALL, b);
  set(2, 0, T.IWINDOW); set(15, 0, T.IWINDOW); set(8, 0, T.IWINDOW); set(9, 0, T.IWINDOW);
  for (const x of [1, 2, 4, 5]) { set(x, 2, T.DISPLAY); set(x, 5, T.DISPLAY); }
  set(6, 2, T.DISPLAY);
  for (const x of [11, 12, 14, 15]) { set(x, 2, T.ROCKCASE); set(x, 5, T.ROCKCASE); }
  set(16, 2, T.SHELF);
  set(8, 3, T.TABLE); set(9, 3, T.TABLE); // the cast of a giant skeleton
  set(8, 6, T.BENCH); set(9, 6, T.BENCH);
  for (const [x, y] of [[0, 9], [17, 9], [0, 1], [17, 1]]) set(x, y, T.PLANT);
  set(room.mat.x, room.mat.y, T.MAT);
  const keeper = (id, x) => (b.prof === id
    ? { x, y: 7, pal: PROFS[id].owner, role: 'guildmaster', prof: id, fixed: true, dir: 'down' }
    : { x, y: 7, pal: CURATOR_PAL, role: 'visitor', fixed: true, dir: 'down', lines: [id === 'ento' ? '"The insect hall: two hundred years of species that science described long ago. Every drawer has a label: where, when, who. The creatures you study out there are not in any drawer yet."' : '"The rock hall. Look at the layers: the bottom ones came first."'] });
  room.npcs.push(keeper('ento', 3), keeper('geo', 14));
  room.npcs.push({ x: 7, y: 4, pal: randomPal(new RNG(hash32(seed, b.door.x, 559))), role: 'visitor', lines: MUSEUM_LINES[hash32(seed, b.door.y, 560) % MUSEUM_LINES.length] });
  if (b.prof === 'ento') room.clue = { x: 6, y: 2 };
  if (b.prof === 'geo') room.clue = { x: 16, y: 2 };
  room.thing = (x, y) => {
    const k = room.tile(x, y);
    if (k === T.DISPLAY && x < 8) return ['Pinned beetles in rows, from tiny to as big as your hand. Each label: place, date, collector.', 'Butterflies with their wings spread. The same species, from twenty different towns: no two quite alike.', 'A case of ants, bees and wasps. A sign: "All one family tree."'][(x + y) % 3];
    if (k === T.ROCKCASE) return y < 4 ? ['Rocks sorted in three rows: IGNEOUS (from fire), SEDIMENTARY (from layers), METAMORPHIC (changed by heat and pressure).', 'Crystals of quartz, mica and feldspar, with a hand lens on a chain.'][x % 2]
      : ['Fossil shells in a slab of grey rock, all lying in the same layer.', 'A fossil fern, pressed flat into black shale.', 'A fossil footprint. Something walked here when this rock was mud.'][(x + y) % 3];
    if (k === T.SHELF) return 'A shelf of stones still waiting for their labels. One is split open: a sea shell, inside a rock.';
    if (k === T.TABLE) return 'The cast of a giant skeleton, as long as the hall. A sign: "Found in a quarry, layer by layer, by 30 people over 4 summers."';
    if (k === T.BENCH) return 'A bench for looking. Museums are for slowing down.';
    if (k === T.IWINDOW) return x < 9 && x > 7 ? 'Above the door, carved in stone: "EVERY LABEL A STORY".' : 'Soft light falls on the cases.';
    if (k === T.PLANT) return 'A tall potted palm.';
    return null;
  };
  return room;
}

// ---------------------------------------------------------------- guild shops
// An ordinary shop (see gen/professions.js). One detail in it, the CLUE, is
// odd: it is how a curious player finds the hidden guild.
const SHOP_DECOR = {
  ento: { back: [[1, 'GOODS'], [2, 'GOODS'], [7, 'GOODS'], [8, 'GOODS'], [0, 'PLANT'], [9, 'PLANT']], floor: [[0, 5, 'PLANT'], [9, 6, 'PLANT'], [1, 6, 'PLANT'], [0, 4, 'GOODS']], clue: [8, 5, 'PLANT'] },
  geo: { back: [[1, 'SHELF'], [2, 'SHELF'], [7, 'WORKBENCH'], [8, 'WORKBENCH']], floor: [[2, 5, 'TABLE'], [3, 5, 'TABLE'], [0, 6, 'PLANT']], clue: [9, 5, 'SHELF'] },
  marine: { back: [[1, 'TANK'], [2, 'GOODS'], [7, 'GOODS'], [8, 'TANK']], floor: [[1, 5, 'BENCH'], [2, 5, 'BENCH'], [0, 6, 'PLANT']], clue: [9, 4, 'RAILMAP'] },
  vet: { back: [[1, 'SHELF'], [2, 'TANK'], [7, 'SHELF'], [8, 'PLANT']], floor: [[0, 5, 'BED'], [1, 6, 'RUG'], [9, 6, 'PLANT']], clue: [8, 5, 'BED'] },
  doctor: { back: [[1, 'SHELF'], [2, 'STOVE'], [7, 'SHELF'], [8, 'PLANT']], floor: [[0, 4, 'BED'], [0, 6, 'BED'], [9, 6, 'PLANT'], [7, 5, 'CHAIR']], clue: [8, 5, 'TABLE'] },
  micro: { back: [[1, 'GOODS'], [2, 'GOODS'], [7, 'GOODS'], [0, 'PLANT']], floor: [[2, 5, 'TABLE'], [3, 5, 'TABLE'], [9, 6, 'PLANT']], clue: [8, 4, 'STOVE'] },
  bot: { back: [[1, 'PLANT'], [2, 'GOODS'], [7, 'GOODS'], [8, 'PLANT']], floor: [[0, 5, 'PLANT'], [1, 6, 'PLANT'], [3, 5, 'TABLE'], [9, 6, 'PLANT']], clue: [9, 4, 'SHELF'] },
  cs: { back: [[1, 'SHELF'], [2, 'GOODS'], [7, 'SHELF'], [8, 'GOODS']], floor: [[2, 5, 'TABLE'], [3, 5, 'TABLE'], [0, 6, 'PLANT']], clue: [8, 5, 'WORKBENCH'] },
  anth: { back: [[1, 'STOVE'], [2, 'SHELF'], [7, 'SHELF'], [8, 'PLANT']], floor: [[2, 5, 'TABLE'], [3, 5, 'TABLE'], [1, 5, 'CHAIR'], [4, 5, 'CHAIR'], [0, 6, 'RUG']], clue: [9, 5, 'SHELF'] },
};
const SHOP_THINGS = {
  GOODS: { cs: 'Boxes of screws, valves, springs and coils of copper wire.', bot: 'Jars of dried leaves and flowers, each labelled by hand.', ento: 'Seed packets, clay pots and twine.', marine: 'Coils of rope, floats and nets.', micro: 'Loaves, rolls and a tray of cinnamon buns.' },
  SHELF: { cs: 'Radios and clocks waiting for their owners, each with a paper tag.', anth: 'Teapots from many towns, each a different shape.', geo: 'Chisels, hammers and a ledger of orders.', vet: 'Bags of feed and rolls of bandage.', doctor: 'Clean towels and a few old, heavy books with no titles on the spines.' },
  TANK: { marine: 'A tank of small striped fish from the harbour.', vet: 'A tank with a recovering newt.' },
  WORKBENCH: { cs: 'An old computer, half taken apart.', geo: 'A half-carved millstone and a lot of dust.' },
  BED: { vet: 'An empty basket with a blanket.', doctor: 'A guest bed, neatly made.' },
  BENCH: { marine: 'A bench where the fishermen mend nets.' },
  STOVE: { doctor: 'A pot of soup. It smells of herbs.', anth: 'A kettle that never quite stops simmering.' },
  TABLE: { cs: 'A soldering iron, a magnifier and a radio with its back off.', anth: 'A low table with cups. Somebody left a game of stones half played.', bot: 'A table of seedlings under a glass cover.', geo: 'A table covered in stone dust.', micro: 'A floury table for kneading dough.' },
  PLANT: { cs: 'A cactus. It is the only thing in here that has never been repaired.', bot: 'A healthy herb in a clay pot. Its label gives its Latin name.', anth: 'A potted plant.', ento: 'A tray of seedlings.', vet: 'A potted plant, slightly chewed.', doctor: 'A potted plant.', micro: 'A pot of rosemary.', geo: 'A dusty plant.', marine: 'A plant by the window.' },
  RUG: { vet: 'A rug covered in fur.', anth: 'A woven rug. One stitch is wrong, on purpose.' }, CHAIR: { doctor: 'A chair by the guest book.', anth: 'A cushioned chair, warm from the last guest.' },
};
function buildGuildShop(seed, town, b) {
  const id = b.prof, D = SHOP_DECOR[id], P = PROFS[id];
  const W = ROOM_W, H = ROOM_H;
  const t = new Array(W * H).fill(T.FLOOR);
  const set = (x, y, v) => { t[y * W + x] = v; };
  const room = {
    W, H, lab: false, tiles: t, npcs: [], gift: null, guild: id,
    mat: { x: 4, y: H - 1 },
    tile(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? T.VOID : t[y * W + x]; },
    key: `${b.door.x},${b.door.y}`,
    clue: { x: D.clue[0], y: D.clue[1] },
  };
  for (let x = 0; x < W; x++) set(x, 0, T.IWALL);
  set(4, 0, T.IWINDOW); set(6, 0, T.IWINDOW);
  for (const [x, k] of D.back) set(x, 1, T[k]);
  for (let x = 0; x < W; x++) set(x, 3, T.COUNTER);
  for (const [x, y, k] of D.floor) set(x, y, T[k]);
  set(D.clue[0], D.clue[1], T[D.clue[2]]);
  set(room.mat.x, room.mat.y, T.MAT);
  room.npcs.push({ x: 4, y: 2, pal: P.owner, role: 'guildmaster', prof: id, fixed: true, dir: 'down' });
  room.thing = (x, y) => {
    const k = Object.keys(T).find((n) => T[n] === room.tile(x, y));
    if (k === 'IWINDOW') return `${P.front}: the sign in the window is hand-painted.`;
    return SHOP_THINGS[k]?.[id] || null;
  };
  return room;
}

// ---------------------------------------------------------------- the library
// Every town's library is a big, warm reading room (20 x 14 tiles, the camera
// follows you): an aisle of bookshelves by topic, a fireplace with armchairs,
// a classroom where the teacher explains what you are about to need, the
// librarian's desk (your skills profile and tests) and a journal rack.
export const LIB_W = 20, LIB_H = 14;
export const SHELF_TOPICS = {
  method: 'THE SCIENTIFIC METHOD', history: 'HISTORY OF SCIENCE', biology: 'BIOLOGY',
  chemistry: 'CHEMISTRY', physics: 'PHYSICS', math: 'MATHEMATICS', journals: 'JOURNALS & PAPERS',
};
export const LIBRARIAN_PAL = ASSESSOR_PAL;
export const TEACHER_PAL = { hair: '#5a3a2a', skin: '#c88a5a', shirt: '#e8d8b0', pants: '#4a3a5a', coat: '#3a6a5a', outfit: 'field' };
const SAILOR_LINES = [
  ['"The ferry follows the deep channels. The captain knows every one."'],
  ['"I get seasick on the ferry. Every time. I still go."', '"The creatures on the other side are worth it."'],
  ['"Across the sea, every family of creatures is different. Different land, different history."'],
];
const READER_LINES = [
  ...RUMOURS,
  ['Shh... I am on the best chapter.', 'The one where the hypothesis survives!'],
  ['I come here when it rains. The fire, the books...', 'And the teacher always knows what I am stuck on.'],
  ['I read about Mendel today. Eight years counting peas!', 'And I complain about counting eight Miriling.'],
  ['The journals rack gets new issues when you publish.', 'Other researchers are not always right, you know.'],
  ['Did you know a feather can be an honest signal?', 'It is in the biology shelf, second row.'],
  ['I failed a peer review last week.', 'So I came to read about risky tests. Now I get it.'],
];

function buildLibrary(seed, town, b) {
  const r = new RNG(hash32(seed, b.door.x, b.door.y, 556));
  const W = LIB_W, H = LIB_H;
  const t = new Array(W * H).fill(T.LIBFLOOR);
  const topic = new Map();
  const set = (x, y, v, top) => { t[y * W + x] = v; if (top) topic.set(`${x},${y}`, top); };
  const room = {
    W, H, lab: false, library: true, big: true, floorT: T.LIBFLOOR, wallT: T.LIBWALL,
    tiles: t, npcs: [], gift: null,
    mat: { x: 10, y: H - 1 },
    tile(x, y) { return x < 0 || y < 0 || x >= W || y >= H ? T.VOID : t[y * W + x]; },
    key: `${b.door.x},${b.door.y}`,
    shelfTopic: (x, y) => topic.get(`${x},${y}`) || null,
  };
  // the back wall: windows, the fireplace in the middle, the chalkboard
  for (let x = 0; x < W; x++) set(x, 0, T.LIBWALL);
  for (const x of [1, 4]) set(x, 0, T.IWINDOW);
  set(9, 0, T.HEARTH_L); set(10, 0, T.HEARTH_R);
  for (const x of [14, 15, 16]) set(x, 0, T.CHALK);
  set(18, 0, T.IWINDOW);
  // left wing: four rows of bookshelves, one topic each (aisles in between)
  [['method', 1], ['history', 4], ['biology', 7], ['chemistry', 10]].forEach(([top, y]) => {
    for (let x = 0; x <= 5; x++) set(x, y, T.SHELF, top);
  });
  // the reading corner by the fire
  for (let y = 1; y <= 5; y++) for (let x = 7; x <= 12; x++) set(x, y, T.CARPET);
  set(7, 1, T.LAMP); set(12, 1, T.LAMP);
  set(8, 2, T.ARMCHAIR); set(11, 2, T.ARMCHAIR);
  set(9, 4, T.TABLE); set(10, 4, T.TABLE);
  // the classroom: the teacher by the chalkboard, desks for students
  for (const x of [14, 16, 18]) { set(x, 4, T.TABLE); set(x, 5, T.CHAIR); }
  set(19, 1, T.SHELF, 'journals'); set(13, 1, T.PLANT);
  // right wing: physics and mathematics
  for (let x = 14; x <= 19; x++) { set(x, 8, T.SHELF, 'physics'); set(x, 11, T.SHELF, 'math'); }
  // the librarian's desk facing the door; two research computers by the
  // entrance: SKILLS & TESTS on the left, GRANTS on the right
  for (let x = 8; x <= 11; x++) set(x, 9, T.DESK);
  set(7, 12, T.TERMINAL); set(12, 12, T.TERMINAL);
  room.terminalKind = (x, y) => (x === 7 && y === 12 ? 'skills' : x === 12 && y === 12 ? 'grants' : null);
  set(7, 9, T.LAMP); set(12, 9, T.LAMP);
  // plants in the corners
  for (const [x, y] of [[0, 13], [19, 13], [6, 13], [13, 13], [0, 3], [19, 6]]) set(x, y, T.PLANT);
  set(room.mat.x, room.mat.y, T.MAT);
  room.npcs.push({ x: 10, y: 8, pal: LIBRARIAN_PAL, role: 'librarian', fixed: true, dir: 'down' });
  room.npcs.push({ x: 15, y: 2, pal: TEACHER_PAL, role: 'teacher', fixed: true, dir: 'down' });
  // a few readers
  const spots = [[7, 3], [12, 4], [3, 2], [2, 8], [16, 6], [17, 9]];
  for (let k = 0, n = r.int(2, 3); k < n; k++) {
    const [x, y] = spots.splice(r.int(0, spots.length - 1), 1)[0];
    room.npcs.push({ x, y, pal: randomPal(r), role: 'visitor', lines: r.pick(READER_LINES) });
  }
  room.thing = (x, y) => {
    const tile = room.tile(x, y);
    if (tile === T.TERMINAL) return 'TERMINAL';
    if (tile === T.DESK) return 'The librarian\'s desk: a stamp, an ink pad and a stack of reading cards.';
    if (tile === T.SHELF) return 'SHELF';
    if (tile === T.HEARTH_L || tile === T.HEARTH_R) return r.pick(['The fire crackles. Someone has left a kettle warming on the hearth.', 'The fire crackles. Above the mantel, a motto is carved in the wood: "NULLIUS IN VERBA: take nobody\'s word for it."']);
    if (tile === T.ARMCHAIR) return 'ARMCHAIR';
    if (tile === T.LAMP) return 'A reading lamp. Its warm light makes the pages glow.';
    if (tile === T.CHALK) return 'CHALK';
    if (tile === T.TABLE) return x >= 14 ? 'A student desk. Someone carved "p < 0.05?" into it.' : 'A low table with a teapot, two cups and an open atlas of species.';
    if (tile === T.CHAIR) return 'A school chair.';
    if (tile === T.IWINDOW) return 'Outside, the town goes on with its day. In here, time slows down.';
    if (tile === T.PLANT) return 'A big leafy plant. Its label reads "Do not water with coffee".';
    return null;
  };
  return room;
}
