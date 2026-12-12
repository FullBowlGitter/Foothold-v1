import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'dust-skimmer',
  name: 'Dust Skimmer',
  layer: 'air',
  hp: 80,
  speed: 1.8,
  threat: 2,
  bounty: 8,
  traits: ['fast'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const bank = 0.12 * Math.sin(_time * 6 + enemy.id);
    ctx.save();
    ctx.rotate((enemy.angle || 0) + bank);
    ctx.fillStyle = '#704b25';
    ctx.strokeStyle = '#f3d27a';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(15, 0);
    ctx.lineTo(-10, -9);
    ctx.lineTo(-5, -1);
    ctx.lineTo(-14, 0);
    ctx.lineTo(-5, 1);
    ctx.lineTo(-10, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#fef3c7';
    ctx.beginPath();
    ctx.arc(3, 0, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
