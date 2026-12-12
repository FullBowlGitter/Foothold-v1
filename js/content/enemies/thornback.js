// js/content/enemies/thornback.js
import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'thornback',
  name: 'Thornback',
  layer: 'ground',
  hp: 120,
  speed: 0.8,
  armour: 3,
  resist: { kinetic: 0.2, thermal: -0.3 },
  statusResist: {},
  threat: 3,
  bounty: 8,
  traits: ['armoured'],
  hooks: {},
  draw(ctx, enemy) {
    drawEnemyDirectArt(ctx, enemy, 0);
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.fillStyle = '#4b3b28';
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(6, -10);
    ctx.lineTo(-9, -11);
    ctx.lineTo(-13, 0);
    ctx.lineTo(-9, 11);
    ctx.lineTo(6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Ridge plates
    ctx.fillStyle = '#fbbf24';
    ctx.beginPath();
    ctx.moveTo(5, 0);
    ctx.lineTo(-4, -5);
    ctx.lineTo(-4, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  },
};
