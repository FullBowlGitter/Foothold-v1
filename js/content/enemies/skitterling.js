// js/content/enemies/skitterling.js
import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'skitterling',
  name: 'Skitterling',
  layer: 'ground',
  hp: 25,
  speed: 1.4,
  armour: 0,
  resist: { explosive: -0.25 },
  statusResist: {},
  threat: 1,
  bounty: 2,
  traits: ['swarm'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    const wiggle = Math.sin(_time * 18 + enemy.id) * 2;
    ctx.strokeStyle = '#9be564';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-4, -5); ctx.lineTo(-7, -9 + wiggle);
    ctx.moveTo(-4, 5);  ctx.lineTo(-7, 9 - wiggle);
    ctx.moveTo(2, -5);  ctx.lineTo(4, -9 - wiggle);
    ctx.moveTo(2, 5);   ctx.lineTo(4, 9 + wiggle);
    ctx.stroke();

    ctx.fillStyle = '#3b6e28';
    ctx.beginPath();
    ctx.moveTo(9, 0);
    ctx.lineTo(-5, -6);
    ctx.lineTo(-8, 0);
    ctx.lineTo(-5, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d9f99d';
    ctx.beginPath();
    ctx.arc(4, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
