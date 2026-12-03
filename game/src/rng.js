// A tiny seeded random generator (mulberry32), so a scene with a fixed seed always
// plays the same way: the same dunes, the same rival wobble, the same screenshots
// on every run.

/** Make a generator from a 32-bit seed. */
export function makeRng(seed) {
  let state = seed >>> 0;
  return function next() {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state);
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed;
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/** A number between `low` and `high` from `rng`. */
export function between(rng, low, high) {
  return low + rng() * (high - low);
}

/** Pick one entry of `items` from `rng`. */
export function pickOne(rng, items) {
  return items[Math.floor(rng() * items.length)];
}
