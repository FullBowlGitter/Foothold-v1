export default {
  id: 'sirocco-3', planet: 'sirocco', name: 'Canyon Crossing',
  description: 'Two canyon lanes converge beneath an exposed relay. Layer ground pulses near the merge and keep Flak Arrays on both flanks.',
  requires: ['sirocco-1'], mapPos: [0.42, 0.73], researchReward: 28, startingCredits: 280,
  grid: ['####......#......###', '#........#.........#', '....................', '.....^^...#.........', '....................', '...#............#...', '....................', '.........#...^^.....', '....................', '#........#.........#', '####......#......###'],
  spawns: [{ id: 'west-high', pos: [0, 2] }, { id: 'east-low', pos: [19, 8] }], outposts: [{ id: 'crossing', pos: [10, 5], integrity: 26, critical: true }],
  paths: [
    { id: 'west-canyon', from: 'west-high', to: 'crossing', waypoints: [[0, 2], [4, 2], [4, 5], [10, 5]] },
    { id: 'east-canyon', from: 'east-low', to: 'crossing', waypoints: [[19, 8], [15, 8], [15, 5], [10, 5]] },
    { id: 'crosswind', from: 'east-low', to: 'crossing', airOnly: true, waypoints: [[19, 8], [12, 1], [10, 5]] },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'seismic-pulser', 'fabricator'], hazards: ['sandstorm'],
  waves: [
    { groups: [{ enemy: 'sand-burrower', count: 9, interval: 0.82, path: 'west-canyon' }, { enemy: 'sand-burrower', count: 9, interval: 0.82, startDelay: 1.5, path: 'east-canyon' }] },
    { delay: 14, groups: [{ enemy: 'dust-skimmer', count: 11, interval: 0.7, path: 'crosswind' }, { enemy: 'sand-burrower', count: 8, interval: 0.75, startDelay: 2, path: 'west-canyon' }] },
    { delay: 15, groups: [{ enemy: 'sand-burrower', count: 13, interval: 0.62, path: 'west-canyon' }, { enemy: 'sand-burrower', count: 13, interval: 0.62, path: 'east-canyon' }, { enemy: 'dust-skimmer', count: 7, interval: 0.8, startDelay: 2.5, path: 'crosswind' }] },
    { delay: 16, groups: [{ enemy: 'dust-skimmer', count: 16, interval: 0.56, path: 'crosswind' }, { enemy: 'sand-burrower', count: 16, interval: 0.55, startDelay: 2, path: 'east-canyon' }] },
    { delay: 17, groups: [{ enemy: 'sand-burrower', count: 18, interval: 0.5, path: 'west-canyon' }, { enemy: 'sand-burrower', count: 18, interval: 0.5, startDelay: 1.2, path: 'east-canyon' }] },
    { delay: 18, groups: [{ enemy: 'dust-skimmer', count: 20, interval: 0.48, path: 'crosswind' }, { enemy: 'sand-burrower', count: 20, interval: 0.48, startDelay: 1.5, path: 'west-canyon' }, { enemy: 'sand-burrower', count: 16, interval: 0.5, startDelay: 3, path: 'east-canyon' }] },
    { delay: 19, groups: [{ enemy: 'sand-burrower', count: 24, interval: 0.42, path: 'west-canyon' }, { enemy: 'dust-skimmer', count: 22, interval: 0.44, path: 'crosswind' }, { enemy: 'sand-burrower', count: 22, interval: 0.44, startDelay: 1.5, path: 'east-canyon' }] },
  ],
};
