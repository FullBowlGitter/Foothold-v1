// js/content/planets/keplers-rest/sectors/canopy-ridge.js
export default {
  id: 'keplers-rest-3',
  planet: 'keplers-rest',
  name: 'Canopy Ridge',
  description: 'Airborne Spore Drifters glide straight over water and cliffs. Build Flak Arrays and Pulse Turrets on the high ridges.',
  requires: ['keplers-rest-2'],
  mapPos: [0.55, 0.30],
  researchReward: 30,
  startingCredits: 260,
  grid: [
    '###....~~~.....###',
    '#......~~~.......#',
    '....^..~~~..^.....',
    '..................',
    '.......~~~........',
    '...^...~~~...^....',
    '..................',
    '....#..~~~..#.....',
    '#......~~~.......#',
    '###....~~~.....###',
  ],
  spawns: [
    { id: 'ground-sp', pos: [0, 6] },
    { id: 'air-sp', pos: [0, 2] },
  ],
  outposts: [{ id: 'hq', pos: [17, 3], integrity: 20, critical: true }],
  paths: [
    {
      id: 'ridge',
      from: 'ground-sp',
      to: 'hq',
      waypoints: [[0, 6], [5, 6], [5, 3], [12, 3], [12, 6], [15, 6], [15, 3], [17, 3]],
    },
    {
      id: 'canopy-air',
      from: 'air-sp',
      to: 'hq',
      airOnly: true,
      waypoints: [[0, 2], [9, 2], [17, 3]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array'],
  hazards: ['overgrowth'],
  waves: [
    { groups: [{ enemy: 'skitterling', count: 12, interval: 0.6, path: 'ridge' }] },
    {
      delay: 14,
      groups: [
        { enemy: 'spore-drifter', count: 5, interval: 1.5, path: 'canopy-air' },
        { enemy: 'skitterling', count: 10, interval: 0.6, path: 'ridge' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'thornback', count: 5, interval: 1.6, path: 'ridge' },
        { enemy: 'spore-drifter', count: 6, interval: 1.3, startDelay: 2.0, path: 'canopy-air' },
      ],
    },
    {
      delay: 16,
      groups: [{ enemy: 'spore-drifter', count: 10, interval: 0.9, path: 'canopy-air' }],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'thornback', count: 6, interval: 1.4, path: 'ridge' },
        { enemy: 'skitterling', count: 18, interval: 0.4, startDelay: 1.0, path: 'ridge' },
        { enemy: 'spore-drifter', count: 8, interval: 1.0, startDelay: 3.0, path: 'canopy-air' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'spore-drifter', count: 14, interval: 0.75, path: 'canopy-air' },
        { enemy: 'thornback', count: 6, interval: 1.5, path: 'ridge' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'thornback', count: 8, interval: 1.2, path: 'ridge' },
        { enemy: 'skitterling', count: 24, interval: 0.3, path: 'ridge' },
        { enemy: 'spore-drifter', count: 12, interval: 0.8, startDelay: 2.0, path: 'canopy-air' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'thornback', count: 10, interval: 1.1, path: 'ridge' },
        { enemy: 'spore-drifter', count: 16, interval: 0.65, startDelay: 1.0, path: 'canopy-air' },
      ],
    },
  ],
};
