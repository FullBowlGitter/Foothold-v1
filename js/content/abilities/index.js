// js/content/abilities/index.js
// Orbital abilities unlocked through the tech tree (Section 4.8).

export const abilities = [
  {
    id: 'orbital-strike',
    name: 'Orbital Strike',
    shortName: 'Strike',
    description: 'Calls a concentrated orbital blast dealing 140 explosive damage in a 2.4-tile radius.',
    targeting: 'point',
    radius: 2.4,
    cooldown: 35,
    unlock: 'orbital-strike-unlock',
    hooks: {
      onActivate(ability, targetPos, api) {
        if (!targetPos) return;
        const hits = api.world.enemiesInRadius(targetPos.x, targetPos.y, ability.radius);
        for (const e of hits) {
          api.damage(e, 140, 'explosive', { piercing: true });
        }
        api.addEffect({
          kind: 'blast',
          x: targetPos.x,
          y: targetPos.y,
          radius: ability.radius,
          color: '#ff7a3d',
          ttl: 0.5,
          maxTtl: 0.5,
        });
        api.spawnBurst(targetPos.x, targetPos.y, '#facc15', 16);
      },
    },
  },
  {
    id: 'supply-drop',
    name: 'Supply Drop',
    shortName: 'Supply',
    description: 'Drops an emergency crate from Meridian granting +120 instant credits.',
    targeting: 'instant',
    cooldown: 45,
    unlock: 'supply-drop-unlock',
    hooks: {
      onActivate(ability, targetPos, api) {
        const op = api.world.outposts[0];
        api.addCredits(120, op ? op.x + 0.5 : 5, op ? op.y + 0.5 : 5);
      },
    },
  },
  {
    id: 'stasis-field',
    name: 'Stasis Field',
    shortName: 'Stasis',
    description: 'Freezes all enemies inside a 2.6-tile zone for 3.5 seconds.',
    targeting: 'point',
    radius: 2.6,
    cooldown: 40,
    unlock: 'stasis-field-unlock',
    hooks: {
      onActivate(ability, targetPos, api) {
        if (!targetPos) return;
        const hits = api.world.enemiesInRadius(targetPos.x, targetPos.y, ability.radius);
        for (const e of hits) {
          api.applyStatus(e, 'stun', { duration: 3.5 });
        }
        api.addEffect({
          kind: 'blast',
          x: targetPos.x,
          y: targetPos.y,
          radius: ability.radius,
          color: '#38d9f5',
          ttl: 0.6,
          maxTtl: 0.6,
        });
      },
    },
  },
  {
    id: 'repair-drones',
    name: 'Repair Drones',
    shortName: 'Repair',
    description: 'Dispatches repair drones restoring +5 integrity to all active outposts.',
    targeting: 'instant',
    cooldown: 55,
    unlock: 'repair-drones-unlock',
    hooks: {
      onActivate(ability, targetPos, api) {
        api.healOutposts(5);
      },
    },
  },
];
