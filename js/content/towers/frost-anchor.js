import { drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'frost-anchor', name: 'Frost Anchor', description: 'Grounding air units.', cost: 125, size: [1, 1], targets: ['air', 'ground'], detects: [],
  stats: { range: 3.6, damage: 14, rate: 0.85, damageType: 'cryo', slowStrength: 0.25, groundDuration: 3.5 },
  attack: { type: 'projectile', projectile: 'pulse-bolt', speed: 12 },
  upgrades: { tier2: { name: 'Frost-Anchor Mk II', cost: 105, stats: { damage: 20, range: 4.0 } }, tier3: [{ name: 'Downburst Cannon', cost: 185, stats: { damage: 22, splashRadius: 1.3 } }, { name: 'Absolute Tether', cost: 190, stats: { damage: 24, slowStrength: 0.45 } }], tier4: [{"name":"Frost Anchor Precision Core","description":"Raises damage and range for long engagements.","cost":255,"stats":{"damage":24.5,"range":4.2}}, {"name":"Frost Anchor Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":255,"stats":{"damage":17.5,"rate":1.09,"range":3.9}}], tier5: [{"name":"Frost Anchor Ascendant Core","description":"Maximum damage and extended range.","cost":395,"stats":{"damage":35.7,"range":4.8}}, {"name":"Frost Anchor Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":395,"stats":{"damage":25.2,"rate":1.4,"range":4.2}}]
  },
  unlock: 'anti-air-telemetry',
  hooks: { onHit(tower,target,api) { api.applyStatus(target,'grounded',{ duration:tower.stats.groundDuration||3.5 }); api.applyStatus(target,'slow',{ strength:tower.stats.slowStrength||0.25,duration:2.2 }); } },
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(tower.angle||0); ctx.fillStyle='#101827'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-13,-13,26,26,5); ctx.fill(); ctx.stroke();
    ctx.fillStyle=tower.flash>0?'#fff':'#14b8a6'; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.fill(); ctx.restore();
  },
};
