import { drawTowerDirectArt } from '../../engine/art.js';

// js/content/towers/mortar-battery.js
export default {
  id: 'mortar-battery',
  name: 'Mortar Battery',
  description: 'Long-range explosive shells against ground clusters. Has a minimum range.',
  cost: 120,
  size: [1, 1],
  targets: ['ground'],
  detects: [],
  stats: { range: 4.5, minRange: 1.5, damage: 30, rate: 0.5, damageType: 'explosive', splashRadius: 1.2 },
  attack: { type: 'mortar', projectile: 'mortar-shell', speed: 7.5 },
  upgrades: {
    tier2: { name: 'Mortar Mk II', cost: 100, stats: { damage: 45, splashRadius: 1.35 } },
    tier3: [
      {
        name: 'Cluster Shell',
        description: 'Huge 1.85-tile blast radius clears swarms instantly.',
        cost: 190,
        stats: { damage: 56, splashRadius: 1.85, rate: 0.55 },
      },
      {
        name: 'Siege Howitzer',
        description: 'Massive 98 damage shell with extended 5.8 range.',
        cost: 190,
        stats: { damage: 98, range: 5.8, splashRadius: 1.3, rate: 0.44 },
      },
    ], tier4: [{"name":"Mortar Battery Precision Core","description":"Raises damage and range for long engagements.","cost":255,"stats":{"damage":52.5,"range":5.3}}, {"name":"Mortar Battery Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":255,"stats":{"damage":37.5,"rate":0.64,"range":4.9}}], tier5: [{"name":"Mortar Battery Ascendant Core","description":"Maximum damage and extended range.","cost":395,"stats":{"damage":76.5,"range":5.9}}, {"name":"Mortar Battery Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":395,"stats":{"damage":54,"rate":0.82,"range":5.3}}]
  },
  unlock: 'start',
  hooks: {},
  draw(ctx, tower) {
    drawTowerDirectArt(ctx, tower, 0);
    // Heavy braced square platform
    ctx.fillStyle = '#25231b';
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-15, -15, 30, 30, 4);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(tower.angle || 0);
    ctx.fillStyle = '#475569';
    ctx.fillRect(-5, -7, 19, 14);
    ctx.fillStyle = tower.flash > 0 ? '#fef08a' : '#facc15';
    ctx.fillRect(10, -5, 6, 10);
    ctx.restore();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.arc(0, 0, 6, 0, Math.PI * 2);
    ctx.fill();
  },
};
