// The boost meter: drifting charges it, Shift spends it. Pure state, no drawing —
// the race owns one of these per car that can boost, and steps it every frame.
import { BOOST } from './config.js';

/** A fresh, empty meter. */
export function makeBoost() {
  return { meter: 0, lit: false };
}

/**
 * Step the meter by `dt`. `drifting` charges it; `wantBoost` (Shift held) lights it
 * while there is charge to spend. Returns nothing; the meter and the lit flag are
 * the state. A boost that runs dry goes out on its own.
 */
export function stepBoost(boost, drifting, wantBoost, dt) {
  if (drifting) {
    boost.meter = Math.min(BOOST.max, boost.meter + BOOST.chargePerSecond * dt);
  }
  if (boost.lit) {
    boost.meter -= BOOST.drainPerSecond * dt;
    if (boost.meter <= 0) {
      boost.meter = 0;
      boost.lit = false;
    }
  } else if (wantBoost && boost.meter >= BOOST.minToFire) {
    boost.lit = true;
  }
}

/** Whether the meter can light a boost right now. */
export function canBoost(boost) {
  return boost.meter >= BOOST.minToFire;
}
