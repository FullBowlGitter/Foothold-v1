// js/content/planets/keplers-rest/sectors/vein-basin.js
export default {
  id: 'keplers-rest-4',
  planet: 'keplers-rest',
  name: 'Vein Basin',
  description: 'Rich mineral veins (*) double Fabricator income. Protect the northern relay outpost for +20 wave income, or focus on the main HQ.',
  requires: ['keplers-rest-2'],
  mapPos: [0.58, 0.70],
  researchReward: 35,
  startingCredits: 280,
  grid: [
    '##....*..........#',
    '..................',
    '......^....*......',
    '..................',
    '....##.....##.....',
    '.........^........',
    '....##.....##.....',
    '..................',
    '......*....^......',
    '..................',
    '##..............##',
  ],
  spawns: [
    { id: 'nw', pos: [0, 3] },
    { id: 'sw', pos: [0, 7] },
  ],
  outposts: [
    { id: 'hq', pos: [17, 7], integrity: 20, critical: true },
    { id: 'relay', pos: [17, 1], integrity: 10, critical: false, incomeBonus: 20 },
  ],
  paths: [
    {
      id: 'upper',
      from: 'nw',
      to: 'relay',
      waypoints: [[0, 3], [8, 3], [8, 1], [17, 1]],
    },
    {
      id: 'lower',
      from: 'sw',
      to: 'hq',
      waypoints: [[0, 7], [8, 7], [8, 9], [14, 9], [14, 7], [17, 7]],
    },
    {
      id: 'cross-air',
      from: 'nw',
      to: 'hq',
      airOnly: true,
      waypoints: [[0, 3], [9, 5], [17, 7]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator'],
  hazards: [],
  waves: [
    {
      groups: [
        { enemy: 'skitterling', count: 10, interval: 0.65, path: 'lower' },
        { enemy: 'skitterling', count: 6, interval: 0.8, startDelay: 2.0, path: 'upper' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'thornback', count: 4, interval: 1.8, path: 'lower' },
        { enemy: 'skitterling', count: 12, interval: 0.55, path: 'upper' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'spore-drifter', count: 8, interval: 1.1, path: 'cross-air' },
        { enemy: 'thornback', count: 4, interval: 1.7, path: 'upper' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'skitterling', count: 20, interval: 0.35, path: 'lower' },
        { enemy: 'thornback', count: 5, interval: 1.5, path: 'lower' },
        { enemy: 'spore-drifter', count: 6, interval: 1.1, startDelay: 3.0, path: 'cross-air' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'thornback', count: 7, interval: 1.4, path: 'upper' },
        { enemy: 'thornback', count: 7, interval: 1.4, path: 'lower' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'spore-drifter', count: 14, interval: 0.75, path: 'cross-air' },
        { enemy: 'skitterling', count: 24, interval: 0.3, path: 'upper' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'thornback', count: 8, interval: 1.2, path: 'lower' },
        { enemy: 'thornback', count: 6, interval: 1.3, path: 'upper' },
        { enemy: 'spore-drifter', count: 10, interval: 0.85, startDelay: 2.5, path: 'cross-air' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'skitterling', count: 30, interval: 0.25, path: 'lower' },
        { enemy: 'thornback', count: 9, interval: 1.1, path: 'upper' },
        { enemy: 'spore-drifter', count: 12, interval: 0.7, startDelay: 2.0, path: 'cross-air' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'thornback', count: 12, interval: 1.0, path: 'lower' },
        { enemy: 'thornback', count: 8, interval: 1.1, path: 'upper' },
        { enemy: 'spore-drifter', count: 16, interval: 0.65, startDelay: 1.5, path: 'cross-air' },
      ],
    },
  ],
};
