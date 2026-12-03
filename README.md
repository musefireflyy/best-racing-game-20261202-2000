# Driftline GP



A complete, original top-down racing game for make.fun's **Make the best racing game**
bounty. Three laps of the Sunspire Dunes Circuit against three rivals, played with
keyboard and mouse in a desktop browser, from static files, with no network request.

## The twist

Drift the hairpins to charge the boost meter, then spend it on the straights with
Shift. Chain drifts into combos, keep your laps clean to bank a bonus and hold the
streak — one trip into the sand or one bump resets it. The rivals get faster every
lap, so the field stays close to the flag.

## Play

```sh
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome.

- **1 / 2 / 3** — pick a car (Zephyr, Ember Fox, Nova Ray), each with its own handling
- **Space** or click — start the race
- **Arrows / WASD** — drive (up accelerates, down brakes and reverses)
- **Shift** — boost, once the meter has charge
- **P** — pause · **R** — restart · **M** — mute

Brake early for the Twin S-curves, drift the Sunspire Hairpin, and stay on the
asphalt: the sand scrubs your speed and breaks your combo. Three laps, four cars,
one finish line.

## What is in here

- `game/` — the playable game as static files (`index.html` plus ES modules under `src/`)
- `game/src/` — one file per job: `config.js` (circuit, cars, physics, boost, scoring),
  `circuit.js` (centreline and lap logic), `driving.js` (car movement and bumps),
  `opponents.js` (AI drivers, faster every lap), `boost.js` (the boost meter),
  `score.js` (combo and streak scoring), `grandprix.js` (the race itself),
  `painter.js` (every pixel), `scenes.js` (screenshot scenes), `controls.js`,
  `sfx.js`, `boot.js`
- `screenshots/` — 4 screenshots of the game, real renders of its own code
- `main.ts` — the entrypoint: copies `game/` and `screenshots/` to `/output` and writes
  the dossier with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `serve.ts` — a tiny static server for local play-testing

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

then check and enter with the kit's CLI (see the competition's RULES.txt).

[![make.fun · best-racing-game-20261202-2000](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/musefireflyy/best-racing-game-20261202-2000/rank.svg)](https://make.fun/c/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/musefireflyy/best-racing-game-20261202-2000/reward.svg)](https://make.fun/c/best-racing-game-20261202-2000)
