export default {
  id: 'skitterling',
  name: 'Skitterling',
  layer: 'ground',
  hp: 20,
  speed: 1.4,
  armour: 0,
  resist: { explosive: -0.25 },
  statusResist: {},
  threat: 1,
  bounty: 2,
  traits: ['swarm'],
  draw(ctx, enemy, time, ts) {
    ctx.fillStyle = '#a3e635';
    ctx.beginPath();
    ctx.arc(0, 0, ts * 0.2, 0, Math.PI * 2);
    ctx.fill();
  },
};