export default {
  id: 'keplers-rest-2',
  planet: 'keplers-rest',
  name: '2. River Crossing',
  description: 'Hold the shallow ford where aerial Spore Drifters bypass the river.',
  requires: ['keplers-rest-1'],
  mapPos: [0.45, 0.34],
  researchReward: 20,
  grid: [
    '.......~~.......',
    '.......~~.......',
    '..##...~~...^...',
    '.......~~.......',
    '................',
    '................',
    '.......~~...*...',
    '.......~~.......',
    '.......~~.......',
    '.......~~.......',
  ],
  spawns: [{ id: 'west', pos: [0, 5] }],
  outposts: [{ id: 'hq', pos: [15, 5], integrity: 20, critical: true }],
  paths: [
    {
      id: 'ford',
      from: 'west',
      to: 'hq',
      waypoints: [[0, 5], [15, 5]],
    },
  ],
  startingCredits: 220,
  towers: ['pulse-turret', 'cryo-emitter', 'mortar-battery', 'arc-coil', 'flak-array', 'fabricator'],
  waves: [
    { groups: [{ enemy: 'skitterling', count: 10, interval: 0.7, path: 'ford' }] },
    { delay: 14, groups: [{ enemy: 'spore-drifter', count: 5, interval: 1.4, path: 'ford' }] },
    {
      delay: 14,
      groups: [
        { enemy: 'thornback', count: 4, interval: 1.8, path: 'ford' },
        { enemy: 'spore-drifter', count: 5, interval: 1.5, startDelay: 3, path: 'ford' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'skitterling', count: 16, interval: 0.45, path: 'ford' },
        { enemy: 'thornback', count: 4, interval: 1.5, startDelay: 4, path: 'ford' },
      ],
    },
  ],
};