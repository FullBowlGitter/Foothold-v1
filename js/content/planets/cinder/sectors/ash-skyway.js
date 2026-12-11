export default {
  id: 'cinder-2', planet: 'cinder', name: 'Ash Skyway',
  description: 'Ash Wraiths cross the caldera in a direct line while lava geysers disrupt ground defences. Layer Flak Arrays with dependable Cryo coverage.',
  requires: ['cinder-1'], mapPos: [0.38, 0.38], researchReward: 35, startingCredits: 300,
  grid: [
    '###.....~~.....#', '#.......~~.....#', '.....^..~~..^...', '................',
    '...#....~~....#.', '................', '....^...~~..^...', '................',
    '#.......~~.....#', '###.....~~...###',
  ],
  spawns: [{ id: 'ground', pos: [0, 6] }, { id: 'air', pos: [0, 2] }],
  outposts: [{ id: 'relay', pos: [15, 3], integrity: 20, critical: true }],
  paths: [
    { id: 'rim', from: 'ground', to: 'relay', waypoints: [[0, 6], [6, 6], [6, 3], [11, 3], [11, 6], [13, 6], [13, 3], [15, 3]] },
    { id: 'sky', from: 'air', to: 'relay', airOnly: true, waypoints: [[0, 2], [8, 2], [15, 3]] },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array'], hazards: ['lava-geyser'],
  waves: [
    { groups: [
      { enemy: 'magma-crawler', count: 8, interval: 0.9, path: 'rim' },
      { enemy: 'ash-wraith', count: 5, interval: 1.3, startDelay: 1, path: 'sky' },
    ] },
    { delay: 14, groups: [{ enemy: 'ash-wraith', count: 12, interval: 0.8, path: 'sky' }] },
    { delay: 15, groups: [
      { enemy: 'magma-crawler', count: 12, interval: 0.72, path: 'rim' },
      { enemy: 'ash-wraith', count: 9, interval: 0.9, startDelay: 2, path: 'sky' },
    ] },
    { delay: 16, groups: [{ enemy: 'ash-wraith', count: 16, interval: 0.65, path: 'sky' }] },
    { delay: 17, groups: [
      { enemy: 'magma-crawler', count: 15, interval: 0.65, path: 'rim' },
      { enemy: 'ash-wraith', count: 12, interval: 0.7, startDelay: 2, path: 'sky' },
    ] },
  ],
};
