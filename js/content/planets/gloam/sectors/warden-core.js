export default {
  id: 'gloam-5',
  planet: 'gloam',
  name: 'The Warden Core',
  description: 'The installation’s final guardian fractures reinforcements from the crystal lattice. Adapt through every resonance cycle.',
  requires: ['gloam-4'],
  mapPos: [0.84, 0.42],
  researchReward: 70,
  startingCredits: 520,
  grid: [
    '###....*....~....###',
    '#..................#',
    '......^........^....',
    '....................',
    '...#.....^^.....#...',
    '....................',
    '....................',
    '...#.....^^.....#...',
    '....................',
    '......*........^....',
    '#........~.........#',
    '###..............###',
  ],
  spawns: [
    { id: 'north', pos: [0, 3] },
    { id: 'south', pos: [0, 8] },
  ],
  outposts: [{ id: 'heart', pos: [19, 5], integrity: 35, critical: true }],
  paths: [
    {
      id: 'north-core',
      from: 'north',
      to: 'heart',
      waypoints: [[0, 3], [6, 3], [6, 5], [14, 5], [14, 3], [17, 3], [17, 5], [19, 5]],
    },
    {
      id: 'south-core',
      from: 'south',
      to: 'heart',
      waypoints: [[0, 8], [6, 8], [6, 6], [14, 6], [14, 8], [17, 8], [17, 5], [19, 5]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator', 'flame-projector', 'railgun-spire', 'seismic-pulser', 'toxin-sprayer', 'sensor-mast'],
  hazards: ['crystal-resonance'],
  waves: [
    {
      groups: [
        { enemy: 'glass-sprite', count: 16, interval: 0.5, path: 'north-core' },
        { enemy: 'glass-sprite', count: 16, interval: 0.5, startDelay: 1, path: 'south-core' },
      ],
    },
    {
      delay: 14,
      groups: [
        { enemy: 'phase-stalker', count: 7, interval: 1.1, path: 'north-core' },
        { enemy: 'phase-stalker', count: 7, interval: 1.1, startDelay: 1, path: 'south-core' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'glass-sprite', count: 28, interval: 0.3, path: 'north-core' },
        { enemy: 'phase-stalker', count: 8, interval: 1.0, startDelay: 2.0, path: 'south-core' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'phase-stalker', count: 10, interval: 0.9, path: 'north-core' },
        { enemy: 'glass-sprite', count: 34, interval: 0.28, startDelay: 1.5, path: 'south-core' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'phase-stalker', count: 11, interval: 0.8, path: 'north-core' },
        { enemy: 'phase-stalker', count: 11, interval: 0.8, startDelay: 1.0, path: 'south-core' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'glass-sprite', count: 38, interval: 0.25, path: 'north-core' },
        { enemy: 'glass-sprite', count: 38, interval: 0.25, startDelay: 1.0, path: 'south-core' },
        { enemy: 'phase-stalker', count: 8, interval: 1.0, startDelay: 2.0, path: 'north-core' },
      ],
    },
    {
      delay: 19,
      groups: [
        { enemy: 'phase-stalker', count: 13, interval: 0.75, path: 'north-core' },
        { enemy: 'phase-stalker', count: 13, interval: 0.75, startDelay: 1.0, path: 'south-core' },
      ],
    },
    {
      delay: 20,
      groups: [
        { enemy: 'warden', count: 1, interval: 1.0, path: 'north-core' },
        { enemy: 'phase-stalker', count: 8, interval: 1.2, startDelay: 4, path: 'south-core' },
        { enemy: 'glass-sprite', count: 24, interval: 0.4, startDelay: 3, path: 'north-core' },
      ],
    },
  ],
};
