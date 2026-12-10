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
    tier2: { cost: 50, stats: { damage: 9 } },
    tier3: [
      { name: 'Twin Pulse', cost: 120, stats: { rate: 4.2 } },
      { name: 'Marksman', cost: 120, stats: { range: 4.4, damage: 20, rate: 1.3 } },
    ],
  },
  unlock: 'tech-pulse',
  draw(ctx, tower, time, ts) {
    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, ts * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#38bdf8';
    ctx.fillRect(-3, -ts * 0.36, 6, ts * 0.32);
  },
};