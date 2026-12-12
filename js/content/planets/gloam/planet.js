export default {
  id: 'gloam',
  name: 'Gloam',
  blurb: 'A lightless crystal world where the ancient Warden still guards a broken installation.',
  palette: {
    ground: '#171126',
    path: '#42335d',
    water: '#090612',
    accent: '#c084fc',
    sky: '#05030a',
  },
  enemies: ['glass-sprite', 'phase-stalker', 'warden'],
  hazards: ['crystal-resonance'],
  orbit: { index: 4, distance: 0.87, angle: -0.1, size: 1.05, colour: '#a855f7' },
  unlock: 'gloam-transit',
  hazardDefs: {
    'crystal-resonance': {
      name: 'Crystal Resonance',
      initialDelay: 4,
      onUpdate(hazard, dt, api) {
        hazard.state.timer -= dt;
        if (hazard.state.boosted === undefined) {
          hazard.state.boosted = true;
          api.setDamageTypeMultiplier('energy', 1.3);
          api.emit('hazard:triggered', {
            name: 'Crystal Resonance',
            message: 'The crystals resonate — Energy damage is boosted by 30%.',
          });
        }
        if (hazard.state.timer > 0) return;

        hazard.state.timer = 8;
        hazard.state.boosted = !hazard.state.boosted;
        const multiplier = hazard.state.boosted ? 1.3 : 0.7;
        api.setDamageTypeMultiplier('energy', multiplier);
        api.emit('hazard:triggered', {
          name: 'Crystal Resonance',
          message: hazard.state.boosted
            ? 'The crystals resonate — Energy damage is boosted by 30%.'
            : 'The crystals desynchronise — Energy damage is reduced by 30%.',
        });
      },
    },
  },
  drawTerrain(ctx, grid, palette, rng) {
    for (let i = 0; i < 42; i++) {
      const x = rng.range(0, grid[0].length);
      const y = rng.range(0, grid.length);
      const radius = rng.range(0.12, 0.32);
      ctx.fillStyle = i % 3 === 0 ? 'rgba(103, 232, 249, 0.08)' : 'rgba(192, 132, 252, 0.07)';
      ctx.beginPath();
      ctx.moveTo(x, y - radius);
      ctx.lineTo(x + radius * 0.5, y);
      ctx.lineTo(x, y + radius);
      ctx.lineTo(x - radius * 0.5, y);
      ctx.closePath();
      ctx.fill();
    }
  },
  visual: { motif: 'glass', terrainProfile: 'crystal-dark', decorationDensity: 0.54, atmosphere: '#a78bfa', bands: ['dark crystal bands', 'phase shadows', 'glass ocean glints'], anomaly: 'phase inversion rift' },
};
