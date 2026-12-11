export default {
  id: 'sirocco-1', planet: 'sirocco', name: 'Dune Approach',
  description: 'A long approach across open sand. Cover the route with Seismic Pulsers so Burrowers cannot pass beneath the colony.',
  requires: [], mapPos: [0.16, 0.68], researchReward: 22, startingCredits: 250,
  grid: ['####............####', '#..................#', '.....^^.............', '....................', '....#.........#.....', '....................', '.........^..........', '....................', '#..................#', '####............####'],
  spawns: [{ id: 'west', pos: [0, 3] }], outposts: [{ id: 'hq', pos: [19, 6], integrity: 22, critical: true }],
  paths: [
    { id: 'dune-line', from: 'west', to: 'hq', waypoints: [[0, 3], [5, 3], [5, 6], [12, 6], [12, 3], [16, 3], [16, 6], [19, 6]] },
    { id: 'skimmer-line', from: 'west', to: 'hq', airOnly: true, waypoints: [[0, 3], [9, 2], [19, 6]] },
  ],
  towers: ['pulse-turret', 'mortar-battery', 'cryo-emitter', 'flak-array', 'seismic-pulser', 'fabricator'], hazards: [],
  waves: [
    { groups: [{ enemy: 'sand-burrower', count: 8, interval: 1.0, path: 'dune-line' }] },
    { delay: 14, groups: [{ enemy: 'sand-burrower', count: 11, interval: 0.8, path: 'dune-line' }] },
    { delay: 14, groups: [{ enemy: 'dust-skimmer', count: 8, interval: 0.8, path: 'skimmer-line' }] },
    { delay: 15, groups: [{ enemy: 'sand-burrower', count: 10, interval: 0.75, path: 'dune-line' }, { enemy: 'dust-skimmer', count: 6, interval: 0.95, startDelay: 2, path: 'skimmer-line' }] },
    { delay: 16, groups: [{ enemy: 'sand-burrower', count: 14, interval: 0.62, path: 'dune-line' }, { enemy: 'dust-skimmer', count: 8, interval: 0.78, startDelay: 2.5, path: 'skimmer-line' }] },
    { delay: 18, groups: [{ enemy: 'dust-skimmer', count: 12, interval: 0.62, path: 'skimmer-line' }, { enemy: 'sand-burrower', count: 16, interval: 0.55, startDelay: 3, path: 'dune-line' }] },
  ],
};
