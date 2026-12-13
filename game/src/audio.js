// Synthesised WebAudio only — no audio files. A cast whooshes, a bobber
// plops, the bite bell rings, the reel clicks, and a landed fish gets a
// small harp arpeggio. Everything is created lazily on first input so
// browsers never block it, and M mutes.

let ctx = null;
let muted = false;

export function ensureAudio() {
  if (!ctx) {
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); }
    catch { ctx = null; }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
  return ctx;
}

export function toggleMute() { muted = !muted; return muted; }
export const isMuted = () => muted;

function tone(freq, dur, type = 'sine', gain = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  g.gain.setValueAtTime(gain, t0);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t0); osc.stop(t0 + dur + 0.02);
}

function noise(dur, gain = 0.1, freq = 900, delay = 0) {
  if (!ctx || muted) return;
  const t0 = ctx.currentTime + delay;
  const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buffer;
  const filter = ctx.createBiquadFilter(); filter.type = 'bandpass';
  filter.frequency.value = freq; filter.Q.value = 0.8;
  const g = ctx.createGain(); g.gain.value = gain;
  src.connect(filter).connect(g).connect(ctx.destination);
  src.start(t0);
}

export const sfx = {
  cast() { noise(0.35, 0.07, 1400); tone(320, 0.3, 'sine', 0.03, 720); },
  plop() { tone(420, 0.16, 'sine', 0.14, 130); noise(0.12, 0.06, 700); },
  nibble() { tone(880, 0.07, 'triangle', 0.05); },
  bite() { tone(1568, 0.22, 'triangle', 0.16); tone(2093, 0.3, 'triangle', 0.12, null, 0.09); },
  hook() { tone(520, 0.14, 'square', 0.05, 980); noise(0.18, 0.08, 1100); },
  reelTick() { tone(1900, 0.03, 'square', 0.025); },
  surge() { noise(0.4, 0.09, 500); tone(180, 0.35, 'sawtooth', 0.04, 110); },
  snap() { noise(0.1, 0.16, 2600); tone(1200, 0.25, 'sawtooth', 0.06, 200); },
  splash() { noise(0.45, 0.13, 650); tone(300, 0.3, 'sine', 0.08, 90); },
  caught(rarity) {
    const base = rarity === 'legendary' ? 784 : rarity === 'epic' ? 659 : 523;
    [0, 4, 7, 12].forEach((semi, i) =>
      tone(base * Math.pow(2, semi / 12), 0.5, 'triangle', 0.11, null, i * 0.09));
    noise(0.3, 0.06, 800);
  },
  coin() { tone(1319, 0.12, 'square', 0.05); tone(1760, 0.22, 'square', 0.05, null, 0.07); },
  buy() { tone(988, 0.12, 'triangle', 0.1); tone(1319, 0.2, 'triangle', 0.1, null, 0.08); },
  denied() { tone(196, 0.2, 'square', 0.06); },
  dayEnd() { [523, 440, 349, 262].forEach((f, i) => tone(f, 0.55, 'triangle', 0.09, null, i * 0.16)); },
};
