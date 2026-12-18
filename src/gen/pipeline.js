// The chunk generation pipeline. Each pass is a pure function of (chunk, world)
// and must only depend on the seed + coordinates, so any chunk can be rebuilt
// at any time. To add new content (dungeons, ruins, quest sites, AI-written
// places...), write a new pass and add it here.
import { terrainPass } from './terrain.js';
import { roadPass } from './roads.js';
import { railPass } from './rails.js';
import { townPass, boathousePass } from './towns.js';
import { itemPass, floraPass } from './items.js';
import { secretsPass } from './secrets.js';

export const CHUNK_PASSES = [terrainPass, roadPass, railPass, townPass, boathousePass, floraPass, itemPass, secretsPass];
