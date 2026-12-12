import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'slag-brute',
  name: 'Slag Brute',
  layer: 'ground',
  hp: 600,
  speed: 0.5,
  armour: 8,
  resist: { thermal: 0.8, cryo: -0.2 },
  statusResist: { slow: 0.4, stun: 0.5 },
  threat: 6,
  bounty: 25,
  traits: ['armoured', 'splitter', 'boss'],
  splitInto: 'slagling',
  splitCount: 2,
  hooks: {
    onUpdate(enemy, dt, api) {
      if (enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
        enemy.phase = 2;
        enemy.speed *= 1.25;
        api.addEffect({
          kind: 'ring',
          x: enemy.x,
          y: enemy.y,
          radius: 1.8,
          color: '#fb923c',
          ttl: 0.45,
          maxTtl: 0.45,
        });
        api.emit('boss:phase', { enemy, phase: 2 });
      }
      enemy.state.ventTimer = (enemy.state.ventTimer ?? 5) - dt;
      if (enemy.state.ventTimer <= 0 && enemy.phase === 2) {
        enemy.state.ventTimer = 7;
        api.spawnBurst(enemy.x, enemy.y, '#f97316', 14);
      }
    },
  },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const pulse = 1 + 0.05 * Math.sin(_time * (enemy.phase === 2 ? 9 : 4));
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#311813';
    ctx.strokeStyle = enemy.phase === 2 ? '#fef08a' : '#fb923c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(19, 0);
    ctx.lineTo(12, -14);
    ctx.lineTo(-7, -17);
    ctx.lineTo(-18, -7);
    ctx.lineTo(-15, 12);
    ctx.lineTo(3, 17);
    ctx.lineTo(18, 9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#f97316';
    ctx.beginPath();
    ctx.arc(1, -1, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
