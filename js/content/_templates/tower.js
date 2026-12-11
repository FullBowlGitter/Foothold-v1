// js/content/_templates/tower.js
// Copy this file to js/content/towers/<your-id>.js, edit values, then register it in js/content/index.js.

export default {
  id: 'template-tower',                   // Unique kebab-case id
  name: 'Template Turret',                // Display name shown in palette and inspector
  description: 'A starter turret template.',
  cost: 75,                               // Build cost in credits
  size: [1, 1],                           // Tile footprint [width, height]
  targets: ['ground'],                    // Layers this tower can hit: 'ground', 'air'
  detects: [],                            // Special traits detected: 'cloaked', 'burrowed'
  stats: {
    range: 3.0,                           // Attack radius in tiles
    damage: 10,                           // Base damage before resist/armour
    rate: 1.5,                            // Attacks per second
    damageType: 'kinetic',                // kinetic | energy | thermal | cryo | explosive | toxic | none
    // Optional: minRange, splashRadius, piercing, chains, slowStrength, incomeAmount
  },
  attack: {
    type: 'projectile',                   // projectile | mortar | chain | area-pulse | economy | none
    projectile: 'pulse-bolt',             // Used by projectile/mortar types
    speed: 12,                            // Tiles per second
  },
  upgrades: {
    tier2: { name: 'Template Mk II', cost: 60, stats: { damage: 15 } },
    tier3: [
      { name: 'Rapid Branch', description: 'Faster fire rate.', cost: 130, stats: { rate: 2.6 } },
      { name: 'Heavy Branch', description: 'Higher damage and range.', cost: 130, stats: { damage: 28, range: 4.0 } },
    ],
  },
  unlock: 'start',                        // 'start' or a tech node id from js/content/tech/index.js
  hooks: {
    // Optional hooks: onShoot(tower, target, api), onHit(tower, target, api, dmg), onUpdate(tower, dt, api), onUpgrade(tower, upgrade, api)
  },
  draw(ctx, _tower, _time) {
    // Context is already centred on the tower in a 40x40 logical tile box.
    ctx.fillStyle = '#1b2c36';
    ctx.strokeStyle = '#9be564';
    ctx.lineWidth = 2;
    ctx.fillRect(-13, -13, 26, 26);
    ctx.strokeRect(-13, -13, 26, 26);
  },
};
