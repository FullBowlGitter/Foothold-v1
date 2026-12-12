// js/content/towers/pulse-turret.js
import { drawBevelledHullPlate, drawGlowingLens, drawRecessedVent, drawSensorArc, drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'pulse-turret',
  name: 'Pulse Turret',
  description: 'Reliable rapid fire against ground and air.',
  cost: 60,
  size: [1, 1],
  targets: ['ground', 'air'],
  detects: [],
  stats: { range: 3.0, damage: 6, rate: 2.5, damageType: 'kinetic' },
  attack: { type: 'projectile', projectile: 'pulse-bolt', speed: 13 },
  upgrades: {
    tier2: { name: 'Pulse Turret Mk II', cost: 50, stats: { damage: 9, range: 3.2 } },
    tier3: [
      {
        name: 'Twin Pulse',
        description: 'Blistering 4.2 shots/sec fire rate.',
        cost: 120,
        stats: { rate: 4.2, damage: 10 },
      },
      {
        name: 'Marksman',
        description: 'Long range with 25% chance for 2x critical hits.',
        cost: 120,
        stats: { range: 4.4, damage: 18, rate: 1.25, critChance: 0.25 },
      },
    ], tier4: [{"name":"Pulse Turret Precision Core","description":"Raises damage and range for long engagements.","cost":160,"stats":{"damage":10.5,"range":3.5}}, {"name":"Pulse Turret Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":160,"stats":{"damage":7.5,"rate":3.2,"range":3.2}}], tier5: [{"name":"Pulse Turret Ascendant Core","description":"Maximum damage and extended range.","cost":250,"stats":{"damage":15.3,"range":4}}, {"name":"Pulse Turret Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":250,"stats":{"damage":10.8,"rate":4.13,"range":3.5}}]
  },
  unlock: 'start',
  hooks: {
    onBeforeHit(tower, target, api, dmg) {
      if (tower.stats.critChance && api.rng() < tower.stats.critChance) {
        api.spawnBurst(target.x, target.y, '#ffffff', 5);
        return dmg * 2;
      }
      return dmg;
    },
  },
  draw(ctx, tower, time) {
    drawTowerDirectArt(ctx, tower, time === 0 ? 0 : time);
    const tier = tower.tier || 1;
    const recoil = tower.flash > 0 ? -2.8 : 0;
    const branch = tower.specializationName || tower.branchName;

    drawBevelledHullPlate(ctx, -14, -14, 28, 28, 5, tier >= 2 ? '#192d3c' : '#1b2c36', '#94a3b8');
    ctx.fillStyle = 'rgba(234,244,248,0.12)';
    ctx.fillRect(-10, -11, 20, 3);
    drawRecessedVent(ctx, -9, 9, 18, 4, tier >= 2 ? 4 : 2);

    if (tier >= 2) {
      ctx.fillStyle = '#274458';
      ctx.fillRect(-16, -5, 5, 10);
      ctx.fillRect(11, -5, 5, 10);
    }

    ctx.save();
    ctx.rotate(tower.angle || 0);
    ctx.fillStyle = '#e2e8f0';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1;
    if (branch === 'Twin Pulse') {
      ctx.fillRect(2 + recoil, -7, 16, 4.5);
      ctx.fillRect(2 + recoil, 2.5, 16, 4.5);
      ctx.strokeRect(2 + recoil, -7, 16, 4.5);
      ctx.strokeRect(2 + recoil, 2.5, 16, 4.5);
    } else if (branch === 'Marksman') {
      ctx.fillRect(2 + recoil, -3, 21, 6);
      ctx.strokeRect(2 + recoil, -3, 21, 6);
      ctx.fillStyle = '#38d9f5';
      ctx.fillRect(17 + recoil, -1.8, 6, 3.6);
    } else {
      ctx.fillRect(2 + recoil, -3.5, 14, 7);
      ctx.strokeRect(2 + recoil, -3.5, 14, 7);
    }

    ctx.fillStyle = tower.flash > 0 ? '#ffffff' : '#cbd5e1';
    ctx.beginPath();
    ctx.arc(0, 0, tier >= 4 ? 9 : 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.stroke();
    drawGlowingLens(ctx, 0, 0, tower.flash > 0 ? 4.2 : 3.2, '#38d9f5');

    if (tier >= 3) {
      const side = tower.visual?.branchIndex === 1 ? 1 : -1;
      drawBevelledHullPlate(ctx, side * 10 - (side > 0 ? 0 : 6), -8, 6, 16, 2, '#274458', '#38d9f5');
    }
    if (tier >= 4) {
      ctx.strokeStyle = '#dbeafe';
      ctx.beginPath(); ctx.moveTo(-7, -7); ctx.lineTo(-11, -12); ctx.moveTo(7, -7); ctx.lineTo(11, -12); ctx.stroke();
    }
    if (tier >= 5) {
      const ringAngle = time * 0.9;
      drawSensorArc(ctx, 0, 0, 12, ringAngle, '#38d9f5', 1.4);
      ctx.fillStyle = '#eaf4f8';
      ctx.beginPath(); ctx.moveTo(-6, -9); ctx.lineTo(0, -16); ctx.lineTo(6, -9); ctx.closePath(); ctx.fill();
    } else if (tier >= 2) {
      drawSensorArc(ctx, 0, 0, 10.5, time * 0.35, '#38d9f5', 1);
    }
    ctx.restore();
  },
};
