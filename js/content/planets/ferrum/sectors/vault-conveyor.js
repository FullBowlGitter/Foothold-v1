export default {
  id: 'ferrum-3', planet: 'ferrum', name: 'Vault Conveyor', description: 'Outer Relay sector featuring magnetic storm and escalating resistance.', requires: ['ferrum-2'], mapPos: [0.48, 0.25], researchReward: 50, startingCredits: 300,
  grid: [
    '**..^....^..**..',
    '~..............~',
    '................',
    '................',
    '................',
    '................',
    '................',
    '................',
    '~..............~',
    '**..^....^..**..'
  ],
  spawns: [{id:'north',pos:[0,2]},{id:'south',pos:[0,7]}], outposts: [{id:'relay',pos:[15,5],integrity:32,critical:true}],
  paths: [{id:'north-main',from:'north',to:'relay',waypoints:[[0,2],[4,2],[4,5],[10,5],[10,3],[15,5]]},{id:'south-main',from:'south',to:'relay',waypoints:[[0,7],[4,7],[4,5],[10,5],[10,7],[15,5]]}],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator', 'flame-projector', 'railgun-spire', 'seismic-pulser', 'toxin-sprayer', 'sensor-mast', 'harpoon-battery', 'siphon-spire', 'cauteriser-beacon', 'faraday-pylon', 'frost-anchor', 'prism-focuser'], hazards: ['magnetic-storm'],
  waves: [
    { groups:[{ enemy:'scrap-mite', count:8, interval:0.55, path:'north-main' }, { enemy:'volt-hauler', count:8, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:13, groups:[{ enemy:'volt-hauler', count:10, interval:0.55, path:'north-main' }, { enemy:'emp-walker', count:10, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:14, groups:[{ enemy:'emp-walker', count:12, interval:0.55, path:'north-main' }, { enemy:'scrap-mite', count:12, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:15, groups:[{ enemy:'scrap-mite', count:14, interval:0.55, path:'north-main' }, { enemy:'volt-hauler', count:14, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:16, groups:[{ enemy:'volt-hauler', count:16, interval:0.55, path:'north-main' }, { enemy:'emp-walker', count:16, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:12, groups:[{ enemy:'emp-walker', count:18, interval:0.55, path:'north-main' }, { enemy:'scrap-mite', count:18, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:13, groups:[{ enemy:'scrap-mite', count:20, interval:0.55, path:'north-main' }, { enemy:'volt-hauler', count:20, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:14, groups:[{ enemy:'volt-hauler', count:22, interval:0.55, path:'north-main' }, { enemy:'emp-walker', count:22, interval:0.65, path:'south-main', startDelay:1 }] }
  ],
};
