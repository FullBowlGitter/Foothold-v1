export default {
  id: 'gloam-3',
  planet: 'gloam',
  name: 'Echoing Gallery',
  description: 'Long installation halls reward pierce and burst damage. Build overlapping Sensor Mast coverage around each bend.',
  requires: ['gloam-2'],
  mapPos: [0.50, 0.44],
  researchReward: 45,
  startingCredits: 360,
  grid: [
    '####............####',
    '#..................#',
    '.....^^.............',
    '....................',
    '...####....####.....',
    '....................',
    '.........~~.........',
    '....................',
    '.....####....###....',
    '..............^.....',
    '#......**..........#',
    '####............####',
  ],
  spawns: [{ id: 'gallery-west', pos: [0, 6] }],
  outposts: [{ id: 'archive', pos: [19, 3], integrity: 28, critical: true }],
  paths: [
    {
      id: 'gallery',
      from: 'gallery-west',
      to: 'archive',
      waypoints: [[0, 6], [7, 6], [7, 3], [14, 3], [15, 3], [15, 7], [18, 7], [18, 3], [19, 3]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator', 'flame-projector', 'railgun-spire', 'seismic-pulser', 'toxin-sprayer', 'sensor-mast'],
  hazards: [],
  waves: [
    { groups: [{ enemy: 'glass-sprite', count: 18, interval: 0.55, path: 'gallery' }] },
    { delay: 14, groups: [{ enemy: 'phase-stalker', count: 6, interval: 1.45, path: 'gallery' }] },
    {
      delay: 14,
      groups: [
        { enemy: 'glass-sprite', count: 24, interval: 0.38, path: 'gallery' },
        { enemy: 'phase-stalker', count: 5, interval: 1.2, startDelay: 2.0, path: 'gallery' },
      ],
    },
    { delay: 15, groups: [{ enemy: 'phase-stalker', count: 11, interval: 1.0, path: 'gallery' }] },
    {
      delay: 16,
      groups: [
        { enemy: 'phase-stalker', count: 8, interval: 1.1, path: 'gallery' },
        { enemy: 'glass-sprite', count: 28, interval: 0.32, startDelay: 1.5, path: 'gallery' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'glass-sprite', count: 32, interval: 0.3, path: 'gallery' },
        { enemy: 'phase-stalker', count: 12, interval: 0.9, startDelay: 2.0, path: 'gallery' },
      ],
    },
    {
      delay: 18,
      groups: [
        { enemy: 'phase-stalker', count: 15, interval: 0.8, path: 'gallery' },
        { enemy: 'glass-sprite', count: 30, interval: 0.3, startDelay: 2.5, path: 'gallery' },
      ],
    },
  ],
};
