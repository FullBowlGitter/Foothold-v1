export default {
  id: 'cinder-5', planet: 'cinder', name: 'Cinder Heart',
  description: 'The volcanic core vents beneath the final relay. Establish a Fabricator network and prepare for a Slag Brute surge on converging lanes.',
  requires: ['cinder-3', 'cinder-4'], mapPos: [0.79, 0.48], researchReward: 60, startingCredits: 380,
  grid: [
    '###....*..~~...###', '#...........~....#', '.....^......~.^...', '..................',
    '...#....^^....#...', '..................', '..................', '...#....^^....#...',
    '..................', '...^.~......*.^...', '#....~...........#', '###..~...*.....###',
  ],
  spawns: [{ id: 'north', pos: [0, 3] }, { id: 'south', pos: [0, 8] }],
  outposts: [{ id: 'hq', pos: [17, 5], integrity: 28, critical: true }],
  paths: [
    { id: 'north-lane', from: 'north', to: 'hq', waypoints: [[0, 3], [6, 3], [6, 5], [12, 5], [12, 3], [15, 3], [15, 5], [17, 5]] },
    { id: 'south-lane', from: 'south', to: 'hq', waypoints: [[0, 8], [6, 8], [6, 6], [12, 6], [12, 8], [15, 8], [15, 5], [17, 5]] },
    { id: 'ash-lane', from: 'north', to: 'hq', airOnly: true, waypoints: [[0, 3], [9, 5], [17, 5]] },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator'], hazards: ['lava-geyser'],
  waves: [
    { groups: [
      { enemy: 'magma-crawler', count: 12, interval: 0.6, path: 'north-lane' },
      { enemy: 'magma-crawler', count: 12, interval: 0.6, startDelay: 2, path: 'south-lane' },
    ] },
    { delay: 14, groups: [
      { enemy: 'ash-wraith', count: 14, interval: 0.7, path: 'ash-lane' },
      { enemy: 'magma-crawler', count: 16, interval: 0.5, path: 'south-lane' },
    ] },
    { delay: 15, groups: [
      { enemy: 'slag-brute', count: 1, interval: 1, path: 'north-lane' },
      { enemy: 'ash-wraith', count: 14, interval: 0.65, startDelay: 2, path: 'ash-lane' },
    ] },
    { delay: 16, groups: [
      { enemy: 'slag-brute', count: 1, interval: 1, path: 'south-lane' },
      { enemy: 'magma-crawler', count: 18, interval: 0.45, startDelay: 2, path: 'north-lane' },
    ] },
    { delay: 17, groups: [
      { enemy: 'slag-brute', count: 2, interval: 4, path: 'north-lane' },
      { enemy: 'ash-wraith', count: 18, interval: 0.55, startDelay: 2, path: 'ash-lane' },
    ] },
    { delay: 18, groups: [
      { enemy: 'slag-brute', count: 2, interval: 4, path: 'south-lane' },
      { enemy: 'magma-crawler', count: 20, interval: 0.4, startDelay: 2, path: 'north-lane' },
    ] },
    { delay: 20, groups: [
      { enemy: 'slag-brute', count: 1, interval: 1, path: 'north-lane' },
      { enemy: 'slag-brute', count: 1, interval: 1, startDelay: 3, path: 'south-lane' },
      { enemy: 'ash-wraith', count: 24, interval: 0.5, startDelay: 4, path: 'ash-lane' },
    ] },
  ],
};
