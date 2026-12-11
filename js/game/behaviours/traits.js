// js/game/behaviours/traits.js
// Reusable enemy trait modules referenced by name from enemy definitions.

export const traitBehaviours = {
  swarm: {},
  cloaked: {},
  armoured: {},
  fast: {},
  boss: {},

  regenerating: {
    onUpdate(enemy, dt) {
      if (!enemy.alive || enemy.hp >= enemy.maxHp) return;
      // Regenerate 1.4% max HP per second (paused briefly when burning)
      if (enemy.statuses.has('burn')) return;
      const rate = enemy.def.regenRate ?? enemy.maxHp * 0.014;
      enemy.hp = Math.min(enemy.maxHp, enemy.hp + rate * dt);
    },
  },

  shielded: {
    onUpdate(enemy, dt) {
      if (!enemy.alive || enemy.maxShield <= 0) return;
      enemy.sinceLastHit += dt;
      if (enemy.sinceLastHit >= enemy.shieldRegenDelay && enemy.shield < enemy.maxShield) {
        enemy.shield = Math.min(enemy.maxShield, enemy.shield + enemy.shieldRegenRate * dt);
      }
    },
  },

  healer: {
    onUpdate(enemy, dt, api) {
      enemy.state.healTimer = (enemy.state.healTimer || 0) + dt;
      if (enemy.state.healTimer >= 1.5) {
        enemy.state.healTimer = 0;
        const nearby = api.world.enemiesInRadius(enemy.x, enemy.y, enemy.def.healRadius || 2.0);
        for (const ally of nearby) {
          if (ally.alive && ally.hp < ally.maxHp) {
            ally.hp = Math.min(ally.maxHp, ally.hp + (enemy.def.healAmount || 12));
          }
        }
      }
    },
  },

  burrowed: {
    onUpdate(enemy, dt) {
      enemy.state.burrowTimer = (enemy.state.burrowTimer || 0) + dt;
      const cycle = enemy.state.burrowTimer % 4.0;
      enemy.burrowed = cycle < 3.0;
    },
  },

  phasing: {
    onUpdate(enemy, dt) {
      enemy.state.phaseTimer = (enemy.state.phaseTimer || 0) + dt;
      if (enemy.state.phaseTimer >= 6.0) {
        enemy.state.phaseTimer = 0;
        enemy.distance += 3.0;
      }
    },
  },

  splitter: {
    onDeath(enemy, api) {
      const childId = enemy.def.splitInto;
      const count = enemy.def.splitCount || 2;
      if (!childId) return;
      for (let i = 0; i < count; i++) {
        api.spawn(childId, enemy.routeId, Math.max(0, enemy.progress - 0.01 * i));
      }
    },
  },
};
