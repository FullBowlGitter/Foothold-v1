import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'frostmite',
  name: 'Frostmite',
  layer: 'ground',
  hp: 34,
  speed: 1.65,
  armour: 0,
  resist: { cryo: 0.35, thermal: -0.4 },
  statusResist: { slow: 0.25 },
  threat: 1,
  bounty: 3,
  traits: ['swarm', 'fast'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const stride = Math.sin(_time * 16 + enemy.id) * 1.8;
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.strokeStyle = '#b9e6f2';
    ctx.lineWidth = 1.4;
    for (let side = -1; side <= 1; side += 2) {
      ctx.beginPath();
      ctx.moveTo(-3, side * 4);
      ctx.lineTo(-8 + stride, side * 9);
      ctx.moveTo(3, side * 4);
      ctx.lineTo(8 - stride, side * 9);
      ctx.stroke();
    }
    ctx.fillStyle = '#37657c';
    ctx.strokeStyle = '#d8f4ff';
    ctx.beginPath();
    ctx.ellipse(0, 0, 10, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#7dd3fc';
    ctx.beginPath();
    ctx.arc(5, -1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
