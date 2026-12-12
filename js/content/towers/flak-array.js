import { drawTowerDirectArt } from '../../engine/art.js';

// js/content/towers/flak-array.js
export default {
  id: 'flak-array',
  name: 'Flak Array',
  description: 'Dedicated anti-air cannon firing airburst explosive shells.',
  cost: 110,
  size: [1, 1],
  targets: ['air'],
  detects: [],
  stats: { range: 4.0, damage: 14, rate: 1.5, damageType: 'explosive', splashRadius: 0.8 },
  attack: { type: 'projectile', projectile: 'flak-shell', speed: 15 },
  upgrades: {
    tier2: { name: 'Flak Array Mk II', cost: 90, stats: { damage: 21, range: 4.5, splashRadius: 0.95 } },
    tier3: [
      {
        name: 'Sky Sweeper',
        description: 'Rapid 2.4/s volley clears air swarms.',
        cost: 165,
        stats: { rate: 2.4, damage: 24, range: 4.8 },
      },
      {
        name: 'Shrapnel Barrage',
        description: 'Heavy 38 dmg flak bursts with wide 1.4-tile radius.',
        cost: 165,
        stats: { damage: 38, splashRadius: 1.4, rate: 1.4 },
      },
    ], tier4: [{"name":"Flak Array Precision Core","description":"Raises damage and range for long engagements.","cost":225,"stats":{"damage":24.5,"range":4.7}}, {"name":"Flak Array Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":225,"stats":{"damage":17.5,"rate":1.92,"range":4.3}}], tier5: [{"name":"Flak Array Ascendant Core","description":"Maximum damage and extended range.","cost":350,"stats":{"damage":35.7,"range":5.3}}, {"name":"Flak Array Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":350,"stats":{"damage":25.2,"rate":2.47,"range":4.7}}]
  },
  unlock: 'start',
  hooks: {},
  draw(ctx, tower) {
    drawTowerDirectArt(ctx, tower, 0);
    ctx.fillStyle = '#1f2937';
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(tower.angle || 0);
    ctx.fillStyle = '#fde047';
    ctx.fillRect(0, -6.5, 15, 3.5);
    ctx.fillRect(0, 3, 15, 3.5);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.roundRect(-8, -8, 14, 16, 4);
    ctx.fill();
    ctx.restore();
  },
};
