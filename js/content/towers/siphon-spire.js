import { drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'siphon-spire', name: 'Siphon Spire', description: 'Toxic debuff and economy.', cost: 135, size: [1, 1], targets: ['ground', 'air'], detects: [],
  stats: { range: 3.0, damage: 10, rate: 1.2, damageType: 'toxic' },
  attack: { type: 'chain', chains: 2 },
  upgrades: { tier2: { name: 'Siphon Spire Mk II', cost: 110, stats: { damage: 15, range: 3.3 } }, tier3: [{ name: 'Tithe Collector', cost: 200, stats: { damage: 18 } }, { name: 'Acid Leech', cost: 195, stats: { damage: 20, chains: 2 } }], tier4: [{"name":"Siphon Spire Precision Core","description":"Raises damage and range for long engagements.","cost":270,"stats":{"damage":17.5,"range":3.5}}, {"name":"Siphon Spire Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":270,"stats":{"damage":12.5,"rate":1.54,"range":3.2}}], tier5: [{"name":"Siphon Spire Ascendant Core","description":"Maximum damage and extended range.","cost":420,"stats":{"damage":25.5,"range":4}}, {"name":"Siphon Spire Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":420,"stats":{"damage":18,"rate":1.98,"range":3.5}}]
  },
  unlock: 'outer-relay-jump',
  hooks: { onHit(tower,target,api) { api.applyStatus(target,'corrode',{ duration:4 }); api.applyStatus(target,'marked',{ duration:12 }); } },
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(tower.angle||0); ctx.fillStyle='#101827'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-13,-13,26,26,5); ctx.fill(); ctx.stroke();
    ctx.fillStyle=tower.flash>0?'#fff':'#14b8a6'; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.fill(); ctx.restore();
  },
};
