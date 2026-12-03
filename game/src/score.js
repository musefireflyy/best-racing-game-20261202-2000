// Combo and streak scoring: drift chains build a multiplier, a clean lap banks a
// bonus and keeps the streak alive, and one mistake — sand or a bump — resets it.
// Pure state, stepped by the race; the HUD and the results screen read it.
import { SCORING } from './config.js';

/** A fresh scorecard. */
export function makeScore() {
  return {
    points: 0,
    chains: 0,
    multiplier: 1,
    bestMultiplier: 1,
    cleanLaps: 0,
    driftPoints: 0,
    bonusPoints: 0,
    chainTime: 0,
    drifting: false,
  };
}

/**
 * Step the scorecard by `dt`. While the car drifts, the current chain grows; when a
 * chain ends after at least minChainSeconds, it banks at the current multiplier and
 * the multiplier steps up. `lapWasClean` is set by the race when a lap ends clean.
 */
export function stepScore(score, drifting, dt) {
  if (drifting) {
    if (!score.drifting) {
      score.drifting = true;
      score.chainTime = 0;
    }
    score.chainTime += dt;
  } else if (score.drifting) {
    score.drifting = false;
    if (score.chainTime >= SCORING.minChainSeconds) {
      bankChain(score);
    }
    score.chainTime = 0;
  }
}

/** Bank the finished chain: its seconds at the current multiplier, then step the multiplier up. */
export function bankChain(score) {
  const earned = Math.round(score.chainTime * SCORING.driftPerSecond * score.multiplier);
  score.points += earned;
  score.driftPoints += earned;
  score.chains += 1;
  score.multiplier = Math.min(SCORING.comboCap, 1 + score.chains * SCORING.comboStep);
  if (score.multiplier > score.bestMultiplier) score.bestMultiplier = score.multiplier;
}

/** A lap ended clean: bank the bonus and keep the streak; the multiplier stays. */
export function cleanLapBonus(score, lapNumber) {
  const bonus = SCORING.cleanLapBonus * lapNumber;
  score.points += bonus;
  score.bonusPoints += bonus;
  score.cleanLaps += 1;
}

/** A mistake — sand or a bump: the open chain is banked first (the slide still
 *  counts), then the streak is lost and the multiplier falls back to one. */
export function breakCombo(score) {
  if (score.drifting && score.chainTime >= SCORING.minChainSeconds) bankChain(score);
  score.drifting = false;
  score.chainTime = 0;
  score.chains = 0;
  score.multiplier = 1;
}
