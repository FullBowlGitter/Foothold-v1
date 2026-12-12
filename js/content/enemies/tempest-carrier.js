import { drawEnemyDirectArt } from '../../engine/art.js';

export default {
  id: 'tempest-carrier', name: 'Tempest Carrier', layer: 'air', hp: 420, speed: 0.68, armour: 2, shield: 220,
  resist: {'cryo': -0.25, 'energy': -0.2, 'thermal': 0.3}, statusResist: {}, threat: 6, bounty: 28, traits: ['shielded', 'shield-aura'],
  hooks: {},
  draw(ctx, enemy, _time) {
    drawEnemyDirectArt(ctx, enemy, _time === 0 ? 0 : _time);
    ctx.save(); ctx.rotate(enemy.angle||0); ctx.fillStyle='#14b8a6'; ctx.strokeStyle='#e2e8f0'; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(12,0); ctx.lineTo(-7,-9); ctx.lineTo(-10,0); ctx.lineTo(-7,9); ctx.closePath(); ctx.fill(); ctx.stroke();
    if(enemy.shield>0){ctx.strokeStyle='#38d9f5';ctx.beginPath();ctx.arc(0,0,14,0,Math.PI*2);ctx.stroke();} ctx.restore();
  },
};
