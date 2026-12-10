export function applyStatus(enemy, id, opts = {}) {
  if (!enemy || !enemy.alive) return;
  const resist = enemy.statusResist?.[id] ?? 0;
  if (resist >= 1) return;
  const duration = (opts.duration || 2.0) * (1 - resist);
  const potency = (opts.potency || 0.35) * (1 - resist);

  const existing = enemy.statuses[id];
  if (id === 'slow') {
    if (!existing || potency >= existing.potency) {
      enemy.statuses.slow = { potency, remaining: duration };
    } else {
      existing.remaining = Math.max(existing.remaining, duration);
    }
  } else {
    enemy.statuses[id] = { potency, remaining: duration };
  }
}

export function updateStatuses(enemy, dt) {
  for (const [id, st] of Object.entries(enemy.statuses)) {
    st.remaining -= dt;
    if (st.remaining <= 0) {
      delete enemy.statuses[id];
    }
  }
}