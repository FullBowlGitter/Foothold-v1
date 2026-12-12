// js/content/enemies/spore-drifter.js
import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'spore-drifter',
  name: 'Spore Drifter',
  layer: 'air',
  hp: 60,
  speed: 1.0,
  armour: 0,
  resist: { energy: -0.2 },
  statusResist: {},
  threat: 2,
  bounty: 6,
  traits: [],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const bob = Math.sin(_time * 5 + enemy.id) * 2.5;
    ctx.save();
    ctx.translate(0, bob);

    // Trailing filaments
    ctx.strokeStyle = 'rgba(163, 230, 53, 0.7)';
    ctx.lineWidth = 1.4;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 4, 4);
      ctx.lineTo(i * 5 + Math.sin(_time * 8 + i) * 2, 13);
      ctx.stroke();
    }

    // Glowing gas sac
    ctx.fillStyle = 'rgba(56, 217, 245, 0.28)';
    ctx.strokeStyle = '#38d9f5';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#bef264';
    ctx.beginPath();
    ctx.arc(0, -1, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
