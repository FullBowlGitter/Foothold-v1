// js/content/planets/keplers-rest/sectors/mire-heart.js
export default {
  id: 'keplers-rest-5',
  planet: 'keplers-rest',
  name: 'Mire Heart',
  description: 'Deep jungle convergence. Establish a Fabricator economy early — something massive is waking in the mire.',
  requires: ['keplers-rest-3', 'keplers-rest-4'],
  mapPos: [0.80, 0.48],
  researchReward: 50,
  startingCredits: 320,
  grid: [
    '###....*....~....###',
    '#...........~......#',
    '......^.....~..^....',
    '....................',
    '...#.....^^.....#...',
    '....................',
    '....................',
    '...#.....^^.....#...',
    '....................',
    '......*.....~..^....',
    '#...........~......#',
    '###.........~....###',
  ],
  spawns: [
    { id: 'north', pos: [0, 3] },
    { id: 'south', pos: [0, 8] },
  ],
  outposts: [{ id: 'hq', pos: [19, 5], integrity: 25, critical: true }],
  paths: [
    {
      id: 'north-lane',
      from: 'north',
      to: 'hq',
      waypoints: [[0, 3], [6, 3], [6, 5], [14, 5], [14, 3], [17, 3], [17, 5], [19, 5]],
    },
    {
      id: 'south-lane',
      from: 'south',
      to: 'hq',
      waypoints: [[0, 8], [6, 8], [6, 6], [14, 6], [14, 8], [17, 8], [17, 5], [19, 5]],
    },
    {
      id: 'mire-air',
      from: 'north',
      to: 'hq',
      airOnly: true,
      waypoints: [[0, 3], [10, 5], [19, 5]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator'],
  hazards: ['overgrowth'],
  waves: [
    {
      groups: [
        { enemy: 'skitterling', count: 12, interval: 0.6, path: 'north-lane' },
        { enemy: 'skitterling', count: 12, interval: 0.6, startDelay: 1.5, path: 'south-lane' },
      ],
    },
    {
      delay: 14,
      groups: [
        { enemy: 'thornback', count: 5, interval: 1.6, path: 'north-lane' },
        { enemy: 'skitterling', count: 16, interval: 0.45, path: 'south-lane' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'spore-drifter', count: 8, interval: 1.0, path: 'mire-air' },
        { enemy: 'thornback', count: 5, interval: 1.6, path: 'south-lane' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'thornback', count: 6, interval: 1.3, path: 'north-lane' },
        { enemy: 'thornback', count: 6, interval: 1.3, path: 'south-lane' },
        { enemy: 'skitterling', count: 20, interval: 0.35, startDelay: 2.0, path: 'north-lane' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'spore-drifter', count: 14, interval: 0.75, path: 'mire-air' },
        { enemy: 'thornback', count: 7, interval: 1.2, path: 'south-lane' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'skitterling', count: 32, interval: 0.25, path: 'north-lane' },
        { enemy: 'thornback', count: 8, interval: 1.2, path: 'south-lane' },
        { enemy: 'spore-drifter', count: 10, interval: 0.85, startDelay: 2.0, path: 'mire-air' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'thornback', count: 10, interval: 1.0, path: 'north-lane' },
        { enemy: 'thornback', count: 10, interval: 1.0, startDelay: 1.0, path: 'south-lane' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'spore-drifter', count: 18, interval: 0.6, path: 'mire-air' },
        { enemy: 'thornback', count: 8, interval: 1.1, path: 'north-lane' },
        { enemy: 'skitterling', count: 28, interval: 0.28, path: 'south-lane' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'thornback', count: 12, interval: 0.95, path: 'north-lane' },
        { enemy: 'thornback', count: 12, interval: 0.95, path: 'south-lane' },
        { enemy: 'spore-drifter', count: 14, interval: 0.7, startDelay: 2.0, path: 'mire-air' },
      ],
    },
    {
      delay: 20,
      groups: [
        { enemy: 'mire-colossus', count: 1, interval: 1.0, path: 'north-lane' },
        { enemy: 'thornback', count: 6, interval: 2.0, startDelay: 3.0, path: 'south-lane' },
        { enemy: 'spore-drifter', count: 12, interval: 0.9, startDelay: 5.0, path: 'mire-air' },
      ],
    },
  ],
};
