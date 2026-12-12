export default {
  id: 'hoarfrost',
  name: 'Hoarfrost',
  blurb: 'A frozen frontier of glass seas, buried ice-beasts and auroras that vanish when the blizzards close in.',
  palette: { ground: '#162836', path: '#52758a', water: '#0c2334', accent: '#7dd3fc', sky: '#07111a' },
  enemies: ['frostmite', 'glacier-shell', 'aurora-jelly'],
  hazards: ['blizzard'],
  unlock: 'hoarfrost-transit',
  orbit: { index: 2, distance: 0.56, angle: 2.3, size: 0.95, colour: '#38bdf8' },
  hazardDefs: {
    blizzard: {
      name: 'Whiteout Blizzard',
      initialDelay: 14,
      onUpdate(hazard, dt, api) {
        hazard.state.timer -= dt;
        if (hazard.state.timer > 0) return;
        hazard.state.timer = 22;

        const towers = [...api.world.towers].sort((a, b) => a.id - b.id);
        const affectedCount = Math.min(2, towers.length);
        for (let i = 0; i < affectedCount; i++) {
          const index = Math.floor(api.rng() * towers.length);
          const tower = towers.splice(index, 1)[0];
          tower.disabledTimer = Math.max(tower.disabledTimer, 1.6 + api.rng() * 0.8);
        }

        api.addEffect({
          kind: 'blast',
          x: api.world.cols * 0.5,
          y: api.world.rows * 0.5,
          radius: Math.max(api.world.cols, api.world.rows) * 0.6,
          color: '#dff7ff',
          ttl: 0.65,
          maxTtl: 0.65,
        });
        api.emit('hazard:triggered', {
          name: 'Whiteout Blizzard',
          message: affectedCount > 0
            ? 'The blizzard has iced exposed firing assemblies; affected towers will recover shortly.'
            : 'A whiteout crosses the sector, but no towers are exposed yet.',
        });
      },
    },
  },
  drawTerrain(ctx, grid, palette, rng) {
    for (let i = 0; i < 34; i++) {
      const x = rng.range(0, grid[0].length);
      const y = rng.range(0, grid.length);
      const length = rng.range(0.25, 0.8);
      ctx.strokeStyle = i % 3 === 0 ? 'rgba(186, 230, 253, 0.16)' : 'rgba(125, 211, 252, 0.08)';
      ctx.lineWidth = 0.04;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + length, y - length * 0.35);
      ctx.stroke();
    }
    void palette;
  },
  visual: { motif: 'ice', terrainProfile: 'frost-cracks', decorationDensity: 0.68, atmosphere: '#7dd3fc', bands: ['aurora bands', 'glacial rifts', 'polar cloud veils'], anomaly: 'frozen derelict signal' },
};
