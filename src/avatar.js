// Player appearance: skin tone, hair, and outfits inspired by clothing
// traditions from around the world. Stored in state.profile.
export const PRONOUNS = ['she/her', 'he/him', 'they/them'];

export const SKINS = ['#fbe0c8', '#f0c8a0', '#e0a878', '#c88a5a', '#a86a40', '#8a5030', '#66381e', '#4a2814'];

export const HAIR_COLORS = ['#1e1a18', '#3a2418', '#5a3a22', '#8a5a2a', '#c89048', '#e8d078', '#a83a28', '#b8b8b8', '#5a4aa8'];

export const HAIR_STYLES = [
  { id: 'short', name: 'Short' },
  { id: 'long', name: 'Long' },
  { id: 'bun', name: 'Bun' },
  { id: 'curly', name: 'Curly / afro' },
  { id: 'braids', name: 'Braids' },
  { id: 'covered', name: 'Headscarf' },
  { id: 'shaved', name: 'Shaved' },
];

// Outfits are simplified, respectful pixel versions of clothing styles.
export const OUTFITS = [
  { id: 'field', name: 'Field lab coat', from: 'Field scientist' },
  { id: 'poncho', name: 'Striped poncho', from: 'Andes' },
  { id: 'kente', name: 'Kente-pattern shirt', from: 'West Africa' },
  { id: 'robe', name: 'Wrap robe and sash', from: 'East Asia' },
  { id: 'kurta', name: 'Embroidered kurta', from: 'South Asia' },
  { id: 'huipil', name: 'Embroidered huipil', from: 'Mesoamerica' },
  { id: 'sweater', name: 'Patterned knit sweater', from: 'Nordic countries' },
  { id: 'thobe', name: 'Long robe (thobe)', from: 'Arabian Peninsula' },
];

// [main, accent, trousers]
export const OUTFIT_COLORS = [
  ['#f4f4ee', '#3a6ec8', '#3a4a6a'],
  ['#c83a3a', '#f0c048', '#3a3030'],
  ['#2e8a4a', '#f0c048', '#2a3a2a'],
  ['#3a5ac8', '#e8e8f0', '#2a2a40'],
  ['#e07a30', '#5a2a8a', '#4a3020'],
  ['#8a3ac8', '#40c0a0', '#303040'],
];

export function defaultProfile() {
  return { name: 'Researcher', pronoun: 0, skin: 1, hairColor: 2, hairStyle: 0, outfit: 0, colors: 0 };
}

// Palette for characterSprite().
export function profilePal(p = defaultProfile()) {
  const [main, acc, pants] = OUTFIT_COLORS[p.colors % OUTFIT_COLORS.length];
  return {
    skin: SKINS[p.skin % SKINS.length],
    hair: HAIR_COLORS[p.hairColor % HAIR_COLORS.length],
    hairStyle: HAIR_STYLES[p.hairStyle % HAIR_STYLES.length].id,
    outfit: OUTFITS[p.outfit % OUTFITS.length].id,
    shirt: main, acc, pants,
    coat: p.outfit === 0 ? '#c8c8c0' : undefined,
  };
}

export const playerPal = (st) => profilePal(st?.profile);
export const playerName = (st) => st?.profile?.name || 'Researcher';
