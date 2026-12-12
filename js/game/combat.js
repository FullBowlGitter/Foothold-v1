// js/game/combat.js
// Unified damage resolution (Section 4.5) and targeting query (Section 4.4 & 4.7).

import { getCorrodeModifiers, getMarkedResistDelta } from './status.js';

/**
 * Pure damage calculation following Section 4.5:
 *   afterResist = raw * (1 - enemy.resist[type])
 *   afterArmour = afterResist - enemy.armour   (skipped when piercing: true)
 *   damage      = max(afterArmour, raw * 0.2)  (unless resist >= 1.0 full immunity)
 * Shields absorb damage first using shieldResist.
 */
export function resolveDamage(raw, type, enemy, opts = {}) {
  if (raw <= 0) return { shieldDamage: 0, hpDamage: 0, totalDamage: 0, immune: false };

  const corrode = getCorrodeModifiers(enemy);
  let remainingRaw = raw;
  let shieldDamage = 0;
  let hpDamage = 0;
  let immune = false;

  // 1. Shield absorption
  if (enemy.shield > 0) {
    const sRes = enemy.shieldResist?.[type] ?? 0;
    const bonusMult = opts.shieldBonusMult || 1;
    if (sRes >= 1) {
      return { shieldDamage: 0, hpDamage: 0, totalDamage: 0, immune: true };
    }
    const effectiveShieldHit = remainingRaw * bonusMult * (1 - sRes);
    if (effectiveShieldHit >= enemy.shield) {
      const usedRatio = enemy.shield / Math.max(0.0001, effectiveShieldHit);
      shieldDamage = enemy.shield;
      remainingRaw = remainingRaw * (1 - usedRatio);
    } else {
      shieldDamage = effectiveShieldHit;
      remainingRaw = 0;
    }
  }

  // 2. Hull / HP damage
  if (remainingRaw > 0) {
    const baseResist = enemy.resist?.[type] ?? 0;
    if (baseResist >= 1) {
      immune = shieldDamage === 0;
    } else {
      const effectiveResist = baseResist - corrode.resistDelta - getMarkedResistDelta(enemy, opts.markedResistDelta || 0);
      const effectiveArmour = Math.max(0, (enemy.armour || 0) - corrode.armourDelta);
      const afterResist = remainingRaw * (1 - effectiveResist);
      const afterArmour = opts.piercing ? afterResist : afterResist - effectiveArmour;
      hpDamage = Math.max(afterArmour, remainingRaw * 0.2);
    }
  }

  return {
    shieldDamage,
    hpDamage,
    totalDamage: shieldDamage + hpDamage,
    immune,
  };
}

/**
 * Shared concealment check for targeting, rendering, and inspection.
 */
export function isEnemyVisible(enemy, world, detects = []) {
  if (!enemy) return false;
  if (enemy.cloaked && !enemy.statuses.has('reveal')
    && !detects.includes('cloaked')
    && !world.isDetectedAt(enemy.x, enemy.y, 'cloaked')) {
    return false;
  }
  if (enemy.burrowed
    && !detects.includes('burrowed')
    && !world.isDetectedAt(enemy.x, enemy.y, 'burrowed')) {
    return false;
  }
  return true;
}

/**
 * Single authoritative targeting check (Section 4.7).
 */
export function canTowerAffect(tower, enemy, world) {
  if (!enemy || !enemy.alive) return false;
  if (!tower.targets.includes(enemy.layer)) return false;
  if (world.hazards?.canTarget && !world.hazards.canTarget(tower, enemy)) return false;
  return isEnemyVisible(enemy, world, tower.detects);
}

export function canTowerTarget(tower, enemy, world) {
  if (!canTowerAffect(tower, enemy, world)) return false;
  const dx = enemy.x - tower.cx;
  const dy = enemy.y - tower.cy;
  const distSq = dx * dx + dy * dy;
  const maxR = tower.effectiveRange;
  const minR = tower.stats.minRange || 0;
  return distSq <= maxR * maxR && distSq >= minR * minR;
}

/**
 * Select best target in range according to tower.targetingMode:
 * first | last | strongest | weakest | closest
 */
export function selectTarget(tower, candidates, world) {
  let best = null;
  let bestScore = -Infinity;
  const mode = tower.targetingMode || 'first';

  for (let i = 0; i < candidates.length; i++) {
    const e = candidates[i];
    if (!canTowerTarget(tower, e, world)) continue;

    let score = 0;
    if (mode === 'first') {
      score = e.progress;
    } else if (mode === 'last') {
      score = -e.progress;
    } else if (mode === 'strongest') {
      score = e.hp + e.shield;
    } else if (mode === 'weakest') {
      score = -(e.hp + e.shield);
    } else if (mode === 'closest') {
      const dx = e.x - tower.cx;
      const dy = e.y - tower.cy;
      score = -(dx * dx + dy * dy);
    }

    if (score > bestScore) {
      bestScore = score;
      best = e;
    }
  }
  return best;
}
