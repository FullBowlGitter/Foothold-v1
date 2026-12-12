import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'abyssal-leviathan', name: 'Abyssal Leviathan', layer: 'ground', hp: 3000, speed: 0.42, armour: 6, shield: 400,
  resist: {'energy': -0.2, 'thermal': 0.4}, statusResist: { slow: 0.45, stun: 0.7 }, threat: 25, bounty: 220, traits: ['boss', 'burrowed', 'regenerating'], spawnIds: ['reef-skimmer'],
  hooks: { onSpawn(e){e.state.phaseTimer=9}, onUpdate(e,dt,api){e.state.phaseTimer=(e.state.phaseTimer||9)-dt;if(e.state.phaseTimer<=0){e.state.phaseTimer=9;api.emit('boss:phase',{enemy:e,phase:1});for(let i=0;i<4;i++)api.spawn('reef-skimmer',e.routeId,Math.max(0,e.progress-.02*i));}} },
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(enemy.angle||0); ctx.fillStyle='#f43f5e'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-10,0); ctx.lineTo(-7,9); ctx.closePath(); ctx.fill(); ctx.stroke();
    if(enemy.shield>0){ctx.strokeStyle='#38d9f5';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();} ctx.restore();
  },
};
