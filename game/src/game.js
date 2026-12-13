// TIDELEDGER core: the day, the cast, the bite, the fight, the ledger.
// Phases: title -> aim -> charge -> cast -> wait -> bite -> reel ->
// catch -> aim ... with log (logbook/shop overlay), pause and dayEnd.
// The fish you can see under the water are the fish that can bite:
// each swimmer has a species, a depth band and an appetite.

import {
  LAKE_W, SURFACE_Y, ROD_TIP, SPOTS, BAITS, RODS, WEATHERS,
  DAY_SECONDS, QUOTA_BASE, START_COINS,
} from './config.js';
import { SPECIES, rollCatch } from './species.js';
import { makeRng, clamp, lerp, pickWeighted } from './random.js';
import { sfx } from './audio.js';

export function createGame(seed) {
  const rng = makeRng(seed);
  const G = {
    seed, rng, phase: 'title', prevPhase: 'aim', time: 0,
    day: 1, dayTime: 0, quota: QUOTA_BASE, coins: START_COINS,
    spotIndex: 1, weatherIndex: 1, weatherTimer: 45,
    baitIndex: 0, rodIndex: 0, ownedBaits: [true, false, false],
    ownedRods: [true, false, false],
    aimX: 640, power: 0, powerDir: 1, charging: false,
    lureDepth: 0.55,                       // 0 surface .. 1 lake bed
    bobber: null,                          // {x, y, vx, vy, landed}
    fish: [], hooked: null,               // hooked: {fish, dist, tension, surge...}
    biteTimer: 0, nibbleTimer: 0, waitTimer: 0, reelTick: 0,
    catches: [],                           // today's ledger entries
    totalCatches: 0, soldToday: 0, message: '', messageTimer: 0,
    lastCatch: null, ripples: [], splashes: [], birds: [],
    mouse: { x: 640, y: 400, down: false }, keys: {},
    logScroll: 0, dayResult: null, shake: 0, rodBend: 0,
  };
  seedFish(G);
  return G;
}

export const spot = (G) => SPOTS[G.spotIndex];
export const bait = (G) => BAITS[G.baitIndex];
export const rod = (G) => RODS[G.rodIndex];
export const weather = (G) => WEATHERS[G.weatherIndex];
export const unsoldValue = (G) => G.catches.filter((c) => !c.sold)
  .reduce((sum, c) => sum + c.coins, 0);
export const dayWorth = (G) => G.soldToday + unsoldValue(G);
export const depthY = (d) => SURFACE_Y + 26 + d * (720 - SURFACE_Y - 70);

function seedFish(G) {
  G.fish = [];
  for (let i = 0; i < 11; i++) G.fish.push(spawnFish(G, true));
}

export function spawnFish(G, anywhere = false) {
  const here = spot(G).id;
  const species = pickWeighted(G.rng, SPECIES, (s) =>
    s.weight * (s.spots.includes(here) ? 1.6 : 0.35) *
    (1 + bait(G).rare * (s.weight <= 8 ? 1.6 : 0)));
  const depth = lerp(species.depth[0], species.depth[1], G.rng());
  const dir = G.rng() < 0.5 ? -1 : 1;
  return {
    species, depth, dir,
    x: anywhere ? 330 + G.rng() * 560 : (dir > 0 ? 320 : 900),
    y: depthY(depth), baseY: depthY(depth),
    speed: 14 + G.rng() * 26, phase: G.rng() * Math.PI * 2,
    scale: species.size * (0.8 + G.rng() * 0.45),
    interest: 0, state: 'swim', nibbles: 0,
  };
}

function say(G, text, seconds = 2.6) { G.message = text; G.messageTimer = seconds; }

export function startDay(G) {
  G.dayTime = 0; G.catches = []; G.soldToday = 0; G.lastCatch = null;
  G.quota = QUOTA_BASE + (G.day - 1) * 140;
  G.phase = 'aim'; G.bobber = null; G.hooked = null;
  seedFish(G);
  say(G, `Day ${G.day} — the ledger wants ${G.quota} coins of fish.`, 3.4);
}

export function beginCharge(G) {
  if (G.phase !== 'aim') return;
  G.phase = 'charge'; G.power = 0; G.powerDir = 1; G.charging = true;
}

export function releaseCast(G) {
  if (G.phase !== 'charge') return;
  G.charging = false;
  const targetX = clamp(360 + (G.power / 100) * 520, 360, 895);
  const flight = 0.85;
  G.bobber = {
    x: ROD_TIP.x, y: ROD_TIP.y, t: 0, flight, landed: false,
    fromX: ROD_TIP.x, fromY: ROD_TIP.y, toX: targetX, toY: SURFACE_Y + 4,
    sink: 0,
  };
  G.phase = 'cast';
  sfx.cast();
}

function landBobber(G) {
  const b = G.bobber;
  b.landed = true; b.x = b.toX; b.y = b.toY;
  G.phase = 'wait'; G.waitTimer = 0; G.nibbleTimer = 1 + G.rng() * 2;
  addRipple(G, b.x, SURFACE_Y + 4, 46);
  sfx.plop();
  say(G, 'Bobber down. Watch the water — W/S sets the lure depth.', 2.4);
}

function addRipple(G, x, y, maxR) { G.ripples.push({ x, y, r: 4, maxR, a: 0.75 }); }
export function addSplash(G, x, y, n = 16) {
  for (let i = 0; i < n; i++) {
    G.splashes.push({
      x, y, vx: (G.rng() - 0.5) * 190, vy: -60 - G.rng() * 170,
      life: 0.5 + G.rng() * 0.4,
    });
  }
}

export function pressAction(G) {
  // One button (SPACE / mouse) means: charge, hook, or reel — by phase.
  if (G.phase === 'title') { startDay(G); return; }
  if (G.phase === 'aim') beginCharge(G);
  else if (G.phase === 'bite') hookFish(G);
  else if (G.phase === 'catch') { G.phase = 'aim'; G.lastCatch = null; }
  else if (G.phase === 'dayEnd') { G.day += 1; startDay(G); }
}

export function releaseAction(G) {
  if (G.phase === 'charge') releaseCast(G);
}

function hookFish(G) {
  const fish = G.hookedFish;
  if (!fish) return;
  fish.state = 'hooked';
  G.hooked = {
    fish, dist: clamp(Math.abs(fish.x - 300) / 6, 34, 96),
    tension: 26, surgeTimer: 1.6 + G.rng() * 1.6, surging: 0,
    stamina: 55 + fish.species.fight * 45, progress: 0,
  };
  G.phase = 'reel';
  addSplash(G, fish.x, SURFACE_Y + 6, 22);
  sfx.hook();
  say(G, `Hooked a ${fish.species.name}! Hold to reel — ease off when it surges.`, 3);
}

function landFish(G) {
  const fish = G.hooked.fish;
  const { kg, coins } = rollCatch(G.rng, fish.species);
  const entry = {
    species: fish.species, kg, coins, sold: false,
    spot: spot(G).name, when: clockText(G),
  };
  G.catches.push(entry);
  G.totalCatches += 1;
  G.lastCatch = entry;
  G.hooked = null; G.hookedFish = null; G.bobber = null;
  G.fish = G.fish.filter((f) => f !== fish);
  G.fish.push(spawnFish(G));
  G.phase = 'catch';
  addSplash(G, 330, SURFACE_Y + 4, 30);
  sfx.splash(); sfx.caught(fish.species.rarity);
  say(G, `${fish.species.name} — ${kg.toFixed(2)} kg, worth ${coins} coins. Catch #${G.catches.length} today.`, 3.6);
}

function loseFish(G, reason) {
  if (G.hooked) G.hooked.fish.state = 'swim';
  if (G.hookedFish) G.hookedFish.state = 'swim';
  G.hooked = null; G.hookedFish = null; G.bobber = null;
  G.phase = 'aim';
  say(G, reason, 3);
}

export function clockText(G) {
  const t = G.dayTime / DAY_SECONDS;
  const hour = 6 + t * 14;
  const hh = Math.floor(hour), mm = Math.floor((hour - hh) * 60);
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function sellAll(G) {
  const value = unsoldValue(G);
  if (value <= 0) { sfx.denied(); say(G, 'Nothing unsold in the creel.'); return 0; }
  for (const c of G.catches) c.sold = true;
  G.coins += value; G.soldToday += value;
  sfx.coin();
  say(G, `Sold the creel for ${value} coins. The ledger smiles.`, 3);
  return value;
}

export function buyBait(G, index) {
  const item = BAITS[index];
  if (G.ownedBaits[index]) { G.baitIndex = index; say(G, `${item.name} on the hook.`); return true; }
  if (G.coins < item.price) { sfx.denied(); say(G, `${item.name} costs ${item.price} coins — sell some fish first.`); return false; }
  G.coins -= item.price; G.ownedBaits[index] = true; G.baitIndex = index;
  sfx.buy(); say(G, `Bought ${item.name}. ${item.blurb}`, 3);
  return true;
}

export function buyRod(G, index) {
  const item = RODS[index];
  if (G.ownedRods[index]) { G.rodIndex = index; say(G, `${item.name} in hand.`); return true; }
  if (G.coins < item.price) { sfx.denied(); say(G, `${item.name} costs ${item.price} coins — sell some fish first.`); return false; }
  G.coins -= item.price; G.ownedRods[index] = true; G.rodIndex = index;
  sfx.buy(); say(G, `Bought the ${item.name}. ${item.blurb}`, 3);
  return true;
}

export function moveSpot(G, delta) {
  if (!['aim', 'title'].includes(G.phase)) {
    say(G, 'Reel in first — you cannot move spots mid-cast.'); return;
  }
  G.spotIndex = (G.spotIndex + delta + SPOTS.length) % SPOTS.length;
  seedFish(G);
  say(G, `${spot(G).name}. ${spot(G).blurb}`, 3);
}

function updateFish(G, dt) {
  const lure = G.bobber && G.bobber.landed
    ? { x: G.bobber.x, y: depthY(G.lureDepth) } : null;
  for (const f of G.fish) {
    f.phase += dt * (2.2 + f.speed / 18);
    if (f.state === 'hooked' && G.hooked) {
      const h = G.hooked;
      f.x = 300 + h.dist * 5.6;
      f.y = lerp(depthY(f.depth), SURFACE_Y + 46, 1 - h.dist / 100) +
        Math.sin(G.time * 9) * 7;
      f.dir = -1;
      continue;
    }
    if (f.state === 'biting') { f.x = G.bobber.x + Math.sin(G.time * 26) * 5; continue; }
    let vx = f.dir * f.speed;
    if (lure && G.phase === 'wait') {
      const depthGap = Math.abs(f.depth - G.lureDepth);
      const near = Math.abs(f.x - lure.x) < 230 && depthGap < 0.34;
      if (near) {
        f.interest = Math.min(1, f.interest + dt * 0.35 * bait(G).lure);
        vx = clamp((lure.x - f.x) * 0.55, -46, 46);
        f.dir = lure.x >= f.x ? 1 : -1;
        f.y = lerp(f.y, lure.y, dt * 0.8);
      } else {
        f.interest = Math.max(0, f.interest - dt * 0.2);
        f.y = lerp(f.y, f.baseY + Math.sin(f.phase * 0.7) * 9, dt * 1.6);
      }
    } else {
      f.y = lerp(f.y, f.baseY + Math.sin(f.phase * 0.7) * 9, dt * 1.6);
    }
    f.x += vx * dt;
    if (f.x < 318) { f.x = 318; f.dir = 1; }
    if (f.x > LAKE_W - 26) { f.x = LAKE_W - 26; f.dir = -1; }
  }
}

function updateWait(G, dt) {
  G.waitTimer += dt;
  const candidates = G.fish.filter((f) => f.interest > 0.55);
  G.nibbleTimer -= dt * bait(G).lure * weather(G).bite;
  if (G.nibbleTimer <= 0 && candidates.length) {
    const fish = candidates[Math.floor(G.rng() * candidates.length)];
    fish.nibbles += 1;
    addRipple(G, G.bobber.x, SURFACE_Y + 4, 30);
    sfx.nibble();
    if (fish.nibbles >= 2 && G.rng() < 0.75) {
      fish.state = 'biting';
      G.hookedFish = fish;
      G.phase = 'bite'; G.biteTimer = 1.05;
      addRipple(G, G.bobber.x, SURFACE_Y + 4, 64);
      sfx.bite();
      say(G, 'BITE! Strike now — SPACE or click!', 1.2);
      return;
    }
    G.nibbleTimer = 0.7 + G.rng() * 1.6;
  } else if (G.nibbleTimer <= 0) {
    G.nibbleTimer = 0.8 + G.rng() * 1.4;
    if (G.waitTimer > 14) say(G, 'Quiet here. Try another depth (W/S) or spot (A/D).', 2.6);
  }
}

function updateReel(G, dt) {
  const h = G.hooked;
  const holding = G.mouse.down || G.keys['Space'];
  h.surgeTimer -= dt;
  if (h.surgeTimer <= 0 && h.surging <= 0) {
    h.surging = 0.9 + G.rng() * 0.7;
    h.surgeTimer = 2.2 + G.rng() * 2.2;
    sfx.surge();
    say(G, 'It surges — let go of the reel!', 1.1);
  }
  if (h.surging > 0) h.surging -= dt;
  const cap = rod(G).tensionCap;
  if (holding) {
    h.dist -= dt * 15 * rod(G).reel * (h.surging > 0 ? 0.25 : 1);
    h.tension += dt * (h.surging > 0 ? 52 : 19) * h.fish.species.fight;
    h.stamina -= dt * 9;
    G.reelTick -= dt;
    if (G.reelTick <= 0) { sfx.reelTick(); G.reelTick = 0.09; }
  } else {
    h.tension -= dt * 46;
    h.dist += dt * (h.surging > 0 ? 7.5 : 1.6) * h.fish.species.fight;
  }
  if (h.stamina <= 0) h.dist -= dt * 9;      // a tired fish comes to hand
  h.tension = clamp(h.tension, 0, cap + 30);
  h.progress = clamp(1 - h.dist / 96, 0, 1);
  G.rodBend = clamp(h.tension / cap, 0, 1.2);
  if (h.tension >= cap) {
    sfx.snap(); G.shake = 0.35;
    loseFish(G, `The line snapped! A ${h.fish.species.name} keeps your ${bait(G).name}.`);
    return;
  }
  if (h.dist <= 2) landFish(G);
  else if (h.dist > 118) loseFish(G, 'It ran the spool empty and was gone.');
}

export function update(G, dt) {
  G.time += dt;
  if (G.messageTimer > 0) G.messageTimer -= dt;
  if (G.shake > 0) G.shake -= dt;
  for (const r of G.ripples) { r.r += dt * 42; r.a -= dt * 0.55; }
  G.ripples = G.ripples.filter((r) => r.a > 0 && r.r < r.maxR + 30);
  for (const s of G.splashes) {
    s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 620 * dt; s.life -= dt;
  }
  G.splashes = G.splashes.filter((s) => s.life > 0);
  if (G.phase === 'title' || G.phase === 'pause' || G.phase === 'log' ||
      G.phase === 'dayEnd') { updateFish(G, dt * 0.6); return; }

  G.dayTime += dt;
  G.weatherTimer -= dt;
  if (G.weatherTimer <= 0) {
    G.weatherTimer = 40 + G.rng() * 35;
    G.weatherIndex = Math.floor(G.rng() * WEATHERS.length);
    say(G, `Weather turns: ${weather(G).name}.`, 2.4);
  }
  if (G.dayTime >= DAY_SECONDS) {
    const worth = dayWorth(G);
    G.dayResult = { worth, quota: G.quota, met: worth >= G.quota,
      catches: G.catches.length, best: bestCatch(G) };
    G.phase = 'dayEnd'; G.bobber = null; G.hooked = null;
    sfx.dayEnd();
    return;
  }

  if (G.keys['KeyW'] || G.keys['ArrowUp']) G.lureDepth = clamp(G.lureDepth - dt * 0.45, 0.04, 1);
  if (G.keys['KeyS'] || G.keys['ArrowDown']) G.lureDepth = clamp(G.lureDepth + dt * 0.45, 0.04, 1);

  if (G.phase === 'charge') {
    G.power += G.powerDir * dt * 88;
    if (G.power >= 100) { G.power = 100; G.powerDir = -1; }
    if (G.power <= 0) { G.power = 0; G.powerDir = 1; }
  } else if (G.phase === 'cast') {
    const b = G.bobber;
    b.t += dt / b.flight;
    const t = clamp(b.t, 0, 1);
    b.x = lerp(b.fromX, b.toX, t);
    b.y = lerp(b.fromY, b.toY, t) - Math.sin(t * Math.PI) * 150;
    if (b.t >= 1) landBobber(G);
  } else if (G.phase === 'wait') {
    updateWait(G, dt);
  } else if (G.phase === 'bite') {
    G.biteTimer -= dt;
    if (G.biteTimer <= 0) {
      if (G.hookedFish) { G.hookedFish.state = 'swim'; G.hookedFish.nibbles = 0; }
      loseFish(G, 'Too slow — it spat the hook and melted into the deep.');
    }
  } else if (G.phase === 'reel') {
    updateReel(G, dt);
  }
  updateFish(G, dt);
}

export function bestCatch(G) {
  return G.catches.reduce((best, c) => (!best || c.coins > best.coins ? c : best), null);
}

export function toggleLog(G) {
  if (G.phase === 'log') { G.phase = G.prevPhase; return; }
  if (['title', 'dayEnd'].includes(G.phase)) return;
  G.prevPhase = G.phase; G.phase = 'log';
}
