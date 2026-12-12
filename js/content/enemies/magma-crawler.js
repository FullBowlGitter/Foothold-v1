import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'magma-crawler',
  name: 'Magma Crawler',
  layer: 'ground',
  hp: 150,
  speed: 0.9,
  armour: 0,
  resist: { thermal: 1, cryo: -0.5 },
  statusResist: {},
  threat: 3,
  bounty: 9,
  traits: [],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const glow = 0.8 + 0.2 * Math.sin(_time * 8 + enemy.id);
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.fillStyle = '#3a1712';
    ctx.strokeStyle = '#f97316';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#fb923c';
    for (let side = -1; side <= 1; side += 2) {
      for (let leg = -1; leg <= 1; leg++) {
        ctx.beginPath();
        ctx.moveTo(leg * 6, side * 7);
        ctx.lineTo(leg * 8 + 2, side * 13);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = glow;
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(4, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
