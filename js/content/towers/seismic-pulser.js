import { drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'seismic-pulser',
  name: 'Seismic Pulser',
  description: 'Ground detector whose explosive pulses reveal and damage burrowed enemies.',
  cost: 130,
  size: [1, 1],
  targets: ['ground'],
  detects: ['burrowed'],
  stats: { range: 3.0, damage: 10, rate: 1 / 1.2, damageType: 'explosive' },
  attack: { type: 'area-pulse' },
  upgrades: {
    tier2: { name: 'Seismic Pulser Mk II', cost: 85, stats: { damage: 15, range: 3.4 } },
    tier3: [
      {
        name: 'Faultline Resonator',
        description: 'Wider sensor coverage and heavier explosive pulses.',
        cost: 155,
        stats: { damage: 23, range: 4.2, rate: 1.0 },
      },
      {
        name: 'Rapid Seismograph',
        description: 'Frequent pulses expose and rupture enemies at close range.',
        cost: 145,
        stats: { damage: 18, range: 3.6, rate: 1.35 },
      },
    ], tier4: [{"name":"Seismic Pulser Precision Core","description":"Raises damage and range for long engagements.","cost":210,"stats":{"damage":17.5,"range":3.5}}, {"name":"Seismic Pulser Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":210,"stats":{"damage":12.5,"rate":1.07,"range":3.2}}], tier5: [{"name":"Seismic Pulser Ascendant Core","description":"Maximum damage and extended range.","cost":325,"stats":{"damage":25.5,"range":4}}, {"name":"Seismic Pulser Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":325,"stats":{"damage":18,"rate":1.38,"range":3.5}}]
  },
  unlock: 'start',
  hooks: {},
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    const active = tower.flash > 0;
    ctx.fillStyle = '#2d2417';
    ctx.strokeStyle = '#d6a84b';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = active ? '#fff7c2' : '#facc15';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 7 + Math.sin(_time * 3) * 0.8, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = active ? '#fff7c2' : '#eab308';
    ctx.beginPath();
    ctx.moveTo(0, -5);
    ctx.lineTo(5, 4);
    ctx.lineTo(1, 4);
    ctx.lineTo(-3, 9);
    ctx.lineTo(-1, 1);
    ctx.lineTo(-5, 1);
    ctx.closePath();
    ctx.fill();
  },
};
