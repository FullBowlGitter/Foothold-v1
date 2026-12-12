import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'dune-wurm',
  name: 'Dune Wurm',
  layer: 'ground',
  hp: 3200,
  speed: 0.38,
  armour: 5,
  statusResist: { slow: 0.45, stun: 0.65 },
  threat: 24,
  bounty: 190,
  traits: ['boss', 'armoured', 'burrowed'],
  spawnIds: ['sand-burrower'],
  hooks: {
    onSpawn(enemy) {
      enemy.state.broodTimer = 8;
    },
    onUpdate(enemy, dt, api) {
      if (enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
        enemy.phase = 2;
        enemy.speed *= 1.3;
        enemy.state.broodTimer = 4;
        api.addEffect({
          kind: 'blast',
          x: enemy.x,
          y: enemy.y,
          radius: 2.5,
          color: '#facc15',
          ttl: 0.55,
          maxTtl: 0.55,
        });
        api.emit('boss:phase', { enemy, phase: 2 });
      }

      if (enemy.hp >= enemy.maxHp * 0.92) return;
      enemy.state.broodTimer = (enemy.state.broodTimer ?? 8) - dt;
      if (enemy.state.broodTimer > 0) return;
      enemy.state.broodTimer = enemy.phase === 2 ? 6.5 : 9;
      for (let i = 0; i < 2; i++) {
        api.spawn(enemy.def.spawnIds[0], enemy.routeId, Math.max(0, enemy.progress - 0.018 * i));
      }
      api.addEffect({
        kind: 'ring',
        x: enemy.x,
        y: enemy.y,
        radius: 1.7,
        color: '#eab308',
        ttl: 0.4,
        maxTtl: 0.4,
      });
    },
  },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const phaseScale = enemy.phase >= 2 ? 1.08 : 1;
    const pulse = 1 + 0.04 * Math.sin(_time * (enemy.phase >= 2 ? 7 : 3));
    ctx.save();
    ctx.scale(pulse * phaseScale, pulse * phaseScale);
    ctx.rotate(enemy.angle || 0);

    for (let i = 4; i >= 0; i--) {
      const x = -i * 6;
      const radius = 9 + i * 1.2;
      ctx.fillStyle = i % 2 === 0 ? '#6b441c' : '#8f6228';
      ctx.strokeStyle = enemy.phase >= 2 ? '#facc15' : '#d6a84b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, 0, radius, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    ctx.fillStyle = '#2b1b0d';
    ctx.strokeStyle = enemy.phase >= 2 ? '#fde68a' : '#f3ca6c';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(10, 0, 14, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    for (let i = 0; i < 8; i++) {
      const angle = (i * Math.PI) / 4;
      ctx.strokeStyle = '#d6a84b';
      ctx.beginPath();
      ctx.moveTo(10 + Math.cos(angle) * 7, Math.sin(angle) * 7);
      ctx.lineTo(10 + Math.cos(angle) * 16, Math.sin(angle) * 16);
      ctx.stroke();
    }
    ctx.restore();
  },
};
