import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'aurora-jelly',
  name: 'Aurora Jelly',
  layer: 'air',
  hp: 105,
  speed: 1.05,
  armour: 0,
  shield: 45,
  shieldResist: { cryo: 0.25, explosive: -0.2 },
  shieldRegenDelay: 3.5,
  shieldRegenRate: 7,
  resist: { energy: -0.25, thermal: 0.2 },
  statusResist: { stun: 0.4, slow: 0.2 },
  threat: 3,
  bounty: 9,
  traits: ['cloaked', 'shielded', 'phasing'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const bob = Math.sin(_time * 4 + enemy.id) * 2;
    ctx.save();
    ctx.translate(0, bob);
    ctx.globalAlpha = 0.62 + 0.18 * Math.sin(_time * 3 + enemy.id);
    ctx.fillStyle = 'rgba(167, 139, 250, 0.32)';
    ctx.strokeStyle = '#c4b5fd';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, -1, 11, Math.PI, 0);
    ctx.lineTo(9, 5);
    ctx.quadraticCurveTo(4, 2, 0, 6);
    ctx.quadraticCurveTo(-4, 2, -9, 5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#67e8f9';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 5, 4);
      ctx.quadraticCurveTo(i * 7 + Math.sin(_time * 5 + i) * 2, 11, i * 6, 15);
      ctx.stroke();
    }
    ctx.fillStyle = enemy.shield > 0 ? '#e0f2fe' : '#a78bfa';
    ctx.beginPath();
    ctx.arc(0, -2, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
