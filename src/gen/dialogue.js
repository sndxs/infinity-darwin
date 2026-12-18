// What townsfolk say. Generated lazily (when you talk), so it can reference
// neighbouring towns and local species without recursive generation.
import { RNG, hash32 } from '../rng.js';
import { wildSpecies, DISC_INFO, HABITATS, HAB_LIST, localName } from '../species.js';

const DIRS = [[1, 0, 'east'], [-1, 0, 'west'], [0, 1, 'south'], [0, -1, 'north']];

export function npcLines(world, npc) {
  const r = new RNG(npc.lineSeed);
  const town = npc.town;
  const opts = [
    [`Welcome to ${town.name}!`, town.tagline],
    ['Wild specimens hide in tall grass.', 'Watch how they react, form a hypothesis, then test it!'],
    ['No creature is "more evolved" than another: every one has been evolving for just as long.', 'Out here the lineages branched off later. Their older relatives live closer to home: cousins, not ancestors.'],
    ['They say the roads never end.', 'Nobody has ever found the edge of the world.'],
    ['The building with the teal roof is a FIELD STATION.', 'Peer review there decides what gets published.'],
    ['Purple roofs are LIBRARIES.', 'Books by the fire, a teacher who knows what you need next, and computers for your skills profile and grant applications.'],
    ['A good experiment changes only one thing at a time.', 'That is what my old professor used to say.'],
    ['If two hypotheses both fit your notes, find a test where they disagree!'],
    ['Specimens lose patience with you. Bait buys you a little more time.'],
    ['Hold SHIFT to run. ENTER opens your menu. M shows the map.'],
  ];
  for (const [dx, dy, name] of DIRS) {
    const n = world.node(town.rx + dx, town.ry + dy);
    if (n.town) opts.push([`Follow the road ${name} and you will reach ${n.town.name}.`]);
  }
  const sp = wildSpecies(world.seed, town.x + 12, town.y + 12, r.pick(HAB_LIST), world.origin, r);
  const info = DISC_INFO[sp.disc];
  opts.push([`I saw a ${localName(sp)} in ${HABITATS[sp.habitat].where} near town the other day. That is what we call it here.`, `It seems to care a lot about ${info.tool}. You scientists will want to give it a proper name.`]);
  opts.push(['Each kind of ground has its own creatures: tall grass, forest ferns, reeds, jungle, desert scrub, snowy brush, open water, and the kelp under the sea.', 'You can swim out into lakes: face the water and press A.']);
  opts.push(['The BIOTECH LAB engineers build instruments from remnants... but only if you bring the science too.']);
  return r.pick(opts);
}

const DOOR_LINES = [
  'The door is locked.',
  'Nobody answers. You hear snoring inside.',
  'A note on the door says: "Gone collecting samples!"',
  'Someone inside shouts: "Come back after my experiment!"',
  'It smells like burnt toast and chemistry in there.',
];

export function doorLine(x, y) { return DOOR_LINES[hash32(x, y, 77) % DOOR_LINES.length]; }
