// js/content/planets/cinder/planet.js
export default {
  id: 'cinder',
  name: 'Cinder',
  blurb: 'Volcanic plains and shifting lava fields. Thermal-resistant life follows the heat through the colony’s fractured relay network.',
  palette: { ground: '#2c1917', path: '#5c3329', water: '#d9480f', accent: '#ff7a3d', sky: '#140908' },
  enemies: ['magma-crawler', 'ash-wraith', 'slagling', 'slag-brute'],
  hazards: ['lava-geyser'],
  orbit: { index: 1, distance: 0.40, angle: 0.8, size: 0.88, colour: '#e8590c' },
  unlock: 'cinder-transit',
  hazardDefs: {
    'lava-geyser': {
      name: 'Lava Geyser',
      initialDelay: 14,
      onUpdate(hazard, dt, api) {
        hazard.state.timer -= dt;
        if (hazard.state.timer > 0) return;
        hazard.state.timer = 12;

        const candidates = api.world.towers.filter((tower) => tower.disabledTimer <= 0);
        if (candidates.length === 0) return;
        const tower = candidates[Math.floor(api.rng() * candidates.length)];
        tower.disabledTimer = 3;
        api.addEffect({
          kind: 'ring',
          x: tower.cx,
          y: tower.cy,
          radius: 1.2,
          color: '#fb923c',
          ttl: 0.6,
          maxTtl: 0.6,
        });
        api.emit('hazard:triggered', {
          name: 'Lava Geyser',
          message: 'A lava geyser temporarily disabled a tower.',
        });
      },
    },
  },
  drawTerrain(ctx, grid, palette, rng) {
    ctx.fillStyle = palette.accent;
    for (let i = 0; i < 22; i++) {
      const x = rng.range(0, grid[0].length);
      const y = rng.range(0, grid.length);
      ctx.globalAlpha = 0.04;
      ctx.beginPath();
      ctx.arc(x, y, rng.range(0.25, 0.8), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  },
  visual: { motif: 'ash', terrainProfile: 'lava-ash', decorationDensity: 0.58, atmosphere: '#ff7a3d', bands: ['ember belts', 'lava glints', 'ash veils'], anomaly: 'caldera ion storm' },
};
