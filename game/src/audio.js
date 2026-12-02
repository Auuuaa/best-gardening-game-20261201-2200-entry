// Sunpatch Garden — tiny synthesized sounds, no audio files: a few
// WebAudio bleeps for planting, watering, harvesting, coins and day's end.
let audioCtx = null;

export function ensureAudio() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    if (audioCtx.state === 'suspended') void audioCtx.resume();
  } catch {
    audioCtx = null;
  }
  return audioCtx;
}

function blip(freq, dur, type, gainValue, when = 0) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(gainValue, ctx.currentTime + when);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + when + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + when);
  osc.stop(ctx.currentTime + when + dur);
}

function noiseBurst(dur, gainValue) {
  const ctx = ensureAudio();
  if (!ctx) return;
  const len = Math.floor(ctx.sampleRate * dur);
  const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const gain = ctx.createGain();
  gain.gain.value = gainValue;
  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 1200;
  src.connect(filter);
  filter.connect(gain);
  gain.connect(ctx.destination);
  src.start();
}

export function playSound(name) {
  try {
    if (name === 'plant') blip(320, 0.12, 'sine', 0.12);
    else if (name === 'water') noiseBurst(0.35, 0.15);
    else if (name === 'harvest') { blip(523, 0.12, 'triangle', 0.14); blip(784, 0.18, 'triangle', 0.14, 0.09); }
    else if (name === 'coin') { blip(988, 0.1, 'square', 0.06); blip(1319, 0.16, 'square', 0.06, 0.07); }
    else if (name === 'error') blip(140, 0.18, 'sawtooth', 0.07);
    else if (name === 'weed') { blip(220, 0.1, 'triangle', 0.1); blip(180, 0.14, 'triangle', 0.1, 0.08); }
    else if (name === 'day') { blip(392, 0.14, 'triangle', 0.1); blip(523, 0.14, 'triangle', 0.1, 0.12); blip(659, 0.22, 'triangle', 0.1, 0.24); }
    else if (name === 'win') { [523, 659, 784, 1047].forEach((f, i) => blip(f, 0.2, 'triangle', 0.12, i * 0.13)); }
  } catch {
    // Sound is garnish; a silent browser still plays fine.
  }
}
