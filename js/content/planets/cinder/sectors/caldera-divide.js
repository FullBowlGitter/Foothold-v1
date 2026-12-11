export default {
  id: 'cinder-3', planet: 'cinder', name: 'Caldera Divide',
  description: 'Two approaches split around a flooded caldera. One relay carries a valuable supply bonus, but both lanes must survive the surge.',
  requires: ['cinder-2'], mapPos: [0.56, 0.66], researchReward: 40, startingCredits: 320,
  grid: [
    '##.....~~~.....#', '.......~~~......', '...^...~~~..^...', '................',
    '...##..~~~..##..', '................', '...##..~~~..##..', '................',
    '...^...~~~..^...', '.......~~~......', '##.....~~~....##',
  ],
  spawns: [{ id: 'north', pos: [0, 3] }, { id: 'south', pos: [0, 7] }],
  outposts: [
    { id: 'hq', pos: [15, 7], integrity: 22, critical: true },
    { id: 'supply', pos: [15, 2], integrity: 10, critical: false, incomeBonus: 20 },
  ],
  paths: [
    { id: 'upper', from: 'north', to: 'supply', waypoints: [[0, 3], [15, 3], [15, 2]] },
    { id: 'lower', from: 'south', to: 'hq', waypoints: [[0, 7], [15, 7]] },
    { id: 'ash', from: 'north', to: 'hq', airOnly: true, waypoints: [[0, 3], [8, 5], [15, 7]] },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator'], hazards: ['lava-geyser'],
  waves: [
    { groups: [
      { enemy: 'magma-crawler', count: 8, interval: 0.8, path: 'upper' },
      { enemy: 'magma-crawler', count: 8, interval: 0.8, path: 'lower' },
    ] },
    { delay: 14, groups: [
      { enemy: 'ash-wraith', count: 10, interval: 0.8, path: 'ash' },
      { enemy: 'magma-crawler', count: 10, interval: 0.7, path: 'upper' },
    ] },
    { delay: 15, groups: [
      { enemy: 'magma-crawler', count: 14, interval: 0.65, path: 'lower' },
      { enemy: 'ash-wraith', count: 8, interval: 0.85, startDelay: 2, path: 'ash' },
    ] },
    { delay: 16, groups: [
      { enemy: 'magma-crawler', count: 14, interval: 0.6, path: 'upper' },
      { enemy: 'magma-crawler', count: 14, interval: 0.6, path: 'lower' },
    ] },
    { delay: 17, groups: [
      { enemy: 'ash-wraith', count: 14, interval: 0.65, path: 'ash' },
      { enemy: 'magma-crawler', count: 12, interval: 0.6, startDelay: 2, path: 'upper' },
      { enemy: 'magma-crawler', count: 12, interval: 0.6, startDelay: 2, path: 'lower' },
    ] },
  ],
};
