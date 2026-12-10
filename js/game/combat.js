export function calculateDamage(raw, damageType, enemy, opts = {}) {
  const resist = enemy.resist?.[damageType] ?? 0;
  if (resist >= 1) return 0; // Explicit full immunity
  const afterResist = raw * (1 - resist);
  const armour = opts.piercing ? 0 : (enemy.armour || 0);
  const afterArmour = afterResist - armour;
  return Math.max(afterArmour, raw * 0.2);
}

export function applyDamage(world, enemy, raw, damageType, opts = {}) {
  if (!enemy || !enemy.alive) return 0;
  const dmg = calculateDamage(raw, damageType, enemy, opts);
  enemy.hp -= dmg;
  if (enemy.hp <= 0) {
    enemy.hp = 0;
    enemy.alive = false;
    world.credits += enemy.bounty;
    world.score += enemy.bounty * 10;
    world.events.emit('enemy:died', { enemy });
  }
  return dmg;
}