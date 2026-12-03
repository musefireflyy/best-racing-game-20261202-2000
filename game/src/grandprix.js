// The race itself: the cars on the grid, the countdown, the laps, the boost meters,
// the combo score, the dust and the skid marks. The live game and the screenshot
// scenes both drive this one object, so a screenshot shows a real race, not a posed
// picture.
import { COUNTDOWN_SECONDS, LAPS, PLAYER_CARS, RIVAL_CARS, VIEW } from './config.js';
import { makeRng } from './rng.js';
import { gridSpot } from './circuit.js';
import { makeCar, noseSpeed, nudgeCars, standingOrder, stepCar } from './driving.js';
import { makeBoost, stepBoost } from './boost.js';
import { bankChain, breakCombo, cleanLapBonus, makeScore, stepScore } from './score.js';
import { steerPilot, steerRival } from './opponents.js';

const RIVAL_NUMBERS = ['12', '23', '44'];
const MAX_SKIDS = 420;
const MAX_PARTICLES = 240;

/** A fresh race: the circuit, the scenery, the cars, the boost meters and the clock. */
export function createGrandPrix(circuit, scenery) {
  const race = {
    circuit,
    scenery,
    cars: [],
    player: null,
    score: makeScore(),
    boosts: new Map(),
    particles: [],
    skids: [],
    camera: { x: 0, y: 0, zoom: 0.5 },
    raceTime: 0,
    countdownT: COUNTDOWN_SECONDS,
    finishPlayed: false,
    rng: makeRng(1),
    prevSpot: new Map(),
    playerWasOff: false,
    playerBoostWasLit: false,
  };

  function fitCamera() {
    const b = circuit.bounds;
    const cx = (b.minX + b.maxX) / 2;
    const cy = (b.minY + b.maxY) / 2;
    const zoom = Math.min((VIEW.width - 80) / (b.maxX - b.minX), (VIEW.height - 80) / (b.maxY - b.minY));
    race.camera = { x: cx, y: cy, zoom };
  }

  function followCamera(dt) {
    const p = race.player;
    const lead = 0.25;
    const tx = p.x + p.vx * lead;
    const ty = p.y + p.vy * lead;
    const k = 1 - Math.exp(-4.5 * dt);
    race.camera.x += (tx - race.camera.x) * k;
    race.camera.y += (ty - race.camera.y) * k;
    race.camera.zoom += (0.85 - race.camera.zoom) * k;
  }

  /** Put every car on the grid for a new race with `playerDef`, from `seed`. */
  race.reset = function reset(playerDef, seed) {
    race.rng = makeRng(seed);
    race.cars = [];
    race.boosts = new Map();
    RIVAL_CARS.forEach((def, i) => {
      const car = makeCar(def, gridSpot(circuit, i));
      car.number = RIVAL_NUMBERS[i];
      race.cars.push(car);
      race.boosts.set(car, makeBoost());
    });
    const player = makeCar(playerDef, gridSpot(circuit, 3));
    player.number = '7';
    player.isPlayer = true;
    race.player = player;
    race.cars.push(player);
    race.boosts.set(player, makeBoost());
    race.score = makeScore();
    race.particles = [];
    race.skids = [];
    race.raceTime = 0;
    race.countdownT = COUNTDOWN_SECONDS;
    race.finishPlayed = false;
    race.prevSpot = new Map();
    race.playerWasOff = false;
    race.playerBoostWasLit = false;
    for (const car of race.cars) race.prevSpot.set(car, { x: car.x, y: car.y });
    fitCamera();
  };

  /** Step the countdown; returns true on GO. */
  race.stepCountdown = function stepCountdown(dt) {
    race.countdownT -= dt;
    return race.countdownT <= 0;
  };

  /** The player's boost meter, for the HUD. */
  race.playerBoost = function playerBoost() {
    return race.boosts.get(race.player);
  };

  /** Step the race by `dt`. `playerInput` steers the player; pass null and the pilot does. */
  race.stepRace = function stepRace(dt, playerInput, audio) {
    race.raceTime += dt;
    const prevLap = race.player.lap;
    const prevFinished = race.player.finished;

    // The player's boost: drift charges it, Shift lights it.
    const pBoost = race.boosts.get(race.player);
    const input = playerInput ?? steerPilot(race.player, circuit, race.rng, pBoost);
    stepBoost(pBoost, race.player.drifting, Boolean(input.boost), dt);
    race.player.boosting = pBoost.lit;
    stepCar(race.player, input, dt, circuit, race.raceTime);

    for (const car of race.cars) {
      if (car === race.player) continue;
      const b = race.boosts.get(car);
      const rivalInput = steerRival(car, circuit, race.player, race.rng, b);
      stepBoost(b, car.drifting, rivalInput.boost, dt);
      car.boosting = b.lit;
      stepCar(car, rivalInput, dt, circuit, race.raceTime);
    }

    let bumped = false;
    for (let i = 0; i < race.cars.length; i += 1) {
      for (let j = i + 1; j < race.cars.length; j += 1) {
        if (nudgeCars(race.cars[i], race.cars[j])) {
          bumped = true;
          race.cars[i].lapClean = false;
          race.cars[j].lapClean = false;
        }
      }
    }
    if (bumped) breakCombo(race.score);

    // The combo: drifting grows the open chain; sand ends the streak.
    stepScore(race.score, race.player.drifting, dt);
    if (race.player.offTrack && !race.playerWasOff) breakCombo(race.score);
    race.playerWasOff = race.player.offTrack;

    // A lap completed: a clean one banks a bonus and keeps the streak; a dirty one
    // already lost it to the sand or the bump above. Either way the next lap starts clean.
    if (race.player.lap > prevLap && !prevFinished) {
      if (race.player.lapClean) cleanLapBonus(race.score, prevLap);
      race.player.lapClean = true;
    }

    // Skid marks and dust where a car is sliding, boosting or off the asphalt.
    for (const car of race.cars) {
      const prev = race.prevSpot.get(car);
      const speed = Math.abs(noseSpeed(car));
      if ((car.drifting || car.offTrack || car.boosting) && speed > 120 && prev) {
        const px = -Math.sin(car.angle);
        const py = Math.cos(car.angle);
        for (const side of [-8, 8]) {
          race.skids.push({
            x1: prev.x + px * side,
            y1: prev.y + py * side,
            x2: car.x + px * side,
            y2: car.y + py * side,
            a: 0.5,
          });
        }
        if (race.particles.length < MAX_PARTICLES) {
          race.particles.push({
            x: car.x - Math.cos(car.angle) * 14 + (race.rng() - 0.5) * 10,
            y: car.y - Math.sin(car.angle) * 14 + (race.rng() - 0.5) * 10,
            r: 3 + race.rng() * 5,
            a: 0.55,
            vx: (race.rng() - 0.5) * 30,
            vy: (race.rng() - 0.5) * 30,
            life: 0.6,
          });
        }
      }
      race.prevSpot.set(car, { x: car.x, y: car.y });
    }
    while (race.skids.length > MAX_SKIDS) race.skids.shift();
    for (const mark of race.skids) mark.a = Math.max(0, mark.a - dt * 0.05);
    for (const p of race.particles) {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.life -= dt;
      p.a = Math.max(0, p.life / 0.6) * 0.55;
    }
    race.particles = race.particles.filter((p) => p.life > 0);
    followCamera(dt);

    if (audio) {
      if (race.player.lap > prevLap && !race.player.finished) audio.lap();
      if (race.player.finished && !race.finishPlayed) {
        race.finishPlayed = true;
        audio.finish();
      }
      if (pBoost.lit && !race.playerBoostWasLit) audio.boost();
      race.playerBoostWasLit = pBoost.lit;
      audio.engine(Math.min(1, Math.abs(noseSpeed(race.player)) / race.player.topSpeed), true);
      audio.drift(race.player.drifting);
    }
    return race.player.finished;
  };

  race.fitCamera = fitCamera;
  race.order = () => standingOrder(race.cars);
  return race;
}

export { LAPS, PLAYER_CARS, bankChain };
