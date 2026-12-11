export default {
  id: 'toxin-sprayer',
  name: 'Toxin Sprayer',
  description: 'Coats a ground target area in toxic clouds that corrode armour and resistances.',
  cost: 100,
  size: [1, 1],
  targets: ['ground'],
  detects: [],
  stats: { range: 2.8, damage: 7, rate: 0.8, damageType: 'toxic', cloudRadius: 1.1 },
  attack: { type: 'cloud' },
  upgrades: {
    tier2: { name: 'Toxin Sprayer Mk II', cost: 80, stats: { damage: 10, range: 3.0, cloudRadius: 1.25 } },
    tier3: [
      { name: 'Virulent Mix', description: 'Bigger clouds leave stronger corrosion.', cost: 165, stats: { damage: 14, cloudRadius: 1.6, corrodeDuration: 5.5 } },
      { name: 'Aerosol Array', description: 'Fires toxic clouds much more frequently.', cost: 165, stats: { damage: 11, rate: 1.35, range: 3.3 } },
    ],
  },
  unlock: 'start',
  hooks: {
    onHit(tower, target, api) {
      api.applyStatus(target, 'corrode', { duration: tower.stats.corrodeDuration || 4 });
    },
  },
  draw(ctx, tower, _time) {
    ctx.fillStyle = '#17251c';
    ctx.strokeStyle = '#84cc16';
    ctx.lineWidth = 2;
    ctx.fillRect(-12, -12, 24, 24);
    ctx.strokeRect(-12, -12, 24, 24);
    ctx.fillStyle = tower.flash > 0 ? '#ecfccb' : '#84cc16';
    for (let i = 0; i < 3; i++) {
      const a = _time * 0.8 + i * (Math.PI * 2 / 3);
      ctx.beginPath();
      ctx.arc(Math.cos(a) * 6, Math.sin(a) * 6, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  },
};
