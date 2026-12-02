// Sunpatch Garden — tuning and crop catalogue.
// Every number the rules use lives here, so balancing the game means
// editing this file and nothing else.
export const LOGICAL_W = 1280;
export const LOGICAL_H = 800;

export const PLOT_COLS = 5;
export const PLOT_ROWS = 4;
export const PLOT_W = 168;
export const PLOT_H = 102;
export const PLOT_GAP_X = 16;
export const PLOT_GAP_Y = 14;
export const GARDEN_X = 172;
export const GARDEN_Y = 128;

export const DAYS_PER_SEASON = 7;
export const SEASONS = [
  { key: 'spring', name: 'Spring', color: '#7ec850', sky: '#bfe8a8', demand: 'carrot' },
  { key: 'summer', name: 'Summer', color: '#f2b705', sky: '#ffe9a8', demand: 'tomato' },
  { key: 'autumn', name: 'Autumn', color: '#e8862e', sky: '#f7c98b', demand: 'pumpkin' },
];
export const TOTAL_DAYS = SEASONS.length * DAYS_PER_SEASON; // 21 days

export const START_COINS = 40;
export const GOAL_COINS = 600;
export const ENERGY_PER_DAY = 14;
export const DAY_START_MINUTES = 8 * 60;
export const MINUTES_PER_ACTION = 45;

export const WATER_PER_CAN = 100;
export const WATER_USED_PER_NIGHT = 35;
export const WILT_DRY_NIGHTS = 2;
export const WEED_CHANCE_PER_EMPTY_PLOT = 0.16;
export const RAIN_CHANCE_PER_NIGHT = 0.28;
export const PEST_CHANCE_PER_NIGHT = 0.12;

// Crop catalogue: grow days, seed price, sell price, favourite season.
// A crop planted in its favourite season grows one day faster.
export const CROPS = {
  radish: {
    key: 'radish', name: 'Ruby Radish', short: 'Radish', seed: 4, sell: 9,
    days: 2, season: 'any', leaf: '#3f9e4d', fruit: '#e2453c',
    blurb: 'Quick and crunchy. Ready in 2 days.',
  },
  carrot: {
    key: 'carrot', name: 'Amber Carrot', short: 'Carrot', seed: 6, sell: 14,
    days: 3, season: 'spring', leaf: '#57a83c', fruit: '#f08a1d',
    blurb: 'Sweet spring roots. Spring favourite.',
  },
  tomato: {
    key: 'tomato', name: 'Sun Tomato', short: 'Tomato', seed: 10, sell: 26,
    days: 4, season: 'summer', leaf: '#2f7d32', fruit: '#e03131',
    blurb: 'Sun-loving vines. Summer favourite.',
  },
  corn: {
    key: 'corn', name: 'Gold Corn', short: 'Corn', seed: 12, sell: 32,
    days: 5, season: 'summer', leaf: '#4c9a3f', fruit: '#f2c230',
    blurb: 'Tall golden stalks. Big payday.',
  },
  pumpkin: {
    key: 'pumpkin', name: 'Moon Pumpkin', short: 'Pumpkin', seed: 16, sell: 45,
    days: 6, season: 'autumn', leaf: '#3d7a33', fruit: '#e8862e',
    blurb: 'Slow giant. Autumn favourite.',
  },
  berry: {
    key: 'berry', name: 'Star Berry', short: 'Berry', seed: 14, sell: 38,
    days: 4, season: 'any', leaf: '#2e7d32', fruit: '#8a4fd0',
    blurb: 'Regrows once after harvest.',
    regrowDays: 2,
  },
};
export const CROP_KEYS = Object.keys(CROPS);

export const TOOLS = [
  { key: 'trowel', name: 'Trowel', icon: '🪏', hint: 'Plant seeds' },
  { key: 'can', name: 'Watering Can', icon: '🚿', hint: 'Water a bed' },
  { key: 'basket', name: 'Harvest Basket', icon: '🧺', hint: 'Harvest ripe crops' },
  { key: 'shears', name: 'Shears', icon: '✂️', hint: 'Pull weeds & pests' },
];
