export default {
  id: 'mycelia-5', planet: 'mycelia', name: 'Overmind Heart', description: 'Outer Relay sector featuring spore creep and escalating resistance.', requires: ['mycelia-4'], mapPos: [0.84, 0.25], researchReward: 60, startingCredits: 340,
  grid: [
    '###..*......###.',
    '................',
    '....^......^....',
    '................',
    '................',
    '................',
    '................',
    '....^......^....',
    '................',
    '###..*......###.'
  ],
  spawns: [{id:'north',pos:[0,2]},{id:'south',pos:[0,7]}], outposts: [{id:'relay',pos:[15,5],integrity:36,critical:true}],
  paths: [{id:'north-main',from:'north',to:'relay',waypoints:[[0,2],[4,2],[4,5],[10,5],[10,3],[15,5]]},{id:'south-main',from:'south',to:'relay',waypoints:[[0,7],[4,7],[4,5],[10,5],[10,7],[15,5]]}],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator', 'flame-projector', 'railgun-spire', 'seismic-pulser', 'toxin-sprayer', 'sensor-mast', 'harpoon-battery', 'siphon-spire', 'cauteriser-beacon', 'faraday-pylon', 'frost-anchor', 'prism-focuser'], hazards: ['spore-creep'],
  waves: [
    { groups:[{ enemy:'sporeling-pod', count:8, interval:0.55, path:'north-main' }, { enemy:'blight-leech', count:8, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:13, groups:[{ enemy:'blight-leech', count:10, interval:0.55, path:'north-main' }, { enemy:'cap-goliath', count:10, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:14, groups:[{ enemy:'cap-goliath', count:12, interval:0.55, path:'north-main' }, { enemy:'sporeling-pod', count:12, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:15, groups:[{ enemy:'sporeling-pod', count:14, interval:0.55, path:'north-main' }, { enemy:'blight-leech', count:14, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:16, groups:[{ enemy:'blight-leech', count:16, interval:0.55, path:'north-main' }, { enemy:'cap-goliath', count:16, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:12, groups:[{ enemy:'cap-goliath', count:18, interval:0.55, path:'north-main' }, { enemy:'sporeling-pod', count:18, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:13, groups:[{ enemy:'sporeling-pod', count:20, interval:0.55, path:'north-main' }, { enemy:'blight-leech', count:20, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:14, groups:[{ enemy:'blight-leech', count:22, interval:0.55, path:'north-main' }, { enemy:'cap-goliath', count:22, interval:0.65, path:'south-main', startDelay:1 }] },
    { delay:15, groups:[{ enemy:'mycelial-overmind', count:1, interval:1, path:'north-main' }, { enemy:'sporeling-pod', count:6, interval:0.8, path:'south-main', startDelay:3 }] }
  ],
};
