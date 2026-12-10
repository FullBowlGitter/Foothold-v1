export default {
  id: 'cryo-emitter',
  name: 'Cryo Emitter',
  description: 'Chills ground and air targets, slowing their advance.',
  cost: 80,
  size: [1, 1],
  targets: ['ground', 'air'],
  detects: [],
  stats: { range: 2.8, damage: 3, rate: 1.6, slow: 0.35, damageType: 'cryo' },
  attack: { type: 'projectile', speed: 11 },
  upgrades: {
    tier2: { cost: 65, stats: { slow: 0.45, range: 3.2 } },
    tier3: [
      { name: 'Permafrost', cost: 140, stats: { slow: 0.6, range: 3.6 } },
      { name: 'Shatter Lance', cost: 140, stats: { damage: 18, rate: 2.0 } },
    ],
  },
  unlock: 'tech-cryo',
  draw(ctx, tower, time, ts) {
    ctx.strokeStyle = '#22d3ee';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, -ts * 0.34);
    ctx.lineTo(ts * 0.3, ts * 0.24);
    ctx.lineTo(-ts * 0.3, ts * 0.24);
    ctx.closePath();
    ctx.stroke();
  },
};