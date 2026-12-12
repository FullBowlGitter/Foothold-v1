import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'warden',
  name: 'The Warden',
  layer: 'ground',
  hp: 4200,
  speed: 0.32,
  armour: 6,
  resist: { energy: 0.15, explosive: 0.1 },
  statusResist: { slow: 0.5, stun: 0.8 },
  threat: 30,
  bounty: 240,
  traits: ['boss'],
  spawnIds: ['glass-sprite', 'phase-stalker'],
  hooks: {
    onSpawn(enemy) {
      enemy.state.fractureTimer = 13;
    },
    onUpdate(enemy, dt, api) {
      if (enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
        enemy.phase = 2;
        enemy.speed *= 1.3;
        enemy.armour = Math.max(0, enemy.armour - 2);
        enemy.state.fractureTimer = 7;
        api.addEffect({
          kind: 'blast',
          x: enemy.x,
          y: enemy.y,
          radius: 2.8,
          damageType: 'energy',
          ttl: 0.7,
          maxTtl: 0.7,
        });
        api.spawn(enemy.def.spawnIds[0], enemy.routeId, Math.max(0, enemy.progress - 0.01));
        api.spawn(enemy.def.spawnIds[1], enemy.routeId, Math.max(0, enemy.progress - 0.025));
        api.emit('boss:phase', { enemy, phase: 2 });
      }

      if (enemy.hp >= enemy.maxHp * 0.85) return;
      enemy.state.fractureTimer -= dt;
      if (enemy.state.fractureTimer > 0) return;
      enemy.state.fractureTimer = enemy.phase === 2 ? 9 : 13;
      api.spawn(enemy.def.spawnIds[0], enemy.routeId, Math.max(0, enemy.progress - 0.015));
      api.spawn(enemy.def.spawnIds[0], enemy.routeId, Math.max(0, enemy.progress - 0.03));
      api.addEffect({
        kind: 'ring',
        x: enemy.x,
        y: enemy.y,
        radius: 2.1,
        damageType: 'energy',
        ttl: 0.45,
        maxTtl: 0.45,
      });
    },
  },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const phase = enemy.phase >= 2;
    const pulse = 1 + Math.sin(_time * (phase ? 9 : 4)) * 0.05;
    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = '#171026';
    ctx.strokeStyle = phase ? '#67e8f9' : '#c084fc';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI * 2) / 12;
      const radius = i % 2 === 0 ? 22 : 17;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.rotate(-_time * (phase ? 1.8 : 0.8));
    ctx.strokeStyle = '#f5e9ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(-8, -8, 16, 16);
    ctx.rotate(Math.PI / 4);
    ctx.fillStyle = phase ? '#67e8f9' : '#a855f7';
    ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
  },
};
