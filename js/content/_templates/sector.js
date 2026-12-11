// js/content/_templates/sector.js
// Copy this file into js/content/planets/<planet-id>/sectors/<sector-id>.js and add to js/content/index.js.

export default {
  id: 'template-sector-1',                // Unique sector id
  planet: 'keplers-rest',                 // Existing planet id
  name: 'Template Outpost',
  description: 'Short tactical briefing shown on the planet map.',
  requires: [],                           // Array of prerequisite sector ids
  mapPos: [0.5, 0.5],                     // [x, y] normalised position (0..1) on the planet map
  researchReward: 20,                     // Base Research Data awarded on completion
  startingCredits: 200,                   // Starting credits (scaled by difficulty)
  // Grid chars: '.' buildable, '#' blocked, '~' water/lava, '^' high ground (+15% range), '*' resource vein (2x Fabricator)
  grid: [
    '................',
    '....##....##....',
    '................',
    '.......^^.......',
    '................',
    '................',
    '.......**.......',
    '................',
    '....##....##....',
    '................',
  ],
  spawns: [{ id: 'west', pos: [0, 4] }],
  outposts: [{ id: 'hq', pos: [15, 4], integrity: 20, critical: true }],
  paths: [
    {
      id: 'main',
      from: 'west',
      to: 'hq',
      waypoints: [[0, 4], [15, 4]],
    },
  ],
  towers: ['pulse-turret', 'mortar-battery'],
  hazards: [],
  waves: [
    { groups: [{ enemy: 'skitterling', count: 8, interval: 0.8, path: 'main' }] },
  ],
};
