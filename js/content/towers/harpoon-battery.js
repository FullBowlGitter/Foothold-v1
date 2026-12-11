export default {
  id: 'harpoon-battery', name: 'Harpoon Battery', description: 'Anti-escape tether.', cost: 115, size: [1, 1], targets: ['ground', 'air'], detects: [],
  stats: { range: 3.8, damage: 22, rate: 0.9, damageType: 'kinetic', slowStrength: 0.30, slowDuration: 1.8 },
  attack: { type: 'projectile', projectile: 'pulse-bolt', speed: 12 },
  upgrades: { tier2: { name: 'Harpoon Battery Mk II', cost: 95, stats: { damage: 32, range: 4.1 } }, tier3: [{ name: 'Winch Reel', cost: 175, stats: { damage: 24, rate: 1.0 } }, { name: 'Rail-Spear', cost: 185, stats: { damage: 58, range: 4.8, piercing: true } }] },
  unlock: 'outer-relay-jump',
  hooks: { onHit(tower,target,api) { api.applyStatus(target,'slow',{ strength:0.30,duration:1.8 }); } },
  draw(ctx, tower, _time) {
    ctx.save(); ctx.rotate(tower.angle||0); ctx.fillStyle='#101827'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-13,-13,26,26,5); ctx.fill(); ctx.stroke();
    ctx.fillStyle=tower.flash>0?'#fff':'#14b8a6'; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.fill(); ctx.restore();
  },
};
