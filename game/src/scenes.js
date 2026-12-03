// The screenshot scenes behind ?shot=start|play|drift|end. Each one plays the real
// rules forward from a fresh race for a fixed amount of time, steered by the pilot,
// so the frame is what a real race looks like — and the same seed always gives the
// same frame. The drift scene keeps going until the player is properly sliding,
// with skid marks on the asphalt and the boost meter charging.
import { STEP } from './config.js';
import { SCREEN_RACE, SCREEN_RESULTS, SCREEN_TITLE } from './painter.js';
import { pointAlong } from './circuit.js';
import { noseSpeed } from './driving.js';

const START_SECONDS = 2;
const PLAY_SECONDS = 26;
const DRIFT_LIMIT_SECONDS = 150;
const END_LIMIT_SECONDS = 300;

/**
 * A showboat pilot for the drift scene: it steers far harder than the racing
 * driver and never lifts for a corner, so the tail steps out and holds a slide.
 */
function driftPilot(car, circuit) {
  const speed = Math.max(0, noseSpeed(car));
  const look = Math.max(60, speed * 0.55);
  const ahead = pointAlong(circuit, car.s + look);
  const dx = ahead.x - car.x;
  const dy = ahead.y - car.y;
  const wantAngle = Math.atan2(dy, dx);
  let diff = wantAngle - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 3.5));
  return { steer, throttle: 1, brake: speed > car.topSpeed * 0.98, boost: false };
}

/**
 * Set `race` to the named scene (start, play, drift or end; any other name is start)
 * and return the screen to draw over it.
 */
export function stageShot(name, race, playerDef, seed) {
  race.reset(playerDef, seed);
  if (name !== 'play' && name !== 'drift' && name !== 'end') {
    for (let i = 0; i < START_SECONDS / STEP; i += 1) {
      // The title idles: the cars sit on the grid, the camera holds the whole circuit.
      race.fitCamera();
    }
    return { screen: SCREEN_TITLE };
  }
  if (name === 'drift') {
    for (let i = 0; i < DRIFT_LIMIT_SECONDS / STEP; i += 1) {
      race.stepRace(STEP, driftPilot(race.player, race.circuit), null);
      const boost = race.playerBoost();
      if (race.player.drifting && race.skids.length >= 24 && boost.meter > 10) break;
    }
    return { screen: SCREEN_RACE };
  }
  const limit = name === 'end' ? END_LIMIT_SECONDS : PLAY_SECONDS;
  // The countdown is skipped: the lights are already out and the race is running.
  // The play scene runs until the second lap with boost on the meter (or its cap),
  // so the frame shows a real mid-race moment with the twist visible.
  if (name === 'play') {
    const cap = 40;
    for (let i = 0; i < cap / STEP; i += 1) {
      race.stepRace(STEP, null, null);
      if (race.player.lap >= 2 && race.playerBoost().meter > 0) break;
    }
    return { screen: SCREEN_RACE };
  }
  for (let i = 0; i < limit / STEP; i += 1) {
    if (race.stepRace(STEP, null, null)) break;
  }
  return { screen: race.player.finished ? SCREEN_RESULTS : SCREEN_RACE };
}
