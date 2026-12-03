// The rival drivers: each one chases a point up the road on the racing line and
// brakes for the corner ahead, at its own pace, with a little give-and-take so the
// field stays close for a whole race instead of spreading out. Two things make them
// harder as the race goes on: every lap they complete adds speed and grip, and they
// drift-charge their own boost meters and spend them on the straights — the same
// twist the player plays with. The same driver steers the player's car in the
// screenshot scenes, so those frames show a real race.
import { ESCALATION } from './config.js';
import { pointAlong } from './circuit.js';
import { noseSpeed } from './driving.js';
import { canBoost } from './boost.js';

/** How far ahead, in seconds of travel, each driver looks when it picks its line and speed. */
const LOOKAHEAD_SECONDS = 0.55;
/** Lateral acceleration the drivers trust their tyres with, px/s^2. */
const CORNER_GRIP = 950;

/** A rival's pace this lap: quicker every lap it completes. */
export function rivalPace(car) {
  const done = Math.max(0, car.lap - 1);
  return {
    top: car.topSpeed * (1 + ESCALATION.speedPerLap * done),
    grip: CORNER_GRIP * (1 + ESCALATION.gripPerLap * done),
  };
}

/**
 * One step of driving for `car` on `circuit`: returns { steer, throttle, brake, boost }.
 * `player` is the player's car, so a rival can ease off when it is far ahead and push
 * when it is behind. `boostState` is the car's meter, or null when it has none.
 */
export function steerRival(car, circuit, player, rng, boostState) {
  const speed = Math.max(0, noseSpeed(car));
  const pace = rivalPace(car);
  const look = Math.max(60, speed * LOOKAHEAD_SECONDS);
  const ahead = pointAlong(circuit, car.s + look);
  const further = pointAlong(circuit, car.s + look * 2.2);

  // Steer toward the lookahead point on the centreline.
  const dx = ahead.x - car.x;
  const dy = ahead.y - car.y;
  const wantAngle = Math.atan2(dy, dx);
  let diff = wantAngle - car.angle;
  while (diff > Math.PI) diff -= 2 * Math.PI;
  while (diff < -Math.PI) diff += 2 * Math.PI;
  const steer = Math.max(-1, Math.min(1, diff * 3.0));

  // Slow for the corner ahead: the tighter it bends, the slower the target speed.
  const bend = Math.abs(further.bend);
  const cornerSpeed = bend > 0.0001 ? Math.sqrt(pace.grip / bend) : pace.top;
  let target = Math.min(pace.top, cornerSpeed * 0.98);

  // Rubber-band: a rival far ahead of the player lifts a little, one far behind pushes a little.
  if (player && player !== car) {
    const gap = player.progress - car.progress;
    if (gap < -260) target *= 0.95;
    else if (gap > 260) target *= 1.05;
  }

  // A touch of wobble, seeded, so no two rivals drive the same line.
  target *= 1 + (rng() - 0.5) * 0.02;

  const throttle = speed < target ? 1 : 0;
  const brake = speed > target * 1.06;
  // Spend a full meter on a straight: the road ahead is nearly straight here.
  const boost = Boolean(boostState && canBoost(boostState) && Math.abs(further.bend) < 0.0004);
  return { steer, throttle, brake, boost };
}

/** The autopilot for the screenshot scenes: the same driver, with no rubber-band. */
export function steerPilot(car, circuit, rng, boostState) {
  return steerRival(car, circuit, null, rng, boostState);
}
