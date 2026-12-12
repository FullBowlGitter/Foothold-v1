import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'mycelial-overmind', name: 'Mycelial Overmind', layer: 'ground', hp: 3400, speed: 0.36, armour: 4, shield: 0,
  resist: {'thermal': -0.35, 'toxic': 1.0}, statusResist: { slow: 0.45, stun: 0.7 }, threat: 25, bounty: 250, traits: ['boss', 'regenerating', 'spore-carrier'], spawnIds: ['blight-leech', 'sporeling-pod'],
  hooks: { onUpdate(e,dt,api){e.state.phaseTimer=(e.state.phaseTimer||10)-dt;if(e.state.phaseTimer<=0){e.state.phaseTimer=10;api.spawn('blight-leech',e.routeId,Math.max(0,e.progress-.02));api.spawn('blight-leech',e.routeId,Math.max(0,e.progress-.04));}} },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(enemy.angle||0); ctx.fillStyle='#f43f5e'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-10,0); ctx.lineTo(-7,9); ctx.closePath(); ctx.fill(); ctx.stroke();
    if(enemy.shield>0){ctx.strokeStyle='#38d9f5';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();} ctx.restore();
  },
};
