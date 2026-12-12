import { drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'flame-projector',
  name: 'Flame Projector',
  description: 'Projects a short thermal cone and applies burn to ground enemies.',
  cost: 90,
  size: [1, 1],
  targets: ['ground'],
  detects: [],
  stats: { range: 1.8, damage: 20, rate: 1.25, damageType: 'thermal', coneAngle: 1.05 },
  attack: { type: 'cone' },
  upgrades: {
    tier2: { name: 'Flame Projector Mk II', cost: 75, stats: { damage: 28, range: 2.0 } },
    tier3: [
      { name: 'Napalm Jet', description: 'Longer-lasting fire across a wider cone.', cost: 150, stats: { damage: 34, range: 2.2, coneAngle: 1.35, burnDps: 12, burnDuration: 4 } },
      { name: 'Incinerator', description: 'Rapid ignition for concentrated thermal damage.', cost: 150, stats: { damage: 30, rate: 2.0, burnDps: 10 } },
    ], tier4: [{"name":"Flame Projector Precision Core","description":"Raises damage and range for long engagements.","cost":205,"stats":{"damage":35,"range":2.1}}, {"name":"Flame Projector Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":205,"stats":{"damage":25,"rate":1.6,"range":1.9}}], tier5: [{"name":"Flame Projector Ascendant Core","description":"Maximum damage and extended range.","cost":320,"stats":{"damage":51,"range":2.4}}, {"name":"Flame Projector Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":320,"stats":{"damage":36,"rate":2.06,"range":2.1}}]
  },
  unlock: 'start',
  hooks: {
    onHit(tower, target, api) {
      api.applyStatus(target, 'burn', {
        duration: tower.stats.burnDuration || 3,
        dps: tower.stats.burnDps || 8,
      });
    },
  },
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    ctx.fillStyle = '#2d1a14';
    ctx.strokeStyle = '#ff7a3d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(-13, -13, 26, 26, 5);
    ctx.fill();
    ctx.stroke();
    ctx.save();
    ctx.rotate(tower.angle || 0);
    ctx.fillStyle = tower.flash > 0 ? '#fff0b3' : '#ff7a3d';
    ctx.beginPath();
    ctx.moveTo(-3, -4);
    ctx.lineTo(14, 0);
    ctx.lineTo(-3, 4);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = `rgba(255, 196, 61, ${0.45 + Math.sin(_time * 8) * 0.1})`;
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
