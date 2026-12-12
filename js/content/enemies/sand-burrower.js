import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'sand-burrower',
  name: 'Sand Burrower',
  layer: 'ground',
  hp: 90,
  speed: 1.1,
  threat: 2,
  bounty: 8,
  traits: ['burrowed'],
  hooks: {},
  draw(ctx, enemy) {
    drawEnemyDirectArt(ctx, enemy, 0);
    const submerged = enemy.burrowed;
    ctx.save();
    ctx.translate(0, submerged ? 7 : 0);
    ctx.fillStyle = submerged ? '#8a642c' : '#d6a84b';
    ctx.strokeStyle = submerged ? '#f4d06f' : '#503a1d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(0, 0, 13, submerged ? 5 : 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (submerged) {
      ctx.strokeStyle = 'rgba(244, 208, 111, 0.55)';
      ctx.beginPath();
      ctx.moveTo(-17, 2);
      ctx.quadraticCurveTo(0, -4, 17, 2);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#2a1d11';
      ctx.fillRect(-7, -3, 4, 3);
      ctx.fillRect(3, -3, 4, 3);
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = '#f3ca6c';
        ctx.fillRect(i * 5 - 1.5, -11, 3, 5);
      }
    }
    ctx.restore();
  },
};
