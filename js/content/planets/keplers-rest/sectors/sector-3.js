export default {
  id: 'keplers-rest-3',
  planet: 'keplers-rest',
  name: '3. Deep Mire',
  description: 'A Mire Colossus emerges from the basin. Coordinate slows and concentrated fire.',
  requires: ['keplers-rest-2'],
  mapPos: [0.76, 0.58],
  researchReward: 30,
  grid: [
    '................',
    '..^.........*...',
    '......####......',
    '................',
    '................',
    '................',
    '......####......',
    '..*.........^...',
    '................',
    '................',
  ],
  spawns: [
    { id: 'nw', pos: [0, 1] },
    { id: 'sw', pos: [0, 8] },
  ],
  outposts: [{ id: 'hq', pos: [15, 4], integrity: 25, critical: true }],
  paths: [
    { id: 'north', from: 'nw', to: 'hq', waypoints: [[0, 1], [11, 1], [11, 4], [15, 4]] },
    { id: 'south', from: 'sw', to: 'hq', waypoints: [[0, 8], [11, 8], [11, 4], [15, 4]] },
  ],
  startingCredits: 280,
  towers: ['pulse-turret', 'cryo-emitter', 'mortar-battery', 'arc-coil', 'flak-array', 'fabricator'],
  waves: [
    {
      groups: [
        { enemy: 'skitterling', count: 10, interval: 0.7, path: 'north' },
        { enemy: 'skitterling', count: 10, interval: 0.7, path: 'south' },
      ],
    },
    {
      delay: 14,
      groups: [
        { enemy: 'thornback', count: 4, interval: 1.6, path: 'north' },
        { enemy: 'spore-drifter', count: 6, interval: 1.3, path: 'south' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'mire-colossus', count: 1, interval: 1.0, path: 'north' },
        { enemy: 'skitterling', count: 14, interval: 0.6, startDelay: 3, path: 'south' },
      ],
    },
  ],
};