export default {
  id: 'cauteriser-beacon', name: 'Cauteriser Beacon', description: 'Anti-creep pulse.', cost: 105, size: [1, 1], targets: ['ground'], detects: [],
  stats: { range: 2.2, damage: 10, rate: 0.8, damageType: 'thermal', burnDps: 10, burnDuration: 3 },
  attack: { type: 'area-pulse' },
  upgrades: { tier2: { name: 'Cauteriser Beacon Mk II', cost: 85, stats: { damage: 15, range: 2.6 } }, tier3: [{ name: 'Purge Furnace', cost: 170, stats: { range: 3.2 } }, { name: 'Magma Wave', cost: 175, stats: { damage: 18, burnDps: 24 } }] },
  unlock: 'solar-flare-unlock',
  hooks: { onHit(tower,target,api) { api.applyStatus(target,'burn',{ duration:3,dps:tower.stats.burnDps||10 }); api.clearDynamicBlocksInRadius(tower.cx,tower.cy,tower.effectiveRange); } },
  draw(ctx, tower, _time) {
    ctx.save(); ctx.rotate(tower.angle||0); ctx.fillStyle='#101827'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-13,-13,26,26,5); ctx.fill(); ctx.stroke();
    ctx.fillStyle=tower.flash>0?'#fff':'#14b8a6'; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.fill(); ctx.restore();
  },
};
