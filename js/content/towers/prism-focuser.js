export default {
  id: 'prism-focuser', name: 'Prism Focuser', description: 'Ramping continuous beam.', cost: 160, size: [1, 1], targets: ['ground', 'air'], detects: [],
  stats: { range: 3.4, damage: 3, rate: 4.0, damageType: 'energy', maxRampMult: 3.0, rampPerSec: 0.5 },
  attack: { type: 'beam' },
  upgrades: { tier2: { name: 'Prism Focuser Mk II', cost: 135, stats: { damage: 4.5, range: 3.7 } }, tier3: [{ name: 'Refraction Prism', cost: 240, stats: { damage: 5.0, maxBeams: 3 } }, { name: 'Spectrum Lance', cost: 250, stats: { damage: 5.5, maxRampMult: 4.0, adaptiveBeam: true } }] },
  unlock: 'prism-harmonics',
  hooks: {},
  draw(ctx, tower, _time) {
    ctx.save(); ctx.rotate(tower.angle||0); ctx.fillStyle='#101827'; ctx.strokeStyle='#38d9f5'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.roundRect(-13,-13,26,26,5); ctx.fill(); ctx.stroke();
    ctx.fillStyle=tower.flash>0?'#fff':'#14b8a6'; ctx.beginPath(); ctx.arc(0,0,5,0,Math.PI*2); ctx.fill(); ctx.restore();
  },
};
