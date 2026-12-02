# ☀ Sunpatch Garden

[![Sunpatch Garden](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Rank](https://make.fun/badge/best-gardening-game-20261201-2200/Auuuaa/best-gardening-game-20261201-2200-entry/rank.svg)](https://make.fun/c/best-gardening-game-20261201-2200/rounds/board?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![Reward](https://make.fun/badge/best-gardening-game-20261201-2200/Auuuaa/best-gardening-game-20261201-2200-entry/reward.svg)](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Sunpatch Garden** — grow it, water it, sell it. A complete gardening game that plays offline in a desktop browser from static files. Built for the [Make the best gardening game](https://make.fun/c/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) bounty on make.fun.

Referral code: `j8zsssgk`

## How to play

You inherit a sunny patch of 20 beds and 21 days — Spring, Summer and Autumn, 7 days each. Reach **600 coins by the end of Day 21** for the Golden Harvest.

- **🪏 Plant** — pick a seed from your pouch and click an empty bed. Six original crops, each with its own grow time, price and favourite season: Ruby Radish (2 days), Amber Carrot (3), Sun Tomato (4), Gold Corn (5), Moon Pumpkin (6) and Star Berry (4, regrows once after harvest).
- **🚿 Water** — crops only grow on a watered bed, and soil moisture carries between days. A dry bed wilts after 2 days. Rain sometimes waters everything for free.
- **🧺 Harvest** — ripe crops glow. Click them with the basket, then sell from your harvest basket. Each season one crop is **in demand and pays double**.
- **✂️ Shears** — pull weeds that choke empty beds and shoo away pests.
- **🌙 End the day** — the garden grows overnight. Weeds sprout, rain may fall, pests may appear.

Every action costs energy (14 a day) and advances the clock. When energy runs out, end the day and rest.

## Controls

- **Mouse:** click a bed to use the current tool · click the tool belt, a seed packet, a harvest crop, the Seed Shop or End Day.
- **Keyboard:** Arrow keys / WASD move the cursor · `Space` uses the tool · `1–4` pick a tool · `Q`/`E` cycle seeds · `B` opens the shop · `Enter` ends the day · `Esc` closes the shop.

## Run it

```sh
node serve.ts        # serves game/ at http://localhost:8080
```

No build step, no network requests, no libraries — plain HTML, CSS-free canvas art and ES modules, with synthesized WebAudio sounds.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

## Layout

| File | Job |
| --- | --- |
| `game/index.html` | The page and canvas |
| `game/src/config.js` | Crops, seasons and all tuning numbers |
| `game/src/random.js` | Seeded random numbers |
| `game/src/world.js` | Garden state and rules |
| `game/src/input.js` | Mouse and keyboard controls |
| `game/src/render.js` | All canvas drawing |
| `game/src/audio.js` | Synthesized sounds |
| `game/src/shots.js` | Screenshot scenes (real play, autopiloted) |
| `game/src/main.js` | Boot and game loop |
| `main.ts` | The hand-in program |
| `vendor/makefun-game.ts` | The kit's dossier library, unchanged |
