// js/game/status.js
// Status effect stacking and duration rules.

/** @param {Map<string, object>|null} [statusRegistry] */
export function applyStatus(target, statusId, opts = {}, statusRegistry = null) {
  if (!target || !target.alive) return false;
  const def = statusRegistry ? statusRegistry.get(statusId) : null;
  const resist = Math.max(0, Math.min(1, target.statusResist?.[statusId] || 0));
  if (resist >= 1) return false;

  const baseDuration = opts.duration ?? def?.defaultDuration ?? 2.0;
  let duration = baseDuration * (1 - resist);

  if (statusId === 'stun' && target.traits?.includes('boss') && resist === 0) duration *= 0.35;
  if (statusId === 'grounded' && target.traits?.includes('boss')) duration *= 0.5;
  if (statusId === 'emp-jammed' && target.traits?.includes('boss')) duration *= 0.4;
  if (duration <= 0.02) return false;

  if (statusId === 'grounded' && target.layer === 'air') {
    target.state.groundedOriginalLayer = target.def?.layer || 'air';
    target.layer = 'ground';
  }

  const strength = opts.strength ?? def?.speedSlow ?? def?.defaultStrength ?? 0.3;
  const dps = opts.dps ?? def?.defaultDps ?? 0;
  const maxStacks = opts.maxStacks ?? def?.maxStacks ?? 5;
  const existing = target.statuses.get(statusId);

  if (def?.stacking === 'strongest' || def?.speedSlow !== undefined || (!def && statusId === 'slow')) {
    const effStrength = strength * (1 - resist * 0.5);
    if (!existing) {
      target.statuses.set(statusId, { id: statusId, strength: effStrength, speedSlow: effStrength, remaining: duration, stacks: 1 });
    } else if (effStrength >= existing.strength) {
      existing.strength = effStrength;
      existing.speedSlow = effStrength;
      existing.remaining = Math.max(existing.remaining, duration);
    } else {
      return false;
    }
    return true;
  }

  if (def?.stacking === 'stack' || (!def && statusId === 'corrode')) {
    if (!existing) {
      target.statuses.set(statusId, { id: statusId, strength, remaining: duration, stacks: 1, maxStacks,
        armourDeltaPerStack: def?.armourDeltaPerStack,
        resistDeltaPerStack: def?.resistDeltaPerStack });
    } else {
      existing.stacks = Math.min(maxStacks, existing.stacks + 1);
      existing.remaining = Math.max(existing.remaining, duration);
    }
    return true;
  }

  if (!existing) {
    target.statuses.set(statusId, { id: statusId, strength, dps, dotDamageType: def?.dotDamageType, remaining: duration, stacks: 1, tickAccum: 0 });
  } else {
    existing.remaining = Math.max(existing.remaining, duration);
    if (dps > existing.dps) existing.dps = dps;
    if (def?.dotDamageType) existing.dotDamageType = def.dotDamageType;
  }
  return true;
}

export function getSpeedMultiplier(enemy) {
  if (enemy.statuses.has('stun')) return 0;
  let slowest = 1;
  for (const status of enemy.statuses.values()) {
    const slowStrength = status.speedSlow ?? (status.id === 'slow' ? status.strength : null);
    if (typeof slowStrength === 'number') slowest = Math.min(slowest, Math.max(0.15, 1 - slowStrength));
  }
  return slowest;
}

export function getMarkedResistDelta(enemy, override = 0) {
  return enemy.statuses.has('marked') ? (override ? 0.15 - override : 0.15) : 0;
}

export function getCorrodeModifiers(enemy) {
  const corr = enemy.statuses.get('corrode');
  if (!corr) return { armourDelta: 0, resistDelta: 0 };
  return {
    armourDelta: corr.stacks * (corr.armourDeltaPerStack ?? 1.5),
    resistDelta: corr.stacks * (corr.resistDeltaPerStack ?? 0.08),
  };
}

export function tickStatuses(enemy, dt, api) {
  if (!enemy.alive || enemy.statuses.size === 0) return;

  for (const [id, st] of enemy.statuses.entries()) {
    st.remaining -= dt;

    if (st.dps > 0) {
      st.tickAccum = (st.tickAccum || 0) + dt;
      if (st.tickAccum >= 0.5) {
        const dmg = st.dps * st.tickAccum;
        st.tickAccum = 0;
        api.damage(enemy, dmg, st.dotDamageType || (id === 'burn' ? 'thermal' : 'none'), { piercing: true, isDot: true });
      }
    }

    if (st.remaining <= 0) {
      enemy.statuses.delete(id);
      if (id === 'grounded') enemy.layer = enemy.state.groundedOriginalLayer || enemy.def?.layer || 'ground';
    }
  }
}
