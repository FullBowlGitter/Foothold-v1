export default {
  id: 'sirocco',
  name: 'Sirocco',
  blurb: 'Shifting dunes conceal burrowing fauna, while sudden sandstorms erase long firing lanes.',
  palette: { ground: '#382a18', path: '#705836', water: '#2b2013', accent: '#facc15', sky: '#140e07' },
  enemies: ['sand-burrower', 'dust-skimmer', 'dune-wurm'],
  hazards: ['sandstorm'],
  orbit: { index: 3, distance: 0.72, angle: -2.1, size: 0.92, colour: '#eab308' },
  unlock: 'sirocco-transit',
  hazardDefs: {
    sandstorm: {
      name: 'Sandstorm',
      initialDelay: 18,
      onUpdate(hazard, dt, api) {
        hazard.state.timer -= dt;
        if (hazard.state.timer > 0) return;
        hazard.state.active = !hazard.state.active;
        hazard.state.timer = hazard.state.active ? 8 : 16;
        api.emit('hazard:triggered', {
          name: 'Sandstorm',
          message: hazard.state.active
            ? 'Sandstorm rising — towers cannot acquire targets beyond 2.8 tiles.'
            : 'The sandstorm has passed; firing lanes are clear.',
        });
      },
      canTarget(hazard, tower, enemy) {
        if (!hazard.state.active) return true;
        const dx = enemy.x - tower.cx;
        const dy = enemy.y - tower.cy;
        return dx * dx + dy * dy <= 2.8 * 2.8;
      },
    },
  },
  drawTerrain(ctx, grid, palette, rng) {
    for (let i = 0; i < 34; i++) {
      const x = rng.range(0, grid[0].length);
      const y = rng.range(0, grid.length);
      const width = rng.range(0.8, 2.4);
      ctx.strokeStyle = 'rgba(250, 204, 21, 0.06)';
      ctx.lineWidth = 0.08;
      ctx.beginPath();
      ctx.moveTo(x - width, y);
      ctx.quadraticCurveTo(x, y - 0.18, x + width, y);
      ctx.stroke();
    }
  },
  visual: { motif: 'dune', terrainProfile: 'sand-ridges', decorationDensity: 0.62, atmosphere: '#facc15', bands: ['dust belts', 'dune shadows', 'high-altitude haze'], anomaly: 'buried subspace relay' },
};
