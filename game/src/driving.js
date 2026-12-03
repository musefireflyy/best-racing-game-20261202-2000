// One racing car: where it is, where it points, how fast it slides. The model is arcade,
// not a simulator: an engine force along the nose, steering that turns the nose, grip
// that scrubs off sideways slide, and a drift when the tail is asked for too much at
// speed. A lit boost (car.boosting, set by the race) stretches the engine further.
import { BOOST, LAPS, PHYSICS } from './config.js';
import { locate, sectorAt } from './circuit.js';

/** A fresh car on the grid spot the caller gives it. */
export function makeCar(def, spot) {
  return {
    ...def,
    x: spot.x,
    y: spot.y,
    angle: spot.angle,
    vx: 0,
    vy: 0,
    steer: 0,
    throttle: 0,
    brake: false,
    drifting: false,
    offTrack: false,
    lap: 1,
    s: 0,
    progress: 0,
    sectorsSeen: new Set([0]),
    finished: false,
    finishTime: null,
    bestLap: null,
    lapStart: 0,
    lastLapTime: null,
    trackIndex: 0,
    wrongWay: 0,
    lapClean: true,
    boosting: false,
    isPlayer: false,
  };
}

/** Forward speed along the nose, px/s. */
export function noseSpeed(car) {
  return car.vx * Math.cos(car.angle) + car.vy * Math.sin(car.angle);
}

/** Step one car forward by `dt` seconds. `input` is { steer, throttle, brake }. */
export function stepCar(car, input, dt, circuit, raceTime) {
  const fx = Math.cos(car.angle);
  const fy = Math.sin(car.angle);
  const vForward = car.vx * fx + car.vy * fy;

  const near = locate(circuit, car.x, car.y, car.trackIndex);
  car.trackIndex = near.index;
  car.offTrack = !near.onTrack;
  if (car.offTrack) car.lapClean = false;

  const boostTop = car.boosting ? BOOST.topMultiplier : 1;
  const boostAccel = car.boosting ? BOOST.accelMultiplier : 1;
  const top = car.topSpeed * boostTop * (car.offTrack ? PHYSICS.offTrackTop : 1);
  const accel = car.accel * boostAccel * (car.offTrack ? PHYSICS.offTrackAccel : 1);

  // Engine and brakes work along the nose.
  if (input.throttle > 0 && vForward < top) {
    car.vx += fx * accel * input.throttle * dt;
    car.vy += fy * accel * input.throttle * dt;
  }
  if (input.brake) {
    const stop = PHYSICS.brake * dt;
    if (vForward > stop) {
      car.vx -= fx * stop;
      car.vy -= fy * stop;
    } else if (vForward > -PHYSICS.reverseTop) {
      car.vx -= fx * accel * 0.55 * dt;
      car.vy -= fy * accel * 0.55 * dt;
    }
  }

  // Steering turns the nose; it bites more the faster the car goes, then less at the very top.
  const speedFactor = Math.max(-1, Math.min(1, vForward / 130)) * (1 - Math.max(0, vForward) / (top * 1.9));
  const turn = input.steer * PHYSICS.maxTurn * speedFactor * dt;
  car.angle += turn;

  // The nose turns but the velocity keeps its line: the car has inertia, so a hard
  // steer at speed leaves the tail behind and the car slides. Grip then pulls the
  // velocity back toward the nose — fast on tarmac, slowly while the tail is out.
  const nfx = Math.cos(car.angle);
  const nfy = Math.sin(car.angle);
  const nrx = -nfy;
  const nry = nfx;
  const fwdAfter = car.vx * nfx + car.vy * nfy;
  const latAfter = car.vx * nrx + car.vy * nry;
  const wantDrift = Math.abs(input.steer) > 0.7 && Math.abs(fwdAfter) > PHYSICS.driftSpeed;
  car.drifting = wantDrift && Math.abs(latAfter) > 55;
  const grip = (car.drifting ? PHYSICS.driftGripRate : PHYSICS.gripRate) * car.grip;
  const latKept = latAfter * Math.exp(-grip * dt);
  car.vx = nfx * fwdAfter + nrx * latKept;
  car.vy = nfy * fwdAfter + nry * latKept;

  // Drag, heavier in the sand.
  const drag = PHYSICS.drag + (car.offTrack ? PHYSICS.offTrackDrag : 0);
  const keep = Math.exp(-drag * dt);
  car.vx *= keep;
  car.vy *= keep;

  // Cap the speed at the car's top.
  const speed = Math.hypot(car.vx, car.vy);
  const cap = Math.max(top, PHYSICS.reverseTop);
  if (speed > cap) {
    car.vx = (car.vx / speed) * cap;
    car.vy = (car.vy / speed) * cap;
  }

  car.x += car.vx * dt;
  car.y += car.vy * dt;

  // Lap and sector bookkeeping from the distance along the lap.
  const after = locate(circuit, car.x, car.y, car.trackIndex);
  car.trackIndex = after.index;
  const prevS = car.s;
  car.s = after.s;
  const crossed = prevS > circuit.length * 0.75 && car.s < circuit.length * 0.25;
  car.sectorsSeen.add(sectorAt(circuit, car.s));
  if (crossed && car.sectorsSeen.size >= 8 && !car.finished) {
    const lapTime = raceTime - car.lapStart;
    car.lastLapTime = lapTime;
    car.bestLap = car.bestLap === null ? lapTime : Math.min(car.bestLap, lapTime);
    car.lap += 1;
    car.lapStart = raceTime;
    car.sectorsSeen = new Set([0]);
    if (car.lap > LAPS) {
      car.finished = true;
      car.finishTime = raceTime;
    }
  }
  // Driving the wrong way round the lap: the lap distance falls instead of rising.
  const ds = car.s - prevS;
  if (ds < -2 && vForward > 20) car.wrongWay += dt;
  else if (ds > 0) car.wrongWay = 0;
  car.progress = (car.finished ? LAPS : car.lap - 1) * circuit.length + car.s;
  car.steer = input.steer;
  car.throttle = input.throttle;
  car.brake = input.brake;
}

/** Push two overlapping cars apart and trade a little speed, so a bump reads as a bump.
 *  Returns true when the cars touched. */
export function nudgeCars(a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const d = Math.hypot(dx, dy);
  const min = PHYSICS.radius * 2;
  if (d === 0 || d >= min) return false;
  const nx = dx / d;
  const ny = dy / d;
  const overlap = (min - d) / 2;
  a.x -= nx * overlap;
  a.y -= ny * overlap;
  b.x += nx * overlap;
  b.y += ny * overlap;
  const push = 0.35;
  const av = a.vx * nx + a.vy * ny;
  const bv = b.vx * nx + b.vy * ny;
  const swap = (av - bv) * push;
  a.vx -= nx * swap;
  a.vy -= ny * swap;
  b.vx += nx * swap;
  b.vy += ny * swap;
  return true;
}

/** Rank cars by progress along the race: laps first, then distance. */
export function standingOrder(cars) {
  return [...cars].sort((a, b) => {
    if (a.finished !== b.finished) return a.finished ? -1 : 1;
    if (a.finished && b.finished) return (a.finishTime ?? 0) - (b.finishTime ?? 0);
    return b.progress - a.progress;
  });
}
