// The fish of TIDELEDGER: eight invented species, each with its own
// colours, pattern, depth band, favourite spot and price in the ledger.
// Rarity is honest — the Golden Ledgerfish is a story you tell for weeks.

export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', rarity: 'common', weight: 30,
    kg: [0.08, 0.3], coinsPerKg: 26, depth: [0.08, 0.4], spots: ['reeds', 'lantern'],
    body: '#e8a04c', belly: '#ffe3b0', fin: '#c96f2e', pattern: 'stripe', size: 0.55, fight: 0.5 },
  { id: 'perch', name: 'Reed Perch', rarity: 'common', weight: 26,
    kg: [0.3, 1.1], coinsPerKg: 34, depth: [0.2, 0.6], spots: ['reeds', 'lantern', 'moon'],
    body: '#7fae56', belly: '#e9f2c0', fin: '#e07b39', pattern: 'bars', size: 0.8, fight: 0.8 },
  { id: 'koi', name: 'Lantern Koi', rarity: 'uncommon', weight: 15,
    kg: [0.8, 2.6], coinsPerKg: 58, depth: [0.3, 0.7], spots: ['lantern', 'reeds'],
    body: '#f2ede2', belly: '#fffaf0', fin: '#e4572e', pattern: 'patches', size: 1.05, fight: 1.0 },
  { id: 'trout', name: 'Moon Trout', rarity: 'uncommon', weight: 13,
    kg: [0.6, 2.2], coinsPerKg: 64, depth: [0.45, 0.85], spots: ['moon', 'lantern'],
    body: '#8fb6c9', belly: '#eef6f8', fin: '#5b84a0', pattern: 'spots', size: 1.0, fight: 1.15 },
  { id: 'pike', name: 'Copper Pike', rarity: 'rare', weight: 8,
    kg: [1.8, 5.5], coinsPerKg: 72, depth: [0.35, 0.8], spots: ['reeds', 'moon'],
    body: '#b87333', belly: '#f0d0a0', fin: '#7d4a1e', pattern: 'chevrons', size: 1.35, fight: 1.5 },
  { id: 'eel', name: 'Velvet Eel', rarity: 'rare', weight: 6,
    kg: [1.2, 3.8], coinsPerKg: 88, depth: [0.65, 1.0], spots: ['moon', 'lantern'],
    body: '#5b4a8a', belly: '#b8a8dd', fin: '#3d2f63', pattern: 'plain', size: 1.3, fight: 1.35 },
  { id: 'sturgeon', name: 'Starback Sturgeon', rarity: 'epic', weight: 3,
    kg: [6, 16], coinsPerKg: 96, depth: [0.7, 1.0], spots: ['moon', 'lantern'],
    body: '#4a5d68', belly: '#cfd8dc', fin: '#2e3d45', pattern: 'stars', size: 1.8, fight: 2.1 },
  { id: 'ledgerfish', name: 'Golden Ledgerfish', rarity: 'legendary', weight: 1,
    kg: [2.5, 6], coinsPerKg: 240, depth: [0.5, 0.95], spots: ['moon'],
    body: '#f2c230', belly: '#fff3b0', fin: '#d99413', pattern: 'scales', size: 1.45, fight: 1.9 },
];

export const RARITY_COLOUR = {
  common: '#b8c4c0', uncommon: '#7fd08c', rare: '#6db3e8',
  epic: '#c792ea', legendary: '#ffd94d',
};

export function rollCatch(rng, species) {
  const t = Math.pow(rng(), 1.35);           // big ones stay special
  const kg = species.kg[0] + (species.kg[1] - species.kg[0]) * t;
  const coins = Math.max(2, Math.round(kg * species.coinsPerKg));
  return { kg: Math.round(kg * 100) / 100, coins };
}
