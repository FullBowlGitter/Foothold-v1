import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'glass-sprite',
  name: 'Glass Sprite',
  layer: 'ground',
  hp: 70,
  speed: 1.2,
  armour: 0,
  resist: { explosive: -0.4, energy: 0.3 },
  statusResist: { reveal: 0 },
  threat: 2,
  bounty: 10,
  traits: ['cloaked'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const flicker = 0.84 + Math.sin(_time * 9 + enemy.id) * 0.08;
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.globalAlpha *= flicker;
    ctx.fillStyle = '#8ae9ff';
    ctx.strokeStyle = '#e9d5ff';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(2, -9);
    ctx.lineTo(-7, -5);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-7, 5);
    ctx.lineTo(2, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#faf5ff';
    ctx.beginPath();
    ctx.arc(3, 0, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
