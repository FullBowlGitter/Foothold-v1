// js/content/enemies/mire-colossus.js
// Kepler's Rest Boss: unique hook (spawns Skitterlings), 50% HP phase shift, regenerating, 50% slow resist.
import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'mire-colossus',
  name: 'Mire Colossus',
  layer: 'ground',
  hp: 2500,
  speed: 0.4,
  armour: 4,
  resist: { kinetic: 0.1 },
  statusResist: { slow: 0.5, stun: 0.7 },
  threat: 20,
  bounty: 150,
  traits: ['boss', 'regenerating'],
  spawnIds: ['skitterling'],
  regenRate: 16,
  hooks: {
    onSpawn(enemy) {
      enemy.state.spawnTimer = 6;
    },
    onUpdate(enemy, dt, api) {
      // Phase 2 shift at 50% HP: surges speed and emits a shockwave
      if (enemy.phase === 1 && enemy.hp <= enemy.maxHp * 0.5) {
        enemy.phase = 2;
        enemy.speed *= 1.32;
        api.addEffect({
          kind: 'blast',
          x: enemy.x,
          y: enemy.y,
          radius: 2.2,
          color: '#ff5c6c',
          ttl: 0.45,
          maxTtl: 0.45,
        });
        api.emit('boss:phase', { enemy, phase: 2 });
      }

      // Unique boss ability: periodic brood release once damaged below 85% HP
      if (enemy.hp < enemy.maxHp * 0.85) {
        enemy.state.spawnTimer = (enemy.state.spawnTimer ?? 6) - dt;
        if (enemy.state.spawnTimer <= 0) {
          enemy.state.spawnTimer = enemy.phase === 2 ? 6.5 : 9.0;
          for (let i = 0; i < 2; i++) {
            api.spawn(enemy.def.spawnIds[0], enemy.routeId, Math.max(0, enemy.progress - 0.015 * i));
          }
          api.addEffect({
            kind: 'ring',
            x: enemy.x,
            y: enemy.y,
            radius: 1.5,
            color: '#9be564',
            ttl: 0.35,
            maxTtl: 0.35,
          });
        }
      }
    },
  },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    const pulse = 1 + 0.08 * Math.sin(_time * (enemy.phase >= 2 ? 10 : 4));
    const coreColor = enemy.phase >= 2 ? '#ff5c6c' : '#9be564';

    ctx.save();
    ctx.rotate(enemy.angle || 0);
    ctx.scale(pulse, pulse);

    // Outer carapace octagon
    ctx.fillStyle = '#1b2b1a';
    ctx.strokeStyle = coreColor;
    ctx.lineWidth = 2.8;
    ctx.beginPath();
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      const r = i % 2 === 0 ? 20 : 16;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Inner glowing nucleus
    ctx.fillStyle = coreColor;
    ctx.beginPath();
    ctx.arc(0, 0, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  },
};
