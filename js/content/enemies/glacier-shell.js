import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'glacier-shell',
  name: 'Glacier Shell',
  layer: 'ground',
  hp: 190,
  speed: 0.72,
  armour: 8,
  resist: { kinetic: 0.3, cryo: 0.5, thermal: -0.45, explosive: -0.15 },
  statusResist: { slow: 0.5, stun: 0.35 },
  threat: 4,
  bounty: 12,
  traits: ['armoured', 'burrowed'],
  hooks: {},
  draw(ctx, enemy) {
    drawEnemyDirectArt(ctx, enemy, 0);
    ctx.save();
    ctx.globalAlpha = enemy.burrowed ? 0.58 : 1;
    ctx.rotate(enemy.angle || 0);
    ctx.fillStyle = '#27485c';
    ctx.strokeStyle = '#d9f4ff';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const angle = (i * Math.PI) / 3;
      const x = Math.cos(angle) * 13;
      const y = Math.sin(angle) * 10;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.moveTo(-8, -5);
    ctx.lineTo(0, 0);
    ctx.lineTo(-8, 5);
    ctx.moveTo(7, -6);
    ctx.lineTo(2, 0);
    ctx.lineTo(7, 6);
    ctx.stroke();
    ctx.fillStyle = '#e0f2fe';
    ctx.fillRect(5, -2, 7, 4);
    ctx.restore();
  },
};
