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

  const strength = opts.strength ?? def?.defaultStrength ?? 0.3;
  const dps = opts.dps ?? def?.defaultDps ?? 0;
  const maxStacks = opts.maxStacks ?? def?.maxStacks ?? 5;
  const existing = target.statuses.get(statusId);

  if (statusId === 'slow' || def?.stacking === 'strongest') {
    const effStrength = strength * (1 - resist * 0.5);
    if (!existing) {
      target.statuses.set(statusId, { id: statusId, strength: effStrength, remaining: duration, stacks: 1 });
    } else if (effStrength >= existing.strength) {
      existing.strength = effStrength;
      existing.remaining = Math.max(existing.remaining, duration);
    } else {
      return false;
    }
    return true;
  }

  if (statusId === 'corrode' || def?.stacking === 'stack') {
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
    target.statuses.set(statusId, { id: statusId, strength, dps, remaining: duration, stacks: 1, tickAccum: 0 });
  } else {
    existing.remaining = Math.max(existing.remaining, duration);
    if (dps > existing.dps) existing.dps = dps;
  }
  return true;
}

export function getSpeedMultiplier(enemy) {
  if (enemy.statuses.has('stun')) return 0;
  const slow = enemy.statuses.get('slow');
  if (!slow) return 1;
  return Math.max(0.15, 1 - slow.strength);
}

export function getMarkedResistDelta(enemy) {
  return enemy.statuses.has('marked') ? 0.15 : 0;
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

    if (id === 'burn' && st.dps > 0) {
      st.tickAccum = (st.tickAccum || 0) + dt;
      if (st.tickAccum >= 0.5) {
        const dmg = st.dps * st.tickAccum;
        st.tickAccum = 0;
        api.damage(enemy, dmg, 'thermal', { piercing: true, isDot: true });
      }
    }

    if (st.remaining <= 0) {
      enemy.statuses.delete(id);
      if (id === 'grounded') enemy.layer = enemy.state.groundedOriginalLayer || enemy.def?.layer || 'ground';
    }
  }
}
