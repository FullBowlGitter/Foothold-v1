import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'foundry-dreadnought', name: 'Foundry Dreadnought', layer: 'ground', hp: 3800, speed: 0.35, armour: 10, shield: 600,
  resist: {'toxic': -0.35, 'kinetic': 0.3}, statusResist: { slow: 0.45, stun: 0.7 }, threat: 30, bounty: 300, traits: ['boss', 'armoured', 'shielded'], spawnIds: ['volt-hauler'],
  hooks: { onUpdate(e,dt,api){e.state.phaseTimer=(e.state.phaseTimer||12)-dt;if(e.state.phaseTimer<=0){e.state.phaseTimer=12;api.spawn('volt-hauler',e.routeId,Math.max(0,e.progress-.03));api.spawn('volt-hauler',e.routeId,Math.max(0,e.progress-.05));}} },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(enemy.angle||0); ctx.fillStyle='#f43f5e'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-10,0); ctx.lineTo(-7,9); ctx.closePath(); ctx.fill(); ctx.stroke();
    if(enemy.shield>0){ctx.strokeStyle='#38d9f5';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();} ctx.restore();
  },
};
