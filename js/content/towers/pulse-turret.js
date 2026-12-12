// js/content/towers/pulse-turret.js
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
  draw(ctx, tower) {
    // Octagonal armoured base
    ctx.fillStyle = '#1b2c36';
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -14, 28, 28, 6);
    ctx.fill();
    ctx.stroke();

    // Rotating turret head
    ctx.save();
    ctx.rotate(tower.angle || 0);
    ctx.fillStyle = '#e2e8f0';
    if ((tower.specializationName || tower.branchName) === 'Twin Pulse') {
      ctx.fillRect(2, -6, 15, 4);
      ctx.fillRect(2, 2, 15, 4);
    } else if ((tower.specializationName || tower.branchName) === 'Marksman') {
      ctx.fillRect(2, -2.5, 20, 5);
    } else {
      ctx.fillRect(2, -3.5, 14, 7);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 8, 0, Math.PI * 2);
    ctx.fillStyle = tower.flash > 0 ? '#ffffff' : '#cbd5e1';
    ctx.fill();
    ctx.fillStyle = '#38d9f5';
    ctx.beginPath();
    ctx.arc(0, 0, 3.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
