// js/game/behaviours/attacks.js
// Reusable tower attack behaviour modules. New attack types register here.

import { canTowerAffect, canTowerTarget, selectTarget } from '../combat.js';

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
          if (!canTowerTarget(tower, cand, api._rawWorld)) continue;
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

  cone: {
    fire(tower, target, api) {
      const angle = Math.atan2(target.y - tower.cy, target.x - tower.cx);
      const halfCone = (tower.stats.coneAngle || 1.05) / 2;
      let hitAny = false;
      const nearby = api.world.enemiesInRadius(tower.cx, tower.cy, tower.effectiveRange);
      for (const enemy of nearby) {
        if (!canTowerTarget(tower, enemy, api._rawWorld)) continue;
        const bearing = Math.atan2(enemy.y - tower.cy, enemy.x - tower.cx);
        const delta = Math.atan2(Math.sin(bearing - angle), Math.cos(bearing - angle));
        if (Math.abs(delta) > halfCone) continue;
        hitAny = true;
        api.damage(enemy, tower.stats.damage, tower.stats.damageType, { source: tower });
        tower.def.hooks?.onHit?.(tower, enemy, api);
      }
      if (hitAny) {
        tower.angle = angle;
        api.addEffect({
          kind: 'cone', x: tower.cx, y: tower.cy, angle,
          radius: tower.effectiveRange, spread: tower.stats.coneAngle || 1.05,
          damageType: tower.stats.damageType, ttl: 0.16, maxTtl: 0.16,
        });
        api.emit('tower:fired', { tower, damageType: tower.stats.damageType });
      }
    },
  },

  line: {
    fire(tower, target, api) {
      const angle = Math.atan2(target.y - tower.cy, target.x - tower.cx);
      const dx = Math.cos(angle);
      const dy = Math.sin(angle);
      const width = tower.stats.beamWidth || 0.45;
      const nearby = api.world.enemiesInRadius(tower.cx, tower.cy, tower.effectiveRange);
      let hitAny = false;
      for (const enemy of nearby) {
        if (!canTowerTarget(tower, enemy, api._rawWorld)) continue;
        const ex = enemy.x - tower.cx;
        const ey = enemy.y - tower.cy;
        const along = ex * dx + ey * dy;
        const across = Math.abs(ex * dy - ey * dx);
        if (along < 0 || along > tower.effectiveRange || across > width) continue;
        hitAny = true;
        api.damage(enemy, tower.stats.damage, tower.stats.damageType, {
          source: tower,
          piercing: Boolean(tower.stats.piercing),
        });
        tower.def.hooks?.onHit?.(tower, enemy, api);
      }
      if (hitAny) {
        tower.angle = angle;
        const end = {
          x: tower.cx + dx * tower.effectiveRange,
          y: tower.cy + dy * tower.effectiveRange,
        };
        api.addEffect({
          kind: 'lightning', points: [{ x: tower.cx, y: tower.cy }, end],
          damageType: tower.stats.damageType, ttl: 0.12, maxTtl: 0.12,
        });
        api.emit('tower:fired', { tower, damageType: tower.stats.damageType });
      }
    },
  },

  cloud: {
    fire(tower, target, api) {
      const radius = tower.stats.cloudRadius || 1.1;
      const targets = api.world.enemiesInRadius(target.x, target.y, radius);
      for (const enemy of targets) {
        if (!canTowerAffect(tower, enemy, api._rawWorld)) continue;
        api.damage(enemy, tower.stats.damage, tower.stats.damageType, { source: tower });
        tower.def.hooks?.onHit?.(tower, enemy, api);
      }
      tower.angle = Math.atan2(target.y - tower.cy, target.x - tower.cx);
      api.addEffect({
        kind: 'blast', x: target.x, y: target.y, radius,
        damageType: tower.stats.damageType, color: '#84cc16',
        ttl: 0.55, maxTtl: 0.55,
      });
      api.emit('tower:fired', { tower, damageType: tower.stats.damageType });
    },
  },

  beam: {
    tick(tower, dt, api) {
      let target = tower.state.beamTarget;
      if (!target || !target.alive || !canTowerTarget(tower, target, api._rawWorld)) {
        const nearby = api.world.enemiesInRadius(tower.cx, tower.cy, tower.effectiveRange);
        target = selectTarget(tower, nearby, api._rawWorld);
        if (tower.state.beamTarget !== target) tower.state.lockTime = 0;
        tower.state.beamTarget = target || null;
      }
      if (!target) return;
      tower.state.lockTime = (tower.state.lockTime || 0) + dt;
      const ramp = 1 + tower.state.lockTime * ((tower.stats.rampPerSec || 0.5));
      const maxRamp = tower.stats.maxRampMult || 3;
      const mult = Math.min(maxRamp, ramp);
      tower.state.damageAcc = (tower.state.damageAcc || 0) + dt * (tower.stats.rate || 4);
      if (tower.state.damageAcc >= 1) {
        tower.state.damageAcc -= 1;
        let damageType = tower.stats.damageType;
        if (tower.stats.adaptiveBeam) {
          let weakest = 1;
          for (const [type, resist] of Object.entries(target.resist || {})) {
            if (resist < weakest) { weakest = resist; damageType = type; }
          }
        }
        const damage = tower.stats.damage * mult;
        api.damage(target, damage, damageType, { source: tower, piercing: true });
        tower.def.hooks?.onHit?.(tower, target, api);
        tower.angle = Math.atan2(target.y - tower.cy, target.x - tower.cx);
        api.addEffect({ kind: 'beam', x1: tower.cx, y1: tower.cy, x2: target.x, y2: target.y, damageType, ttl: 0.12, maxTtl: 0.12 });
        api.emit('tower:fired', { tower, damageType });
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
