import { drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'sensor-mast',
  name: 'Sensor Mast',
  description: 'Reveals cloaked enemies and gives adjacent towers 10% more range.',
  cost: 70,
  size: [1, 1],
  targets: [],
  detects: ['cloaked'],
  stats: { range: 4, damage: 0, rate: 0, damageType: 'none', auraRadius: 1.5, auraRangeBuff: 1.1 },
  attack: { type: 'none' },
  upgrades: {
    tier2: { name: 'Sensor Mast Mk II', cost: 55, stats: { range: 4.6, auraRadius: 1.8 } },
    tier3: [
      { name: 'Orbital Uplink', description: 'Expands detection and grants 15% nearby range.', cost: 120, stats: { range: 5.8, auraRadius: 2.4, auraRangeBuff: 1.15 } },
      { name: 'Targeting Nexus', description: 'Grants nearby towers 20% range and faster fire.', cost: 145, stats: { range: 5, auraRadius: 2, auraRangeBuff: 1.2, auraRateBuff: 1.08 } },
    ], tier4: [{"name":"Sensor Mast Sentinel Grid","description":"Greater detection and tower range.","cost":195,"stats":{"range":5.4,"auraRadius":2.3,"auraRangeBuff":1.25}}, {"name":"Sensor Mast Rapid Grid","description":"Broad coverage with faster nearby towers.","cost":195,"stats":{"range":5,"auraRadius":2,"auraRateBuff":1.2}}], tier5: [{"name":"Sensor Mast Meridian Sentinel","description":"Maximum detection and range coverage.","cost":300,"stats":{"range":6.6,"auraRadius":2.8,"auraRangeBuff":1.35}}, {"name":"Sensor Mast Command Overclock","description":"Maximum support fire-rate coverage.","cost":300,"stats":{"range":5.8,"auraRadius":2.5,"auraRateBuff":1.35}}]
  },
  unlock: 'start',
  hooks: {},
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    ctx.fillStyle = '#15242c';
    ctx.strokeStyle = '#38d9f5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 5, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.lineTo(0, -13);
    ctx.stroke();
    const pulse = 4 + (Math.sin(_time * 2.5) + 1) * 2;
    ctx.beginPath();
    ctx.arc(0, -13, pulse, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = tower.flash > 0 ? '#ffffff' : '#7dd3fc';
    ctx.beginPath();
    ctx.arc(0, -13, 2.5, 0, Math.PI * 2);
    ctx.fill();
  },
};
