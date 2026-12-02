// Sunpatch Garden — boot and game loop: size the canvas, run the frame
// loop, and stage a screenshot scene when the page carries ?shot=.
import { LOGICAL_W, LOGICAL_H } from './config.js';
import { createWorld } from './world.js';
import { render } from './render.js';
import { attachInput } from './input.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(window.location.search);
const seedParam = Number(params.get('seed') ?? '1');
const seed = Number.isFinite(seedParam) && seedParam > 0 ? Math.floor(seedParam) : 1;
const shot = params.get('shot');

const world = createWorld(seed);
window.__game = world;

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / LOGICAL_W, window.innerHeight / LOGICAL_H);
  const w = Math.floor(LOGICAL_W * scale);
  const h = Math.floor(LOGICAL_H * scale);
  canvas.style.width = `${w}px`;
  canvas.style.height = `${h}px`;
  canvas.style.left = `${Math.floor((window.innerWidth - w) / 2)}px`;
  canvas.style.top = `${Math.floor((window.innerHeight - h) / 2)}px`;
  canvas.width = LOGICAL_W;
  canvas.height = LOGICAL_H;
}

function toLogical(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return null;
  return {
    x: ((clientX - rect.left) / rect.width) * LOGICAL_W,
    y: ((clientY - rect.top) / rect.height) * LOGICAL_H,
  };
}

window.addEventListener('resize', fitCanvas);
fitCanvas();
attachInput(canvas, world, toLogical);

if (shot) {
  stageShot(shot, world);
  // Let one frame paint before the screenshot is taken.
  requestAnimationFrame(() => {
    world.time += 0.5;
    render(ctx, world, 0.016);
    window.__shotReady = true;
  });
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  world.time += dt;
  // The gardener walks toward the bed they are working on.
  const g = world.gardener;
  const dx = g.tx - g.x;
  const dy = g.ty - g.y;
  const dist = Math.hypot(dx, dy);
  g.walking = dist > 4;
  if (g.walking) {
    const speed = 260 * dt;
    g.x += (dx / dist) * Math.min(speed, dist);
    g.y += (dy / dist) * Math.min(speed, dist);
    g.facing = dx >= 0 ? 1 : -1;
  }
  for (const plot of world.plots) {
    if (plot.sparkle > 0) plot.sparkle = Math.max(0, plot.sparkle - dt * 0.2);
  }
  render(ctx, world, dt);
  requestAnimationFrame(frame);
}
if (!shot) requestAnimationFrame(frame);

const status = document.getElementById('status');
if (status) status.textContent = 'Sunpatch Garden loaded. Press Enter to start gardening.';
