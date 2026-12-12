import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'the-architect', name: 'The Architect', layer: 'ground', hp: 4800, speed: 0.38, armour: 6, shield: 900,
  resist: {}, statusResist: { slow: 0.45, stun: 0.7 }, threat: 40, bounty: 500, traits: ['boss', 'adaptive', 'shielded', 'regenerating'], spawnIds: ['null-weaver', 'hardlight-sentinel'],
  hooks: { onSpawn(e){e.state.phase=1}, onUpdate(e,dt,api){if(e.hp<=e.maxHp*.66&&e.state.phase<2){e.state.phase=2;api.applyStatus(e,'cloaked',{duration:5});api.spawn('null-weaver',e.routeId,Math.max(0,e.progress-.02));}else if(e.hp<=e.maxHp*.33&&e.state.phase<3){e.state.phase=3;e.speed*=1.4;e.armour=0;}} },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(enemy.angle||0); ctx.fillStyle='#f43f5e'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-10,0); ctx.lineTo(-7,9); ctx.closePath(); ctx.fill(); ctx.stroke();
    if(enemy.shield>0){ctx.strokeStyle='#38d9f5';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();} ctx.restore();
  },
};
