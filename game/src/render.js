// Sunpatch Garden — every pixel the player sees: the garden beds, crops at
// each growth stage, the gardener holding the selected tool, and the whole
// interface (calendar, seed and harvest inventories, shop and day summary).
import {
  CROPS, CROP_KEYS, TOOLS, SEASONS, TOTAL_DAYS, DAYS_PER_SEASON,
  LOGICAL_W, LOGICAL_H, PLOT_COLS, PLOT_ROWS, PLOT_W, PLOT_H, PLOT_GAP_X, PLOT_GAP_Y, GARDEN_X, GARDEN_Y,
  GOAL_COINS, ENERGY_PER_DAY,
} from './config.js';
import { seasonOf, seasonDayOf, demandCropOf, plotXY, sellPriceOf } from './world.js';

const FONT = (px, weight) => `${weight ? '700 ' : ''}${px}px "Trebuchet MS", Verdana, sans-serif`;

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

function circle(ctx, x, y, r) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function leafShape(ctx, x, y, len, angle, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, len / 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- the garden ----------------------------------------------------------

function drawSoil(ctx, plot, x, y, t) {
  const wet = plot.water > 25;
  ctx.fillStyle = wet ? '#6b4a2f' : '#8a6238';
  roundRect(ctx, x, y, PLOT_W, PLOT_H, 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,0.25)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Furrows.
  ctx.strokeStyle = wet ? 'rgba(0,0,0,0.22)' : 'rgba(0,0,0,0.14)';
  ctx.lineWidth = 3;
  for (let i = 1; i <= 3; i += 1) {
    const fy = y + (i * PLOT_H) / 4;
    ctx.beginPath();
    ctx.moveTo(x + 8, fy);
    ctx.lineTo(x + PLOT_W - 8, fy);
    ctx.stroke();
  }
  if (wet) {
    ctx.fillStyle = '#5aa9e6';
    circle(ctx, x + PLOT_W - 16, y + 14, 4);
    circle(ctx, x + 16, y + PLOT_H - 14, 3);
  }
  if (plot.weed) {
    ctx.strokeStyle = '#2f7d32';
    ctx.lineWidth = 3;
    for (const [wx, wy, a] of [[x + 26, y + 26, -0.5], [x + 34, y + 22, 0.2], [x + PLOT_W - 30, y + PLOT_H - 26, 0.4]]) {
      ctx.beginPath();
      ctx.moveTo(wx, wy);
      ctx.lineTo(wx + Math.sin(a) * 12, wy - 18);
      ctx.stroke();
    }
    ctx.fillStyle = '#2f7d32';
    ctx.font = FONT(15, true);
    ctx.fillText('🌿', x + PLOT_W - 34, y + 30);
  }
  if (plot.pest) {
    ctx.fillStyle = '#3a2b1f';
    circle(ctx, x + PLOT_W / 2 - 8, y + 20, 3);
    circle(ctx, x + PLOT_W / 2 + 8, y + 18, 3);
    ctx.fillStyle = '#e03131';
    ctx.font = FONT(16, true);
    ctx.fillText('!', x + PLOT_W / 2 + 16, y + 26);
  }
}

function drawPlant(ctx, crop, stage, x, y, w, h, t, wilted, sparkle, progress) {
  const cx = x + w / 2;
  const base = y + h - 12;
  const sway = Math.sin(t * 1.6 + cx * 0.05) * (stage >= 2 ? 2 : 1);
  ctx.save();
  ctx.translate(sway, 0);
  if (wilted) {
    ctx.strokeStyle = '#8d7b52';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx - 6, base - 18, cx - 14, base - 26);
    ctx.moveTo(cx, base);
    ctx.quadraticCurveTo(cx + 6, base - 16, cx + 12, base - 24);
    ctx.stroke();
    ctx.restore();
    return;
  }
  if (stage === 0) {
    ctx.fillStyle = crop.fruit;
    circle(ctx, cx - 14, base - 4, 3);
    circle(ctx, cx, base - 6, 3);
    circle(ctx, cx + 14, base - 4, 3);
    ctx.restore();
    return;
  }
  if (stage === 1) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 22);
    ctx.stroke();
    leafShape(ctx, cx, base - 18, 20, -0.7, crop.leaf);
    leafShape(ctx, cx, base - 18, 20, 0.7, crop.leaf);
    ctx.restore();
    return;
  }
  if (stage === 2) {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 34);
    ctx.stroke();
    leafShape(ctx, cx, base - 26, 30, -0.9, crop.leaf);
    leafShape(ctx, cx, base - 26, 30, 0.9, crop.leaf);
    leafShape(ctx, cx, base - 14, 26, -0.4, crop.leaf);
    leafShape(ctx, cx, base - 14, 26, 0.4, crop.leaf);
    ctx.fillStyle = crop.fruit;
    circle(ctx, cx - 10, base - 30, 4);
    circle(ctx, cx + 10, base - 28, 4);
    ctx.restore();
    return;
  }
  // Stage 3: mature, fruit on show.
  if (crop.key === 'radish') {
    leafShape(ctx, cx, base - 30, 34, -0.8, crop.leaf);
    leafShape(ctx, cx, base - 30, 34, 0.8, crop.leaf);
    leafShape(ctx, cx, base - 26, 28, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    circle(ctx, cx, base - 12, 15);
    ctx.fillStyle = '#fff';
    circle(ctx, cx - 5, base - 16, 4);
  } else if (crop.key === 'carrot') {
    leafShape(ctx, cx, base - 34, 36, -0.7, crop.leaf);
    leafShape(ctx, cx, base - 34, 36, 0.7, crop.leaf);
    leafShape(ctx, cx, base - 30, 30, -0.2, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ctx.beginPath();
    ctx.moveTo(cx - 9, base - 8);
    ctx.lineTo(cx + 9, base - 8);
    ctx.lineTo(cx, base + 4);
    ctx.closePath();
    ctx.fill();
  } else if (crop.key === 'tomato') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 40);
    ctx.stroke();
    leafShape(ctx, cx, base - 30, 30, -0.8, crop.leaf);
    leafShape(ctx, cx, base - 30, 30, 0.8, crop.leaf);
    ctx.fillStyle = crop.fruit;
    circle(ctx, cx - 14, base - 22, 8);
    circle(ctx, cx + 13, base - 28, 8);
    circle(ctx, cx, base - 14, 8);
    ctx.fillStyle = '#ff8a80';
    circle(ctx, cx - 16, base - 25, 2.5);
    circle(ctx, cx + 11, base - 31, 2.5);
  } else if (crop.key === 'corn') {
    ctx.strokeStyle = crop.leaf;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(cx, base);
    ctx.lineTo(cx, base - 52);
    ctx.stroke();
    leafShape(ctx, cx, base - 34, 34, -0.9, crop.leaf);
    leafShape(ctx, cx, base - 34, 34, 0.9, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, cx + 8, base - 34, 6, 13);
    ctx.strokeStyle = '#d9a400';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + 8, base - 44);
    ctx.lineTo(cx + 8, base - 24);
    ctx.stroke();
  } else if (crop.key === 'pumpkin') {
    leafShape(ctx, cx, base - 22, 40, -0.6, crop.leaf);
    leafShape(ctx, cx, base - 22, 40, 0.6, crop.leaf);
    leafShape(ctx, cx, base - 18, 34, 0, crop.leaf);
    ctx.fillStyle = crop.fruit;
    ellipse(ctx, cx, base - 10, 24, 16);
    ctx.strokeStyle = '#c96a12';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 8, base - 24);
    ctx.quadraticCurveTo(cx - 10, base - 10, cx - 8, base + 4);
    ctx.moveTo(cx + 8, base - 24);
    ctx.quadraticCurveTo(cx + 10, base - 10, cx + 8, base + 4);
    ctx.stroke();
  } else {
    // berry bush
    ctx.fillStyle = crop.leaf;
    circle(ctx, cx - 14, base - 22, 13);
    circle(ctx, cx + 14, base - 22, 13);
    circle(ctx, cx, base - 30, 14);
    ctx.fillStyle = crop.fruit;
    circle(ctx, cx - 14, base - 18, 5);
    circle(ctx, cx + 12, base - 26, 5);
    circle(ctx, cx + 2, base - 14, 5);
    circle(ctx, cx - 2, base - 32, 4);
    ctx.fillStyle = '#d9b8ff';
    circle(ctx, cx - 15, base - 20, 1.8);
    circle(ctx, cx + 11, base - 28, 1.8);
  }
  if (sparkle > 0) {
    ctx.fillStyle = `rgba(255, 235, 120, ${0.5 + 0.5 * Math.sin(t * 5)})`;
    const sx = cx + 22;
    const sy = base - 44;
    ctx.beginPath();
    ctx.moveTo(sx, sy - 7);
    ctx.lineTo(sx + 2, sy - 2);
    ctx.lineTo(sx + 7, sy);
    ctx.lineTo(sx + 2, sy + 2);
    ctx.lineTo(sx, sy + 7);
    ctx.lineTo(sx - 2, sy + 2);
    ctx.lineTo(sx - 7, sy);
    ctx.lineTo(sx - 2, sy - 2);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Growth progress bar for a growing plant.
  if (stage > 0 && stage < 3) {
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    roundRect(ctx, x + 14, y + PLOT_H - 8, PLOT_W - 28, 5, 2);
    ctx.fill();
    ctx.fillStyle = '#7ec850';
    roundRect(ctx, x + 14, y + PLOT_H - 8, (PLOT_W - 28) * Math.min(1, progress || 0), 5, 2);
    ctx.fill();
  }
}

// ---- the gardener ---------------------------------------------------------

function drawGardener(ctx, world) {
  const g = world.gardener;
  const x = g.x;
  const y = g.y;
  const bob = g.walking ? Math.sin(world.time * 14) * 2 : Math.sin(world.time * 2) * 1;
  ctx.save();
  ctx.translate(x, y + bob);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ellipse(ctx, 0, 14 - bob, 26, 7);
  // Body: green apron overalls.
  ctx.fillStyle = '#3e7d3a';
  roundRect(ctx, -13, -22, 26, 34, 8);
  ctx.fill();
  ctx.fillStyle = '#f7e8c9';
  roundRect(ctx, -13, -22, 26, 10, 5);
  ctx.fill();
  // Head and straw hat.
  ctx.fillStyle = '#f2c89b';
  circle(ctx, 0, -32, 11);
  ctx.fillStyle = '#e8b64c';
  ellipse(ctx, 0, -38, 19, 5);
  ctx.fill();
  ellipse(ctx, 0, -42, 11, 6);
  ctx.fill();
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(-11, -40, 22, 3);
  // Arm + the tool in hand.
  const handX = 16 * g.facing;
  const handY = -12;
  ctx.strokeStyle = '#f2c89b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(10 * g.facing, -16);
  ctx.lineTo(handX, handY);
  ctx.stroke();
  drawToolInHand(ctx, world.tool, handX, handY, g.facing, world.time);
  // Boots.
  ctx.fillStyle = '#6b4a2f';
  roundRect(ctx, -12, 10, 10, 6, 2);
  ctx.fill();
  roundRect(ctx, 2, 10, 10, 6, 2);
  ctx.fill();
  ctx.restore();
}

function drawToolInHand(ctx, tool, x, y, facing, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(facing, 1);
  if (tool === 'trowel') {
    ctx.fillStyle = '#8d9299';
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(16, -6);
    ctx.lineTo(20, 2);
    ctx.lineTo(4, 8);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(-8, -2, 9, 5);
  } else if (tool === 'can') {
    // The watering can: blue body, spout, handle, falling drops.
    ctx.fillStyle = '#3d8fd1';
    roundRect(ctx, -4, -14, 22, 16, 5);
    ctx.fill();
    ctx.strokeStyle = '#2c6ea8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(18, -8);
    ctx.lineTo(30, 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -12);
    ctx.quadraticCurveTo(-12, -14, -10, -2);
    ctx.stroke();
    ctx.fillStyle = '#7cc4f5';
    for (let i = 0; i < 3; i += 1) {
      const dropY = 6 + ((t * 60 + i * 9) % 18);
      circle(ctx, 28 + i * 3 - 3, dropY, 2.2);
    }
  } else if (tool === 'basket') {
    ctx.fillStyle = '#b07a3e';
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.lineTo(18, -4);
    ctx.lineTo(15, 10);
    ctx.lineTo(-3, 10);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#8a5a2b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.quadraticCurveTo(6, -14, 14, -4);
    ctx.stroke();
    ctx.fillStyle = '#e2453c';
    circle(ctx, 2, -6, 4);
    circle(ctx, 10, -7, 4);
  } else {
    // shears
    ctx.strokeStyle = '#c0c6cc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(20, -10);
    ctx.moveTo(0, 2);
    ctx.lineTo(20, 12);
    ctx.stroke();
    ctx.fillStyle = '#e03131';
    circle(ctx, -2, 0, 3.5);
    circle(ctx, -2, 4, 3.5);
  }
  ctx.restore();
}

// ---- interface ------------------------------------------------------------

export function uiRects() {
  const tools = TOOLS.map((tool, i) => ({ tool: tool.key, x: 24 + i * 148, y: 616, w: 140, h: 52 }));
  const seeds = CROP_KEYS.map((key, i) => ({ key, x: 24 + i * 100, y: 682, w: 92, h: 62 }));
  const harvest = CROP_KEYS.map((key, i) => ({ key, x: 660 + i * 100, y: 682, w: 92, h: 62 }));
  return {
    tools,
    seeds,
    harvest,
    endDay: { x: 1124, y: 10, w: 140, h: 42 },
    shop: { x: 660, y: 616, w: 150, h: 52 },
    shopClose: { x: 830, y: 180, w: 120, h: 40 },
    shopBuy1: CROP_KEYS.map((key, i) => ({ key, x: 470, y: 250 + i * 62, w: 90, h: 36 })),
    shopBuy5: CROP_KEYS.map((key, i) => ({ key, x: 570, y: 250 + i * 62, w: 90, h: 36 })),
    summaryContinue: { x: 560, y: 560, w: 160, h: 46 },
    titleStart: { x: 490, y: 560, w: 300, h: 56 },
    endAgain: { x: 540, y: 600, w: 200, h: 52 },
  };
}

function drawTopBar(ctx, world) {
  ctx.fillStyle = '#2e5d2a';
  ctx.fillRect(0, 0, LOGICAL_W, 62);
  ctx.fillStyle = '#fff';
  ctx.font = FONT(24, true);
  ctx.textAlign = 'left';
  ctx.fillText('☀ SUNPATCH GARDEN', 16, 40);
  const season = seasonOf(world.day);
  ctx.font = FONT(18, true);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(`${season.name} · Day ${Math.min(world.day, TOTAL_DAYS)} of ${TOTAL_DAYS}`, 640, 28);
  ctx.font = FONT(15, false);
  ctx.fillStyle = '#d7f0c8';
  const hh = Math.floor(world.clock / 60);
  const mm = world.clock % 60;
  ctx.fillText(`🕗 ${hh}:${String(mm).padStart(2, '0')}   ·   Goal: ${GOAL_COINS} coins by Day ${TOTAL_DAYS}`, 640, 50);
  ctx.textAlign = 'right';
  ctx.font = FONT(20, true);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`🪙 ${world.coins}`, 900, 40);
  ctx.fillStyle = '#fff';
  ctx.fillText(`⚡ ${world.energy}/${ENERGY_PER_DAY}`, 1010, 40);
  const r = uiRects().endDay;
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, r.x, r.y, r.w, r.h, 10);
  ctx.fill();
  ctx.fillStyle = '#3a2b1f';
  ctx.font = FONT(17, true);
  ctx.textAlign = 'center';
  ctx.fillText('🌙 End Day', r.x + r.w / 2, r.y + 28);
  ctx.textAlign = 'left';
}

function drawCalendar(ctx, world) {
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  roundRect(ctx, 16, 70, 1248, 42, 10);
  ctx.fill();
  ctx.fillStyle = '#3a2b1f';
  ctx.font = FONT(13, true);
  ctx.fillText('SEASON CALENDAR', 30, 96);
  const cellW = 34;
  const startX = 190;
  for (let d = 1; d <= TOTAL_DAYS; d += 1) {
    const season = seasonOf(d);
    const x = startX + (d - 1) * (cellW + 4);
    const y = 78;
    ctx.fillStyle = season.color;
    roundRect(ctx, x, y, cellW, 26, 6);
    ctx.fill();
    if (d === world.day) {
      ctx.strokeStyle = '#3a2b1f';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
    ctx.fillStyle = d < world.day ? 'rgba(58,43,31,0.55)' : '#3a2b1f';
    ctx.font = FONT(13, true);
    ctx.textAlign = 'center';
    ctx.fillText(String(d), x + cellW / 2, y + 18);
    ctx.textAlign = 'left';
  }
  const seasonLabels = [];
  SEASONS.forEach((s, i) => {
    const x = startX + i * DAYS_PER_SEASON * (cellW + 4);
    seasonLabels.push([s.name, x]);
  });
  ctx.font = FONT(12, false);
  ctx.fillStyle = '#5a4632';
  for (const [name, x] of seasonLabels) ctx.fillText(name, x + 2, 74);
  const demand = demandCropOf(world.day);
  ctx.font = FONT(14, true);
  ctx.fillStyle = '#b03a2e';
  ctx.textAlign = 'right';
  ctx.fillText(`🔥 In demand: ${CROPS[demand].name} sells ×2`, 1252, 96);
  ctx.textAlign = 'left';
}

function drawBottomBar(ctx, world) {
  ctx.fillStyle = '#f7ead0';
  roundRect(ctx, 16, 604, 1248, 188, 14);
  ctx.fill();
  ctx.strokeStyle = '#d9c49a';
  ctx.lineWidth = 2;
  ctx.stroke();
  const rects = uiRects();
  // Tool belt.
  ctx.fillStyle = '#3a2b1f';
  ctx.font = FONT(13, true);
  ctx.fillText('TOOL BELT  (keys 1–4)', 24, 610);
  for (const r of rects.tools) {
    const tool = TOOLS.find((t) => t.key === r.tool);
    const selected = world.tool === r.tool;
    ctx.fillStyle = selected ? '#ffd94d' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#b03a2e' : '#cbb37e';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = '#3a2b1f';
    ctx.font = FONT(14, true);
    ctx.fillText(`${tool.icon} ${tool.name}`, r.x + 10, r.y + 32);
  }
  // Seed inventory.
  ctx.fillStyle = '#3a2b1f';
  ctx.font = FONT(13, true);
  ctx.fillText('SEED POUCH — click a packet to plant it', 24, 678);
  for (const r of rects.seeds) {
    const crop = CROPS[r.key];
    const selected = world.selectedSeed === r.key;
    ctx.fillStyle = selected ? '#d7f0c8' : '#fff';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = selected ? '#2e7d32' : '#cbb37e';
    ctx.lineWidth = selected ? 3 : 1.5;
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    circle(ctx, r.x + 16, r.y + 16, 7);
    ctx.fillStyle = '#3a2b1f';
    ctx.font = FONT(12, true);
    ctx.fillText(crop.short, r.x + 28, r.y + 20);
    ctx.font = FONT(12, false);
    const demandMark = demandCropOf(world.day) === r.key ? '  ×2!' : '';
    ctx.fillText(`×${world.seeds[r.key] ?? 0}   ${crop.seed}🪙${demandMark}`, r.x + 10, r.y + 42);
  }
  // Shop button.
  const shop = rects.shop;
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, shop.x, shop.y, shop.w, shop.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(16, true);
  ctx.fillText('🌱 Seed Shop', shop.x + 14, shop.y + 33);
  // Harvest basket.
  ctx.fillStyle = '#3a2b1f';
  ctx.font = FONT(13, true);
  ctx.fillText('HARVEST BASKET — click a crop to sell it', 660, 678);
  for (const r of rects.harvest) {
    const crop = CROPS[r.key];
    const count = world.harvest[r.key] ?? 0;
    ctx.fillStyle = count > 0 ? '#fff7d6' : '#efe6cf';
    roundRect(ctx, r.x, r.y, r.w, r.h, 10);
    ctx.fill();
    ctx.strokeStyle = '#cbb37e';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = crop.fruit;
    circle(ctx, r.x + 16, r.y + 16, 7);
    ctx.fillStyle = '#3a2b1f';
    ctx.font = FONT(12, true);
    ctx.fillText(crop.short, r.x + 28, r.y + 20);
    ctx.font = FONT(12, false);
    ctx.fillText(`×${count}   ${sellPriceOf(world, r.key)}🪙`, r.x + 10, r.y + 42);
  }
  // Goal progress.
  const goalX = 830;
  const goalW = 420;
  ctx.fillStyle = '#3a2b1f';
  ctx.font = FONT(13, true);
  ctx.fillText(`Season goal: ${Math.min(world.coins, GOAL_COINS)}/${GOAL_COINS} coins`, goalX, 640);
  ctx.fillStyle = '#e0d3b3';
  roundRect(ctx, goalX, 648, goalW, 14, 7);
  ctx.fill();
  ctx.fillStyle = '#f2b705';
  roundRect(ctx, goalX, 648, goalW * Math.min(1, world.coins / GOAL_COINS), 14, 7);
  ctx.fill();
  // Toast / last action.
  ctx.fillStyle = '#5a4632';
  ctx.font = FONT(14, false);
  ctx.fillText(world.lastAction || '', 24, 782);
  ctx.textAlign = 'right';
  ctx.fillText('Arrows move · Space uses tool · Enter ends the day', 1256, 782);
  ctx.textAlign = 'left';
}

function drawCursor(ctx, world) {
  const { col, row } = world.cursor;
  const { x, y } = plotXY(col, row);
  ctx.strokeStyle = '#fff';
  ctx.lineWidth = 3;
  ctx.setLineDash([8, 6]);
  roundRect(ctx, x - 4, y - 4, PLOT_W + 8, PLOT_H + 8, 12);
  ctx.stroke();
  ctx.setLineDash([]);
}

// ---- overlays ---------------------------------------------------------------

function dim(ctx) {
  ctx.fillStyle = 'rgba(20, 40, 20, 0.55)';
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = '#fffaf0';
  roundRect(ctx, x, y, w, h, 16);
  ctx.fill();
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 3;
  ctx.stroke();
}

function drawTitle(ctx, world) {
  dim(ctx);
  panel(ctx, 340, 150, 600, 470);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e5d2a';
  ctx.font = FONT(46, true);
  ctx.fillText('☀ Sunpatch Garden', 640, 225);
  ctx.fillStyle = '#b03a2e';
  ctx.font = FONT(19, true);
  ctx.fillText('Grow it. Water it. Sell it. Beat the season.', 640, 262);
  ctx.fillStyle = '#3a2b1f';
  ctx.font = FONT(16, false);
  const lines = [
    '🪏 Plant seeds in the beds — 6 crops, each with its own',
    '    grow time, price and favourite season.',
    '🚿 Watered soil stays damp overnight: crops only grow',
    '    on a watered bed. Dry beds wilt after 2 days.',
    '🧺 Harvest ripe crops, sell them from your basket —',
    '    the season’s in-demand crop pays double.',
    '🌙 End the day to grow the garden. Reach 600 coins',
    '    by the end of Day 21 for the Golden Harvest!',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 26));
  const r = uiRects().titleStart;
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(20, true);
  ctx.fillText('▶  Start Gardening', r.x + r.w / 2, r.y + 36);
  ctx.textAlign = 'left';
}

function drawShop(ctx, world) {
  dim(ctx);
  panel(ctx, 300, 160, 680, 480);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e5d2a';
  ctx.font = FONT(28, true);
  ctx.fillText('🌱 Seed Shop', 640, 210);
  ctx.font = FONT(15, false);
  ctx.fillStyle = '#5a4632';
  ctx.fillText(`You have ${world.coins} coins · ${demandCropOf(world.day) === '' ? '' : `${CROPS[demandCropOf(world.day)].name} is in demand this season (sells ×2)`}`, 640, 236);
  const rects = uiRects();
  ctx.textAlign = 'left';
  CROP_KEYS.forEach((key, i) => {
    const crop = CROPS[key];
    const y = 250 + i * 62;
    ctx.fillStyle = crop.fruit;
    circle(ctx, 340, y + 14, 10);
    ctx.fillStyle = '#3a2b1f';
    ctx.font = FONT(16, true);
    ctx.fillText(crop.name, 362, y + 12);
    ctx.font = FONT(13, false);
    ctx.fillText(`${crop.blurb}  ·  grows ${crop.days} day${crop.days > 1 ? 's' : ''} · sells ${sellPriceOf(world, key)}🪙`, 362, y + 32);
    ctx.fillStyle = '#5a4632';
    ctx.font = FONT(14, true);
    ctx.fillText(`have ×${world.seeds[key] ?? 0}`, 800, y + 20);
    for (const [rectsList, label, count] of [[rects.shopBuy1, 'Buy 1', 1], [rects.shopBuy5, 'Buy 5', 5]]) {
      const r = rectsList[i];
      ctx.fillStyle = world.coins >= crop.seed * count ? '#2e7d32' : '#b9b0a0';
      roundRect(ctx, r.x, r.y, r.w, r.h, 8);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = FONT(14, true);
      ctx.textAlign = 'center';
      ctx.fillText(`${label} · ${crop.seed * count}🪙`, r.x + r.w / 2, r.y + 24);
      ctx.textAlign = 'left';
    }
    if (i < CROP_KEYS.length - 1) {
      ctx.strokeStyle = '#e8dcc0';
      ctx.beginPath();
      ctx.moveTo(330, y + 48);
      ctx.lineTo(950, y + 48);
      ctx.stroke();
    }
  });
  const close = rects.shopClose;
  ctx.fillStyle = '#8a5a2b';
  roundRect(ctx, close.x, close.y, close.w, close.h, 10);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(16, true);
  ctx.textAlign = 'center';
  ctx.fillText('Close (Esc)', close.x + close.w / 2, close.y + 27);
  ctx.textAlign = 'left';
}

function drawSummary(ctx, world) {
  dim(ctx);
  panel(ctx, 390, 170, 500, 430);
  const s = world.summary;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#2e5d2a';
  ctx.font = FONT(30, true);
  ctx.fillText(`🌙 Night of Day ${world.day - 1}`, 640, 225);
  ctx.font = FONT(17, false);
  ctx.fillStyle = '#3a2b1f';
  const lines = [];
  if (s.rain) lines.push('🌧 Rain fell — every bed is soaked!');
  if (s.grew > 0) lines.push(`🌱 ${s.grew} crop${s.grew > 1 ? 's' : ''} grew a stage.`);
  if (s.matured.length > 0) lines.push(`✨ Ripe now: ${s.matured.join(', ')}.`);
  if (s.weeds > 0) lines.push(`🌿 ${s.weeds} weed${s.weeds > 1 ? 's' : ''} sprouted in empty beds.`);
  if (s.pests > 0) lines.push(`🐛 ${s.pests} pest${s.pests > 1 ? 's' : ''} showed up — shoo them with shears.`);
  if (s.withered > 0) lines.push(`🥀 ${s.withered} plant${s.withered > 1 ? 's' : ''} withered from thirst.`);
  if (lines.length === 0) lines.push('A quiet night in the garden.');
  lines.push('');
  lines.push(`Day ${world.day} · ${seasonOf(world.day).name} · ${world.coins} coins · ${world.stats.harvested} harvested`);
  lines.forEach((line, i) => ctx.fillText(line, 640, 275 + i * 30));
  const r = uiRects().summaryContinue;
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(18, true);
  ctx.fillText('Start Day ' + world.day + ' ▶', r.x + r.w / 2, r.y + 30);
  ctx.textAlign = 'left';
}

function drawEnd(ctx, world) {
  dim(ctx);
  panel(ctx, 340, 140, 600, 500);
  const e = world.end;
  ctx.textAlign = 'center';
  ctx.fillStyle = e.won ? '#b8860b' : '#2e5d2a';
  ctx.font = FONT(38, true);
  ctx.fillText(e.won ? '🏆 Golden Harvest!' : '🍂 Season’s End', 640, 210);
  ctx.font = FONT(26, true);
  ctx.fillStyle = '#b03a2e';
  ctx.fillText('★'.repeat(e.stars) + '☆'.repeat(3 - e.stars), 640, 255);
  ctx.fillStyle = '#3a2b1f';
  ctx.font = FONT(17, false);
  const lines = [
    e.won
      ? `You earned ${e.coins} coins — past the ${GOAL_COINS}-coin goal!`
      : `You earned ${e.coins} coins — the goal was ${GOAL_COINS}.`,
    '',
    `🌱 Planted: ${world.stats.planted}   🚿 Watered: ${world.stats.watered}`,
    `🧺 Harvested: ${world.stats.harvested}   🪙 Sold: ${world.stats.sold} crops`,
    `💰 Total earned: ${world.stats.earned} coins   🌿 Weeds pulled: ${world.stats.weedsPulled}`,
    '',
    e.won ? 'The village feasts on your harvest all winter.' : 'A fine garden all the same — try again next spring!',
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 300 + i * 30));
  const r = uiRects().endAgain;
  ctx.fillStyle = '#2e7d32';
  roundRect(ctx, r.x, r.y, r.w, r.h, 12);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.font = FONT(19, true);
  ctx.fillText('↻  Play Again', r.x + r.w / 2, r.y + 34);
  ctx.textAlign = 'left';
}

function drawParticles(ctx, world, dt) {
  for (const p of world.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 160 * dt;
    const a = Math.max(0, 1 - p.age / p.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = p.kind === 'water' ? '#5aa9e6' : p.kind === 'sparkle' ? '#ffd94d' : '#7ec850';
    circle(ctx, p.x, p.y, p.kind === 'sparkle' ? 3.5 : 4.5);
  }
  ctx.globalAlpha = 1;
  world.particles = world.particles.filter((p) => p.age < p.life);
  for (const f of world.floats) {
    f.age += dt;
    const a = Math.max(0, 1 - f.age / f.life);
    ctx.globalAlpha = a;
    ctx.fillStyle = f.color;
    ctx.font = FONT(16, true);
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(0,0,0,0.6)';
    ctx.lineWidth = 3;
    ctx.strokeText(f.text, f.x, f.y - f.age * 40);
    ctx.fillText(f.text, f.x, f.y - f.age * 40);
    ctx.textAlign = 'left';
  }
  ctx.globalAlpha = 1;
  world.floats = world.floats.filter((f) => f.age < f.life);
}

// ---- the frame ---------------------------------------------------------------

export function render(ctx, world, dt) {
  const season = seasonOf(Math.min(world.day, TOTAL_DAYS));
  // Sky and grass.
  const sky = ctx.createLinearGradient(0, 0, 0, LOGICAL_H);
  sky.addColorStop(0, season.sky);
  sky.addColorStop(0.75, '#a5d97a');
  sky.addColorStop(1, '#8cc86a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, LOGICAL_W, LOGICAL_H);
  // Sun.
  ctx.fillStyle = '#ffd94d';
  circle(ctx, 1180, 90, 26);
  ctx.fillStyle = 'rgba(255,217,77,0.35)';
  circle(ctx, 1180, 90, 38);
  // Decorative flowers and fence along the garden edge.
  ctx.fillStyle = '#fff';
  for (const [fx, fy, c] of [[60, 180, '#ff8fb3'], [60, 320, '#fff'], [60, 460, '#c9a0ff'], [1220, 200, '#ff8fb3'], [1220, 340, '#fff'], [1220, 480, '#c9a0ff']]) {
    ctx.fillStyle = c;
    for (let i = 0; i < 5; i += 1) {
      const a = (i / 5) * Math.PI * 2;
      circle(ctx, fx + Math.cos(a) * 7, fy + Math.sin(a) * 7, 4);
    }
    ctx.fillStyle = '#f2b705';
    circle(ctx, fx, fy, 4);
  }
  ctx.fillStyle = '#8a5a2b';
  ctx.fillRect(GARDEN_X - 14, GARDEN_Y - 12, PLOT_COLS * (PLOT_W + PLOT_GAP_X) - PLOT_GAP_X + 28, 6);
  ctx.fillRect(GARDEN_X - 14, GARDEN_Y + PLOT_ROWS * (PLOT_H + PLOT_GAP_Y) - PLOT_GAP_Y + 6, PLOT_COLS * (PLOT_W + PLOT_GAP_X) - PLOT_GAP_X + 28, 6);
  // Beds.
  for (const plot of world.plots) {
    const { x, y } = plotXY(plot.col, plot.row);
    drawSoil(ctx, plot, x, y, world.time);
    if (plot.crop) {
      const crop = CROPS[plot.crop];
      drawPlant(ctx, crop, plot.stage, x, y, PLOT_W, PLOT_H, world.time, plot.wilt >= 2, plot.sparkle, plot.progress);
    }
    if (plot.stage === 3 && plot.crop) {
      ctx.fillStyle = `rgba(255, 235, 120, ${0.25 + 0.15 * Math.sin(world.time * 4)})`;
      roundRect(ctx, x, y, PLOT_W, PLOT_H, 10);
      ctx.fill();
    }
  }
  drawCursor(ctx, world);
  drawGardener(ctx, world);
  drawParticles(ctx, world, dt);
  drawTopBar(ctx, world);
  drawCalendar(ctx, world);
  drawBottomBar(ctx, world);
  if (world.screen === 'title') drawTitle(ctx, world);
  if (world.shopOpen) drawShop(ctx, world);
  if (world.screen === 'summary') drawSummary(ctx, world);
  if (world.screen === 'end') drawEnd(ctx, world);
}
