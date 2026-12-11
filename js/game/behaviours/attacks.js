// js/game/behaviours/attacks.js
// Reusable tower attack behaviour modules. New attack types register here.

import { canTowerTarget } from '../combat.js';

export const attackBehaviours = {
  projectile: {
    fire(tower, target, api) {
      const p = api.spawnProjectile({
        tower,
        target,
        x: tower.cx,
        y: tower.cy,
        speed: tower.attack.speed || 12,
        damage: tower.stats.damage,
        damageType: tower.stats.damageType,
        piercing: Boolean(tower.stats.piercing),
        splashRadius: tower.stats.splashRadius || 0,
        status: tower.attack.status || null,
        homing: tower.attack.homing !== false,
      });
      tower.angle = Math.atan2(target.y - tower.cy, target.x - tower.cx);
      api.emit('tower:fired', { tower, damageType: tower.stats.damageType, projectile: p });
    },
  },

  mortar: {
    fire(tower, target, api) {
      // Predict slightly ahead along enemy velocity
      const tx = target.x;
      const ty = target.y;
      api.spawnProjectile({
        tower,
        target: null,
        targetX: tx,
        targetY: ty,
        x: tower.cx,
        y: tower.cy,
        speed: tower.attack.speed || 7.5,
        damage: tower.stats.damage,
        damageType: tower.stats.damageType,
        piercing: Boolean(tower.stats.piercing),
        splashRadius: tower.stats.splashRadius || 1.2,
        status: tower.attack.status || null,
        homing: false,
      });
      tower.angle = Math.atan2(ty - tower.cy, tx - tower.cx);
      api.emit('tower:fired', { tower, damageType: tower.stats.damageType });
    },
  },

  chain: {
    fire(tower, target, api) {
      const maxChains = (tower.stats.chains || 3) + 1; // primary + chains
      const chainRange = tower.stats.chainRange || 2.2;
      const hitSet = new Set();
      const points = [{ x: tower.cx, y: tower.cy }];

      let current = target;
      let dmg = tower.stats.damage;

      for (let i = 0; i < maxChains && current; i++) {
        hitSet.add(current.id);
        points.push({ x: current.x, y: current.y });
        api.damage(current, dmg, tower.stats.damageType, {
          source: tower,
          shieldBonusMult: 1.35,
          piercing: Boolean(tower.stats.piercing),
        });
        if (i === 0 && tower.stats.stunDuration) {
          api.applyStatus(current, 'stun', { duration: tower.stats.stunDuration });
        }
        tower.def.hooks?.onHit?.(tower, current, api);

        // Find next nearest unhit valid target within chainRange
        const nearby = api.world.enemiesInRadius(current.x, current.y, chainRange);
        let next = null;
        let bestDist = Infinity;
        for (const cand of nearby) {
          if (hitSet.has(cand.id) || !cand.alive) continue;
          if (!tower.targets.includes(cand.layer)) continue;
          const d = Math.hypot(cand.x - current.x, cand.y - current.y);
          if (d < bestDist) {
            bestDist = d;
            next = cand;
          }
        }
        current = next;
        dmg *= 0.85;
      }

      tower.angle = Math.atan2(target.y - tower.cy, target.x - tower.cx);
      api.addEffect({
        kind: 'lightning',
        points,
        damageType: tower.stats.damageType,
        ttl: 0.18,
        maxTtl: 0.18,
      });
      api.emit('tower:fired', { tower, damageType: tower.stats.damageType });
    },
  },

  'area-pulse': {
    fire(tower, target, api) {
      const enemies = api.world.enemiesInRadius(tower.cx, tower.cy, tower.effectiveRange);
      let hitAny = false;
      for (const e of enemies) {
        if (!canTowerTarget(tower, e, api._rawWorld)) continue;
        hitAny = true;
        if (tower.stats.damage > 0) {
          api.damage(e, tower.stats.damage, tower.stats.damageType, {
            source: tower,
            piercing: Boolean(tower.stats.piercing),
          });
        }
        if (tower.stats.slowStrength) {
          api.applyStatus(e, 'slow', {
            strength: tower.stats.slowStrength,
            duration: tower.stats.slowDuration || 2.2,
          });
        }
        if (tower.stats.appliesCorrode) {
          api.applyStatus(e, 'corrode', { duration: 4.0 });
        }
        tower.def.hooks?.onHit?.(tower, e, api);
      }
      if (hitAny) {
        api.addEffect({
          kind: 'ring',
          x: tower.cx,
          y: tower.cy,
          radius: tower.effectiveRange,
          damageType: tower.stats.damageType,
          ttl: 0.28,
          maxTtl: 0.28,
        });
        api.emit('tower:fired', { tower, damageType: tower.stats.damageType });
      }
    },
  },

  economy: {
    tick(tower, dt, api) {
      const interval = tower.stats.incomeInterval || 10;
      const baseAmount = tower.stats.incomeAmount || 12;
      tower.state.incomeTimer = (tower.state.incomeTimer || 0) + dt;
      if (tower.state.incomeTimer >= interval) {
        tower.state.incomeTimer -= interval;
        const mult = tower.isVein ? 2 : 1;
        const earned = baseAmount * mult;
        tower.creditsEarned += earned;
        api.addCredits(earned, tower.cx, tower.cy);
      }
    },
  },

  none: {
    tick() {},
  },
};
