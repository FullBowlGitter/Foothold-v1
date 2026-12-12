// js/content/towers/arc-coil.js
import { drawBevelledHullPlate, drawGlowingLens, drawRecessedVent, drawSensorArc, drawTowerDirectArt } from '../../engine/art.js';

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
  draw(ctx, tower, time) {
    drawTowerDirectArt(ctx, tower, time === 0 ? 0 : time);
    const tier = tower.tier || 1;
    const branch = tower.specializationName || tower.branchName;
    const pulse = tower.flash > 0 ? 1.16 : 0.88 + (time === 0 ? 0 : 0.12 * Math.sin(time * 6));

    drawBevelledHullPlate(ctx, -14, -12, 28, 24, 5, tier >= 2 ? '#122634' : '#192d3c', '#38d9f5');
    ctx.fillStyle = '#274458';
    ctx.beginPath(); ctx.moveTo(-10, 12); ctx.lineTo(-7, 16); ctx.lineTo(-14, 16); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(10, 12); ctx.lineTo(7, 16); ctx.lineTo(14, 16); ctx.closePath(); ctx.fill();
    drawRecessedVent(ctx, -8, 8, 16, 3, 3);

    ctx.save();
    ctx.strokeStyle = '#7dd3fc';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0, 0, 8.5 * pulse, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 5.5 * pulse, 0, Math.PI * 2); ctx.stroke();

    if (tier >= 3) {
      const side = tower.visual?.branchIndex === 1 ? 1 : -1;
      drawBevelledHullPlate(ctx, side * 11 - (side > 0 ? 0 : 7), -9, 7, 18, 2, '#274458', '#7dd3fc');
      if (branch === 'Storm Conduit') {
        ctx.strokeStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(side * 8, -2); ctx.lineTo(side * 13, -7); ctx.lineTo(side * 16, 2); ctx.stroke();
      } else if (branch === 'Overcharge Spire') {
        ctx.fillStyle = '#f0e442'; ctx.fillRect(side * 12 - 2, -6, 4, 12);
      }
    }

    if (tier >= 4) {
      ctx.strokeStyle = '#dbeafe'; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(-7, 8); ctx.quadraticCurveTo(-11, -7, -5, -13); ctx.moveTo(7, 8); ctx.quadraticCurveTo(11, -7, 5, -13); ctx.stroke();
    }

    drawGlowingLens(ctx, 0, 0, tower.flash > 0 ? 5.2 : 4.2, tower.flash > 0 ? '#ffffff' : '#38d9f5');

    if (tier >= 5) {
      drawSensorArc(ctx, 0, 0, 12.5, time * 1.1, '#ffffff', 1.5);
      ctx.strokeStyle = '#38d9f5'; ctx.beginPath(); ctx.moveTo(-8, -13); ctx.lineTo(0, -19); ctx.lineTo(8, -13); ctx.stroke();
    } else if (tier >= 2) {
      drawSensorArc(ctx, 0, 0, 10, time * 0.45, '#38d9f5', 1);
    }
    ctx.restore();
  },
};
