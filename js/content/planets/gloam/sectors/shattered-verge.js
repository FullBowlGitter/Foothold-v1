export default {
  id: 'gloam-1',
  planet: 'gloam',
  name: 'Shattered Verge',
  description: 'The cavern edge is alive with refracted movement. Deploy Sensor Masts before cloaked Glass Sprites reach the relay.',
  requires: [],
  mapPos: [0.16, 0.68],
  researchReward: 36,
  startingCredits: 300,
  grid: [
    '####............####',
    '#..................#',
    '......^^............',
    '....#...............',
    '....................',
    '....................',
    '...........~~.......',
    '......^.............',
    '....................',
    '.....**.............',
    '#..................#',
    '####............####',
  ],
  spawns: [{ id: 'west', pos: [0, 5] }],
  outposts: [{ id: 'relay', pos: [19, 5], integrity: 24, critical: true }],
  paths: [
    {
      id: 'verge',
      from: 'west',
      to: 'relay',
      waypoints: [[0, 5], [5, 5], [5, 2], [12, 2], [13, 2], [13, 8], [17, 8], [17, 5], [19, 5]],
    },
  ],
  towers: ['pulse-turret', 'arc-coil', 'mortar-battery', 'cryo-emitter', 'flak-array', 'fabricator', 'flame-projector', 'railgun-spire', 'seismic-pulser', 'toxin-sprayer', 'sensor-mast'],
  hazards: [],
  waves: [
    { groups: [{ enemy: 'glass-sprite', count: 8, interval: 1.0, path: 'verge' }] },
    { delay: 14, groups: [{ enemy: 'glass-sprite', count: 12, interval: 0.75, path: 'verge' }] },
    { delay: 15, groups: [{ enemy: 'phase-stalker', count: 3, interval: 2.1, path: 'verge' }] },
    {
      delay: 15,
      groups: [
        { enemy: 'glass-sprite', count: 12, interval: 0.6, path: 'verge' },
        { enemy: 'phase-stalker', count: 4, interval: 1.8, startDelay: 2, path: 'verge' },
      ],
    },
    {
      delay: 16,
      groups: [
        { enemy: 'phase-stalker', count: 6, interval: 1.5, path: 'verge' },
        { enemy: 'glass-sprite', count: 16, interval: 0.45, startDelay: 1.5, path: 'verge' },
      ],
    },
    {
      delay: 17,
      groups: [
        { enemy: 'glass-sprite', count: 20, interval: 0.4, path: 'verge' },
        { enemy: 'phase-stalker', count: 7, interval: 1.3, startDelay: 2.5, path: 'verge' },
      ],
    },
  ],
};
