// Sunpatch Garden — the garden's state and rules: planting, watering,
// growth overnight, weeds, pests, rain, harvest, selling and the seasons.
// No drawing happens here; render.js reads this state and paints it.
import {
  CROPS, CROP_KEYS, SEASONS, TOTAL_DAYS, DAYS_PER_SEASON,
  START_COINS, ENERGY_PER_DAY, DAY_START_MINUTES, MINUTES_PER_ACTION,
  WATER_PER_CAN, WATER_USED_PER_NIGHT, WILT_DRY_NIGHTS,
  WEED_CHANCE_PER_EMPTY_PLOT, RAIN_CHANCE_PER_NIGHT, PEST_CHANCE_PER_NIGHT,
  PLOT_COLS, PLOT_ROWS, PLOT_W, PLOT_H, PLOT_GAP_X, PLOT_GAP_Y, GARDEN_X, GARDEN_Y,
} from './config.js';
import { mulberry32, chance } from './random.js';

export function seasonOf(day) {
  const index = Math.min(SEASONS.length - 1, Math.floor((day - 1) / DAYS_PER_SEASON));
  return SEASONS[index];
}

export function seasonDayOf(day) {
  return ((day - 1) % DAYS_PER_SEASON) + 1;
}

export function demandCropOf(day) {
  return seasonOf(day).demand;
}

export function plotXY(col, row) {
  return {
    x: GARDEN_X + col * (PLOT_W + PLOT_GAP_X),
    y: GARDEN_Y + row * (PLOT_H + PLOT_GAP_Y),
  };
}

export function plotAtPoint(px, py) {
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      const { x, y } = plotXY(col, row);
      if (px >= x && px <= x + PLOT_W && py >= y && py <= y + PLOT_H) return { col, row };
    }
  }
  return null;
}

export function createWorld(seed) {
  const random = mulberry32(seed);
  const plots = [];
  for (let row = 0; row < PLOT_ROWS; row += 1) {
    for (let col = 0; col < PLOT_COLS; col += 1) {
      plots.push({
        col, row, crop: null, stage: 0, progress: 0, water: 0,
        weed: false, pest: false, wilt: 0, regrown: false, sparkle: 0,
      });
    }
  }
  return {
    seed,
    random,
    day: 1,
    coins: START_COINS,
    energy: ENERGY_PER_DAY,
    clock: DAY_START_MINUTES,
    plots,
    seeds: { radish: 2, carrot: 2, tomato: 0, corn: 0, pumpkin: 0, berry: 0 },
    harvest: { radish: 0, carrot: 0, tomato: 0, corn: 0, pumpkin: 0, berry: 0 },
    tool: 'trowel',
    selectedSeed: 'radish',
    cursor: { col: 2, row: 1 },
    gardener: { x: 640, y: 600, tx: 640, ty: 600, facing: 1, walking: false },
    screen: 'title',
    shopOpen: false,
    summary: null,
    end: null,
    log: ['Welcome to Sunpatch Garden! Plant, water, harvest, sell.'],
    stats: { planted: 0, watered: 0, harvested: 0, earned: 0, weedsPulled: 0, sold: 0 },
    particles: [],
    floats: [],
    time: 0,
    lastAction: '',
  };
}

export function plotOf(world, col, row) {
  return world.plots[row * PLOT_COLS + col];
}

export function growDaysFor(world, cropKey) {
  const crop = CROPS[cropKey];
  const inSeason = crop.season === 'any' || crop.season === seasonOf(world.day).key;
  return inSeason && crop.season !== 'any' ? crop.days - 1 : crop.days;
}

export function sellPriceOf(world, cropKey) {
  const crop = CROPS[cropKey];
  return demandCropOf(world.day) === cropKey ? crop.sell * 2 : crop.sell;
}

export function spendEnergy(world) {
  world.energy -= 1;
  world.clock += MINUTES_PER_ACTION;
  if (world.energy < 0) world.energy = 0;
}

export function note(world, text) {
  world.log.push(text);
  if (world.log.length > 5) world.log.shift();
  world.lastAction = text;
}

export function burst(world, x, y, kind) {
  for (let i = 0; i < 10; i += 1) {
    world.particles.push({
      x, y, kind,
      vx: (world.random() - 0.5) * 90, vy: -40 - world.random() * 70,
      life: 0.55 + world.random() * 0.35, age: 0,
    });
  }
}

export function floatText(world, x, y, text, color) {
  world.floats.push({ x, y, text, color, age: 0, life: 1.1 });
}

// ---- actions: each returns true when it did something --------------------

export function plantSeed(world, col, row) {
  const plot = plotOf(world, col, row);
  const key = world.selectedSeed;
  if (world.energy <= 0) { note(world, 'Out of energy — end the day to rest.'); return false; }
  if (plot.crop) { note(world, 'That bed is already planted.'); return false; }
  if (plot.weed) { note(world, 'Pull the weed first (shears).'); return false; }
  if ((world.seeds[key] ?? 0) <= 0) { note(world, `No ${CROPS[key].name} seeds — visit the Seed Shop.`); return false; }
  world.seeds[key] -= 1;
  plot.crop = key;
  plot.stage = 0;
  plot.progress = 0;
  plot.wilt = 0;
  plot.regrown = false;
  spendEnergy(world);
  world.stats.planted += 1;
  const { x, y } = plotXY(col, row);
  burst(world, x + PLOT_W / 2, y + PLOT_H / 2, 'leaf');
  note(world, `Planted ${CROPS[key].name}.`);
  world.gardener.tx = x + PLOT_W / 2;
  world.gardener.ty = y + PLOT_H + 26;
  return true;
}

export function waterPlot(world, col, row) {
  const plot = plotOf(world, col, row);
  if (world.energy <= 0) { note(world, 'Out of energy — end the day to rest.'); return false; }
  if (plot.water >= WATER_PER_CAN) { note(world, 'That bed is already soaked.'); return false; }
  plot.water = WATER_PER_CAN;
  if (plot.crop) plot.wilt = 0;
  spendEnergy(world);
  world.stats.watered += 1;
  const { x, y } = plotXY(col, row);
  burst(world, x + PLOT_W / 2, y + PLOT_H / 2, 'water');
  note(world, 'Watered the bed — soil stays damp overnight.');
  world.gardener.tx = x + PLOT_W / 2;
  world.gardener.ty = y + PLOT_H + 26;
  return true;
}

export function harvestPlot(world, col, row) {
  const plot = plotOf(world, col, row);
  if (world.energy <= 0) { note(world, 'Out of energy — end the day to rest.'); return false; }
  if (!plot.crop || plot.stage < 3) { note(world, 'Nothing ripe here yet.'); return false; }
  const key = plot.crop;
  world.harvest[key] += 1;
  world.stats.harvested += 1;
  spendEnergy(world);
  const { x, y } = plotXY(col, row);
  burst(world, x + PLOT_W / 2, y + PLOT_H / 2, 'sparkle');
  floatText(world, x + PLOT_W / 2, y + 8, `+1 ${CROPS[key].short}`, '#fff7d6');
  if (CROPS[key].regrowDays && !plot.regrown) {
    plot.regrown = true;
    plot.stage = 2;
    plot.progress = 0;
    plot.water = Math.max(plot.water, 40);
    note(world, `Harvested ${CROPS[key].name} — it will regrow!`);
  } else {
    plot.crop = null;
    plot.stage = 0;
    plot.progress = 0;
    note(world, `Harvested ${CROPS[key].name} — sell it from your basket.`);
  }
  world.gardener.tx = x + PLOT_W / 2;
  world.gardener.ty = y + PLOT_H + 26;
  return true;
}

export function clearPlot(world, col, row) {
  const plot = plotOf(world, col, row);
  if (world.energy <= 0) { note(world, 'Out of energy — end the day to rest.'); return false; }
  if (plot.weed) {
    plot.weed = false;
    spendEnergy(world);
    world.stats.weedsPulled += 1;
    note(world, 'Weed pulled — the bed can breathe again.');
    return true;
  }
  if (plot.pest) {
    plot.pest = false;
    spendEnergy(world);
    note(world, 'Pests shooed away!');
    return true;
  }
  if (plot.crop && plot.wilt >= WILT_DRY_NIGHTS) {
    plot.crop = null;
    plot.stage = 0;
    plot.progress = 0;
    plot.wilt = 0;
    spendEnergy(world);
    note(world, 'Cleared the withered plant.');
    return true;
  }
  note(world, 'Nothing to clear here.');
  return false;
}

export function buySeeds(world, cropKey, count) {
  const crop = CROPS[cropKey];
  const cost = crop.seed * count;
  if (world.coins < cost) { note(world, `Need ${cost} coins for ${count}× ${crop.name}.`); return false; }
  world.coins -= cost;
  world.seeds[cropKey] = (world.seeds[cropKey] ?? 0) + count;
  world.selectedSeed = cropKey;
  note(world, `Bought ${count}× ${crop.name} seeds (${cost} coins).`);
  return true;
}

export function sellHarvest(world, cropKey, count) {
  const have = world.harvest[cropKey] ?? 0;
  const sell = Math.min(have, count);
  if (sell <= 0) { note(world, `No ${CROPS[cropKey].name} in your basket.`); return false; }
  const price = sellPriceOf(world, cropKey);
  const total = price * sell;
  world.harvest[cropKey] -= sell;
  world.coins += total;
  world.stats.earned += total;
  world.stats.sold += sell;
  note(world, `Sold ${sell}× ${CROPS[cropKey].name} for ${total} coins${demandCropOf(world.day) === cropKey ? ' (in demand ×2!)' : ''}.`);
  return true;
}

export function useToolOn(world, col, row) {
  if (world.tool === 'trowel') return plantSeed(world, col, row);
  if (world.tool === 'can') return waterPlot(world, col, row);
  if (world.tool === 'basket') return harvestPlot(world, col, row);
  return clearPlot(world, col, row);
}

// ---- the night: growth, weather, weeds, pests ----------------------------

export function endDay(world) {
  const report = { grew: 0, matured: [], weeds: 0, rain: false, pests: 0, withered: 0 };
  const rain = chance(world.random, RAIN_CHANCE_PER_NIGHT);
  report.rain = rain;
  for (const plot of world.plots) {
    if (rain) plot.water = WATER_PER_CAN;
    if (plot.crop) {
      if (plot.weed || plot.pest) {
        // Choked plants do not grow.
      } else if (plot.water > 0) {
        // A watered bed grows: `days` is the whole trip from seed to ripe,
        // spread over the 3 visible stages (a regrowing berry only re-grows
        // its last stage).
        const days = plot.regrown && CROPS[plot.crop].regrowDays
          ? CROPS[plot.crop].regrowDays
          : growDaysFor(world, plot.crop);
        const step = plot.regrown && CROPS[plot.crop].regrowDays ? 1 / days : 3 / days;
        plot.progress += step;
        plot.wilt = 0;
        if (plot.progress >= 1 && plot.stage < 3) {
          // Carry the overflow so a 2-day crop really ripens in 2 nights.
          while (plot.progress >= 1 && plot.stage < 3) {
            plot.stage += 1;
            plot.progress -= 1;
            report.grew += 1;
            if (plot.stage === 3) {
              plot.sparkle = 1;
              report.matured.push(CROPS[plot.crop].name);
            }
          }
        } else if (plot.stage < 3) {
          report.grew += 1;
        }
      } else {
        plot.wilt += 1;
        if (plot.wilt >= WILT_DRY_NIGHTS) report.withered += 1;
      }
      plot.water = Math.max(0, plot.water - WATER_USED_PER_NIGHT);
    } else if (!plot.weed && chance(world.random, WEED_CHANCE_PER_EMPTY_PLOT)) {
      plot.weed = true;
      report.weeds += 1;
    }
    if (plot.crop && plot.stage < 3 && chance(world.random, PEST_CHANCE_PER_NIGHT)) {
      if (!plot.pest) { plot.pest = true; report.pests += 1; }
    }
  }
  world.day += 1;
  world.energy = ENERGY_PER_DAY;
  world.clock = DAY_START_MINUTES;
  if (world.day > TOTAL_DAYS) {
    world.screen = 'end';
    const won = world.coins >= 600;
    const stars = world.coins >= 1200 ? 3 : world.coins >= 900 ? 2 : won ? 1 : 0;
    world.end = { won, stars, coins: world.coins, report };
    note(world, won ? 'Golden Harvest! You beat the season goal!' : 'The season ends — a fine garden, all the same.');
  } else {
    world.screen = 'summary';
    world.summary = report;
    const bits = [];
    if (report.rain) bits.push('Rain watered every bed');
    if (report.matured.length > 0) bits.push(`${report.matured.length} crop${report.matured.length > 1 ? 's' : ''} ripened`);
    if (report.weeds > 0) bits.push(`${report.weeds} weed${report.weeds > 1 ? 's' : ''} sprouted`);
    if (report.pests > 0) bits.push(`${report.pests} pest${report.pests > 1 ? 's' : ''} appeared`);
    if (report.withered > 0) bits.push(`${report.withered} plant${report.withered > 1 ? 's' : ''} withered`);
    note(world, bits.length > 0 ? `Night falls: ${bits.join(' · ')}.` : 'A quiet night in the garden.');
  }
  return report;
}

export function startDay(world) {
  world.screen = 'play';
  world.summary = null;
}

export function resetGame(world) {
  const fresh = createWorld(world.seed + 7);
  Object.keys(fresh).forEach((k) => { world[k] = fresh[k]; });
  world.screen = 'play';
}

export function totalSeeds(world) {
  return CROP_KEYS.reduce((n, k) => n + (world.seeds[k] ?? 0), 0);
}

export function totalHarvest(world) {
  return CROP_KEYS.reduce((n, k) => n + (world.harvest[k] ?? 0), 0);
}

export function ripeCount(world) {
  return world.plots.filter((p) => p.crop && p.stage === 3).length;
}
