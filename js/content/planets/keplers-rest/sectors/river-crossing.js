// js/content/planets/keplers-rest/sectors/river-crossing.js
export default {
  id: 'keplers-rest-2',
  planet: 'keplers-rest',
  name: 'River Crossing',
  description: 'A wide river channels attackers over two narrow crossings. Pair Cryo Emitters with Arc Coils at the bends.',
  requires: ['keplers-rest-1'],
  mapPos: [0.36, 0.44],
  researchReward: 25,
  startingCredits: 240,
  grid: [
    '......~~........',
    '......~~...^....',
    '................',
    '......~~........',
    '...^..~~..^.....',
    '......~~........',
    '......~~........',
    '................',
    '......~~...#....',
    '......~~........',
  ],
  spawns: [{ id: 'north', pos: [0, 2] }],
  outposts: [{ id: 'hq', pos: [15, 7], integrity: 20, critical: true }],
  paths: [
    {
      id: 'main',
      from: 'north',
      to: 'hq',
      waypoints: [[0, 2], [9, 2], [9, 5], [12, 5], [12, 2], [14, 2], [14, 7], [15, 7]],
    },
    {
      id: 'south-ford',
      from: 'north',
      to: 'hq',
      waypoints: [[0, 2], [3, 2], [3, 7], [15, 7]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter'],
  hazards: [],
  waves: [
    { groups: [{ enemy: 'skitterling', count: 10, interval: 0.7, path: 'main' }] },
    {
      delay: 14,
      groups: [
        { enemy: 'skitterling', count: 8, interval: 0.65, path: 'main' },
        { enemy: 'skitterling', count: 8, interval: 0.65, startDelay: 2.0, path: 'south-ford' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'thornback', count: 4, interval: 1.8, path: 'south-ford' },
        { enemy: 'skitterling', count: 10, interval: 0.55, path: 'main' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'thornback', count: 5, interval: 1.6, path: 'main' },
        { enemy: 'thornback', count: 3, interval: 2.0, startDelay: 3.0, path: 'south-ford' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'skitterling', count: 22, interval: 0.35, path: 'south-ford' },
        { enemy: 'thornback', count: 5, interval: 1.5, path: 'main' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'thornback', count: 6, interval: 1.4, path: 'main' },
        { enemy: 'thornback', count: 5, interval: 1.5, startDelay: 1.5, path: 'south-ford' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'thornback', count: 8, interval: 1.2, path: 'main' },
        { enemy: 'skitterling', count: 26, interval: 0.3, startDelay: 1.0, path: 'south-ford' },
      ],
    },
  ],
};
