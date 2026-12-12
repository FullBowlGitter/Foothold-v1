import { drawTowerDirectArt } from '../../engine/art.js';

export default {
  id: 'faraday-pylon', name: 'Faraday Pylon', description: 'EMP and parasite protection.', cost: 95, size: [1, 1], targets: [], detects: [],
  stats: { range: 3.0, damage: 0, rate: 0, damageType: 'none', auraRadius: 3.0, auraRateBuff: 1.25 },
  attack: { type: 'none' },
  upgrades: { tier2: { name: 'Faraday Pylon Mk II', cost: 80, stats: { range: 3.4, auraRateBuff: 1.08 } }, tier3: [{ name: 'Capacitor Bank', cost: 160, stats: { range: 3.4 } }, { name: 'Conduit Grid', cost: 165, stats: { range: 3.5, auraRateBuff: 1.18, auraRangeBuff: 1.10 } }], tier4: [{"name":"Faraday Pylon Sentinel Grid","description":"Greater detection and tower range.","cost":225,"stats":{"range":4.1,"auraRadius":4.7,"auraRangeBuff":1.25}}, {"name":"Faraday Pylon Rapid Grid","description":"Broad coverage with faster nearby towers.","cost":225,"stats":{"range":3.8,"auraRadius":4.1,"auraRateBuff":1.2}}], tier5: [{"name":"Faraday Pylon Meridian Sentinel","description":"Maximum detection and range coverage.","cost":350,"stats":{"range":4.9,"auraRadius":5.7,"auraRangeBuff":1.35}}, {"name":"Faraday Pylon Command Overclock","description":"Maximum support fire-rate coverage.","cost":350,"stats":{"range":4.3,"auraRadius":5.1,"auraRateBuff":1.35}}]
  },
  unlock: 'magneto-pulse-unlock',
  hooks: { onUpdate(tower,dt,api) { for (const ally of api.world.towers) { const d=Math.hypot(ally.cx-tower.cx,ally.cy-tower.cy); if(d<=tower.effectiveRange && tower.state.overcharge>0) ally.rateBuff=Math.max(ally.rateBuff,1.25); } tower.state.overcharge=Math.max(0,(tower.state.overcharge||0)-dt); } },
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(tower.angle||0); ctx.fillStyle='#101827'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-13,-13,26,26,5); ctx.fill(); ctx.stroke();
    ctx.fillStyle=tower.flash>0?'#fff':'#14b8a6'; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.fill(); ctx.restore();
  },
};
