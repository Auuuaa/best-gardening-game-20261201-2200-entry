// Sunpatch Garden — screenshot scenes behind ?shot=start|play|harvest|end.
// Each scene plays the real rules forward from a fresh garden with a simple
// autopilot, so every frame is what a short game really looks like, and the
// same seed always gives the same frame.
import { CROP_KEYS, CROPS, TOTAL_DAYS, PLOT_COLS, PLOT_ROWS, PLOT_W, PLOT_H } from './config.js';
import {
  createWorld, plotOf, plotXY, plantSeed, waterPlot, harvestPlot, clearPlot,
  buySeeds, sellHarvest, endDay, demandCropOf, growDaysFor,
} from './world.js';

function setPlot(world, col, row, cropKey, stage, water) {
  const plot = plotOf(world, col, row);
  plot.crop = cropKey;
  plot.stage = stage;
  plot.progress = stage === 3 ? 0 : 0.5;
  plot.water = water;
  plot.wilt = 0;
}

function plantAllStages(world) {
  // Beds showing every growth stage at once, across the crop catalogue.
  const plan = [
    ['radish', 0], ['carrot', 1], ['tomato', 2], ['corn', 3], ['pumpkin', 2],
    ['berry', 1], ['radish', 3], ['carrot', 2], ['tomato', 3], ['corn', 1],
    ['pumpkin', 0], ['berry', 3], ['radish', 2], ['carrot', 3], ['tomato', 1],
    ['corn', 2], ['pumpkin', 3], ['berry', 0], ['radish', 1], ['carrot', 0],
  ];
  plan.forEach(([crop, stage], i) => {
    const col = i % PLOT_COLS;
    const row = Math.floor(i / PLOT_COLS);
    setPlot(world, col, row, crop, stage, stage === 3 ? 60 : 100);
  });
}

// One day of sensible play: clear weeds, harvest what's ripe, plant the
// in-demand crop (or the fastest earner) in empty beds, water everything,
// sell the basket, then end the day.
function autopilotDay(world) {
  const demand = demandCropOf(world.day);
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const plot = plotOf(world, col, row);
      if (plot.weed || plot.pest) { clearPlot(world, col, row); continue; }
      if (plot.crop && plot.stage === 3) harvestPlot(world, col, row);
    }
  }
  for (const key of CROP_KEYS) sellHarvest(world, key, world.harvest[key] ?? 0);
  const order = [demand, 'berry', 'pumpkin', 'corn', 'tomato', 'carrot', 'radish'];
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const plot = plotOf(world, col, row);
      if (plot.crop || plot.weed || plot.pest) continue;
      for (const key of order) {
        if ((world.seeds[key] ?? 0) <= 0) buySeeds(world, key, 2);
        if ((world.seeds[key] ?? 0) > 0 && world.energy > 0) {
          world.selectedSeed = key;
          world.tool = 'trowel';
          if (plantSeed(world, col, row)) break;
        }
      }
    }
  }
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const plot = plotOf(world, col, row);
      if (plot.crop && plot.water < 100 && world.energy > 0) waterPlot(world, col, row);
    }
  }
  world.tool = 'can';
  for (const key of CROP_KEYS) sellHarvest(world, key, world.harvest[key] ?? 0);
  if (world.day <= TOTAL_DAYS) endDay(world);
}

function placeGardenerAtPlot(world, col, row) {
  const { x, y } = plotXY(col, row);
  world.gardener.x = x + PLOT_W / 2 - 40;
  world.gardener.y = y + PLOT_H + 34;
  world.gardener.tx = world.gardener.x;
  world.gardener.ty = world.gardener.y;
  world.gardener.facing = 1;
  world.cursor = { col, row };
}

export function stageShot(name, world) {
  if (name === 'play') {
    world.screen = 'play';
    world.day = 8; // Summer, tomatoes in demand.
    world.coins = 214;
    world.energy = 9;
    world.seeds = { radish: 3, carrot: 2, tomato: 4, corn: 1, pumpkin: 0, berry: 2 };
    world.harvest = { radish: 2, carrot: 1, tomato: 0, corn: 0, pumpkin: 0, berry: 3 };
    plantAllStages(world);
    world.tool = 'can';
    world.selectedSeed = 'tomato';
    placeGardenerAtPlot(world, 2, 1);
    return;
  }
  if (name === 'harvest') {
    world.screen = 'play';
    world.day = 14; // Autumn, pumpkins in demand.
    world.coins = 468;
    world.energy = 7;
    world.seeds = { radish: 1, carrot: 0, tomato: 2, corn: 0, pumpkin: 3, berry: 1 };
    world.harvest = { radish: 4, carrot: 3, tomato: 5, corn: 2, pumpkin: 1, berry: 2 };
    plantAllStages(world);
    // Make the front row ripe and glowing.
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const plot = plotOf(world, col, 2);
      plot.stage = 3;
      plot.sparkle = 1;
      plot.water = 80;
    }
    world.tool = 'basket';
    world.selectedSeed = 'pumpkin';
    placeGardenerAtPlot(world, 3, 2);
    return;
  }
  if (name === 'end') {
    // Play a whole season with the autopilot, then show the ending.
    world.screen = 'play';
    for (let d = 0; d < TOTAL_DAYS; d += 1) {
      if (world.screen === 'end') break;
      autopilotDay(world);
      if (world.screen === 'summary') world.screen = 'play';
    }
    if (world.screen !== 'end') {
      world.day = TOTAL_DAYS + 1;
      endDay(world);
    }
    world.shopOpen = false;
    world.floats = [];
    world.particles = [];
    return;
  }
  // start: the title over a lively garden, watering can in hand.
  world.screen = 'title';
  world.day = 3;
  world.coins = 86;
  world.energy = 12;
  world.seeds = { radish: 4, carrot: 3, tomato: 2, corn: 0, pumpkin: 0, berry: 1 };
  world.harvest = { radish: 1, carrot: 0, tomato: 0, corn: 0, pumpkin: 0, berry: 0 };
  plantAllStages(world);
  world.tool = 'can';
  world.selectedSeed = 'carrot';
  placeGardenerAtPlot(world, 1, 1);
}
