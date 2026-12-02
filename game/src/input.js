// Sunpatch Garden — mouse and keyboard controls. Clicks land on beds, the
// tool belt, the seed pouch, the harvest basket, the shop and the buttons;
// keys do the same without a mouse.
import { CROP_KEYS, TOOLS } from './config.js';
import {
  plotAtPoint, useToolOn, buySeeds, sellHarvest, endDay, startDay, resetGame,
} from './world.js';
import { uiRects } from './render.js';
import { playSound, ensureAudio } from './audio.js';

function inside(px, py, r) {
  return px >= r.x && px <= r.x + r.w && py >= r.y && py <= r.y + r.h;
}

export function attachInput(canvas, world, toLogical) {
  const rects = uiRects();

  function plotAction(col, row) {
    const before = world.stats.harvested + world.stats.planted + world.stats.watered + world.stats.weedsPulled;
    const ok = useToolOn(world, col, row);
    if (ok) {
      if (world.tool === 'trowel') playSound('plant');
      else if (world.tool === 'can') playSound('water');
      else if (world.tool === 'basket') playSound('harvest');
      else playSound('weed');
    } else if (world.stats.harvested + world.stats.planted + world.stats.watered + world.stats.weedsPulled === before) {
      playSound('error');
    }
  }

  function endTheDay() {
    if (world.screen !== 'play' || world.shopOpen) return;
    endDay(world);
    playSound('day');
    if (world.screen === 'end' && world.end?.won) playSound('win');
  }

  canvas.addEventListener('pointerdown', (event) => {
    ensureAudio();
    const p = toLogical(event.clientX, event.clientY);
    if (!p) return;
    const { x, y } = p;
    if (world.screen === 'title') {
      if (inside(x, y, rects.titleStart)) {
        world.screen = 'play';
        playSound('day');
      }
      return;
    }
    if (world.screen === 'end') {
      if (inside(x, y, rects.endAgain)) resetGame(world);
      return;
    }
    if (world.screen === 'summary') {
      if (inside(x, y, rects.summaryContinue)) startDay(world);
      return;
    }
    if (world.shopOpen) {
      if (inside(x, y, rects.shopClose)) { world.shopOpen = false; return; }
      for (let i = 0; i < CROP_KEYS.length; i += 1) {
        if (inside(x, y, rects.shopBuy1[i]) && buySeeds(world, CROP_KEYS[i], 1)) playSound('coin');
        if (inside(x, y, rects.shopBuy5[i]) && buySeeds(world, CROP_KEYS[i], 5)) playSound('coin');
      }
      return;
    }
    if (inside(x, y, rects.endDay)) { endTheDay(); return; }
    if (inside(x, y, rects.shop)) { world.shopOpen = true; return; }
    for (const r of rects.tools) {
      if (inside(x, y, r)) { world.tool = r.tool; playSound('plant'); return; }
    }
    for (const r of rects.seeds) {
      if (inside(x, y, r)) { world.selectedSeed = r.key; world.tool = 'trowel'; return; }
    }
    for (const r of rects.harvest) {
      if (inside(x, y, r)) {
        if (sellHarvest(world, r.key, world.harvest[r.key] ?? 0)) playSound('coin');
        else playSound('error');
        return;
      }
    }
    const plot = plotAtPoint(x, y);
    if (plot) {
      world.cursor = plot;
      plotAction(plot.col, plot.row);
    }
  });

  canvas.addEventListener('pointermove', (event) => {
    const p = toLogical(event.clientX, event.clientY);
    if (!p) return;
    const plot = plotAtPoint(p.x, p.y);
    if (plot) world.cursor = plot;
  });

  window.addEventListener('keydown', (event) => {
    ensureAudio();
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (world.screen === 'title' && (key === 'enter' || key === ' ')) {
      world.screen = 'play';
      playSound('day');
      return;
    }
    if (world.screen === 'end' && key === 'enter') { resetGame(world); return; }
    if (world.screen === 'summary' && (key === 'enter' || key === ' ')) { startDay(world); return; }
    if (key === 'escape') { world.shopOpen = false; return; }
    if (world.shopOpen) return;
    if (world.screen !== 'play') return;
    if (key >= '1' && key <= '4') {
      world.tool = TOOLS[Number(key) - 1].key;
      return;
    }
    if (key === 'q' || key === 'e') {
      const idx = CROP_KEYS.indexOf(world.selectedSeed);
      const next = (idx + (key === 'q' ? CROP_KEYS.length - 1 : 1)) % CROP_KEYS.length;
      world.selectedSeed = CROP_KEYS[next];
      world.tool = 'trowel';
      return;
    }
    if (key === 'arrowleft' || key === 'a') world.cursor.col = Math.max(0, world.cursor.col - 1);
    else if (key === 'arrowright' || key === 'd') world.cursor.col = Math.min(4, world.cursor.col + 1);
    else if (key === 'arrowup' || key === 'w') world.cursor.row = Math.max(0, world.cursor.row - 1);
    else if (key === 'arrowdown' || key === 's') world.cursor.row = Math.min(3, world.cursor.row + 1);
    if (key === ' ') {
      event.preventDefault();
      plotAction(world.cursor.col, world.cursor.row);
      return;
    }
    if (key === 'enter') { endTheDay(); return; }
    if (key === 'b') { world.shopOpen = true; }
  });
}
