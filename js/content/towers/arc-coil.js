export default {
  id: 'arc-coil',
  name: 'Arc Coil',
  description: 'High-voltage arc that jumps between nearby targets.',
  cost: 100,
  size: [1, 1],
  targets: ['ground', 'air'],
  detects: [],
  stats: { range: 2.6, damage: 13, rate: 1.0, damageType: 'energy', chains: 3 },
  attack: { type: 'projectile', speed: 16 },
  upgrades: {
    tier2: { cost: 85, stats: { damage: 19, chains: 4 } },
    tier3: [
      { name: 'Tesla Web', cost: 160, stats: { chains: 6, range: 3.2 } },
      { name: 'Overcharger', cost: 160, stats: { damage: 36, rate: 1.3 } },
    ],
  },
  unlock: 'tech-arc',
  draw(ctx, tower, time, ts) {
    ctx.fillStyle = '#2e1065';
    ctx.beginPath();
    ctx.arc(0, 0, ts * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#a855f7';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.fillStyle = '#e9d5ff';
    ctx.beginPath();
    ctx.arc(0, 0, ts * 0.13, 0, Math.PI * 2);
    ctx.fill();
  },
};