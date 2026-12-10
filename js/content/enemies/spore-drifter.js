export default {
  id: 'spore-drifter',
  name: 'Spore Drifter',
  layer: 'air',
  hp: 65,
  speed: 1.0,
  armour: 0,
  resist: { energy: -0.2 },
  statusResist: {},
  threat: 2,
  bounty: 6,
  traits: ['air'],
  draw(ctx, enemy, time, ts) {
    ctx.strokeStyle = '#38bdf8';
    ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, -ts * 0.28);
    ctx.lineTo(ts * 0.26, 0);
    ctx.lineTo(0, ts * 0.28);
    ctx.lineTo(-ts * 0.26, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  },
};