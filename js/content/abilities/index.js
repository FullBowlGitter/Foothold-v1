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

  { id: 'solar-flare', name: 'Solar Flare', shortName: 'Flare', description: 'Deals 85 thermal damage, applies burn, and clears creep in a 3-tile radius.', targeting: 'point', radius: 3, cooldown: 40, unlock: 'solar-flare-unlock', hooks: { onActivate(ability,targetPos,api){ if(!targetPos)return; for(const e of api.world.enemiesInRadius(targetPos.x,targetPos.y,3)){api.damage(e,85,'thermal',{piercing:true});api.applyStatus(e,'burn',{duration:4,dps:15});} api.clearDynamicBlocksInRadius(targetPos.x,targetPos.y,3); api.addEffect({kind:'blast',x:targetPos.x,y:targetPos.y,radius:3,color:'#ff7a3d',ttl:.6,maxTtl:.6}); } } },
  { id: 'magneto-pulse', name: 'Magneto-Pulse', shortName: 'Magneto', description: 'Strips 50% of enemy shields and grounds and jams enemies in a 3.2-tile radius.', targeting: 'point', radius: 3.2, cooldown: 45, unlock: 'magneto-pulse-unlock', hooks: { onActivate(ability,targetPos,api){ if(!targetPos)return; for(const e of api.world.enemiesInRadius(targetPos.x,targetPos.y,3.2)){e.shield*=.5;api.applyStatus(e,'emp-jammed',{duration:3.5});api.applyStatus(e,'grounded',{duration:4});} api.addEffect({kind:'ring',x:targetPos.x,y:targetPos.y,radius:3.2,color:'#38d9f5',ttl:.7,maxTtl:.7}); } } },
  { id: 'overclock-uplink', name: 'Overclock Uplink', shortName: 'Overclock', description: 'Cleanses disables and boosts tower fire rate by 45% for 8 seconds.', targeting: 'point', radius: 2.8, cooldown: 50, unlock: 'overclock-uplink-unlock', hooks: { onActivate(ability,targetPos,api){ if(!targetPos)return; for(const tower of api.world.towers){const d=Math.hypot(tower.cx-targetPos.x,tower.cy-targetPos.y);if(d<=2.8){tower.disabledTimer=0;tower.debuffTimer=0;api.debuffTowerRate(tower,1.45,8);}} api.addEffect({kind:'ring',x:targetPos.x,y:targetPos.y,radius:2.8,color:'#facc15',ttl:.7,maxTtl:.7}); } } },
  { id: 'nanite-reclaimer', name: 'Nanite Reclaimer', shortName: 'Reclaimer', description: 'Creates a 12-second marked salvage zone granting bonus bounty and 6 credits per kill.', targeting: 'point', radius: 2.6, cooldown: 60, unlock: 'nanite-reclaimer-unlock', hooks: { onActivate(ability,targetPos,api){ if(!targetPos)return; api._rawWorld.salvageZones.push({x:targetPos.x,y:targetPos.y,radius:2.6,remaining:12}); for(const e of api.world.enemiesInRadius(targetPos.x,targetPos.y,2.6)){api.applyStatus(e,'marked',{duration:12});} api.addEffect({kind:'ring',x:targetPos.x,y:targetPos.y,radius:2.6,color:'#9be564',ttl:.7,maxTtl:.7}); } } },
];
