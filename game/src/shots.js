// Screenshot staging (?shot=cover|title|catch|log&seed=1): poses the
// real game mid-story — a fish on the line, catches counted in the
// ledger, the logbook open — so each screenshot shows the whole loop:
// water, line, fish, count, and what the day was worth.

import { SPECIES } from './species.js';
import { startDay, depthY } from './game.js';
import { SURFACE_Y } from './config.js';

const byId = (id) => SPECIES.find((s) => s.id === id);

function ledger(G, rows) {
  G.catches = rows.map(([id, kg, coins, sold, spot, when]) => ({
    species: byId(id), kg, coins, sold, spot, when,
  }));
  G.totalCatches = G.catches.length;
  G.soldToday = G.catches.filter((c) => c.sold).reduce((s, c) => s + c.coins, 0);
}

const DAY_SO_FAR = [
  ['minnow', 0.24, 6, true, 'Reed Shallows', '06:41'],
  ['perch', 0.86, 29, true, 'Reed Shallows', '07:18'],
  ['perch', 1.04, 35, true, 'Lantern Deep', '08:02'],
  ['koi', 1.72, 100, true, 'Lantern Deep', '09:27'],
  ['trout', 1.38, 88, false, 'Moon Channel', '11:14'],
  ['pike', 3.42, 246, false, 'Moon Channel', '13:05'],
  ['perch', 0.62, 21, false, 'Lantern Deep', '14:40'],
];

export function stageShot(G, shot) {
  if (shot === 'title') {
    G.phase = 'title';
    G.spotIndex = 1; G.dayTime = 58;
    ledger(G, DAY_SO_FAR.slice(0, 4));
    G.coins = 186;
    return;
  }
  startDay(G);
  G.messageTimer = 0;
  if (shot === 'cover') {
    G.spotIndex = 1; G.dayTime = 118; G.coins = 214;
    G.baitIndex = 1; G.ownedBaits[1] = true;
    ledger(G, DAY_SO_FAR);
    // Spread the bystanders so the hooked fish owns the frame.
    const bystanders = [[392, 0.3], [806, 0.34], [700, 0.62], [428, 0.78],
      [848, 0.8], [610, 0.9], [360, 0.58], [760, 0.5], [520, 0.68], [880, 0.58]];
    G.fish.slice(1).forEach((f, i) => {
      const [x, d] = bystanders[i % bystanders.length];
      f.x = x; f.depth = d; f.y = f.baseY = depthY(d);
      f.dir = i % 2 ? -1 : 1; f.scale = Math.min(f.scale, 0.95);
    });
    const koi = G.fish[0];
    koi.species = byId('koi'); koi.scale = 1.35; koi.depth = 0.42;
    koi.state = 'hooked'; koi.dir = -1;
    G.hooked = { fish: koi, dist: 42, tension: 64, surgeTimer: 2.4,
      surging: 0, stamina: 61, progress: 0.56 };
    G.hookedFish = koi;
    koi.x = 300 + 42 * 5.6; koi.y = SURFACE_Y + 92;
    G.bobber = { x: koi.x, y: SURFACE_Y + 4, landed: true, t: 1 };
    G.phase = 'reel'; G.rodBend = 0.64;
    G.message = 'A Lantern Koi on the line — ease off when it surges!';
    G.messageTimer = 99;
  } else if (shot === 'catch') {
    G.spotIndex = 2; G.dayTime = 142; G.coins = 268;
    G.baitIndex = 2; G.ownedBaits[1] = G.ownedBaits[2] = true;
    G.rodIndex = 1; G.ownedRods[1] = true;
    ledger(G, [...DAY_SO_FAR, ['sturgeon', 9.84, 945, false, 'Moon Channel', '16:22']]);
    G.lastCatch = G.catches[G.catches.length - 1];
    G.phase = 'catch';
  } else if (shot === 'log') {
    G.spotIndex = 1; G.dayTime = 156; G.coins = 342;
    G.baitIndex = 1; G.ownedBaits[1] = true;
    G.rodIndex = 1; G.ownedRods[1] = true;
    ledger(G, [...DAY_SO_FAR,
      ['eel', 2.61, 230, false, 'Moon Channel', '15:31'],
      ['koi', 2.18, 126, false, 'Lantern Deep', '16:48']]);
    G.prevPhase = 'aim'; G.phase = 'log';
    G.bobber = { x: 660, y: SURFACE_Y + 4, landed: true, t: 1 };
    G.lureDepth = 0.55;
  }
}
