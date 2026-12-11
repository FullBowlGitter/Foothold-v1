export default {
  id: 'cinder-1', planet: 'cinder', name: 'Emberfall Basin',
  description: 'Ash drifts over the basin floor. Magma Crawlers shrug off thermal damage, so place Cryo Emitters and Arc Coils along the switchbacks.',
  requires: [], mapPos: [0.18, 0.68], researchReward: 30, startingCredits: 280,
  grid: [
    '####...........#', '#..............#', '....^...........', '................',
    '.....#....#.....', '................', '.........^......', '................',
    '#..............#', '####........####',
  ],
  spawns: [{ id: 'west', pos: [0, 3] }],
  outposts: [{ id: 'relay', pos: [15, 6], integrity: 22, critical: true }],
  paths: [{ id: 'basin', from: 'west', to: 'relay', waypoints: [[0, 3], [4, 3], [4, 7], [9, 7], [9, 3], [13, 3], [13, 6], [15, 6]] }],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter'], hazards: [],
  waves: [
    { groups: [{ enemy: 'magma-crawler', count: 6, interval: 1.2, path: 'basin' }] },
    { delay: 14, groups: [{ enemy: 'magma-crawler', count: 9, interval: 0.95, path: 'basin' }] },
    { delay: 15, groups: [
      { enemy: 'magma-crawler', count: 10, interval: 0.8, path: 'basin' },
      { enemy: 'magma-crawler', count: 12, interval: 0.45, startDelay: 2, path: 'basin' },
    ] },
    { delay: 16, groups: [
      { enemy: 'magma-crawler', count: 12, interval: 0.7, path: 'basin' },
      { enemy: 'magma-crawler', count: 18, interval: 0.4, startDelay: 1, path: 'basin' },
    ] },
    { delay: 17, groups: [{ enemy: 'magma-crawler', count: 16, interval: 0.62, path: 'basin' }] },
  ],
};
