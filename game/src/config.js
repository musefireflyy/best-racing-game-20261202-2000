// Driftline GP: every number the game runs on — the circuit, the cars, the physics,
// the boost meter and the combo scoring. One place for tuning, so a change here
// changes the whole game the same way.
export const VIEW = { width: 1280, height: 800 };
export const WORLD = { width: 2600, height: 1600 };
export const TRACK_WIDTH = 96;
export const LAPS = 3;
export const SECTORS = 8;
export const STEP = 1 / 60;
export const COUNTDOWN_SECONDS = 3;

/** The Sunspire Dunes Circuit's centreline, a closed loop through the desert. The race
 *  runs through the points in order: a long start/finish straight along the dunes, a
 *  fast right sweeper, the Twin S-curves across the top, and the tight Sunspire Hairpin
 *  on the left — the corner the whole race is about. */
export const CIRCUIT_POINTS = [
  { x: 640, y: 1250 },
  { x: 1100, y: 1260 },
  { x: 1900, y: 1240 },
  { x: 2280, y: 1120 },
  { x: 2460, y: 860 },
  { x: 2380, y: 560 },
  { x: 2050, y: 420 },
  { x: 1700, y: 560 },
  { x: 1420, y: 360 },
  { x: 1000, y: 320 },
  { x: 620, y: 440 },
  { x: 380, y: 680 },
  { x: 340, y: 980 },
];

/** The three cars the player can pick, each with its own way to drive: the Zephyr is the
 *  all-rounder, the Ember Fox leaps off the line and holds the hairpin, the Nova Ray is
 *  the quickest in a straight line but lets its tail go sooner. */
export const PLAYER_CARS = [
  {
    id: 'zephyr',
    name: 'Zephyr',
    blurb: 'Balanced — quick everywhere, loose nowhere.',
    colour: '#22d3ee',
    dark: '#0e7490',
    topSpeed: 340,
    accel: 240,
    grip: 1.0,
  },
  {
    id: 'fox',
    name: 'Ember Fox',
    blurb: 'Grippy — leaps off the line, holds the hairpin.',
    colour: '#fb923c',
    dark: '#c2410c',
    topSpeed: 315,
    accel: 285,
    grip: 1.12,
  },
  {
    id: 'nova',
    name: 'Nova Ray',
    blurb: 'Fast — the quickest straight, the loosest tail.',
    colour: '#a78bfa',
    dark: '#6d28d9',
    topSpeed: 370,
    accel: 205,
    grip: 0.92,
  },
];

/** The three rivals who share the grid, each with its own colour, silhouette and pace.
 *  They get quicker every lap — a rival on lap 3 is not the rival you met on lap 1. */
export const RIVAL_CARS = [
  { id: 'cinder', name: 'Cinder', colour: '#dc2626', dark: '#7f1d1d', topSpeed: 330, accel: 230, grip: 1.0 },
  { id: 'sol', name: 'Sol', colour: '#eab308', dark: '#854d0e', topSpeed: 335, accel: 220, grip: 0.98 },
  { id: 'mira', name: 'Mira', colour: '#db2777', dark: '#831843', topSpeed: 325, accel: 245, grip: 1.02 },
];

/** Car physics, shared by the player and the rivals. */
export const PHYSICS = {
  /** Braking deceleration, px/s^2. */
  brake: 480,
  /** Top reverse speed, px/s. */
  reverseTop: 130,
  /** Fastest the nose can turn, rad/s, at full lock. */
  maxTurn: 2.9,
  /** How quickly sideways slide is scrubbed off on tarmac (per second). */
  gripRate: 6.5,
  /** Grip while drifting: lower, so the tail steps out and holds a slide. */
  driftGripRate: 2.1,
  /** Speed above which hard steering starts a drift, px/s. */
  driftSpeed: 265,
  /** Air and rolling drag, per second. */
  drag: 0.22,
  /** Off the asphalt (sand): engine and top speed are cut, drag bites harder. */
  offTrackAccel: 0.45,
  offTrackTop: 0.55,
  offTrackDrag: 1.15,
  /** Car body radius for car-to-car bumps, px. */
  radius: 17,
};

/** The twist: drifting charges the boost meter; Shift spends it for a burst of speed.
 *  A meter only counts while the tail is out — grip the road and it stays empty. */
export const BOOST = {
  /** Full meter. */
  max: 100,
  /** Least charge that can light a boost. */
  minToFire: 25,
  /** Charge per second of drifting. */
  chargePerSecond: 34,
  /** Drain per second while the boost is lit. */
  drainPerSecond: 55,
  /** Top-speed multiplier while boosting. */
  topMultiplier: 1.32,
  /** Acceleration multiplier while boosting. */
  accelMultiplier: 1.5,
};

/** The depth: combo and streak scoring. Drift chains build a multiplier; a clean lap
 *  (no sand, no bump) banks a bonus and keeps the streak alive; one mistake resets it. */
export const SCORING = {
  /** Drift points per second of sliding, before the multiplier. */
  driftPerSecond: 12,
  /** A drift shorter than this banks nothing. */
  minChainSeconds: 0.35,
  /** Each banked chain adds this to the multiplier, up to the cap. */
  comboStep: 0.5,
  /** The multiplier never passes this. */
  comboCap: 5,
  /** Clean-lap bonus per lap, times the lap number. */
  cleanLapBonus: 200,
};

/** How much quicker the rivals get with every lap they complete. */
export const ESCALATION = {
  /** Top speed gained per lap completed (fraction of base). */
  speedPerLap: 0.045,
  /** Cornering grip gained per lap completed (fraction). */
  gripPerLap: 0.03,
};

/** Colours for the dunes at dusk: warm sand, a red mesa in the infield, dark asphalt. */
export const COLOURS = {
  sand: '#e8b96f',
  sandDark: '#d9a45c',
  dune: '#c98f4e',
  mesa: '#b3543a',
  mesaDark: '#8c3b2e',
  asphalt: '#34383f',
  asphaltEdge: '#f5efe0',
  kerbRed: '#d84040',
  kerbWhite: '#f5efe0',
  hud: 'rgba(16, 12, 20, 0.72)',
  hudText: '#fdf6e3',
  boost: '#ffb020',
  boostFull: '#ff5a1f',
};
