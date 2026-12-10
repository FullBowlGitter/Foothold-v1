export default {
  id: 'mortar-battery',
  name: 'Mortar Battery',
  description: 'Long-range explosive shells for dense ground packs.',
  cost: 120,
  size: [1, 1],
  targets: ['ground'],
  detects: [],
  stats: { range: 4.5, minRange: 1.2, damage: 30, rate: 0.55, splashRadius: 1.2, damageType: 'explosive' },
  attack: { type: 'projectile', speed: 8 },
  upgrades: {
    tier2: { cost: 95, stats: { damage: 45, splashRadius: 1.4 } },
    tier3: [
      { name: 'Cluster Barrage', cost: 180, stats: { rate: 0.9, splashRadius: 1.6 } },
      { name: 'Siege Howitzer', cost: 180, stats: { damage: 95, range: 5.5 } },
    ],
  },
  unlock: 'tech-mortar',
  draw(ctx, tower, time, ts) {
    ctx.fillStyle = '#422006';
    ctx.fillRect(-ts * 0.3, -ts * 0.3, ts * 0.6, ts * 0.6);
    ctx.strokeStyle = '#eab308';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(-ts * 0.3, -ts * 0.3, ts * 0.6, ts * 0.6);
  },
};