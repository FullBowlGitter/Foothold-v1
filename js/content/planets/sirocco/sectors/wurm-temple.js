export default {
  id: 'sirocco-5', planet: 'sirocco', name: 'Wurm Temple',
  description: 'The buried temple is the Dune Wurm’s nest. Build a dense detection web around the final bends before its brood rises.',
  requires: ['sirocco-4'], mapPos: [0.84, 0.25], researchReward: 55, startingCredits: 360,
  grid: ['###....*.....*...###', '#..................#', '.....^^........^....', '....................', '...#.......^^...#...', '....................', '....................', '...#...^^.......#...', '....................', '.....^........^^....', '#..................#', '###....*.........###'],
  spawns: [{ id: 'north', pos: [0, 3] }, { id: 'south', pos: [0, 8] }], outposts: [{ id: 'temple-core', pos: [19, 5], integrity: 32, critical: true }],
  paths: [
    { id: 'north-spiral', from: 'north', to: 'temple-core', waypoints: [[0, 3], [6, 3], [6, 5], [13, 5], [13, 3], [17, 3], [17, 5], [19, 5]] },
    { id: 'south-spiral', from: 'south', to: 'temple-core', waypoints: [[0, 8], [6, 8], [6, 6], [13, 6], [13, 8], [17, 8], [17, 5], [19, 5]] },
    { id: 'temple-air', from: 'north', to: 'temple-core', airOnly: true, waypoints: [[0, 3], [10, 1], [19, 5]] },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'seismic-pulser', 'fabricator'], hazards: ['sandstorm'],
  waves: [
    { groups: [{ enemy: 'sand-burrower', count: 12, interval: 0.68, path: 'north-spiral' }, { enemy: 'sand-burrower', count: 12, interval: 0.68, startDelay: 1.5, path: 'south-spiral' }] },
    { delay: 14, groups: [{ enemy: 'dust-skimmer', count: 18, interval: 0.55, path: 'temple-air' }, { enemy: 'sand-burrower', count: 14, interval: 0.6, startDelay: 2, path: 'north-spiral' }] },
    { delay: 15, groups: [{ enemy: 'sand-burrower', count: 20, interval: 0.5, path: 'north-spiral' }, { enemy: 'sand-burrower', count: 20, interval: 0.5, startDelay: 1, path: 'south-spiral' }, { enemy: 'dust-skimmer', count: 12, interval: 0.62, startDelay: 2, path: 'temple-air' }] },
    { delay: 16, groups: [{ enemy: 'dust-skimmer', count: 24, interval: 0.46, path: 'temple-air' }, { enemy: 'sand-burrower', count: 22, interval: 0.48, startDelay: 2, path: 'south-spiral' }] },
    { delay: 17, groups: [{ enemy: 'sand-burrower', count: 24, interval: 0.44, path: 'north-spiral' }, { enemy: 'sand-burrower', count: 24, interval: 0.44, startDelay: 1.5, path: 'south-spiral' }, { enemy: 'dust-skimmer', count: 16, interval: 0.55, startDelay: 2.5, path: 'temple-air' }] },
    { delay: 18, groups: [{ enemy: 'dust-skimmer', count: 28, interval: 0.42, path: 'temple-air' }, { enemy: 'sand-burrower', count: 28, interval: 0.4, startDelay: 2, path: 'north-spiral' }] },
    { delay: 18, groups: [{ enemy: 'sand-burrower', count: 30, interval: 0.38, path: 'north-spiral' }, { enemy: 'sand-burrower', count: 30, interval: 0.38, path: 'south-spiral' }, { enemy: 'dust-skimmer', count: 24, interval: 0.45, startDelay: 2, path: 'temple-air' }] },
    { delay: 20, groups: [{ enemy: 'dune-wurm', count: 1, interval: 1, path: 'south-spiral' }, { enemy: 'sand-burrower', count: 10, interval: 1.2, startDelay: 4, path: 'north-spiral' }, { enemy: 'dust-skimmer', count: 18, interval: 0.6, startDelay: 3, path: 'temple-air' }] },
  ],
};
