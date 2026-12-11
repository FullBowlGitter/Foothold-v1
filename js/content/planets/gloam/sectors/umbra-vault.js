export default {
  id: 'gloam-4',
  planet: 'gloam',
  name: 'Umbra Vault',
  description: 'The vault opens three approaches at once. Keep a flexible reserve and use resonance surges to break dense formations.',
  requires: ['gloam-2', 'gloam-3'],
  mapPos: [0.68, 0.60],
  researchReward: 50,
  startingCredits: 410,
  grid: [
    '####............####',
    '#..................#',
    '........^^..........',
    '...#.........#......',
    '....................',
    '....................',
    '......~~............',
    '....................',
    '...#.........#......',
    '........^^..........',
    '#....**............#',
    '####............####',
  ],
  spawns: [
    { id: 'north-west', pos: [0, 2] },
    { id: 'mid-west', pos: [0, 5] },
    { id: 'south-west', pos: [0, 9] },
  ],
  outposts: [{ id: 'umbra-core', pos: [19, 5], integrity: 30, critical: true }],
  paths: [
    {
      id: 'north',
      from: 'north-west',
      to: 'umbra-core',
      waypoints: [[0, 2], [6, 2], [6, 5], [13, 5], [19, 5]],
    },
    {
      id: 'centre',
      from: 'mid-west',
      to: 'umbra-core',
      waypoints: [[0, 5], [13, 5], [19, 5]],
    },
    {
      id: 'south',
      from: 'south-west',
      to: 'umbra-core',
      waypoints: [[0, 9], [5, 9], [5, 5], [13, 5], [19, 5]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator', 'flame-projector', 'railgun-spire', 'seismic-pulser', 'toxin-sprayer', 'sensor-mast'],
  hazards: ['crystal-resonance'],
  waves: [
    {
      groups: [
        { enemy: 'glass-sprite', count: 10, interval: 0.65, path: 'north' },
        { enemy: 'phase-stalker', count: 3, interval: 1.5, startDelay: 1.0, path: 'centre' },
        { enemy: 'glass-sprite', count: 10, interval: 0.65, startDelay: 2.0, path: 'south' },
      ],
    },
    {
      delay: 14,
      groups: [
        { enemy: 'phase-stalker', count: 6, interval: 1.0, path: 'north' },
        { enemy: 'phase-stalker', count: 6, interval: 1.0, startDelay: 1, path: 'south' },
      ],
    },
    {
      delay: 15,
      groups: [
        { enemy: 'glass-sprite', count: 20, interval: 0.4, path: 'north' },
        { enemy: 'glass-sprite', count: 20, interval: 0.4, startDelay: 0.5, path: 'centre' },
        { enemy: 'glass-sprite', count: 20, interval: 0.4, startDelay: 1.0, path: 'south' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'phase-stalker', count: 8, interval: 0.9, path: 'north' },
        { enemy: 'phase-stalker', count: 8, interval: 0.9, startDelay: 1, path: 'centre' },
        { enemy: 'phase-stalker', count: 8, interval: 0.9, startDelay: 2, path: 'south' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'glass-sprite', count: 30, interval: 0.3, path: 'north' },
        { enemy: 'phase-stalker', count: 9, interval: 0.85, startDelay: 1.5, path: 'centre' },
        { enemy: 'glass-sprite', count: 30, interval: 0.3, startDelay: 2.5, path: 'south' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'phase-stalker', count: 10, interval: 0.8, path: 'north' },
        { enemy: 'phase-stalker', count: 10, interval: 0.8, startDelay: 0.75, path: 'centre' },
        { enemy: 'phase-stalker', count: 10, interval: 0.8, startDelay: 1.5, path: 'south' },
      ],
    },
    {
      delay: 19,
      groups: [
        { enemy: 'glass-sprite', count: 34, interval: 0.28, path: 'north' },
        { enemy: 'phase-stalker', count: 12, interval: 0.75, startDelay: 1.0, path: 'centre' },
        { enemy: 'glass-sprite', count: 34, interval: 0.28, startDelay: 2.0, path: 'south' },
      ],
    },
  ],
};
