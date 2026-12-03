// The Sunspire Dunes Circuit: a closed Catmull-Rom loop through the control points,
// sampled into a dense centreline with a distance-along-track for every sample, so
// the game can ask where a car is on the lap, how far off the asphalt it is, and
// which sector it has reached.
import { CIRCUIT_POINTS, SECTORS, TRACK_WIDTH } from './config.js';

/** Samples per span between control points: dense enough that the polyline reads as a curve. */
const SAMPLES_PER_SPAN = 28;

/** Catmull-Rom interpolation of four control points at t in [0, 1]. */
function catmullRom(a, b, c, d, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return {
    x:
      0.5 *
      (2 * b.x +
        (-a.x + c.x) * t +
        (2 * a.x - 5 * b.x + 4 * c.x - d.x) * t2 +
        (-a.x + 3 * b.x - 3 * c.x + d.x) * t3),
    y:
      0.5 *
      (2 * b.y +
        (-a.y + c.y) * t +
        (2 * a.y - 5 * b.y + 4 * c.y - d.y) * t2 +
        (-a.y + 3 * b.y - 3 * c.y + d.y) * t3),
  };
}

/** Build the sampled centreline once: points with heading, bend and distance along the lap. */
export function sampleCircuit() {
  const raw = [];
  const n = CIRCUIT_POINTS.length;
  for (let i = 0; i < n; i += 1) {
    const a = CIRCUIT_POINTS[(i - 1 + n) % n];
    const b = CIRCUIT_POINTS[i];
    const c = CIRCUIT_POINTS[(i + 1) % n];
    const d = CIRCUIT_POINTS[(i + 2) % n];
    for (let k = 0; k < SAMPLES_PER_SPAN; k += 1) {
      raw.push(catmullRom(a, b, c, d, k / SAMPLES_PER_SPAN));
    }
  }
  const points = [];
  let length = 0;
  for (let i = 0; i < raw.length; i += 1) {
    const here = raw[i];
    const next = raw[(i + 1) % raw.length];
    const dx = next.x - here.x;
    const dy = next.y - here.y;
    const span = Math.hypot(dx, dy);
    points.push({ x: here.x, y: here.y, heading: Math.atan2(dy, dx), s: length, span });
    length += span;
  }
  // Bend at each sample, from the turn between its neighbours: how tight the corner is.
  for (let i = 0; i < points.length; i += 1) {
    const prev = points[(i - 1 + points.length) % points.length];
    const next = points[(i + 1) % points.length];
    let turn = next.heading - prev.heading;
    while (turn > Math.PI) turn -= 2 * Math.PI;
    while (turn < -Math.PI) turn += 2 * Math.PI;
    const run = prev.span + points[i].span;
    points[i].bend = run > 0 ? turn / run : 0;
  }
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x);
    minY = Math.min(minY, p.y);
    maxX = Math.max(maxX, p.x);
    maxY = Math.max(maxY, p.y);
  }
  return {
    points,
    length,
    halfWidth: TRACK_WIDTH / 2,
    bounds: { minX, minY, maxX, maxY },
  };
}

/** Wrap a distance along the lap into [0, length). */
export function wrapDistance(circuit, s) {
  const wrapped = s % circuit.length;
  return wrapped < 0 ? wrapped + circuit.length : wrapped;
}

/** The centreline point at distance `s` along the lap, with its heading and bend. */
export function pointAlong(circuit, s) {
  const w = wrapDistance(circuit, s);
  const pts = circuit.points;
  let lo = 0;
  let hi = pts.length - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (pts[mid].s <= w) lo = mid;
    else hi = mid - 1;
  }
  const a = pts[lo];
  const b = pts[(lo + 1) % pts.length];
  const span = b.s > a.s ? b.s - a.s : circuit.length - a.s + b.s;
  const t = span > 0 ? (w - a.s) / span : 0;
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    heading: a.heading,
    bend: a.bend,
    index: lo,
  };
}

/**
 * Where (x, y) sits against the lap: the nearest centreline sample, the distance along
 * the lap there, and how far sideways off the asphalt. `hint` is the sample index from
 * last time, so the search stays local and cheap.
 */
export function locate(circuit, x, y, hint) {
  const pts = circuit.points;
  const n = pts.length;
  const start = Number.isInteger(hint) ? hint : 0;
  let best = -1;
  let bestD2 = Infinity;
  const WINDOW = 40;
  for (let k = -WINDOW; k <= WINDOW; k += 1) {
    const i = (((start + k) % n) + n) % n;
    const dx = pts[i].x - x;
    const dy = pts[i].y - y;
    const d2 = dx * dx + dy * dy;
    if (d2 < bestD2) {
      bestD2 = d2;
      best = i;
    }
  }
  // If the hint was stale (a teleport, a reset), fall back to a full scan.
  if (bestD2 > 220 * 220) {
    for (let i = 0; i < n; i += 1) {
      const dx = pts[i].x - x;
      const dy = pts[i].y - y;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestD2) {
        bestD2 = d2;
        best = i;
      }
    }
  }
  const p = pts[best];
  const ox = x - p.x;
  const oy = y - p.y;
  const side = -Math.sin(p.heading) * ox + Math.cos(p.heading) * oy;
  return { s: p.s, dist: Math.hypot(ox, oy), side, index: best, onTrack: Math.abs(side) <= circuit.halfWidth };
}

/** Which of the lap's sectors a distance `s` sits in, for lap validation. */
export function sectorAt(circuit, s) {
  return Math.floor((wrapDistance(circuit, s) / circuit.length) * SECTORS) % SECTORS;
}

/**
 * The starting grid: four slots on the start/finish straight, behind the line, staggered
 * left and right so the cars do not sit on top of each other. Slot 0 is pole.
 */
export function gridSpot(circuit, slot) {
  const line = pointAlong(circuit, 0);
  const back = 46 + slot * 42;
  const across = slot % 2 === 0 ? -26 : 26;
  const bx = line.x - Math.cos(line.heading) * back - Math.sin(line.heading) * across;
  const by = line.y - Math.sin(line.heading) * back + Math.cos(line.heading) * across;
  return { x: bx, y: by, angle: line.heading };
}
