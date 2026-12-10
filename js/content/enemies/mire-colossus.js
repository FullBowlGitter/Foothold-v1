export default {
  id: 'mire-colossus',
  name: 'Mire Colossus',
  layer: 'ground',
  hp: 1600,
  speed: 0.42,
  armour: 4,
  resist: {},
  statusResist: { slow: 0.5 },
  threat: 20,
  bounty: 150,
  traits: ['boss'],
  draw(ctx, enemy, time, ts) {
    ctx.save();
    ctx.shadowColor = '#ef4444';
    ctx.shadowBlur = 12;
    ctx.fillStyle = '#991b1b';
    ctx.beginPath();
    ctx.arc(0, 0, ts * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fca5a5';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.restore();
  },
};