// js/content/_templates/planet.js
// Copy to js/content/planets/<planet-id>/planet.js and register in js/content/index.js.

export default {
  id: 'template-planet',
  name: 'Template World',
  blurb: 'One-sentence description shown in the Meridian Orbit View.',
  palette: {
    ground: '#22332b',
    path: '#5c523c',
    water: '#16384a',
    accent: '#9be564',
    sky: '#091117',
  },
  enemies: ['skitterling'],
  hazards: [],
  orbit: { index: 5, distance: 0.92, angle: 1.2, size: 0.9, colour: '#64d9a3' },
  hazardDefs: {},
  visual: { motif: 'jungle', terrainProfile: 'authored', decorationDensity: 0.6 },
  drawTerrain(_ctx, _grid, _palette, _rng) {
    // Optional custom terrain decorations drawn once into the static terrain layer.
  },
};
