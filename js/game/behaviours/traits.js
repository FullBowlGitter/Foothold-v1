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
    onUpdate(enemy, dt, api) {
      enemy.state.phaseTimer = (enemy.state.phaseTimer || 0) + dt;
      if (enemy.state.phaseTimer >= 6.0) {
        enemy.state.phaseTimer = 0;
        api.teleportAlongRoute(enemy, 3.0);
      }
    },
  },

  thief: {
    onReachOutpost(enemy, outpost, api) {
      if (enemy.state.retreating || enemy.statuses.has('emp-jammed')) return;
      enemy.state.retreating = true;
      enemy.state.stolenCargo = api.stealCredits(enemy.threat * 15);
      enemy.alive = true;
      enemy.reachedOutpost = false;
      enemy.distance = 0;
      api.emit('enemy:escaped', { enemy, stolen: enemy.state.stolenCargo });
    },
    onDeath(enemy, api) {
      if (!enemy.state.retreating) return;
      const bonusRate = api.world.techBonuses?.bountyProtocols ? 1 : 0.5;
      api.addCredits(enemy.state.stolenCargo + Math.round(enemy.bounty * bonusRate), enemy.x, enemy.y);
    },
  },

  parasite: {
    onDeath(enemy, api) {
      if (enemy.statuses.has('burn') || enemy.statuses.has('emp-jammed')) return;
      let nearest = null;
      let nearestDist = Infinity;
      for (const tower of api.world.towers) {
        const d = Math.hypot(tower.cx - enemy.x, tower.cy - enemy.y);
        if (d <= 2.2 && d < nearestDist) { nearest = tower; nearestDist = d; }
      }
      if (nearest) api.debuffTowerRate(nearest, 0.6, 5);
    },
  },

  'spore-carrier': {
    onDeath(enemy, api) {
      if (enemy.statuses.has('burn')) return;
      let best = null;
      let bestDist = Infinity;
      for (let y = Math.max(0, Math.floor(enemy.y - 1.5)); y <= Math.min(api.world.rows - 1, Math.ceil(enemy.y + 1.5)); y++) {
        for (let x = Math.max(0, Math.floor(enemy.x - 1.5)); x <= Math.min(api.world.cols - 1, Math.ceil(enemy.x + 1.5)); x++) {
          const d = Math.hypot(x - enemy.x, y - enemy.y);
          if (d <= 1.5 && api.world.isTileFreeForHazard(x, y)) {
            if (d < bestDist) { best = { x, y }; bestDist = d; }
          }
        }
      }
      if (best) api.toggleDynamicBlock(best.x, best.y, true);
    },
  },

  adaptive: {
    onDamaged(enemy, amount, type) {
      const threshold = enemy.maxHp * 0.25;
      enemy.state.damageChunk = (enemy.state.damageChunk || 0) + amount;
      if (enemy.state.damageChunk < threshold) return;
      enemy.state.damageChunk %= threshold;
      enemy.resist[type] = (enemy.resist[type] || 0) + 0.40;
      enemy.state.adaptedType = type;
      const weakTypes = ['kinetic','energy','thermal','cryo','explosive','toxic'].filter((t) => t !== type);
      const weak = weakTypes[Math.floor((enemy.state.adaptiveIndex || 0) % weakTypes.length)];
      enemy.state.adaptiveIndex = (enemy.state.adaptiveIndex || 0) + 1;
      enemy.resist[weak] = (enemy.resist[weak] || 0) - 0.25;
    },
  },

  swooper: {
    onUpdate(enemy, _dt) {
      if (enemy.alive && enemy.hp <= enemy.maxHp * 0.5 && !enemy.state.dived) {
        enemy.state.dived = true;
        enemy.layer = 'ground';
        enemy.speed *= 1.35;
        enemy.armour += 3;
      }
    },
  },

  'shield-aura': {
    onUpdate(enemy, dt, api) {
      if (enemy.statuses.has('emp-jammed')) return;
      enemy.state.auraTimer = (enemy.state.auraTimer || 0) + dt;
      if (enemy.state.auraTimer < 4.5) return;
      enemy.state.auraTimer = 0;
      for (const ally of api.world.enemiesInRadius(enemy.x, enemy.y, 2.2)) {
        if (!ally.alive) continue;
        ally.shield = Math.min(ally.maxShield, ally.shield + 35);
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
