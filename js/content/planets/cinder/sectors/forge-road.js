export default {
  id: 'cinder-4', planet: 'cinder', name: 'Forge Road',
  description: 'Armoured Slag Brutes now march down the forge road. Focus explosive and cryo fire while the western relay funds your defence.',
  requires: ['cinder-2'], mapPos: [0.42, 0.82], researchReward: 45, startingCredits: 340,
  grid: [
    '##......^^......##', '#................#', '.....*.....*......', '..................',
    '...#...........#..', '..................', '..................', '...#...........#..',
    '.....*.....*......', '#................#', '##......^^......##',
  ],
  spawns: [{ id: 'west', pos: [0, 3] }, { id: 'southwest', pos: [0, 8] }],
  outposts: [
    { id: 'hq', pos: [17, 8], integrity: 24, critical: true },
    { id: 'forge', pos: [17, 2], integrity: 10, critical: false, incomeBonus: 20 },
  ],
  paths: [
    { id: 'upper', from: 'west', to: 'forge', waypoints: [[0, 3], [5, 3], [5, 5], [12, 5], [12, 2], [17, 2]] },
    { id: 'lower', from: 'southwest', to: 'hq', waypoints: [[0, 8], [6, 8], [6, 6], [13, 6], [13, 8], [17, 8]] },
    { id: 'air', from: 'west', to: 'hq', airOnly: true, waypoints: [[0, 3], [9, 5], [17, 8]] },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator'], hazards: ['lava-geyser'],
  waves: [
    { groups: [{ enemy: 'magma-crawler', count: 14, interval: 0.65, path: 'upper' }] },
    { delay: 14, groups: [
      { enemy: 'slag-brute', count: 1, interval: 1, path: 'lower' },
      { enemy: 'magma-crawler', count: 12, interval: 0.55, startDelay: 2, path: 'lower' },
    ] },
    { delay: 16, groups: [
      { enemy: 'ash-wraith', count: 12, interval: 0.75, path: 'air' },
      { enemy: 'slag-brute', count: 1, interval: 1, startDelay: 3, path: 'upper' },
    ] },
    { delay: 17, groups: [
      { enemy: 'slag-brute', count: 2, interval: 4, path: 'upper' },
      { enemy: 'magma-crawler', count: 14, interval: 0.6, startDelay: 2, path: 'lower' },
    ] },
    { delay: 18, groups: [
      { enemy: 'slag-brute', count: 2, interval: 4, path: 'lower' },
      { enemy: 'ash-wraith', count: 16, interval: 0.6, startDelay: 2, path: 'air' },
    ] },
  ],
};
