# Emberwood — Survive the Night

[![Best Survival Game](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Rank](https://make.fun/badge/best-survival-game-20261130-2200/fulede9394/makefun-survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![Reward](https://make.fun/badge/best-survival-game-20261130-2200/fulede9394/makefun-survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original 2D canvas survival game, entered in the [best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200) on make.fun.

You wake in Emberwood forest with an axe, an empty stomach, and one goal: **survive until dawn of Day 2**. Gather wood, stone, and berries by day; build a campfire, walls, and torches; eat to keep hunger at bay; and fight off the wolves that hunt after dark. A campfire heals you and keeps wolves circling at a distance — but hunger never stops ticking.

## How to play

- **WASD / arrows** — move
- **E** — gather (chop trees, mine stone, pick berries)
- **Click / Space** — swing the axe at wolves
- **1** — build campfire (5 wood + 3 stone) · **2** — wooden wall (4 wood) · **3** — torch (2 wood + 1 berry)
- **4 / Q** — eat berries (+30 hunger, +5 health)
- **P** — pause · **R** — restart after winning or losing

## Running it

Static files, no build step, no network. Serve `game/` with any static server and open `game/index.html` in a desktop browser, e.g. `python3 -m http.server` inside `game/`.

## Layout

- `game/index.html` + `game/src/` — the game (`config.js` tuning, `world.js` terrain/day-night, `player.js` movement/backpack, `threats.js` wolves, `hud.js` HUD/screens, `audio.js` WebAudio synth, `main.js` loop/rendering, `shots.js` screenshot presets)
- `screenshots/` — real renders of the game (title, daytime gathering, night wolves, campfire base)
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

## License

MIT — see [LICENSE](LICENSE).
