// js/content/towers/arc-coil.js
export default {
  id: 'arc-coil',
  name: 'Arc Coil',
  description: 'Chain lightning across multiple ground and air targets. Strong vs shields.',
  cost: 100,
  size: [1, 1],
  targets: ['ground', 'air'],
  detects: [],
  stats: { range: 2.6, damage: 12, rate: 1.0, damageType: 'energy', chains: 3, chainRange: 2.2 },
  attack: { type: 'chain' },
  upgrades: {
    tier2: { name: 'Arc Coil Mk II', cost: 85, stats: { damage: 16, chains: 4, range: 2.9 } },
    tier3: [
      {
        name: 'Storm Conduit',
        description: 'Arcs across 6 targets at higher speed.',
        cost: 160,
        stats: { damage: 18, chains: 6, rate: 1.25, chainRange: 2.6 },
      },
      {
        name: 'Overcharge Spire',
        description: 'High voltage strike that briefly stuns its primary target.',
        cost: 160,
        stats: { damage: 29, chains: 3, stunDuration: 0.45 },
      },
    ], tier4: [{"name":"Arc Coil Precision Core","description":"Raises damage and range for long engagements.","cost":215,"stats":{"damage":21,"range":3.1}}, {"name":"Arc Coil Overclock Core","description":"Raises fire rate and damage for sustained pressure.","cost":215,"stats":{"damage":15,"rate":1.28,"range":2.8}}], tier5: [{"name":"Arc Coil Ascendant Core","description":"Maximum damage and extended range.","cost":335,"stats":{"damage":30.6,"range":3.4}}, {"name":"Arc Coil Omega Array","description":"Maximum fire rate with an enlarged tactical profile.","cost":335,"stats":{"damage":21.6,"rate":1.65,"range":3.1}}]
  },
  unlock: 'start',
  hooks: {},
  draw(ctx, tower, _time) {
    // Triangular pylon base
    ctx.fillStyle = '#122634';
    ctx.strokeStyle = '#38d9f5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      const r = 14;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner coil rings
    const pulse = 0.85 + 0.15 * Math.sin(_time * 6);
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 8 * pulse, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = tower.flash > 0 ? '#ffffff' : '#38d9f5';
    ctx.beginPath();
    ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
    ctx.fill();
  },
};
