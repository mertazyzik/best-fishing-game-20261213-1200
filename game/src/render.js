// TIDELEDGER rendering: a dusk lake on the left, the ledger on the
// right. Everything is drawn with canvas paths — sky, hills, dock,
// angler, visible fish under the water, line, bobber, logbook, shop.
// No images, no fonts, no network: the picture is the code.

import {
  W, H, LAKE_W, PANEL_X, SURFACE_Y, DOCK_Y, ROD_TIP, ANGLER,
  SPOTS, BAITS, RODS, DAY_SECONDS,
} from './config.js';
import { RARITY_COLOUR } from './species.js';
import {
  spot, bait, rod, weather, unsoldValue, dayWorth, clockText, depthY, bestCatch,
} from './game.js';
import { clamp, lerp } from './random.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", sans-serif';

export function spotTabs() {
  return SPOTS.map((s, i) => ({ id: `spot-${i}`, index: i, x: 322 + i * 196, y: 14, w: 186, h: 36, label: s.name }));
}

export function panelButtons(G) {
  const x = PANEL_X + 18, w = 324;
  const buttons = [{ id: 'sell', x, y: 392, w, h: 36,
    label: `Sell the creel  (+${unsoldValue(G)} coins)` }];
  BAITS.forEach((b, i) => buttons.push({ id: `bait-${i}`, index: i, x, y: 434 + i * 38, w, h: 34,
    label: `${b.name}${G.ownedBaits[i] ? (G.baitIndex === i ? '  ● on hook' : '  · owned') : `  · ${b.price}c`}` }));
  RODS.forEach((r, i) => buttons.push({ id: `rod-${i}`, index: i, x, y: 554 + i * 38, w, h: 34,
    label: `${r.name}${G.ownedRods[i] ? (G.rodIndex === i ? '  ● in hand' : '  · owned') : `  · ${r.price}c`}` }));
  return buttons;
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, colour, align = 'left', font = SANS, weight = '') {
  ctx.font = `${weight} ${size}px ${font}`.trim();
  ctx.fillStyle = colour;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

export function drawFish(ctx, fish, x, y, scale, dir, t, alpha = 1) {
  const s = fish.species || fish;
  const len = 64 * scale, hgt = 26 * scale;
  const wag = Math.sin(t * 7 + (fish.phase || 0)) * 0.16;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  // Tail
  ctx.fillStyle = s.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.42, 0);
  ctx.quadraticCurveTo(-len * 0.72, -hgt * (0.75 + wag), -len * 0.78, -hgt * 0.95);
  ctx.quadraticCurveTo(-len * 0.62, 0, -len * 0.78, hgt * 0.95);
  ctx.quadraticCurveTo(-len * 0.72, hgt * (0.75 - wag), -len * 0.42, 0);
  ctx.fill();
  // Body
  const grad = ctx.createLinearGradient(0, -hgt, 0, hgt);
  grad.addColorStop(0, s.body); grad.addColorStop(0.62, s.body);
  grad.addColorStop(1, s.belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-len * 0.48, 0);
  ctx.quadraticCurveTo(-len * 0.1, -hgt * 1.05, len * 0.34, -hgt * 0.52);
  ctx.quadraticCurveTo(len * 0.56, -hgt * 0.1, len * 0.56, 0);
  ctx.quadraticCurveTo(len * 0.56, hgt * 0.22, len * 0.3, hgt * 0.58);
  ctx.quadraticCurveTo(-len * 0.12, hgt * 1.0, -len * 0.48, 0);
  ctx.fill();
  ctx.save(); ctx.clip();
  ctx.fillStyle = s.fin; ctx.globalAlpha = alpha * 0.75;
  if (s.pattern === 'bars') {
    for (let i = 0; i < 4; i++) ctx.fillRect(-len * 0.3 + i * len * 0.18, -hgt, len * 0.07, hgt * 2);
  } else if (s.pattern === 'stripe') {
    ctx.fillRect(-len * 0.5, -hgt * 0.16, len, hgt * 0.32);
  } else if (s.pattern === 'patches') {
    for (const [px, py, pr] of [[-0.22, -0.3, 0.3], [0.12, 0.25, 0.36], [0.3, -0.35, 0.22]]) {
      ctx.beginPath(); ctx.ellipse(len * px, hgt * py, len * pr * 0.5, hgt * pr, 0.4, 0, 7); ctx.fill();
    }
  } else if (s.pattern === 'spots' || s.pattern === 'stars') {
    ctx.fillStyle = s.pattern === 'stars' ? '#ffe9a8' : s.fin;
    for (let i = 0; i < 14; i++) {
      const px = -len * 0.4 + (i * 37 % 80) / 100 * len;
      const py = -hgt * 0.6 + (i * 53 % 100) / 100 * hgt * 1.1;
      ctx.beginPath(); ctx.arc(px, py, 2.2 * scale + (i % 3), 0, 7); ctx.fill();
    }
  } else if (s.pattern === 'chevrons' || s.pattern === 'scales') {
    ctx.strokeStyle = s.fin; ctx.lineWidth = 2.4 * scale;
    for (let i = 0; i < 5; i++) {
      ctx.beginPath();
      ctx.arc(-len * 0.32 + i * len * 0.17, 0, hgt * 0.62, -1.1, 1.1);
      ctx.stroke();
    }
  }
  ctx.restore();
  // Dorsal + pectoral fins
  ctx.fillStyle = s.fin; ctx.globalAlpha = alpha * 0.9;
  ctx.beginPath();
  ctx.moveTo(-len * 0.16, -hgt * 0.72);
  ctx.quadraticCurveTo(len * 0.02, -hgt * 1.35, len * 0.2, -hgt * 0.6);
  ctx.quadraticCurveTo(0, -hgt * 0.45, -len * 0.16, -hgt * 0.72);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(len * 0.08, hgt * 0.42, len * 0.14, hgt * 0.3, 0.7 + wag, 0, 7);
  ctx.fill();
  // Gill + eye + mouth
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = 'rgba(20,30,35,.45)'; ctx.lineWidth = 2 * scale;
  ctx.beginPath(); ctx.arc(len * 0.3, 0, hgt * 0.52, -1.15, 1.15); ctx.stroke();
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(len * 0.42, -hgt * 0.18, 4.6 * scale, 0, 7); ctx.fill();
  ctx.fillStyle = '#14202a';
  ctx.beginPath(); ctx.arc(len * 0.44, -hgt * 0.18, 2.5 * scale, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(20,30,35,.6)';
  ctx.beginPath(); ctx.arc(len * 0.52, hgt * 0.12, 4 * scale, 0.4, 2.2); ctx.stroke();
  ctx.restore();
}

function drawSky(ctx, G) {
  const s = spot(G);
  const dayT = clamp(G.dayTime / DAY_SECONDS, 0, 1);
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, s.sky[0]); grad.addColorStop(0.65, s.sky[1]);
  grad.addColorStop(1, s.sky[2]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, LAKE_W, SURFACE_Y);
  // Stars fade in as the day dies
  ctx.fillStyle = `rgba(255,250,230,${0.15 + dayT * 0.75})`;
  for (let i = 0; i < 46; i++) {
    const x = (i * 173) % LAKE_W, y = (i * 89) % 170 + 8;
    ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.4, i % 5 === 0 ? 2.4 : 1.4);
  }
  // Sun / moon with halo, sinking through the day
  const sunX = 700, sunY = s.sunY + dayT * 78;
  const halo = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  halo.addColorStop(0, 'rgba(255,220,160,.75)');
  halo.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = halo; ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = s.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, 7); ctx.fill();
  if (s.id === 'moon') {
    ctx.fillStyle = s.sky[0];
    ctx.beginPath(); ctx.arc(sunX + 15, sunY - 8, 29, 0, 7); ctx.fill();
  }
  // Hills + pine silhouettes
  ctx.fillStyle = s.hill;
  ctx.beginPath(); ctx.moveTo(0, SURFACE_Y);
  for (let x = 0; x <= LAKE_W; x += 46) {
    ctx.lineTo(x, 238 - Math.sin(x * 0.011 + G.spotIndex * 2) * 34 - Math.sin(x * 0.004) * 22);
  }
  ctx.lineTo(LAKE_W, SURFACE_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(10,26,32,.85)';
  for (let i = 0; i < 26; i++) {
    const x = 18 + i * 36 + (i * 29) % 17;
    const base = 272 - Math.sin(x * 0.011 + G.spotIndex * 2) * 30;
    const hgt = 34 + (i * 41) % 40;
    ctx.beginPath();
    ctx.moveTo(x, base - hgt); ctx.lineTo(x - 9, base); ctx.lineTo(x + 9, base);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x - 1.6, base - 4, 3.2, 7);
  }
  // Birds drifting home
  ctx.strokeStyle = 'rgba(20,32,44,.8)'; ctx.lineWidth = 2;
  for (let i = 0; i < 5; i++) {
    const bx = ((G.time * 13 + i * 190) % 1080) - 80;
    const by = 66 + i * 17 + Math.sin(G.time * 2 + i) * 5;
    const flap = Math.sin(G.time * 7 + i * 2) * 5;
    ctx.beginPath();
    ctx.moveTo(bx - 11, by - flap); ctx.quadraticCurveTo(bx, by + 3, bx, by);
    ctx.quadraticCurveTo(bx, by + 3, bx + 11, by - flap); ctx.stroke();
  }
}

function drawWater(ctx, G) {
  const s = spot(G);
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, s.water[0]); grad.addColorStop(1, s.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, LAKE_W, H - SURFACE_Y);
  // Light rays
  ctx.save();
  ctx.beginPath(); ctx.rect(0, SURFACE_Y, LAKE_W, H - SURFACE_Y); ctx.clip();
  ctx.fillStyle = 'rgba(255,230,180,.07)';
  for (let i = 0; i < 6; i++) {
    const x = 360 + i * 105 + Math.sin(G.time * 0.4 + i) * 14;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y); ctx.lineTo(x + 42, SURFACE_Y);
    ctx.lineTo(x + 118, H); ctx.lineTo(x + 34, H); ctx.closePath(); ctx.fill();
  }
  // Lake bed, rocks, weed
  ctx.fillStyle = 'rgba(8,30,38,.55)';
  ctx.beginPath(); ctx.moveTo(0, H);
  for (let x = 0; x <= LAKE_W; x += 40) ctx.lineTo(x, 688 - Math.sin(x * 0.02) * 12);
  ctx.lineTo(LAKE_W, H); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 15; i++) {
    const x = 330 + (i * 83) % 570, base = 700 - (i * 31) % 26;
    ctx.strokeStyle = i % 3 ? 'rgba(64,160,120,.75)' : 'rgba(110,190,140,.8)';
    ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let blade = -1; blade <= 1; blade++) {
      ctx.beginPath(); ctx.moveTo(x + blade * 7, base);
      ctx.quadraticCurveTo(x + blade * 12 + Math.sin(G.time + i) * 7, base - 44,
        x + blade * 16 + Math.sin(G.time * 1.3 + i * 2) * 11, base - 78 - (i % 4) * 13);
      ctx.stroke();
    }
  }
  ctx.fillStyle = 'rgba(90,110,115,.8)';
  for (let i = 0; i < 8; i++) {
    const x = 350 + (i * 127) % 540;
    ctx.beginPath(); ctx.ellipse(x, 702, 30 + (i % 3) * 13, 13, 0, Math.PI, 7); ctx.fill();
  }
  // The fish themselves
  for (const f of G.fish) {
    const interested = f.interest > 0.4 && G.phase === 'wait';
    drawFish(ctx, f, f.x, f.y, f.scale, f.dir, G.time, f.depth > 0.85 ? 0.82 : 0.96);
    if (interested) text(ctx, '?', f.x, f.y - 34 * f.scale, 20, '#ffe9a8', 'center', SERIF, 'bold');
  }
  ctx.restore();
  // Surface sheen + waves + sun glitter path
  ctx.fillStyle = 'rgba(255,240,210,.16)';
  ctx.fillRect(0, SURFACE_Y, LAKE_W, 3);
  ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineWidth = 2;
  for (let i = 0; i < 22; i++) {
    const x = 300 + (i * 97 + G.time * 22) % 620;
    const y = SURFACE_Y + 7 + (i * 37) % 34;
    const len = 16 + (i * 13) % 30;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,215,150,.5)';
  for (let i = 0; i < 26; i++) {
    const y = SURFACE_Y + 6 + i * 6;
    const wob = Math.sin(G.time * 3 + i * 1.7) * (8 + i * 0.7);
    ctx.fillRect(688 + wob - i * 0.4, y, 26 + (i % 4) * 9, 2.4);
  }
  for (const r of G.ripples) {
    ctx.strokeStyle = `rgba(255,255,255,${clamp(r.a, 0, 1)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.26, 0, 0, 7); ctx.stroke();
  }
  // Rain
  if (weather(G).id === 'rain' && G.phase !== 'title') {
    ctx.strokeStyle = 'rgba(200,225,245,.5)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    for (let i = 0; i < 70; i++) {
      const x = (i * 137 + G.time * 260) % LAKE_W;
      const y = (i * 211 + G.time * 540) % SURFACE_Y;
      ctx.moveTo(x, y); ctx.lineTo(x - 5, y + 17);
    }
    ctx.stroke();
  }
  if (weather(G).id === 'mist') {
    ctx.fillStyle = 'rgba(220,232,238,.13)';
    for (let i = 0; i < 4; i++) {
      const y = 250 + i * 26;
      ctx.beginPath();
      ctx.ellipse(460 + Math.sin(G.time * 0.25 + i * 2) * 70, y, 430, 17, 0, 0, 7);
      ctx.fill();
    }
  }
}

function drawDockAndAngler(ctx, G) {
  // Dock planks + posts + lantern + creel bucket
  ctx.fillStyle = '#5d4028';
  ctx.fillRect(0, DOCK_Y, 330, 15);
  ctx.fillStyle = '#755233';
  for (let x = 4; x < 330; x += 42) ctx.fillRect(x, DOCK_Y + 2, 37, 11);
  ctx.fillStyle = '#4a3120';
  for (const x of [36, 150, 292]) ctx.fillRect(x, DOCK_Y + 12, 13, 96);
  ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 2;
  ctx.strokeRect(0, DOCK_Y, 330, 15);
  // Lantern post
  ctx.fillStyle = '#3d2a1a'; ctx.fillRect(64, 212, 7, DOCK_Y - 212);
  ctx.fillRect(48, 206, 40, 7);
  const glow = ctx.createRadialGradient(68, 232, 2, 68, 232, 74);
  glow.addColorStop(0, 'rgba(255,196,96,.85)'); glow.addColorStop(1, 'rgba(255,196,96,0)');
  ctx.fillStyle = glow; ctx.fillRect(-8, 156, 152, 152);
  ctx.fillStyle = '#2c2016'; rr(ctx, 56, 216, 24, 32, 4); ctx.fill();
  ctx.fillStyle = '#ffcf7d'; rr(ctx, 60, 221, 16, 21, 3); ctx.fill();
  ctx.fillStyle = '#fff3cf';
  ctx.beginPath(); ctx.ellipse(68, 232, 4.4, 7.5, 0, 0, 7); ctx.fill();
  // Bucket with today's unsold fish tails
  ctx.fillStyle = '#7a8894';
  ctx.beginPath(); ctx.moveTo(112, DOCK_Y - 30); ctx.lineTo(152, DOCK_Y - 30);
  ctx.lineTo(146, DOCK_Y); ctx.lineTo(118, DOCK_Y); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d6a74'; ctx.fillRect(110, DOCK_Y - 34, 44, 7);
  const unsold = G.catches.filter((c) => !c.sold).slice(-3);
  unsold.forEach((c, i) => drawFish(ctx, c.species, 124 + i * 9, DOCK_Y - 36,
    0.32, i % 2 ? -1 : 1, G.time + i));
  // Angler: boots, coat, scarf, hat, arm to the rod
  const ax = ANGLER.x, ay = DOCK_Y;
  const lean = G.phase === 'reel' ? G.rodBend * 9 : G.phase === 'charge' ? -G.power * 0.05 : 0;
  ctx.strokeStyle = '#2e2a33'; ctx.lineWidth = 11; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(ax - 4, ay - 52); ctx.lineTo(ax - 13, ay - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(ax + 6, ay - 52); ctx.lineTo(ax + 17, ay - 4); ctx.stroke();
  ctx.fillStyle = '#1f1c24';
  ctx.fillRect(ax - 24, ay - 9, 21, 8); ctx.fillRect(ax + 8, ay - 9, 21, 8);
  const coat = ctx.createLinearGradient(ax, ay - 118, ax, ay - 46);
  coat.addColorStop(0, '#2f6f6a'); coat.addColorStop(1, '#1e4c4c');
  ctx.fillStyle = coat;
  ctx.beginPath();
  ctx.moveTo(ax - 19 + lean * 0.4, ay - 48);
  ctx.quadraticCurveTo(ax - 22 + lean, ay - 104, ax - 4 + lean, ay - 116);
  ctx.quadraticCurveTo(ax + 19 + lean, ay - 112, ax + 20 + lean * 0.4, ay - 48);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b04b';                       // scarf
  ctx.beginPath(); ctx.ellipse(ax + 3 + lean, ay - 112, 15, 7, 0.15, 0, 7); ctx.fill();
  ctx.fillRect(ax - 8 + lean, ay - 112, 9, 26);
  ctx.fillStyle = '#e8b58c';                       // head
  ctx.beginPath(); ctx.arc(ax + 5 + lean, ay - 128, 14, 0, 7); ctx.fill();
  ctx.fillStyle = '#274b57';                       // sou'wester hat
  ctx.beginPath(); ctx.ellipse(ax + 5 + lean, ay - 138, 24, 6.5, -0.06, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(ax + 5 + lean, ay - 140, 14, Math.PI, 7); ctx.fill();
  ctx.fillStyle = '#14202a';
  ctx.beginPath(); ctx.arc(ax + 13 + lean, ay - 129, 2.1, 0, 7); ctx.fill();
  // Rod, bent by tension
  const bend = G.phase === 'reel' ? G.rodBend * 46
    : G.phase === 'charge' ? -G.power * 0.34 : Math.sin(G.time * 1.6) * 3;
  const tip = { x: ROD_TIP.x + bend * 0.55, y: ROD_TIP.y + Math.abs(bend) * 0.5 };
  const hand = { x: ax + 24 + lean, y: ay - 88 };
  ctx.strokeStyle = '#e8b58c'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(ax + 10 + lean, ay - 100);
  ctx.quadraticCurveTo(ax + 26 + lean, ay - 96, hand.x, hand.y); ctx.stroke();
  ctx.strokeStyle = '#6b4a2c'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(hand.x - 16, hand.y + 13);
  ctx.quadraticCurveTo(hand.x + 34, hand.y - 34, tip.x, tip.y); ctx.stroke();
  ctx.strokeStyle = '#a87c4f'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(hand.x + 8, hand.y - 8);
  ctx.quadraticCurveTo(hand.x + 52, hand.y - 46, tip.x, tip.y); ctx.stroke();
  ctx.fillStyle = '#c9a227';
  ctx.beginPath(); ctx.arc(hand.x + 2, hand.y + 9, 7, 0, 7); ctx.fill();
  return tip;
}

function drawLineAndBobber(ctx, G, tip) {
  const b = G.bobber;
  if (!b) {
    // Idle line dangles from the tip with the hook baited and ready
    const sway = Math.sin(G.time * 1.8) * 7;
    ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 1.6;
    ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo(tip.x + 16 + sway, tip.y + 52, tip.x + 26 + sway, tip.y + 96);
    ctx.stroke();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(tip.x + 26 + sway, tip.y + 99, 4.4, 0, 7); ctx.fill();
    return;
  }
  const lure = { x: b.x, y: b.landed ? depthY(G.lureDepth) : b.y };
  ctx.strokeStyle = G.phase === 'reel' ? 'rgba(255,240,200,.95)' : 'rgba(255,255,255,.8)';
  ctx.lineWidth = G.phase === 'reel' ? 2.2 : 1.6;
  ctx.beginPath(); ctx.moveTo(tip.x, tip.y);
  if (G.phase === 'reel' && G.hooked) {
    const f = G.hooked.fish;
    const midX = (tip.x + f.x) / 2, midY = Math.min(tip.y, f.y) - 26 - G.rodBend * 22;
    ctx.quadraticCurveTo(midX, midY, f.x + 26 * f.scale, f.y - 4);
  } else if (b.landed) {
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) + 34, b.x, b.y);
    ctx.lineTo(lure.x, lure.y);
  } else {
    ctx.quadraticCurveTo((tip.x + b.x) / 2, Math.min(tip.y, b.y) - 30, b.x, b.y);
  }
  ctx.stroke();
  if (b.landed && G.phase !== 'reel') {
    // Bobber (red/white) + glowing lure at depth
    const bobY = b.y + Math.sin(G.time * 3.2) * 2.4 + (G.phase === 'bite' ? 7 : 0);
    ctx.fillStyle = '#f4f1e8';
    ctx.beginPath(); ctx.arc(b.x, bobY, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(b.x, bobY, 8, Math.PI, 7); ctx.fill();
    ctx.fillRect(b.x - 1.4, bobY - 17, 2.8, 10);
    const lureGlow = ctx.createRadialGradient(lure.x, lure.y, 1, lure.x, lure.y, 26);
    lureGlow.addColorStop(0, 'rgba(255,220,140,.95)');
    lureGlow.addColorStop(1, 'rgba(255,220,140,0)');
    ctx.fillStyle = lureGlow;
    ctx.fillRect(lure.x - 27, lure.y - 27, 54, 54);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.ellipse(lure.x, lure.y, 6.5, 4, 0.5, 0, 7); ctx.fill();
    if (G.phase === 'bite') {
      text(ctx, '!', b.x, bobY - 44 - Math.abs(Math.sin(G.time * 10)) * 7, 52,
        '#ffd94d', 'center', SERIF, 'bold');
    }
  } else if (!b.landed) {
    ctx.fillStyle = '#e4572e';
    ctx.beginPath(); ctx.arc(b.x, b.y, 6, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(b.x, b.y, 6, Math.PI * 0.9, Math.PI * 1.9); ctx.fill();
  }
  for (const s of G.splashes) {
    ctx.fillStyle = `rgba(235,248,255,${clamp(s.life * 1.5, 0, 1)})`;
    ctx.beginPath(); ctx.arc(s.x, s.y, 2.6, 0, 7); ctx.fill();
  }
}

function drawHud(ctx, G) {
  // Spot tabs
  for (const tab of spotTabs()) {
    const active = tab.index === G.spotIndex;
    ctx.fillStyle = active ? 'rgba(255,217,160,.94)' : 'rgba(16,36,48,.72)';
    rr(ctx, tab.x, tab.y, tab.w, tab.h, 9); ctx.fill();
    text(ctx, `${tab.index + 1} · ${tab.label}`, tab.x + tab.w / 2, tab.y + 18,
      16, active ? '#3a2a16' : '#dcebf0', 'center', SERIF, 'bold');
  }
  text(ctx, spot(G).blurb, 460, 66, 14.5, 'rgba(255,244,220,.92)', 'center', SERIF, 'italic');
  // Aim marker + power
  if (G.phase === 'aim' || G.phase === 'charge') {
    const targetX = G.phase === 'charge'
      ? clamp(360 + (G.power / 100) * 520, 360, 895) : G.aimX;
    ctx.strokeStyle = 'rgba(255,217,77,.9)'; ctx.lineWidth = 2;
    ctx.setLineDash([6, 6]);
    ctx.beginPath(); ctx.ellipse(targetX, SURFACE_Y + 5, 30, 8, 0, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    text(ctx, 'cast here', targetX, SURFACE_Y - 18, 13, '#ffe9a8', 'center', SANS, 'bold');
  }
  if (G.phase === 'charge') {
    const x = 330, y = 656, w = 520;
    ctx.fillStyle = 'rgba(10,24,34,.78)'; rr(ctx, x - 12, y - 30, w + 24, 62, 12); ctx.fill();
    text(ctx, 'CAST POWER — release to throw', x + w / 2, y - 13, 15, '#ffe9a8', 'center', SANS, 'bold');
    ctx.fillStyle = 'rgba(255,255,255,.18)'; rr(ctx, x, y, w, 17, 8); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fd08c'); grad.addColorStop(0.7, '#ffd94d'); grad.addColorStop(1, '#e4572e');
    ctx.fillStyle = grad; rr(ctx, x, y, w * G.power / 100, 17, 8); ctx.fill();
  }
  if (G.phase === 'reel' && G.hooked) {
    const h = G.hooked, x = 330, y = 636, w = 520;
    const cap = rod(G).tensionCap;
    ctx.fillStyle = 'rgba(10,24,34,.82)'; rr(ctx, x - 12, y - 34, w + 24, 80, 12); ctx.fill();
    text(ctx, h.surging > 0 ? '⚠ IT SURGES — LET GO!' : 'LINE TENSION — hold to reel, ease off in the red',
      x + w / 2, y - 17, 15.5, h.surging > 0 ? '#ff9d7a' : '#ffe9a8', 'center', SANS, 'bold');
    ctx.fillStyle = 'rgba(255,255,255,.16)'; rr(ctx, x, y, w, 16, 8); ctx.fill();
    ctx.fillStyle = 'rgba(228,87,46,.55)'; rr(ctx, x + w * 0.78, y, w * 0.22, 16, 8); ctx.fill();
    const frac = clamp(h.tension / cap, 0, 1);
    ctx.fillStyle = frac > 0.78 ? '#e4572e' : frac > 0.5 ? '#ffd94d' : '#7fd08c';
    rr(ctx, x, y, w * frac, 16, 8); ctx.fill();
    text(ctx, `${h.fish.species.name} · ${Math.max(0, h.dist).toFixed(0)} m out · stamina ${Math.max(0, Math.round(h.stamina))}`,
      x + w / 2, y + 31, 14, '#dcebf0', 'center');
  }
  // Depth gauge
  if (['wait', 'bite', 'aim', 'charge'].includes(G.phase)) {
    const x = 886, y0 = depthY(0), y1 = depthY(1);
    ctx.fillStyle = 'rgba(10,24,34,.55)'; rr(ctx, x - 9, y0 - 26, 30, y1 - y0 + 52, 9); ctx.fill();
    text(ctx, 'DEPTH', x + 6, y0 - 13, 10.5, '#bcd6de', 'center', SANS, 'bold');
    ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x + 6, y0); ctx.lineTo(x + 6, y1); ctx.stroke();
    const ly = depthY(G.lureDepth);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath(); ctx.arc(x + 6, ly, 7, 0, 7); ctx.fill();
    text(ctx, `${(G.lureDepth * 9).toFixed(1)}m`, x + 6, y1 + 16, 11.5, '#ffe9a8', 'center', SANS, 'bold');
  }
  // Prompt banner
  const prompts = {
    aim: 'Hold SPACE / mouse to charge a cast · A/D spot · W/S depth · L logbook',
    wait: 'Waiting… watch a fish take interest. W/S depth · click water to recast',
    bite: 'BITE! Strike with SPACE or a click — now!',
    catch: 'SPACE / click to cast again · L opens the logbook & shop',
  };
  if (prompts[G.phase]) {
    ctx.fillStyle = 'rgba(10,24,34,.72)';
    rr(ctx, 150, 676, 620, 34, 10); ctx.fill();
    text(ctx, prompts[G.phase], 460, 693, 15, '#f2ead8', 'center');
  }
  if (G.messageTimer > 0 && G.message) {
    ctx.fillStyle = 'rgba(58,42,22,.88)';
    const w = Math.min(760, 40 + G.message.length * 8.4);
    rr(ctx, 460 - w / 2, 88, w, 36, 10); ctx.fill();
    text(ctx, G.message, 460, 106, 16, '#ffe9c4', 'center', SERIF, 'bold');
  }
}

function drawPanel(ctx, G) {
  const grad = ctx.createLinearGradient(PANEL_X, 0, W, 0);
  grad.addColorStop(0, '#2b2118'); grad.addColorStop(1, '#1d1610');
  ctx.fillStyle = grad; ctx.fillRect(PANEL_X, 0, W - PANEL_X, H);
  ctx.fillStyle = '#c9a227'; ctx.fillRect(PANEL_X, 0, 3, H);
  const cx = PANEL_X + 180;
  text(ctx, '✦ THE LEDGER ✦', cx, 26, 21, '#ffd98a', 'center', SERIF, 'bold');
  text(ctx, `Day ${G.day} · ${clockText(G)} · ${weather(G).icon} ${weather(G).name}`,
    cx, 54, 16, '#e8dcc4', 'center', SERIF);
  // Day progress
  ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, PANEL_X + 18, 68, 324, 8, 4); ctx.fill();
  ctx.fillStyle = '#e8b04b';
  rr(ctx, PANEL_X + 18, 68, 324 * clamp(G.dayTime / DAY_SECONDS, 0, 1), 8, 4); ctx.fill();
  // Big counted numbers
  const stats = [
    ['CATCHES TODAY', String(G.catches.length)],
    ['COINS', String(G.coins)],
    ['DAY WORTH', `${dayWorth(G)}c`],
  ];
  stats.forEach(([label, value], i) => {
    const x = PANEL_X + 18 + i * 110;
    ctx.fillStyle = 'rgba(255,240,210,.07)'; rr(ctx, x, 84, 104, 62, 10); ctx.fill();
    text(ctx, label, x + 52, 99, 10.5, '#b8a888', 'center', SANS, 'bold');
    text(ctx, value, x + 52, 126, 27, '#ffe9c4', 'center', SERIF, 'bold');
  });
  // Quota
  const worth = dayWorth(G);
  text(ctx, `Quota ${G.quota}c ${worth >= G.quota ? '· MET ✓' : `· ${G.quota - worth}c to go`}`,
    PANEL_X + 18, 162, 15, worth >= G.quota ? '#7fd08c' : '#e8dcc4', 'left', SERIF, 'bold');
  ctx.fillStyle = 'rgba(255,255,255,.14)'; rr(ctx, PANEL_X + 18, 174, 324, 11, 5); ctx.fill();
  ctx.fillStyle = worth >= G.quota ? '#7fd08c' : '#e8b04b';
  rr(ctx, PANEL_X + 18, 174, 324 * clamp(worth / G.quota, 0, 1), 11, 5); ctx.fill();
  // Logbook
  text(ctx, 'LOGBOOK — today’s catch', PANEL_X + 18, 204, 15.5, '#ffd98a', 'left', SERIF, 'bold');
  text(ctx, `${G.catches.length} counted`, PANEL_X + 342, 204, 13, '#b8a888', 'right');
  const rows = G.catches.slice(-6);
  if (!rows.length) {
    text(ctx, 'No fish yet. The page is patient.', cx, 248, 15, '#9a8a70', 'center', SERIF, 'italic');
    text(ctx, 'Every catch is counted here,', cx, 272, 13.5, '#7d6f58', 'center');
    text(ctx, 'with its weight and its worth.', cx, 292, 13.5, '#7d6f58', 'center');
  }
  rows.forEach((c, i) => {
    const y = 226 + i * 26;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,240,210,.05)'; rr(ctx, PANEL_X + 14, y - 12, 332, 24, 6); ctx.fill(); }
    drawFish(ctx, c.species, PANEL_X + 40, y, 0.34, 1, G.time + i);
    text(ctx, c.species.name, PANEL_X + 66, y, 14.5,
      RARITY_COLOUR[c.species.rarity], 'left', SERIF, 'bold');
    text(ctx, `${c.kg.toFixed(2)}kg`, PANEL_X + 238, y, 13.5, '#cbbd9e', 'right');
    text(ctx, c.sold ? `${c.coins}c ✓` : `${c.coins}c`, PANEL_X + 338, y, 14.5,
      c.sold ? '#7fd08c' : '#ffe9c4', 'right', SANS, 'bold');
  });
  // Shop
  text(ctx, 'SHOP — bait & rods (click)', PANEL_X + 18, 376, 15.5, '#ffd98a', 'left', SERIF, 'bold');
  for (const b of panelButtons(G)) {
    const isSell = b.id === 'sell';
    const active = (b.id.startsWith('bait') && G.baitIndex === b.index) ||
      (b.id.startsWith('rod') && G.rodIndex === b.index);
    const afford = isSell ? unsoldValue(G) > 0
      : (b.id.startsWith('bait') ? G.ownedBaits[b.index] || G.coins >= BAITS[b.index].price
        : G.ownedRods[b.index] || G.coins >= RODS[b.index].price);
    ctx.fillStyle = isSell ? (afford ? '#8a6420' : 'rgba(255,240,210,.08)')
      : active ? 'rgba(232,176,75,.3)' : 'rgba(255,240,210,.08)';
    rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.fill();
    ctx.strokeStyle = active ? '#e8b04b' : 'rgba(255,240,210,.16)';
    ctx.lineWidth = 1.4; rr(ctx, b.x, b.y, b.w, b.h, 9); ctx.stroke();
    text(ctx, b.label, b.x + 14, b.y + b.h / 2, 15,
      afford || active ? '#f2ead8' : '#8a7c64', 'left', isSell ? SERIF : SANS, isSell ? 'bold' : '');
  }
  text(ctx, `Bait: ${bait(G).name} · Rod: ${rod(G).name}`, cx, 682, 13.5, '#b8a888', 'center');
  text(ctx, 'L logbook · P pause · M mute', cx, 703, 12.5, '#7d6f58', 'center');
}

function overlayCard(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(24,20,14,.92)'; rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = '#c9a227'; ctx.lineWidth = 2.4; rr(ctx, x, y, w, h, 18); ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,39,.4)'; ctx.lineWidth = 1.2;
  rr(ctx, x + 8, y + 8, w - 16, h - 16, 13); ctx.stroke();
}

function drawTitle(ctx, G) {
  ctx.fillStyle = 'rgba(8,18,28,.45)'; ctx.fillRect(0, 0, LAKE_W, H);
  overlayCard(ctx, 130, 92, 660, 500);
  text(ctx, 'TIDELEDGER', 460, 152, 64, '#ffd98a', 'center', SERIF, 'bold');
  text(ctx, 'a fishing day, kept in a ledger', 460, 196, 20, '#e8dcc4', 'center', SERIF, 'italic');
  drawFish(ctx, { species: { body: '#f2ede2', belly: '#fffaf0', fin: '#e4572e', pattern: 'patches' }, phase: 0 },
    460, 248, 1.5, 1, G.time);
  const lines = [
    'Cast into water you can read: the fish below are real,',
    'each with a depth, a temper and a price.',
    '',
    'HOLD SPACE / mouse — charge the cast, release to throw',
    'W / S — set the lure depth      A / D — change spot',
    'Strike on the BITE, then reel: hold to gain line,',
    'let go when it surges or the tension snaps you off.',
    'Sell the creel, buy bait and rods, meet the day’s quota.',
  ];
  lines.forEach((line, i) =>
    text(ctx, line, 460, 306 + i * 27, 17, '#f2ead8', 'center', i < 2 ? SERIF : SANS));
  const pulse = 0.72 + Math.sin(G.time * 4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, '— PRESS ENTER OR CLICK TO FISH —', 460, 552, 21, '#ffd94d', 'center', SERIF, 'bold');
  ctx.globalAlpha = 1;
}

function drawCatchCard(ctx, G) {
  const c = G.lastCatch;
  if (!c) return;
  overlayCard(ctx, 210, 150, 500, 330);
  text(ctx, `CATCH #${G.catches.length} — COUNTED IN THE LEDGER`, 460, 188, 16,
    '#b8a888', 'center', SANS, 'bold');
  drawFish(ctx, c.species, 460, 272, 2.1, 1, G.time);
  text(ctx, c.species.name, 460, 348, 36, RARITY_COLOUR[c.species.rarity], 'center', SERIF, 'bold');
  text(ctx, `${c.species.rarity.toUpperCase()} · ${c.kg.toFixed(2)} kg · ${c.coins} coins`,
    460, 388, 19, '#f2ead8', 'center');
  text(ctx, `Caught at ${c.spot}, ${c.when}. Day worth now ${dayWorth(G)}c of ${G.quota}c quota.`,
    460, 420, 15, '#cbbd9e', 'center', SERIF, 'italic');
  text(ctx, 'SPACE / click — cast again', 460, 452, 15, '#ffd94d', 'center', SANS, 'bold');
}

function drawLogOverlay(ctx, G) {
  ctx.fillStyle = 'rgba(8,16,24,.55)'; ctx.fillRect(0, 0, LAKE_W, H);
  overlayCard(ctx, 70, 56, 780, 608);
  text(ctx, `LOGBOOK & SHOP — DAY ${G.day}`, 460, 94, 28, '#ffd98a', 'center', SERIF, 'bold');
  text(ctx, `The day so far: ${G.catches.length} catches counted · sold ${G.soldToday}c · ` +
    `in the creel ${unsoldValue(G)}c · worth ${dayWorth(G)}c of ${G.quota}c quota`,
    460, 126, 16, '#f2ead8', 'center', SERIF);
  const rows = G.catches.slice(-11);
  if (!rows.length) {
    text(ctx, 'An empty page. The fish are still out there, being worth something.',
      460, 220, 17, '#9a8a70', 'center', SERIF, 'italic');
  }
  rows.forEach((c, i) => {
    const y = 162 + i * 31;
    if (i % 2 === 0) { ctx.fillStyle = 'rgba(255,240,210,.05)'; rr(ctx, 104, y - 14, 712, 28, 7); ctx.fill(); }
    text(ctx, `#${G.catches.length - rows.length + i + 1}`, 128, y, 15, '#b8a888', 'left', SANS, 'bold');
    drawFish(ctx, c.species, 188, y, 0.42, 1, G.time + i);
    text(ctx, c.species.name, 224, y, 17, RARITY_COLOUR[c.species.rarity], 'left', SERIF, 'bold');
    text(ctx, c.species.rarity, 424, y, 14, '#cbbd9e', 'left');
    text(ctx, `${c.kg.toFixed(2)} kg`, 592, y, 15, '#f2ead8', 'right');
    text(ctx, c.spot, 700, y, 14, '#9a8a70', 'right', SERIF, 'italic');
    text(ctx, c.sold ? `${c.coins}c sold` : `${c.coins}c`, 800, y, 16,
      c.sold ? '#7fd08c' : '#ffe9c4', 'right', SANS, 'bold');
  });
  const best = bestCatch(G);
  text(ctx, best ? `Best of the day: ${best.species.name}, ${best.kg.toFixed(2)} kg, ${best.coins} coins.`
    : 'Sell from the panel on the right; better bait finds rarer fish.',
    460, 530, 16, '#e8dcc4', 'center', SERIF, 'italic');
  text(ctx, `Coins ${G.coins} · Bait ${bait(G).name} · Rod ${rod(G).name} · Spot ${spot(G).name}`,
    460, 562, 16, '#f2ead8', 'center');
  text(ctx, 'L / ESC — back to the water', 460, 614, 16, '#ffd94d', 'center', SANS, 'bold');
}

function drawDayEnd(ctx, G) {
  const r = G.dayResult;
  if (!r) return;
  ctx.fillStyle = 'rgba(8,14,24,.55)'; ctx.fillRect(0, 0, LAKE_W, H);
  overlayCard(ctx, 170, 120, 580, 440);
  text(ctx, `DAY ${G.day} — THE LEDGER CLOSES`, 460, 172, 30, '#ffd98a', 'center', SERIF, 'bold');
  text(ctx, r.met ? 'Quota met. The lake pays its debts.' : 'Short of quota. The lake keeps the difference.',
    460, 212, 18, r.met ? '#7fd08c' : '#ff9d7a', 'center', SERIF, 'italic');
  const rows = [
    ['Catches counted', String(r.catches)],
    ['Day worth', `${r.worth} coins`],
    ['Quota', `${r.quota} coins`],
    ['Coins in purse', String(G.coins)],
    ['Best fish', r.best ? `${r.best.species.name} · ${r.best.kg.toFixed(2)}kg · ${r.best.coins}c` : '—'],
  ];
  rows.forEach(([k, v], i) => {
    const y = 268 + i * 42;
    text(ctx, k, 250, y, 18, '#cbbd9e', 'left', SERIF);
    text(ctx, v, 670, y, 19, '#ffe9c4', 'right', SERIF, 'bold');
  });
  text(ctx, 'ENTER / click — fish tomorrow (quota rises)', 460, 512, 17, '#ffd94d', 'center', SANS, 'bold');
}

export function render(ctx, G) {
  ctx.save();
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake * 22, (Math.random() - 0.5) * G.shake * 14);
  }
  drawSky(ctx, G);
  drawWater(ctx, G);
  const tip = drawDockAndAngler(ctx, G);
  drawLineAndBobber(ctx, G, tip);
  drawHud(ctx, G);
  drawPanel(ctx, G);
  if (G.phase === 'title') drawTitle(ctx, G);
  if (G.phase === 'catch') drawCatchCard(ctx, G);
  if (G.phase === 'log') drawLogOverlay(ctx, G);
  if (G.phase === 'dayEnd') drawDayEnd(ctx, G);
  if (G.phase === 'pause') {
    ctx.fillStyle = 'rgba(8,16,24,.55)'; ctx.fillRect(0, 0, LAKE_W, H);
    text(ctx, 'PAUSED', 460, 340, 46, '#ffd98a', 'center', SERIF, 'bold');
    text(ctx, 'P — back to the water', 460, 386, 17, '#f2ead8', 'center');
  }
  ctx.restore();
}
