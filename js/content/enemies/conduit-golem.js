import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'conduit-golem', name: 'Conduit Golem', layer: 'ground', hp: 680, speed: 0.52, armour: 8, shield: 200,
  resist: {'toxic': -0.3}, statusResist: {}, threat: 7, bounty: 34, traits: ['armoured', 'splitter'],
  splitInto: 'hardlight-sentinel', splitCount: 2, spawnIds: ['hardlight-sentinel'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(enemy.angle||0); ctx.fillStyle='#14b8a6'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-10,0); ctx.lineTo(-7,9); ctx.closePath(); ctx.fill(); ctx.stroke();
    if(enemy.shield>0){ctx.strokeStyle='#38d9f5';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();} ctx.restore();
  },
};
