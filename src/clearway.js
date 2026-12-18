// CLEAR WAYS: where people (NPCs) never stand still.
//
// Townsfolk, wanderers and visitors keep off roads, bridges, rails and docks,
// and off the tile in front of any door, sign or notice board, so they never
// block your way or an entrance. They are placed off these tiles, never step
// onto them on their own, and if they find themselves on one (or you walk
// into them) they step aside.
import { T } from './tiles.js';

const WAYS = new Set([T.PATH, T.BRIDGE, T.RAIL, T.RAILBRIDGE, T.CROSSING, T.DOCK, T.PLATFORM, T.DOOR, T.MAT]);
const FRONTS = new Set([T.DOOR, T.SIGN, T.BOARD_Q, T.BOARD]);

// tileAt(x, y) -> tile id
export function keepClear(tileAt, x, y) {
  return WAYS.has(tileAt(x, y)) || FRONTS.has(tileAt(x, y - 1));
}
