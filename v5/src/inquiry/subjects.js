// SUBJECTS. The four schools live everywhere. Each GUILD studies one field of
// its own: its species carry that field and nothing else. A cellular automaton
// is computer science, not a bit of physics and a bit of biology.
export const SCHOOLS = ['biology', 'physics', 'chemistry', 'mathematics'];

export const GUILDS = {
  computing: { subject: 'computerScience', habitat: 'code', look: 'automaton' },
  geologists: { subject: 'geology', habitat: 'strata', look: 'fossil' },
  divers: { subject: 'marineScience', habitat: 'deep', look: 'deep' },
  entomologists: { subject: 'entomology', habitat: 'canopy', look: 'insect' },
  veterinarians: { subject: 'veterinary', habitat: 'host', look: 'worm' },
  doctors: { subject: 'medicine', habitat: 'ward', look: 'germ' },
  microbiologists: { subject: 'microbiology', habitat: 'dish', look: 'microbe' },
  botanists: { subject: 'botany', habitat: 'glasshouse', look: 'flower' },
  anthropologists: { subject: 'anthropology', habitat: 'village', look: 'person' },
};
export const GUILD_IDS = Object.keys(GUILDS);
export const SUBJECTS = [...SCHOOLS, ...GUILD_IDS.map((g) => GUILDS[g].subject)];
export const guildOfSubject = (subject) => GUILD_IDS.find((g) => GUILDS[g].subject === subject) ?? null;

export const SUBJECT_COLOURS = {
  biology: '#3f9f4a', physics: '#d08a20', chemistry: '#b04a9c', mathematics: '#3d7fd6',
  computerScience: '#2f8f8a', geology: '#9a6a3a', marineScience: '#2a5fae', entomology: '#7d9a1e', veterinary: '#c0603a',
  medicine: '#c83a4a', microbiology: '#5a9a7a', botany: '#d0508a', anthropology: '#8a6ab8',
};
