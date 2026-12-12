import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'slagling',
  name: 'Slagling',
  layer: 'ground',
  hp: 120,
  speed: 1.1,
  armour: 3,
  resist: { thermal: 0.8 },
  statusResist: {},
  threat: 2,
  bounty: 4,
  traits: ['armoured'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const pulse = 1 + Math.sin(_time * 9 + enemy.id) * 0.05;
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#44251d';
    ctx.strokeStyle = '#fb923c';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(10, 0);
    ctx.lineTo(5, -8);
    ctx.lineTo(-8, -6);
    ctx.lineTo(-10, 5);
    ctx.lineTo(1, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fdba74';
    ctx.fillRect(-3, -2, 7, 4);
    ctx.restore();
  },
};
