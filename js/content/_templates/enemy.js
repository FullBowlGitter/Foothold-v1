// js/content/_templates/enemy.js
// Copy this file to js/content/enemies/<your-id>.js, edit values, then register it in js/content/index.js.

export default {
  id: 'template-enemy',                   // Unique kebab-case id
  name: 'Template Runner',                // Display name
  layer: 'ground',                        // 'ground' or 'air'
  hp: 50,                                 // Base hit points (scales ~8% per wave)
  speed: 1.0,                             // Tiles per second
  armour: 0,                              // Flat damage subtracted unless attack has piercing: true
  visual: { sizeClass: 'medium', bodyProfile: 'crawler', animationProfile: 'ground' },
  resist: {                               // Positive = resistance (1.0 = immune), negative = weakness
    kinetic: 0,
  },
  statusResist: {                         // Fraction reducing status duration (0 to 1)
    slow: 0,
  },
  threat: 1,                              // Outpost integrity lost if enemy reaches outpost
  bounty: 4,                              // Credits earned on kill
  traits: [],                             // Shared behaviours: swarm, armoured, regenerating, shielded, healer, splitter, burrowed, phasing, boss
  // splitInto: 'child-enemy',             // Required for splitter traits; references a registered enemy id
  // splitCount: 2,                        // Positive integer number of children
  // spawnIds: ['minion-enemy'],           // Enemy ids spawned by a boss hook
  hooks: {
    // Optional hooks: onSpawn(enemy, api), onUpdate(enemy, dt, api), onDamaged(enemy, amount, type, api), onDeath(enemy, api), onReachOutpost(enemy, outpost, api)
  },
  draw(ctx, _enemy, _time) {
    // Context is centred on the enemy in a 40x40 logical tile box.
    ctx.fillStyle = '#38d9f5';
    ctx.beginPath();
    ctx.arc(0, 0, 9, 0, Math.PI * 2);
    ctx.fill();
  },
};
