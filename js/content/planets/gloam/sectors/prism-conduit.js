export default {
  id: 'gloam-2',
  planet: 'gloam',
  name: 'Prism Conduit',
  description: 'Split the defence between two conduits. Crystal pulses alternately charge and disrupt Energy weapons.',
  requires: ['gloam-1'],
  mapPos: [0.34, 0.56],
  researchReward: 40,
  startingCredits: 340,
  grid: [
    '####............####',
    '#..................#',
    '......^......^......',
    '....................',
    '...#............#...',
    '....................',
    '......~~............',
    '....................',
    '...#............#...',
    '......^......^......',
    '#.........**.......#',
    '####............####',
  ],
  spawns: [
    { id: 'north-west', pos: [0, 3] },
    { id: 'south-west', pos: [0, 8] },
  ],
  outposts: [{ id: 'conduit', pos: [19, 5], integrity: 26, critical: true }],
  paths: [
    {
      id: 'upper',
      from: 'north-west',
      to: 'conduit',
      waypoints: [[0, 3], [7, 3], [7, 5], [15, 5], [19, 5]],
    },
    {
      id: 'lower',
      from: 'south-west',
      to: 'conduit',
      waypoints: [[0, 8], [2, 8], [2, 7], [9, 7], [9, 5], [15, 5], [19, 5]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator', 'flame-projector', 'railgun-spire', 'seismic-pulser', 'toxin-sprayer', 'sensor-mast'],
  hazards: ['crystal-resonance'],
  waves: [
    {
      groups: [
        { enemy: 'glass-sprite', count: 8, interval: 0.8, path: 'upper' },
        { enemy: 'glass-sprite', count: 8, interval: 0.8, startDelay: 1, path: 'lower' },
      ],
    },
    { delay: 14, groups: [{ enemy: 'phase-stalker', count: 7, interval: 1.3, path: 'lower' }] },
    {
      delay: 15,
      groups: [
        { enemy: 'glass-sprite', count: 16, interval: 0.5, path: 'upper' },
        { enemy: 'phase-stalker', count: 4, interval: 1.6, startDelay: 2, path: 'lower' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'phase-stalker', count: 5, interval: 1.2, path: 'upper' },
        { enemy: 'phase-stalker', count: 5, interval: 1.2, startDelay: 1, path: 'lower' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'glass-sprite', count: 24, interval: 0.35, path: 'upper' },
        { enemy: 'glass-sprite', count: 24, interval: 0.35, startDelay: 0.75, path: 'lower' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'phase-stalker', count: 8, interval: 1.0, path: 'upper' },
        { enemy: 'phase-stalker', count: 8, interval: 1.0, startDelay: 1.0, path: 'lower' },
        { enemy: 'glass-sprite', count: 18, interval: 0.45, startDelay: 2.0, path: 'upper' },
      ],
    },
  ],
};
