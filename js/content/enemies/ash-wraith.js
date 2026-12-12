import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'ash-wraith',
  name: 'Ash Wraith',
  layer: 'air',
  hp: 70,
  speed: 1.3,
  armour: 0,
  resist: { thermal: 0.5 },
  statusResist: {},
  threat: 2,
  bounty: 7,
  traits: [],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const bob = Math.sin(_time * 7 + enemy.id) * 2;
    ctx.save();
    ctx.translate(0, bob);
    ctx.rotate(enemy.angle || 0);
    ctx.fillStyle = 'rgba(82, 56, 50, 0.78)';
    ctx.strokeStyle = '#fdba74';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.quadraticCurveTo(5, -13, -8, -8);
    ctx.quadraticCurveTo(-2, -1, -12, 4);
    ctx.quadraticCurveTo(-4, 2, 1, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(4, -1, 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
