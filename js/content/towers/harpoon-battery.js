import { drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'harpoon-battery', name: 'Harpoon Battery', description: 'Anti-escape tether.', cost: 115, size: [1, 1], targets: ['ground', 'air'], detects: [],
  stats: { range: 3.8, damage: 22, rate: 0.9, damageType: 'kinetic', slowStrength: 0.30, slowDuration: 1.8 },
  attack: { type: 'projectile', projectile: 'pulse-bolt', speed: 12 },
  upgrades: { tier2: { name: 'Harpoon Battery Mk II', cost: 95, stats: { damage: 32, range: 4.1 } }, tier3: [{ name: 'Winch Reel', cost: 175, stats: { damage: 24, rate: 1.0 } }, { name: 'Rail-Spear', cost: 185, stats: { damage: 58, range: 4.8, piercing: true } }], tier4: [{"name":"Harpoon Battery Precision Core","description":"Raises damage and range for long engagements.","cost":250,"stats":{"damage":38.5,"range":4.5}}, {"name":"Harpoon Battery Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":250,"stats":{"damage":27.5,"rate":1.15,"range":4.1}}], tier5: [{"name":"Harpoon Battery Ascendant Core","description":"Maximum damage and extended range.","cost":390,"stats":{"damage":56.1,"range":5}}, {"name":"Harpoon Battery Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":390,"stats":{"damage":39.6,"rate":1.48,"range":4.5}}]
  },
  unlock: 'outer-relay-jump',
  hooks: { onHit(tower,target,api) { api.applyStatus(target,'slow',{ strength:0.30,duration:1.8 }); } },
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(tower.angle||0); ctx.fillStyle='#101827'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-13,-13,26,26,5); ctx.fill(); ctx.stroke();
    ctx.fillStyle=tower.flash>0?'#fff':'#14b8a6'; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.fill(); ctx.restore();
  },
};
