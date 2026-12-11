export default {
  id: 'sirocco-2', planet: 'sirocco', name: 'Glass Flats',
  description: 'Mirrored sand reflects the first sandstorms. Short-range detection remains reliable while distant firing lanes disappear.',
  requires: ['sirocco-1'], mapPos: [0.38, 0.48], researchReward: 24, startingCredits: 260,
  grid: ['###..............###', '#..................#', '....^^..............', '..........#.........', '....................', '....#...........#...', '....................', '.........#..........', '....^^..............', '#..................#', '###..............###'],
  spawns: [{ id: 'north-west', pos: [0, 2] }, { id: 'south-west', pos: [0, 8] }], outposts: [{ id: 'relay', pos: [19, 5], integrity: 24, critical: true }],
  paths: [
    { id: 'upper-flat', from: 'north-west', to: 'relay', waypoints: [[0, 2], [6, 2], [6, 5], [14, 5], [14, 3], [17, 3], [17, 5], [19, 5]] },
    { id: 'lower-flat', from: 'south-west', to: 'relay', waypoints: [[0, 8], [7, 8], [7, 6], [13, 6], [13, 8], [17, 8], [17, 5], [19, 5]] },
    { id: 'skimmer-flat', from: 'north-west', to: 'relay', airOnly: true, waypoints: [[0, 2], [10, 1], [19, 5]] },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'seismic-pulser', 'fabricator'], hazards: ['sandstorm'],
  waves: [
    { groups: [{ enemy: 'sand-burrower', count: 7, interval: 0.9, path: 'upper-flat' }, { enemy: 'sand-burrower', count: 7, interval: 0.9, startDelay: 1.5, path: 'lower-flat' }] },
    { delay: 14, groups: [{ enemy: 'dust-skimmer', count: 10, interval: 0.75, path: 'skimmer-flat' }, { enemy: 'sand-burrower', count: 8, interval: 0.85, startDelay: 3, path: 'lower-flat' }] },
    { delay: 15, groups: [{ enemy: 'sand-burrower', count: 12, interval: 0.65, path: 'upper-flat' }, { enemy: 'sand-burrower', count: 12, interval: 0.65, startDelay: 1, path: 'lower-flat' }] },
    { delay: 16, groups: [{ enemy: 'dust-skimmer', count: 14, interval: 0.62, path: 'skimmer-flat' }, { enemy: 'sand-burrower', count: 9, interval: 0.8, startDelay: 2, path: 'upper-flat' }] },
    { delay: 16, groups: [{ enemy: 'sand-burrower', count: 14, interval: 0.58, path: 'upper-flat' }, { enemy: 'dust-skimmer', count: 10, interval: 0.68, path: 'skimmer-flat' }, { enemy: 'sand-burrower', count: 14, interval: 0.58, startDelay: 1.5, path: 'lower-flat' }] },
    { delay: 18, groups: [{ enemy: 'dust-skimmer', count: 18, interval: 0.52, path: 'skimmer-flat' }, { enemy: 'sand-burrower', count: 20, interval: 0.48, path: 'lower-flat' }] },
  ],
};
