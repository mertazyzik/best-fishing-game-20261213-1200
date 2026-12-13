// TIDELEDGER entry: canvas, input (keyboard + mouse), fixed-step loop.
// Hold SPACE or the mouse to charge a cast and to reel; strike on the
// bite; A/D changes spot, W/S the lure depth, L the logbook & shop.

import { W, H, PANEL_X } from './config.js';
import {
  createGame, update, pressAction, releaseAction, moveSpot,
  sellAll, buyBait, buyRod, toggleLog, startDay,
} from './game.js';
import { render, spotTabs, panelButtons } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, toggleMute } from './audio.js';
import { clamp } from './random.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const G = createGame(seed);
const shot = params.get('shot');
if (shot) stageShot(G, shot);
window.__tide = { G };

function toGame(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

const hit = (p, b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h;

function panelClick(p) {
  for (const b of panelButtons(G)) {
    if (!hit(p, b)) continue;
    if (b.id === 'sell') sellAll(G);
    else if (b.id.startsWith('bait')) buyBait(G, b.index);
    else if (b.id.startsWith('rod')) buyRod(G, b.index);
    return true;
  }
  return false;
}

canvas.addEventListener('mousemove', (event) => {
  const p = toGame(event);
  G.mouse.x = p.x; G.mouse.y = p.y;
  if (p.x < PANEL_X) G.aimX = clamp(p.x, 360, 895);
});

canvas.addEventListener('mousedown', (event) => {
  ensureAudio();
  const p = toGame(event);
  G.mouse.x = p.x; G.mouse.y = p.y; G.mouse.down = true;
  if (p.x >= PANEL_X && panelClick(p)) return;
  for (const tab of spotTabs()) {
    if (hit(p, tab)) {
      const delta = tab.index - G.spotIndex;
      if (delta !== 0) moveSpot(G, delta);
      return;
    }
  }
  if (G.phase === 'log') { toggleLog(G); return; }
  if (G.phase === 'wait') {
    // Clicking the water while waiting recasts from scratch.
    G.bobber = null; G.phase = 'aim';
    for (const f of G.fish) { f.interest = 0; f.nibbles = 0; }
    return;
  }
  pressAction(G);
});

window.addEventListener('mouseup', () => {
  G.mouse.down = false;
  releaseAction(G);
});

window.addEventListener('keydown', (event) => {
  if (['Space', 'Tab', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']
    .includes(event.code)) event.preventDefault();
  ensureAudio();
  if (event.repeat) { G.keys[event.code] = true; return; }
  G.keys[event.code] = true;
  switch (event.code) {
    case 'Enter':
      if (G.phase === 'title' || G.phase === 'dayEnd') pressAction(G);
      break;
    case 'Space': pressAction(G); break;
    case 'KeyA': case 'ArrowLeft': moveSpot(G, -1); break;
    case 'KeyD': case 'ArrowRight': moveSpot(G, 1); break;
    case 'Digit1': case 'Digit2': case 'Digit3': {
      const index = Number(event.code.slice(-1)) - 1;
      if (G.phase === 'log') buyBait(G, index);
      else if (index !== G.spotIndex) moveSpot(G, index - G.spotIndex);
      break;
    }
    case 'KeyL': case 'Tab': toggleLog(G); break;
    case 'Escape': if (G.phase === 'log') toggleLog(G); break;
    case 'KeyB': buyBait(G, (G.baitIndex + 1) % 3); break;
    case 'KeyV': sellAll(G); break;
    case 'KeyP':
      if (G.phase === 'pause') G.phase = G.prevPhase;
      else if (!['title', 'dayEnd', 'log'].includes(G.phase)) {
        G.prevPhase = G.phase; G.phase = 'pause';
      }
      break;
    case 'KeyM': toggleMute(); break;
    case 'KeyR':
      if (!['title'].includes(G.phase)) startDay(G);
      break;
    default: break;
  }
});

window.addEventListener('keyup', (event) => {
  G.keys[event.code] = false;
  if (event.code === 'Space') releaseAction(G);
});

let last = performance.now();
let accumulator = 0;
function frame(now) {
  const elapsed = Math.min(0.25, (now - last) / 1000);
  last = now;
  accumulator += elapsed;
  const step = 1 / 60;
  while (accumulator >= step) {
    if (!shot) update(G, step);
    else G.time += step;               // staged shots: water still lives
    accumulator -= step;
  }
  render(ctx, G);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
