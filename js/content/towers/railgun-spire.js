import { drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'railgun-spire',
  name: 'Railgun Spire',
  description: 'Fires an armour-piercing kinetic shot through every target in a line.',
  cost: 200,
  size: [1, 1],
  targets: ['ground'],
  detects: [],
  stats: { range: 6, damage: 90, rate: 0.4, damageType: 'kinetic', piercing: true, beamWidth: 0.45 },
  attack: { type: 'line' },
  upgrades: {
    tier2: { name: 'Railgun Spire Mk II', cost: 145, stats: { damage: 125, range: 6.5 } },
    tier3: [
      { name: 'Hypervelocity Lance', description: 'Extreme range and impact damage.', cost: 260, stats: { damage: 190, range: 7.8, beamWidth: 0.35 } },
      { name: 'Accelerator Array', description: 'Cycles the magnetic rails more quickly.', cost: 245, stats: { damage: 145, rate: 0.7, beamWidth: 0.6 } },
    ], tier4: [{"name":"Railgun Spire Precision Core","description":"Raises damage and range for long engagements.","cost":350,"stats":{"damage":157.5,"range":7.1}}, {"name":"Railgun Spire Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":350,"stats":{"damage":112.5,"rate":0.51,"range":6.5}}], tier5: [{"name":"Railgun Spire Ascendant Core","description":"Maximum damage and extended range.","cost":545,"stats":{"damage":229.5,"range":7.9}}, {"name":"Railgun Spire Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":545,"stats":{"damage":162,"rate":0.66,"range":7.1}}]
  },
  unlock: 'start',
  hooks: {},
  draw(ctx, tower) {
    drawTowerDirectArt(ctx, tower, 0);
    ctx.fillStyle = '#111b25';
    ctx.strokeStyle = '#e2e8f0';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-12, 13);
    ctx.lineTo(-8, -10);
    ctx.lineTo(8, -10);
    ctx.lineTo(12, 13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.rotate(tower.angle || 0);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(-2, -18, 4, 23);
    ctx.fillStyle = tower.flash > 0 ? '#ffffff' : '#38d9f5';
    ctx.fillRect(-3, -20, 6, 6);
    ctx.restore();
  },
};
