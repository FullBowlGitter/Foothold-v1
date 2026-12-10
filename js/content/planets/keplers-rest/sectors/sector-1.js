export default {
  id: 'keplers-rest-1',
  planet: 'keplers-rest',
  name: '1. Canopy Landing',
  description: 'Establish the first perimeter against native Skitterling packs.',
  requires: [],
  mapPos: [0.18, 0.55],
  researchReward: 15,
  grid: [
    '................',
    '................',
    '......##........',
    '................',
    '..........^.....',
    '................',
    '....##..........',
    '................',
    '................',
    '................',
  ],
  spawns: [{ id: 'west', pos: [0, 4] }],
  outposts: [{ id: 'hq', pos: [15, 4], integrity: 20, critical: true }],
  paths: [
    {
      id: 'main',
      from: 'west',
      to: 'hq',
      waypoints: [[0, 4], [5, 4], [5, 2], [11, 2], [11, 7], [15, 7], [15, 4]],
    },
  ],
  startingCredits: 180,
  towers: ['pulse-turret', 'cryo-emitter', 'mortar-battery'],
  waves: [
    { groups: [{ enemy: 'skitterling', count: 7, interval: 0.9, path: 'main' }] },
    { delay: 14, groups: [{ enemy: 'skitterling', count: 12, interval: 0.65, path: 'main' }] },
    {
      delay: 14,
      groups: [
        { enemy: 'skitterling', count: 10, interval: 0.6, path: 'main' },
        { enemy: 'thornback', count: 2, interval: 2.2, startDelay: 4, path: 'main' },
      ],
    },
  ],
};