export default {
  id: 'sirocco-4', planet: 'sirocco', name: 'Sunscar Basin',
  description: 'The basin gathers every wind and creature on Sirocco. Interlocking lanes demand full-coverage detection and sustained anti-air fire.',
  requires: ['sirocco-2', 'sirocco-3'], mapPos: [0.67, 0.48], researchReward: 34, startingCredits: 320,
  grid: ['###..............###', '#..................#', '.....^^........^....', '....................', '...#..........#.....', '....................', '....................', '...#..........#.....', '.....^........^^....', '#..................#', '###..............###'],
  spawns: [{ id: 'north-west', pos: [0, 2] }, { id: 'south-west', pos: [0, 8] }, { id: 'north-east', pos: [19, 2] }], outposts: [{ id: 'basin-hq', pos: [10, 5], integrity: 28, critical: true }],
  paths: [
    { id: 'north-bend', from: 'north-west', to: 'basin-hq', waypoints: [[0, 2], [6, 2], [6, 5], [10, 5]] },
    { id: 'south-bend', from: 'south-west', to: 'basin-hq', waypoints: [[0, 8], [5, 8], [5, 5], [10, 5]] },
    { id: 'eastern-bend', from: 'north-east', to: 'basin-hq', waypoints: [[19, 2], [13, 2], [13, 5], [10, 5]] },
    { id: 'basin-air', from: 'north-east', to: 'basin-hq', airOnly: true, waypoints: [[19, 2], [9, 0], [10, 5]] },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'seismic-pulser', 'fabricator'], hazards: ['sandstorm'],
  waves: [
    { groups: [{ enemy: 'sand-burrower', count: 10, interval: 0.75, path: 'north-bend' }, { enemy: 'sand-burrower', count: 10, interval: 0.75, startDelay: 1.2, path: 'south-bend' }, { enemy: 'sand-burrower', count: 8, interval: 0.85, startDelay: 2.4, path: 'eastern-bend' }] },
    { delay: 14, groups: [{ enemy: 'dust-skimmer', count: 15, interval: 0.62, path: 'basin-air' }, { enemy: 'sand-burrower', count: 12, interval: 0.7, path: 'south-bend' }] },
    { delay: 15, groups: [{ enemy: 'sand-burrower', count: 16, interval: 0.58, path: 'north-bend' }, { enemy: 'sand-burrower', count: 16, interval: 0.58, startDelay: 1.5, path: 'eastern-bend' }, { enemy: 'dust-skimmer', count: 10, interval: 0.7, startDelay: 2.5, path: 'basin-air' }] },
    { delay: 16, groups: [{ enemy: 'dust-skimmer', count: 22, interval: 0.5, path: 'basin-air' }, { enemy: 'sand-burrower', count: 20, interval: 0.5, startDelay: 2, path: 'south-bend' }] },
    { delay: 17, groups: [{ enemy: 'sand-burrower', count: 18, interval: 0.5, path: 'north-bend' }, { enemy: 'sand-burrower', count: 18, interval: 0.5, path: 'south-bend' }, { enemy: 'sand-burrower', count: 18, interval: 0.5, path: 'eastern-bend' }] },
    { delay: 18, groups: [{ enemy: 'dust-skimmer', count: 24, interval: 0.45, path: 'basin-air' }, { enemy: 'sand-burrower', count: 18, interval: 0.52, startDelay: 2, path: 'north-bend' }, { enemy: 'sand-burrower', count: 18, interval: 0.52, startDelay: 3, path: 'eastern-bend' }] },
    { delay: 18, groups: [{ enemy: 'sand-burrower', count: 24, interval: 0.44, path: 'north-bend' }, { enemy: 'dust-skimmer', count: 20, interval: 0.5, path: 'basin-air' }, { enemy: 'sand-burrower', count: 24, interval: 0.44, startDelay: 1.5, path: 'south-bend' }] },
    { delay: 20, groups: [{ enemy: 'dust-skimmer', count: 30, interval: 0.4, path: 'basin-air' }, { enemy: 'sand-burrower', count: 30, interval: 0.4, path: 'eastern-bend' }, { enemy: 'sand-burrower', count: 20, interval: 0.45, startDelay: 2, path: 'north-bend' }] },
  ],
};
