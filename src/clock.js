// The world clock (v4, user decision world 10): days and nights, and four
// seasons. Time moves with you: one tick per step, and rides add the time the
// trip takes. Nothing happens while you stand still or read a menu.
//
//   one day    = DAY ticks (dawn, day, dusk, night)
//   one season = DAYS_PER_SEASON days; a year is spring, summer, autumn, winter
//
// What it changes: how dark the map is, the colour of temperate vegetation
// (fresh in spring, gold in autumn, frosted in winter), which creatures are
// out (day, night or twilight species) and which have migrated away.
import { hash32 } from './rng.js';
import { TILE } from './config.js';
import { T } from './tiles.js';
import { continentAt } from './gen/geo.js';

export const DAY = 360;
export const DAYS_PER_SEASON = 4;
export const SEASONS = ['SPRING', 'SUMMER', 'AUTUMN', 'WINTER'];
const START = Math.round(DAY * 0.12); // a new game starts on a spring morning

export function ticks(st) {
  if (st.clock == null) st.clock = START + (st.steps || 0);
  return st.clock;
}
export const advance = (st, n) => { st.clock = ticks(st) + Math.max(0, Math.round(n)); };

export function timeOf(st) {
  const t = ticks(st);
  const day = Math.floor(t / DAY), f = (t % DAY) / DAY;
  const phase = f < 0.08 ? 'DAWN' : f < 0.55 ? 'DAY' : f < 0.64 ? 'DUSK' : 'NIGHT';
  const s = Math.floor(day / DAYS_PER_SEASON) % 4;
  return { day: day + 1, f, phase, season: SEASONS[s], si: s, dayOfSeason: (day % DAYS_PER_SEASON) + 1, year: Math.floor(day / (DAYS_PER_SEASON * 4)) + 1 };
}

// A length of clock time in words (one hour = DAY/24 ticks).
export const HOUR = DAY / 24;
export function span(n) {
  const h = Math.round(n / HOUR);
  if (h < 20) return `about ${Math.max(1, h)} hour${h === 1 ? '' : 's'}`;
  const d = Math.max(1, Math.round(n / DAY));
  return `about ${d} day${d === 1 ? '' : 's'}`;
}
// A count of whole seasons since the game began (for anything that changes
// "this season", like market offers).
export const seasonCount = (st) => Math.floor(Math.floor(ticks(st) / DAY) / DAYS_PER_SEASON);

// The season HERE (cycle 46): continents south of the home row (j > 0) have
// their seasons the other way round, and tropical or dry continents have a WET
// and a DRY season instead of four. The "lean" season (winter, or the dry
// season) is when migrants are away and farms and gardens rest.
export function localSeason(st, x = st.player?.x ?? 0, y = st.player?.y ?? 0) {
  const t = timeOf(st), c = continentAt(st.seed, x, y);
  const south = c.j > 0;
  const si = (t.si + (south ? 2 : 0)) % 4;
  if (c.climate === 'tropical' || c.climate === 'dry') {
    const wet = si <= 1;
    return { name: wet ? 'WET SEASON' : 'DRY SEASON', short: wet ? 'WET' : 'DRY', si: wet ? 1 : 4, lean: !wet, cold: false, south, cont: c };
  }
  return { name: SEASONS[si], short: SEASONS[si], si: c.climate === 'frozen' && si !== 1 ? 3 : si, lean: si === 3, cold: si === 3 || c.climate === 'frozen', south, cont: c };
}

// Weather (cycle 46): each day and continent has its own; rainy continents get
// more rain, dry ones almost none. Mist lies over the land at dawn.
export function weatherOf(st, x = st.player?.x ?? 0, y = st.player?.y ?? 0) {
  const t = timeOf(st), c = continentAt(st.seed, x, y);
  const forced = st.surprises?.mod?.weather && st.surprises.mod.until > ticks(st) ? st.surprises.mod.weather : null;
  if (forced) return forced;
  const p = { rainy: 0.4, temperate: 0.2, cold: 0.2, tropical: 0.3, dry: 0.05, frozen: 0.1 }[c.climate] ?? 0.2;
  const half = Math.floor(t.f * 2); // morning and afternoon can differ
  const r = (hash32(st.seed, t.day * 2 + half, c.i * 31 + c.j, 5151) % 1000) / 1000;
  const wetNow = c.climate === 'tropical' || c.climate === 'dry' ? localSeason(st, x, y).lean ? p * 0.2 : p * 1.6 : p;
  if (r < wetNow) return localSeason(st, x, y).cold && c.climate !== 'rainy' ? 'snow' : 'rain';
  if (t.phase === 'DAWN' && r > 0.75 && c.climate !== 'dry') return 'mist';
  return 'clear';
}

// How dark it is (0 day .. 1 deep night), smooth through dawn and dusk.
export function darkness(f) {
  if (f < 0.08) return 1 - f / 0.08;
  if (f < 0.55) return 0;
  if (f < 0.64) return (f - 0.55) / 0.09;
  return 1;
}
// The colour laid over the map: warm at dusk and dawn, deep blue at night.
export function skyTint(f) {
  const d = darkness(f);
  if (d <= 0) return null;
  const twilight = (f < 0.08 || (f >= 0.55 && f < 0.64));
  return twilight ? `rgba(90,40,90,${(0.12 + 0.22 * d).toFixed(3)})` : `rgba(12,20,70,${(0.42 * d).toFixed(3)})`;
}

// ------------------------------------------------------------ creatures
// Each animal species keeps its own hours, and a few migrate.
export function activityOf(sp) {
  if (sp.kind === 'plant' || sp.human || sp.automaton) return 'always';
  const h = hash32(sp.seed ?? 0, sp.family ?? 0, 0, 2468) % 8;
  return h < 4 ? 'day' : h < 6 ? 'night' : 'twilight';
}
// Migrants live here most of the year; in the lean season (winter, or the dry
// season in the tropics) they are gone, and when it ends they come back in numbers.
export function isMigrant(sp) {
  if (sp.kind === 'plant' || sp.human || sp.automaton) return false;
  return hash32(sp.seed ?? 0, sp.family ?? 0, 0, 1357) % 5 === 0;
}
export const ACTIVITY_TEXT = { day: 'active by day', night: 'active at night', twilight: 'active at dawn and dusk', always: '' };

// How likely the species is to be out right now (multiplies the encounter mix).
export function timeWeight(st, sp) {
  const { phase } = timeOf(st);
  let w = 1;
  const a = activityOf(sp);
  if (a === 'day') w = phase === 'DAY' ? 1 : phase === 'NIGHT' ? 0.12 : 0.5;
  else if (a === 'night') w = phase === 'NIGHT' ? 1.4 : phase === 'DAY' ? 0.12 : 0.6;
  else if (a === 'twilight') w = phase === 'DAWN' || phase === 'DUSK' ? 2 : 0.35;
  if (isMigrant(sp)) { const L = localSeason(st); w *= L.lean ? 0.03 : L.si === 0 ? 1.6 : 1; }
  return w;
}

// ------------------------------------------------------------ the land
// Temperate vegetation changes colour with the season. Tropical, desert,
// snow and volcanic tiles stay as they are. si 4 = the tropical dry season
// (the green turns straw).
const SEASONAL = [T.GRASS, T.TALL, T.TREE, T.FLOWER, T.FERN, T.REEDS];
const cache = new Map();

export function seasonTileset(base, si) {
  if (si === 1) return base; // summer: the tiles as drawn
  const key = si;
  if (cache.get('base') !== base) { cache.clear(); cache.set('base', base); }
  if (cache.has(key)) return cache.get(key);
  const c = document.createElement('canvas');
  c.width = base.width; c.height = base.height;
  const g = c.getContext('2d');
  g.drawImage(base, 0, 0);
  for (const t of SEASONAL) {
    const img = g.getImageData(t * TILE, 0, TILE, TILE * 2);
    const d = img.data;
    for (let i = 0; i < d.length; i += 4) {
      const r = d[i], gr = d[i + 1], b = d[i + 2];
      if (d[i + 3] === 0 || !(gr > r && gr > b)) continue; // only the greens
      const px = (i / 4) % TILE, py = Math.floor(i / 4 / TILE);
      if (si === 0) {
        // spring: fresh, brighter green, with a few blossoms on grass and trees
        d[i] = Math.min(255, r + 18); d[i + 1] = Math.min(255, gr + 22); d[i + 2] = Math.min(255, b + 6);
        if ((t === T.GRASS || t === T.TREE) && (px * 7 + py * 13) % 41 === 0) { d[i] = 250; d[i + 1] = 190; d[i + 2] = 215; }
      } else if (si === 2) {
        // autumn: leaves and grass turn gold, orange and rust
        const k = ((px >> 2) * 3 + (py >> 2) * 5 + (t === T.TREE ? 0 : 1)) % 3;
        const tone = k === 0 ? [214, 150, 52] : k === 1 ? [196, 104, 40] : [170, 140, 60];
        const m = t === T.TREE || t === T.FERN ? 0.8 : 0.55;
        d[i] = r + (tone[0] - r) * m; d[i + 1] = gr + (tone[1] - gr) * m; d[i + 2] = b + (tone[2] - b) * m;
      } else if (si === 4) {
        // dry season: the grass dries to straw, trees keep some green
        const m = t === T.TREE ? 0.35 : 0.6;
        d[i] = r + (196 - r) * m; d[i + 1] = gr + (176 - gr) * m; d[i + 2] = b + (96 - b) * m;
      } else {
        // winter: frost and snow over the green
        const m = t === T.TREE ? 0.45 : 0.68;
        d[i] = r + (236 - r) * m; d[i + 1] = gr + (242 - gr) * m; d[i + 2] = b + (248 - b) * m;
      }
    }
    g.putImageData(img, t * TILE, 0);
  }
  cache.set(key, c);
  return c;
}
