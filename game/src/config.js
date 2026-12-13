// TIDELEDGER — shared layout constants and the tackle catalogue.
// One canvas, 1280x720: the lake fills the left 920 pixels and the
// ledger panel (catch count, logbook, shop) owns the right 360, so what
// the day was worth is always on screen beside the water.

export const W = 1280;
export const H = 720;
export const LAKE_W = 920;
export const PANEL_X = 920;
export const SURFACE_Y = 302;      // where sky ends and water begins
export const DOCK_Y = 318;         // top of the wooden dock planks
export const ROD_TIP = { x: 268, y: 196 };
export const ANGLER = { x: 196, y: DOCK_Y };
export const DAY_SECONDS = 210;    // one fishing day, dawn to last light
export const DAY_START_HOUR = 6;
export const DAY_END_HOUR = 20;

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', depth: [0.15, 0.55],
    blurb: 'Warm shallows. Small fish, quick bites.',
    sky: ['#2b4a6f', '#e8906a', '#ffd9a0'], water: ['#2e7d86', '#123c4a'],
    sun: '#ffd9a0', sunY: 150, hill: '#274b57',
  },
  {
    id: 'lantern', name: 'Lantern Deep', depth: [0.4, 0.85],
    blurb: 'Deep water under the dock lanterns. Heavier fish.',
    sky: ['#1d2f57', '#7a5a8c', '#f2b880'], water: ['#1f6f7d', '#0b2c3d'],
    sun: '#ffb877', sunY: 196, hill: '#1d3a4a',
  },
  {
    id: 'moon', name: 'Moon Channel', depth: [0.55, 1.0],
    blurb: 'The cold channel. Rare fish rise after dusk.',
    sky: ['#101c3d', '#3d4a7d', '#c9a0b8'], water: ['#175d75', '#071f33'],
    sun: '#f4ead2', sunY: 104, hill: '#16283f',
  },
];

export const BAITS = [
  { id: 'worm', name: 'Garden Worm', price: 0, lure: 1.0, rare: 0,
    blurb: 'Free. Honest, unglamorous.' },
  { id: 'grub', name: 'Glow Grub', price: 40, lure: 1.45, rare: 0.35,
    blurb: 'Bites come faster, deeper fish notice.' },
  { id: 'shrimp', name: 'Moon Shrimp', price: 90, lure: 1.8, rare: 0.8,
    blurb: 'The channel rares cannot resist it.' },
];

export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, tensionCap: 100, reel: 1.0,
    blurb: 'Bends like a reed. Forgiving, slow.' },
  { id: 'cedar', name: 'Cedar Rod', price: 120, tensionCap: 128, reel: 1.25,
    blurb: 'Stiffer spine, faster winch.' },
  { id: 'carbon', name: 'Carbon Ledger Rod', price: 300, tensionCap: 165, reel: 1.55,
    blurb: 'Built for sturgeon and bragging.' },
];

export const WEATHERS = [
  { id: 'calm', name: 'Calm', bite: 1.0, icon: '○' },
  { id: 'breeze', name: 'Breeze', bite: 1.2, icon: '≋' },
  { id: 'rain', name: 'Soft Rain', bite: 1.45, icon: '☂' },
  { id: 'mist', name: 'Mist', bite: 0.85, icon: '☁' },
];

export const QUOTA_BASE = 420;
export const START_COINS = 60;
