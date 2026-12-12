import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'phase-stalker',
  name: 'Phase Stalker',
  layer: 'ground',
  hp: 250,
  speed: 1.0,
  armour: 2,
  resist: { cryo: 0.15 },
  statusResist: { slow: 0.25 },
  threat: 5,
  bounty: 20,
  traits: ['phasing'],
  hooks: {
    onSpawn(enemy) {
      enemy.state.phaseTimer = 0;
    },
  },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const shimmer = 1 + Math.sin(_time * 7 + enemy.id) * 0.06;
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.scale(shimmer, 1);
    ctx.fillStyle = '#2f2454';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(13, 0);
    ctx.lineTo(2, -11);
    ctx.lineTo(-10, -7);
    ctx.lineTo(-7, 0);
    ctx.lineTo(-10, 7);
    ctx.lineTo(2, 11);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.strokeStyle = '#67e8f9';
    ctx.beginPath();
    ctx.moveTo(-4, -5);
    ctx.lineTo(7, 0);
    ctx.lineTo(-4, 5);
    ctx.stroke();
    ctx.restore();
  },
};
