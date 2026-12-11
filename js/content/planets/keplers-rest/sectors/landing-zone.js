// js/content/planets/keplers-rest/sectors/landing-zone.js
export default {
  id: 'keplers-rest-1',
  planet: 'keplers-rest',
  name: 'Landing Zone',
  description: 'Touchdown clearing. Use high ground (^) for bonus range and Mortars to clear Skitterling swarms.',
  requires: [],
  mapPos: [0.18, 0.64],
  researchReward: 20,
  startingCredits: 220,
  grid: [
    '####........####',
    '#..............#',
    '.....^^.........',
    '................',
    '.....#....#.....',
    '................',
    '.........^^.....',
    '................',
    '#..............#',
    '####........####',
  ],
  spawns: [{ id: 'west', pos: [0, 3] }],
  outposts: [{ id: 'hq', pos: [15, 6], integrity: 20, critical: true }],
  paths: [
    {
      id: 'main',
      from: 'west',
      to: 'hq',
      waypoints: [[0, 3], [4, 3], [4, 7], [11, 7], [11, 3], [13, 3], [13, 6], [15, 6]],
    },
  ],
  towers: ['pulse-turret', 'mortar-battery', 'cryo-emitter'],
  hazards: [],
  waves: [
    { groups: [{ enemy: 'skitterling', count: 8, interval: 0.85, path: 'main' }] },
    { delay: 14, groups: [{ enemy: 'skitterling', count: 12, interval: 0.65, path: 'main' }] },
    { delay: 15, groups: [{ enemy: 'thornback', count: 3, interval: 2.2, path: 'main' }] },
    {
      delay: 16,
      groups: [
        { enemy: 'thornback', count: 3, interval: 2.0, path: 'main' },
        { enemy: 'skitterling', count: 12, interval: 0.5, startDelay: 1.5, path: 'main' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'skitterling', count: 18, interval: 0.4, path: 'main' },
        { enemy: 'thornback', count: 5, interval: 1.7, startDelay: 3.0, path: 'main' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'thornback', count: 7, interval: 1.4, path: 'main' },
        { enemy: 'skitterling', count: 20, interval: 0.35, startDelay: 2.0, path: 'main' },
      ],
    },
  ],
};
