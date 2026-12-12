import { drawTowerDirectArt } from '../../engine/art.js';

// js/content/towers/fabricator.js
export default {
  id: 'fabricator',
  name: 'Fabricator',
  description: 'Generates +12 credits every 10s. Earns double on resource veins (*).',
  cost: 150,
  size: [1, 1],
  targets: [],
  detects: [],
  stats: { range: 0, damage: 0, rate: 0, damageType: 'none', incomeAmount: 12, incomeInterval: 10 },
  attack: { type: 'economy' },
  upgrades: {
    tier2: { name: 'Fabricator Mk II', cost: 120, stats: { incomeAmount: 20 } },
    tier3: [
      {
        name: 'Refinery Rig',
        description: '+36 credits every 10s (72 on a resource vein).',
        cost: 220,
        stats: { incomeAmount: 36 },
      },
      {
        name: 'Supply Relay',
        description: '+24 credits every 10s and +15% fire rate to nearby towers.',
        cost: 200,
        stats: { incomeAmount: 24, range: 2.3, auraRadius: 2.3, auraRateBuff: 1.15 },
      },
    ], tier4: [{"name":"Fabricator Mega Refinery","description":"High-output income specialization.","cost":295,"stats":{"incomeAmount":29,"incomeInterval":8}}, {"name":"Fabricator Market Relay","description":"Balanced income plus a stronger support aura.","cost":295,"stats":{"incomeAmount":22,"range":3,"auraRadius":3,"auraRateBuff":1.22}}], tier5: [{"name":"Fabricator Planetary Foundry","description":"Maximum passive income for resource veins.","cost":455,"stats":{"incomeAmount":43,"incomeInterval":6}}, {"name":"Fabricator Meridian Network","description":"High income and broad support coverage.","cost":455,"stats":{"incomeAmount":31,"range":3.8,"auraRadius":3.8,"auraRateBuff":1.3}}]
  },
  unlock: 'start',
  hooks: {},
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    ctx.fillStyle = '#1b2b20';
    ctx.strokeStyle = tower.isVein ? '#facc15' : '#9be564';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-14, -14, 28, 28, 5);
    ctx.fill();
    ctx.stroke();

    // Spinning harvest core
    ctx.save();
    ctx.rotate(_time * 1.4);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 2;
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();

    ctx.fillStyle = '#9be564';
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
  },
};
