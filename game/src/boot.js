// Boot and the one loop: input is read every frame, the race advances in fixed 1/60 s
// steps (several in a slow frame, none in a fast one), and the painter draws what is
// there. The game moves between five screens: title, countdown, race, paused and results.
//
// ?seed=N fixes the race. ?shot=start|play|drift|end (with &seed=N) stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.
import { COUNTDOWN_SECONDS, PLAYER_CARS, STEP } from './config.js';
import { makeRng } from './rng.js';
import { sampleCircuit } from './circuit.js';
import { createGrandPrix } from './grandprix.js';
import { buildScenery, createPainter, pickCarCard, SCREEN_COUNTDOWN, SCREEN_PAUSED, SCREEN_RACE, SCREEN_RESULTS, SCREEN_TITLE } from './painter.js';
import { ACTION_CONFIRM, ACTION_MUTE, ACTION_PAUSE, ACTION_RESTART, createControls } from './controls.js';
import { createSfx } from './sfx.js';
import { stageShot } from './scenes.js';

const BEST_KEY = 'driftline-gp-best';
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const circuit = sampleCircuit();
const scenery = buildScenery(circuit, makeRng(20261202));
const race = createGrandPrix(circuit, scenery);
const painter = createPainter(canvas);
const sfx = createSfx();

function readBest() {
  try {
    return Number.parseFloat(window.localStorage.getItem(BEST_KEY) ?? '') || null;
  } catch {
    return null;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off (private windows): the best time then lasts this visit only.
  }
}

const view = {
  selected: 0,
  best: readBest(),
  screen: SCREEN_TITLE,
};

function runShot(name) {
  const scene = stageShot(name, race, PLAYER_CARS[view.selected], seed);
  let painted = 0;
  function paint() {
    painter.draw(race, scene.screen);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createControls(canvas);
  let screen = SCREEN_TITLE;
  let accumulator = 0;
  let last = performance.now();
  let countdownBeep = COUNTDOWN_SECONDS + 1;

  race.reset(PLAYER_CARS[view.selected], seed);

  function announce(message) {
    status.textContent = message;
  }

  function startCountdown() {
    race.reset(PLAYER_CARS[view.selected], seed);
    countdownBeep = COUNTDOWN_SECONDS + 1;
    screen = SCREEN_COUNTDOWN;
    announce('Get ready. Three, two, one, go.');
  }

  function endRace() {
    screen = SCREEN_RESULTS;
    const total = race.player.finishTime;
    if (total !== null && (view.best === null || total < view.best)) {
      view.best = total;
      saveBest(total);
    }
    announce(`Finished. ${fmtTotal(total)}. Press R to race again.`);
  }

  function fmtTotal(total) {
    if (total === null) return 'no time';
    const m = Math.floor(total / 60);
    const s = total - m * 60;
    return `${m}:${s.toFixed(2)}`;
  }

  function handleActions() {
    const actions = input.takeActions();
    const key = input.carKey();
    if (key >= 1 && key <= PLAYER_CARS.length && screen === SCREEN_TITLE) {
      view.selected = key - 1;
      race.reset(PLAYER_CARS[view.selected], seed);
    }
    const click = input.takeClick();
    if (click && screen === SCREEN_TITLE) {
      // A click on a car card picks that car; anywhere else starts the countdown.
      const picked = pickCarCard(click.x, click.y);
      if (picked >= 0) {
        view.selected = picked;
        race.reset(PLAYER_CARS[view.selected], seed);
      } else {
        sfx.unlock();
        startCountdown();
      }
      return;
    }
    if (actions & ACTION_MUTE) {
      const muted = sfx.toggleMute();
      announce(muted ? 'Muted.' : 'Sound on.');
    }
    if (actions & ACTION_RESTART && (screen === SCREEN_RACE || screen === SCREEN_RESULTS || screen === SCREEN_PAUSED)) {
      startCountdown();
      return;
    }
    if (actions & ACTION_CONFIRM && screen === SCREEN_TITLE) {
      sfx.unlock();
      startCountdown();
    } else if (actions & ACTION_CONFIRM && screen === SCREEN_RESULTS) {
      startCountdown();
    } else if (actions & ACTION_PAUSE && screen === SCREEN_RACE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    } else if (actions & (ACTION_PAUSE | ACTION_CONFIRM) && screen === SCREEN_PAUSED) {
      screen = SCREEN_RACE;
      announce('Racing.');
    }
  }

  function step() {
    if (screen === SCREEN_COUNTDOWN) {
      const whole = Math.ceil(race.countdownT);
      if (whole < countdownBeep) {
        countdownBeep = whole;
        sfx.count(whole === 0);
      }
      if (race.stepCountdown(STEP)) {
        sfx.count(true);
        screen = SCREEN_RACE;
        announce('Go!');
      }
      return;
    }
    if (screen !== SCREEN_RACE) return;
    const finished = race.stepRace(STEP, input.drive(), sfx);
    if (finished) endRace();
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    if (screen === SCREEN_TITLE) race.fitCamera();
    if (screen === SCREEN_COUNTDOWN || screen === SCREEN_RACE) {
      while (accumulator >= STEP && (screen === SCREEN_COUNTDOWN || screen === SCREEN_RACE)) {
        step();
        accumulator -= STEP;
      }
    } else {
      accumulator = 0;
    }
    painter.draw({ ...race, selected: view.selected, best: view.best }, screen);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && screen === SCREEN_RACE) {
      screen = SCREEN_PAUSED;
      announce('Paused.');
    }
  });

  announce('Driftline GP. Pick a car with 1, 2 or 3, then press Space to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
