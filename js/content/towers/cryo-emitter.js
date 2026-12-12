import { drawTowerDirectArt } from '../../engine/art.js';

// js/content/towers/cryo-emitter.js
export default {
  id: 'cryo-emitter',
  name: 'Cryo Emitter',
  description: 'Emits chilling pulses that slow ground and air enemies in range.',
  cost: 80,
  size: [1, 1],
  targets: ['ground', 'air'],
  detects: [],
  stats: { range: 2.8, damage: 2, rate: 0.9, damageType: 'cryo', slowStrength: 0.35, slowDuration: 2.2 },
  attack: { type: 'area-pulse' },
  upgrades: {
    tier2: { name: 'Cryo Emitter Mk II', cost: 70, stats: { range: 3.2, slowStrength: 0.45, damage: 4 } },
    tier3: [
      {
        name: 'Permafrost Core',
        description: '55% slow plus brittle corrosion that strips armour.',
        cost: 140,
        stats: { slowStrength: 0.55, slowDuration: 2.8, damage: 7, appliesCorrode: true },
      },
      {
        name: 'Flash Freeze',
        description: 'Every 4th pulse freezes all enemies in range solid for 0.9s.',
        cost: 140,
        stats: { range: 3.5, slowStrength: 0.45, flashFreezeEvery: 4 },
      },
    ], tier4: [{"name":"Cryo Emitter Precision Core","description":"Raises damage and range for long engagements.","cost":190,"stats":{"damage":3.5,"range":3.3}}, {"name":"Cryo Emitter Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":190,"stats":{"damage":2.5,"rate":1.15,"range":3}}], tier5: [{"name":"Cryo Emitter Ascendant Core","description":"Maximum damage and extended range.","cost":295,"stats":{"damage":5.1,"range":3.7}}, {"name":"Cryo Emitter Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":295,"stats":{"damage":3.6,"rate":1.48,"range":3.3}}]
  },
  unlock: 'start',
  hooks: {
    onShoot(tower, target, api) {
      if (tower.stats.flashFreezeEvery && tower.shotsFired % tower.stats.flashFreezeEvery === 0) {
        const list = api.world.enemiesInRadius(tower.cx, tower.cy, tower.effectiveRange);
        for (const e of list) {
          api.applyStatus(e, 'stun', { duration: 0.9 });
        }
        api.addEffect({
          kind: 'blast',
          x: tower.cx,
          y: tower.cy,
          radius: tower.effectiveRange,
          damageType: 'cryo',
          ttl: 0.32,
          maxTtl: 0.32,
        });
      }
    },
  },
  draw(ctx, tower, _time) {
    drawTowerDirectArt(ctx, tower, _time === 0 ? 0 : _time);
    // Rotating crystal snowflake emitter
    ctx.fillStyle = '#0f293a';
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.rotate(_time * 0.9);
    ctx.strokeStyle = tower.flash > 0 ? '#ffffff' : '#bae6fd';
    ctx.lineWidth = 2.2;
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(a) * 10, Math.sin(a) * 10);
      ctx.stroke();
    }
    ctx.restore();

    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  },
};
