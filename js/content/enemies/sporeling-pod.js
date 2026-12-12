import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'sporeling-pod', name: 'Sporeling Pod', layer: 'ground', hp: 45, speed: 1.3, armour: 0, shield: 0,
  resist: {'thermal': -0.4, 'toxic': 0.5}, statusResist: {}, threat: 1, bounty: 4, traits: ['swarm', 'spore-carrier'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(enemy.angle||0); ctx.fillStyle='#14b8a6'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-10,0); ctx.lineTo(-7,9); ctx.closePath(); ctx.fill(); ctx.stroke();
    if(enemy.shield>0){ctx.strokeStyle='#38d9f5';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();} ctx.restore();
  },
};
