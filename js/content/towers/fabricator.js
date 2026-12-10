export default {
  id: 'fabricator',
  name: 'Fabricator',
  description: 'Generates +12 credits every 10s. Double output on resource veins.',
  cost: 150,
  size: [1, 1],
  targets: [],
  detects: [],
  stats: { range: 0, income: 12, interval: 10, damageType: 'kinetic' },
  attack: { type: 'economy' },
  upgrades: {
    tier2: { cost: 120, stats: { income: 18 } },
    tier3: [
      { name: 'Deep Extractor', cost: 200, stats: { income: 28 } },
      { name: 'Rapid Smelter', cost: 200, stats: { interval: 6.5, income: 20 } },
    ],
  },
  unlock: 'tech-fabricator',
  draw(ctx, tower, time, ts) {
    ctx.fillStyle = '#14532d';
    ctx.beginPath();
    ctx.arc(0, 0, ts * 0.32, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#9be564';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  },
};