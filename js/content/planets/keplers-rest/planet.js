// js/content/planets/keplers-rest/planet.js
export default {
  id: 'keplers-rest',
  name: 'Kepler’s Rest',
  blurb: 'A lush jungle world of rivers and canopy ridges that should not be this quiet.',
  palette: {
    ground: '#1d3121',
    path: '#5c4e36',
    water: '#153d4f',
    accent: '#9be564',
    sky: '#08130e',
  },
  enemies: ['skitterling', 'thornback', 'spore-drifter', 'mire-colossus'],
  hazards: ['overgrowth'],
  orbit: { index: 0, distance: 0.24, angle: -0.6, size: 1.0, colour: '#4caf50' },
  unlockedByDefault: true,
  hazardDefs: {
    overgrowth: {
      name: 'Rain Overgrowth',
      initialDelay: 22,
      onUpdate(hazard, dt, api) {
        hazard.state.timer -= dt;
        if (hazard.state.timer > 0) return;
        hazard.state.timer = 26;

        // Clear any previously grown foliage
        if (hazard.state.activeTile) {
          api.toggleDynamicBlock(hazard.state.activeTile.x, hazard.state.activeTile.y, false);
          hazard.state.activeTile = null;
        }

        // Pick a free buildable tile for tall foliage after rain
        for (let tries = 0; tries < 25; tries++) {
          const tx = Math.floor(api.rng() * api.world.cols);
          const ty = Math.floor(api.rng() * api.world.rows);
          if (api.world.isTileFreeForHazard(tx, ty)) {
            api.toggleDynamicBlock(tx, ty, true);
            hazard.state.activeTile = { x: tx, y: ty };
            api.emit('hazard:triggered', {
              name: 'Rain Overgrowth',
              message: 'Heavy rain sprouted tall foliage on a tile.',
            });
            break;
          }
        }
      },
    },
  },
  drawTerrain(ctx, grid, palette, rng) {
    // Subtle flat-vector jungle ground patches
    for (let i = 0; i < 28; i++) {
      const x = rng.range(0, grid[0].length);
      const y = rng.range(0, grid.length);
      const r = rng.range(0.35, 0.95);
      ctx.fillStyle = 'rgba(155, 229, 100, 0.035)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  },
  visual: {
    motif: 'jungle',
    terrainProfile: 'lush-canopy',
    decorationDensity: 0.72,
    atmosphere: '#78c8a2',
    bands: ['canopy belts', 'river glints', 'cloud veils'],
    anomaly: 'subsurface bioluminescent rifts',
  },
};
