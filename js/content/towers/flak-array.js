export default {
  id: 'flak-array',
  name: 'Flak Array',
  description: 'Dedicated high-velocity anti-air interceptor.',
  cost: 110,
  size: [1, 1],
  targets: ['air'],
  detects: [],
  stats: { range: 4.2, damage: 16, rate: 1.8, damageType: 'explosive' },
  attack: { type: 'projectile', speed: 15 },
  upgrades: {
    tier2: { cost: 80, stats: { damage: 24, range: 4.8 } },
    tier3: [
      { name: 'Sky Sweeper', cost: 150, stats: { rate: 3.0 } },
      { name: 'SAM Launcher', cost: 150, stats: { damage: 52, range: 5.8 } },
    ],
  },
  unlock: 'tech-flak',
  draw(ctx, tower, time, ts) {
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-ts * 0.26, -ts * 0.26, ts * 0.52, ts * 0.52);
    ctx.beginPath();
    ctx.moveTo(-ts * 0.26, -ts * 0.26);
    ctx.lineTo(ts * 0.26, ts * 0.26);
    ctx.stroke();
  },
};